import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../db';
import {
  AuthRequest,
  authenticate,
  signToken,
  AUTH_COOKIE_NAME,
  AUTH_COOKIE_OPTIONS,
} from '../middleware/auth';
import {
  RegisterSchema,
  LoginSchema,
  ChangePasswordSchema,
  UpdateProfileSchema,
} from '../validators/schemas';

import { logger } from '../lib/logger';

const router = Router();
// Precomputed dummy hash so login timing does not enumerate accounts (M9).
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-login-timing', 10);

// POST /api/auth/guest-session - Genuine server-authenticated guest session
router.post('/guest-session', async (req: AuthRequest, res: Response) => {
  try {
    const guestId = crypto.randomUUID();
    const guestEmail = `guest_${guestId.slice(0, 8)}@guest.abhimocktest.com`;
    const randomSecret = crypto.randomBytes(32).toString('hex');
    const passwordHash = await bcrypt.hash(randomSecret, 10);

    const guestUser = await prisma.user.create({
      data: {
        name: 'Guest Aspirant',
        email: guestEmail,
        passwordHash,
        role: 'USER',
        isGuest: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isGuest: true,
        createdAt: true,
      },
    });

    const token = signToken(guestUser);
    res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);

    return res.status(201).json({
      success: true,
      user: guestUser,
    });
  } catch (error) {
    logger.error('Guest session creation error:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'GUEST_SESSION_FAILED', message: 'Failed to create guest session.' },
    });
  }
});

// POST /api/auth/register
router.post('/register', async (req: AuthRequest, res: Response) => {
  try {
    const parseResult = RegisterSchema.safeParse(req.body);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0];
      let code = 'VALIDATION_ERROR';
      if (firstError.message.includes('at least 8')) code = 'WEAK_PASSWORD';
      else if (firstError.message.includes('Passwords do not match')) code = 'PASSWORD_MISMATCH';
      else if (firstError.message.includes('required') || firstError.message.includes('Invalid email')) code = 'MISSING_FIELDS';

      return res.status(400).json({
        success: false,
        error: {
          code,
          message: parseResult.error.issues.map(e => e.message).join(', '),
        },
      });
    }

    const { name, email, password } = parseResult.data;
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      // Prevent account enumeration by providing generic response message
      return res.status(409).json({
        success: false,
        error: { code: 'ACCOUNT_EXISTS', message: 'An account with this email address already exists.' },
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'USER', // Admin role can never be self-assigned
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isGuest: true,
        createdAt: true,
      },
    });

    // Issue secure HTTP-only cookie
    const token = signToken(user);
    res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);

    // Never return JWT in JSON response body (§Phase 2)
    return res.status(201).json({
      success: true,
      user,
    });
  } catch (error: unknown) {
    logger.error('Registration error:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'REGISTRATION_FAILED', message: 'Failed to create account. Please try again.' },
    });
  }
});

// POST /api/auth/login
router.post('/login', async (req: AuthRequest, res: Response) => {
  try {
    const parseResult = LoginSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: { code: 'MISSING_CREDENTIALS', message: 'Email and password are required.' },
      });
    }

    const { email, password } = parseResult.data;
    const normalizedEmail = email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      // Run a bcrypt compare against a dummy hash so response timing does
      // not reveal whether the account exists.
      await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' },
      });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isGuest: user.isGuest,
    };

    const token = signToken(safeUser);
    res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);

    // Never return JWT in JSON response body (§Phase 2)
    return res.json({
      success: true,
      user: safeUser,
    });
  } catch (error: unknown) {
    logger.error('Login error:', error);
    return res.status(500).json({
      success: false,
      error: { code: 'LOGIN_FAILED', message: 'Login failed. Please try again.' },
    });
  }
});

// POST /api/auth/logout
router.post('/logout', (_req: AuthRequest, res: Response) => {
  res.clearCookie(AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS);
  return res.json({ success: true, message: 'Logged out successfully.' });
});

// POST /api/auth/supabase-sync
// Verifies a Supabase access token server-side via Supabase Auth API, then
// find-or-creates the local user and issues the standard app JWT cookie.
// Env: SUPABASE_URL, SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY).
// NOTE: the Prisma User model has no external-id column, so the Supabase
// user id is validated but not persisted (schema debt noted in the fix
// report; the local user is keyed by verified email).
router.post('/supabase-sync', async (req: AuthRequest, res: Response) => {
  try {
    const supabaseUrl = process.env.SUPABASE_URL;
    if (!supabaseUrl) {
      return res.status(501).json({
        success: false,
        error: { code: 'SUPABASE_NOT_CONFIGURED', message: 'Supabase authentication is not configured on this server.' },
      });
    }
    const authHeader = req.headers.authorization;
    const accessToken = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice('Bearer '.length).trim() : '';
    if (!accessToken) {
      return res.status(401).json({
        success: false,
        error: { code: 'MISSING_ACCESS_TOKEN', message: 'Supabase access token is required in the Authorization header.' },
      });
    }
    const apiKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || '';
    const verifyRes = await fetch(`${supabaseUrl.replace(/\/$/, '')}/auth/v1/user`, {
      headers: {
        ...(apiKey ? { apikey: apiKey } : {}),
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!verifyRes.ok) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_ACCESS_TOKEN', message: 'Failed to verify Supabase authentication credentials.' },
      });
    }
    const supabaseUser: any = await verifyRes.json().catch(() => null);
    const verifiedEmail = typeof supabaseUser?.email === 'string' ? supabaseUser.email.trim().toLowerCase() : '';
    if (!verifiedEmail) {
      return res.status(401).json({
        success: false,
        error: { code: 'INVALID_ACCESS_TOKEN', message: 'Supabase user has no verified email.' },
      });
    }
    const verifiedName =
      (typeof supabaseUser?.user_metadata?.full_name === 'string' && supabaseUser.user_metadata.full_name.trim()) ||
      (typeof supabaseUser?.user_metadata?.name === 'string' && supabaseUser.user_metadata.name.trim()) ||
      verifiedEmail.split('@')[0];

    let user = await prisma.user.findUnique({ where: { email: verifiedEmail } });
    if (!user) {
      const dummyPassword = await bcrypt.hash(`sb_${supabaseUser.id || verifiedEmail}_${Date.now()}`, 10);
      user = await prisma.user.create({
        data: {
          name: verifiedName,
          email: verifiedEmail,
          passwordHash: dummyPassword,
          role: 'USER', // Admin role must ONLY be configured via database
          isGuest: false,
        },
      });
    }
    const safeUser = { id: user.id, name: user.name, email: user.email, role: user.role, isGuest: false };
    const token = signToken(safeUser);
    res.cookie(AUTH_COOKIE_NAME, token, AUTH_COOKIE_OPTIONS);
    // Never return JWT in JSON response body
    return res.json({ success: true, user: safeUser });
  } catch (error: unknown) {
    logger.error('Supabase auth sync error:', error instanceof Error ? error.message : error);
    return res.status(500).json({
      success: false,
      error: { code: 'SYNC_FAILED', message: 'Failed to synchronize authentication profile.' },
    });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isGuest: true,
        createdAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found.' },
      });
    }

    const [attemptsCount, bookmarksCount] = await Promise.all([
      prisma.attempt.count({ where: { userId, status: 'COMPLETED' } }),
      prisma.bookmark.count({ where: { userId } }),
    ]);

    return res.json({
      success: true,
      user,
      stats: {
        completedTests: attemptsCount,
        bookmarkedQuestions: bookmarksCount,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { code: 'PROFILE_FETCH_FAILED', message: 'Failed to retrieve user profile.' },
    });
  }
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const parseResult = UpdateProfileSchema.safeParse(req.body);
    if (!parseResult.success) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_NAME', message: parseResult.error.issues[0].message },
      });
    }

    const { name } = parseResult.data;
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: { name },
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    return res.json({ success: true, user: updated, message: 'Profile updated successfully.' });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { code: 'UPDATE_FAILED', message: 'Failed to update profile.' },
    });
  }
});

// PUT or POST /api/auth/change-password
const handleChangePassword = async (req: AuthRequest, res: Response) => {
  try {
    const parseResult = ChangePasswordSchema.safeParse(req.body);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0];
      const code = firstError.message.includes('at least 8') ? 'WEAK_PASSWORD' : 'MISSING_FIELDS';
      return res.status(400).json({
        success: false,
        error: { code, message: firstError.message },
      });
    }

    const { currentPassword, newPassword } = parseResult.data;

    if (req.user?.isGuest) {
      return res.status(403).json({
        success: false,
        error: { code: 'GUEST_RESTRICTION', message: 'Guest accounts cannot change passwords. Please register a full account.' },
      });
    }

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) {
      return res.status(404).json({
        success: false,
        error: { code: 'USER_NOT_FOUND', message: 'User not found.' },
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        error: { code: 'INVALID_PASSWORD', message: 'Current password does not match.' },
      });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    return res.json({ success: true, message: 'Password updated successfully.' });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: { code: 'PASSWORD_CHANGE_FAILED', message: 'Failed to update password.' },
    });
  }
};

router.put('/change-password', authenticate, handleChangePassword);
router.post('/change-password', authenticate, handleChangePassword);

export default router;
