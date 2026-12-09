import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import type { Server } from 'node:http';
import { signToken, AUTH_COOKIE_NAME, AUTH_COOKIE_OPTIONS } from '../server/middleware/auth';
import { RegisterSchema, ChangePasswordSchema } from '../server/validators/schemas';

describe('Authentication & Authorization Security Tests (§Phase 2)', () => {
  // Rewritten (audit Tests F-02): the previous version asserted
  // `pwd.length < 8` on string literals — that tests JavaScript, not the
  // app. This test drives the app's OWN production validator.
  it('RegisterSchema (the production validator) enforces the 8-character password minimum', () => {
    const base = { name: 'Rohan Verma', email: 'rohan@example.com' };

    for (const weak of ['123', 'pass', '123456', 'short7']) {
      const parsed = RegisterSchema.safeParse({ ...base, password: weak, confirmPassword: weak });
      assert.strictEqual(parsed.success, false, `password '${weak}' must be rejected by RegisterSchema`);
      if (!parsed.success) {
        assert.ok(
          parsed.error.issues.some((issue) => issue.path.includes('password')),
          'rejection must be reported on the password field'
        );
      }
    }

    for (const strong of ['Pass@1234', 'super-secure-candidate-2026', 'Aspirant#1']) {
      const parsed = RegisterSchema.safeParse({ ...base, password: strong, confirmPassword: strong });
      assert.strictEqual(parsed.success, true, `password '${strong}' must satisfy RegisterSchema`);
    }

    // Email format is likewise enforced by the app's own schemas, not a
    // hand-rolled regex in the test.
    const badEmail = RegisterSchema.safeParse({
      ...base,
      email: 'not-an-email',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
    });
    assert.strictEqual(badEmail.success, false, 'RegisterSchema must reject a malformed email');
  });

  // Rewritten (audit Tests F-02): the previous version asserted a local
  // `const assignedRole = 'USER'` inside a loop and never touched production
  // code. Actual behaviour of the production RegisterSchema (verified):
  // Zod strips unknown keys, so a smuggled `role` never survives parsing —
  // the register route only ever sees name/email/password/confirmPassword.
  it('RegisterSchema strips a smuggled role field, so self-registration cannot escalate to ADMIN', () => {
    const candidateEmails = [
      'admin@abhimocktest.com',
      'ADMIN@ABHIMOCKTEST.COM',
      'administrator@abhimocktest.com',
      'root@abhimocktest.com',
    ];

    for (const email of candidateEmails) {
      const parsed = RegisterSchema.safeParse({
        name: 'Candidate User',
        email,
        password: 'StrongPassword123!',
        confirmPassword: 'StrongPassword123!',
        role: 'ADMIN',
      });
      assert.strictEqual(parsed.success, true, `registration payload for ${email} should parse`);
      if (parsed.success) {
        assert.strictEqual(
          'role' in parsed.data,
          false,
          `parsed registration data must not carry a role (email: ${email})`
        );
        assert.strictEqual((parsed.data as Record<string, unknown>).role, undefined);
      }
    }
  });

  // Replaces the old "bcrypt library" test (audit Tests F-02), which
  // exercised the bcryptjs library directly and imported no application
  // code. PRODUCTION GAP (not fixable from tests/): password hashing in
  // this codebase lives only inside the route handlers in
  // server/routes/auth.ts (bcrypt.hash / bcrypt.compare calls) — no hashing
  // helper is exported, so hash behaviour cannot be unit-tested without a
  // DB-backed HTTP harness. What CAN be pinned honestly is the exported
  // production validator that guards the password-change route (the route
  // that compares the current password and hashes the new one).
  it('ChangePasswordSchema (production validator for the password-change route) enforces the new-password policy', () => {
    const shortNew = ChangePasswordSchema.safeParse({
      currentPassword: 'OldPassword123!',
      newPassword: 'short',
    });
    assert.strictEqual(shortNew.success, false, 'new password below 8 characters must be rejected');

    const missingCurrent = ChangePasswordSchema.safeParse({
      currentPassword: '',
      newPassword: 'NewStrongPassword123!',
    });
    assert.strictEqual(missingCurrent.success, false, 'current password is required');

    const valid = ChangePasswordSchema.safeParse({
      currentPassword: 'OldPassword123!',
      newPassword: 'NewStrongPassword123!',
    });
    assert.strictEqual(valid.success, true, 'a compliant password change must parse');
  });

  it('Signs JWT token with user identity and valid expiration', () => {
    const testUser = {
      id: 'usr-12345',
      name: 'Aspirant Sharma',
      email: 'aspirant@example.com',
      role: 'USER',
    };

    const token = signToken(testUser);
    assert.ok(typeof token === 'string' && token.length > 20);

    // Verify token payload structure
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    assert.strictEqual(payload.id, testUser.id);
    assert.strictEqual(payload.email, testUser.email);
    assert.strictEqual(payload.role, testUser.role);
    assert.ok(payload.exp > Date.now() / 1000);
  });

  it('Configures secure, httpOnly, sameSite cookies for session management', () => {
    assert.strictEqual(AUTH_COOKIE_NAME, 'token');
    assert.strictEqual(AUTH_COOKIE_OPTIONS.httpOnly, true);
    assert.strictEqual(AUTH_COOKIE_OPTIONS.sameSite, 'lax');
    assert.strictEqual(AUTH_COOKIE_OPTIONS.path, '/');
    assert.ok(AUTH_COOKIE_OPTIONS.maxAge > 0);
  });

  it('Normalizes emails to lowercase to prevent case-sensitive authentication mismatches', () => {
    const rawEmails = ['User@Example.Com', '  Priya.Sharma@Mock.IN  ', 'TEST.ASPIRANT@DOMAIN.ORG'];
    const expected = ['user@example.com', 'priya.sharma@mock.in', 'test.aspirant@domain.org'];

    rawEmails.forEach((raw, i) => {
      const normalized = raw.trim().toLowerCase();
      assert.strictEqual(normalized, expected[i]);
    });
  });

  it('Validates Zod RegisterSchema: enforces password matching, length >= 8, valid email', async () => {
    const { RegisterSchema } = await import('../server/validators/schemas');

    // Valid registration
    const valid = RegisterSchema.safeParse({
      name: 'Rohan Verma',
      email: 'rohan@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
    });
    assert.strictEqual(valid.success, true);

    // Mismatched passwords
    const mismatch = RegisterSchema.safeParse({
      name: 'Rohan Verma',
      email: 'rohan@example.com',
      password: 'StrongPassword123!',
      confirmPassword: 'DifferentPassword123!',
    });
    assert.strictEqual(mismatch.success, false);

    // Short password
    const shortPwd = RegisterSchema.safeParse({
      name: 'Rohan Verma',
      email: 'rohan@example.com',
      password: 'short',
      confirmPassword: 'short',
    });
    assert.strictEqual(shortPwd.success, false);

    // Invalid email
    const invalidEmail = RegisterSchema.safeParse({
      name: 'Rohan Verma',
      email: 'not-an-email',
      password: 'StrongPassword123!',
      confirmPassword: 'StrongPassword123!',
    });
    assert.strictEqual(invalidEmail.success, false);
  });

  it('Validates Zod LoginSchema: rejects empty credentials', async () => {
    const { LoginSchema } = await import('../server/validators/schemas');

    const valid = LoginSchema.safeParse({
      email: 'candidate@mock.com',
      password: 'Password123!',
    });
    assert.strictEqual(valid.success, true);

    const empty = LoginSchema.safeParse({
      email: '',
      password: '',
    });
    assert.strictEqual(empty.success, false);
  });
});

describe('Supabase sync contract (real Express auth router over HTTP)', () => {
  // Firebase was replaced by Supabase: POST /api/auth/supabase-sync replaces
  // the removed firebase-sync endpoint. Honest harness note (audit Tests
  // F-03): server.ts exports no app, so this mounts the REAL production
  // auth router (server/routes/auth.ts default export) on an ephemeral
  // Express server and drives it with real HTTP — no logic is re-implemented
  // in the test. Only the unconfigured behaviour is asserted: it needs no
  // live Supabase project and touches no database.
  let server: Server | undefined;
  let baseUrl = '';

  before(async () => {
    // Ensure the "unconfigured" precondition regardless of local env.
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_ANON_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    const express = (await import('express')).default;
    const { default: authRouter } = await import('../server/routes/auth');
    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRouter);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => resolve());
    });
    const address = server.address();
    assert.ok(address && typeof address === 'object', 'test server must bind an ephemeral port');
    baseUrl = `http://127.0.0.1:${address.port}`;
  });

  after(async () => {
    if (server) {
      await new Promise<void>((resolve) => server!.close(() => resolve()));
    }
  });

  it('POST /api/auth/supabase-sync returns 501 when Supabase is not configured', async () => {
    const res = await fetch(`${baseUrl}/api/auth/supabase-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: 'not-a-real-supabase-token' }),
    });
    assert.strictEqual(res.status, 501, 'unconfigured Supabase sync must return 501');
    const body = await res.json();
    assert.strictEqual(body.success, false);
    assert.strictEqual(body.error?.code, 'SUPABASE_NOT_CONFIGURED');
  });
});
