import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { User } from '../types';
import { apiFetch } from '../lib/api';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { logger } from '../lib/logger';
import type { Session, User as SupabaseUser } from '@supabase/supabase-js';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string, confirmPassword?: string) => Promise<{ success: boolean; error?: string }>;
  guestLogin: () => Promise<{ success: boolean; error?: string }>;
  signInWithGoogle: () => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfileName: (name: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Map a Supabase auth user into the app's User shape. */
function mapSupabaseUser(sbUser: SupabaseUser): User {
  const meta = (sbUser.user_metadata || {}) as Record<string, unknown>;
  const email = sbUser.email || '';
  const metaName =
    (typeof meta.full_name === 'string' && meta.full_name) ||
    (typeof meta.name === 'string' && meta.name) ||
    '';
  return {
    id: sbUser.id,
    name: metaName || (email ? email.split('@')[0] : 'Aspirant'),
    email,
    role: 'USER',
    photoURL:
      (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
      (typeof meta.picture === 'string' && meta.picture) ||
      null,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Identity is NEVER initialised from localStorage: the cached profile is a
  // display hint only. Authoritative state arrives from /api/auth/me or from
  // a verified Supabase session.
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const authSourceRef = useRef<'supabase' | 'express' | 'guest' | null>(null);

  const syncUserState = (u: User | null) => {
    setUser(u);
    try {
      if (u) {
        localStorage.setItem('abhi_user', JSON.stringify(u));
      } else {
        localStorage.removeItem('abhi_user');
      }
    } catch {}
    if (!u) authSourceRef.current = null;
  };

  /**
   * Adopt a Supabase session: exchange the access token with the backend
   * (POST /api/auth/supabase-sync) so Express-protected routes keep working
   * via the backend's own cookie. If the backend is not configured for
   * Supabase (501) or unreachable, keep the Supabase identity locally for UI;
   * protected API calls will then fail honestly on their own.
   */
  const adoptSupabaseSession = async (session: Session): Promise<User> => {
    const mapped = mapSupabaseUser(session.user);
    try {
      const res = await fetch('/api/auth/supabase-sync', {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          authSourceRef.current = 'supabase';
          syncUserState(data.user);
          return data.user;
        }
      }
      if (res.status !== 501) {
        logger.warn('supabase-sync returned', res.status, '— using Supabase identity locally.');
      }
    } catch (err) {
      logger.warn('supabase-sync unavailable — using Supabase identity locally:', err);
    }
    authSourceRef.current = 'supabase';
    syncUserState(mapped);
    return mapped;
  };

  // Resolve the session on mount: Supabase session first (when configured),
  // then the Express httpOnly-cookie session.
  useEffect(() => {
    let subscription: { unsubscribe: () => void } | null = null;

    async function checkAuth() {
      try {
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.auth.getSession();
          if (data.session) {
            await adoptSupabaseSession(data.session);
            return;
          }
          const listener = supabase.auth.onAuthStateChange((event, session) => {
            if ((event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') && session) {
              adoptSupabaseSession(session);
            } else if (event === 'SIGNED_OUT' && authSourceRef.current === 'supabase') {
              syncUserState(null);
            }
          });
          subscription = listener.data.subscription;
        }

        const res = await apiFetch('/api/auth/me', {
          credentials: 'include',
        });

        if (res.ok) {
          const data = await res.json();
          if (data.user) {
            authSourceRef.current = data.user.isGuest ? 'guest' : 'express';
            syncUserState(data.user);
            return;
          }
        }
        // No verified session: clear any cached profile so a stale or
        // tampered 'abhi_user' can never present as a signed-in user.
        syncUserState(null);
      } catch (err) {
        logger.warn('Session check failed:', err);
        syncUserState(null);
      } finally {
        setLoading(false);
      }
    }

    checkAuth();
    return () => {
      subscription?.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Email & Password Login — Supabase when configured, Express otherwise.
  const login = async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          return { success: false, error: error.message || 'Invalid email or password.' };
        }
        if (data.session) {
          await adoptSupabaseSession(data.session);
        } else if (data.user) {
          authSourceRef.current = 'supabase';
          syncUserState(mapSupabaseUser(data.user));
        }
        return { success: true };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Network error';
        return { success: false, error: message };
      }
    }

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        const errMsg =
          data.error?.message ||
          (typeof data.error === 'string' ? data.error : null) ||
          (res.status === 501
            ? 'Email sign-in is not available on this deployment. Use Guest Mode or Google Sign-In.'
            : 'Invalid email or password.');
        return { success: false, error: errMsg };
      }

      authSourceRef.current = 'express';
      syncUserState(data.user);
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error';
      return { success: false, error: message };
    }
  };

  // Registration — Supabase when configured, Express otherwise.
  const register = async (name: string, email: string, password: string, confirmPassword?: string) => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { name, full_name: name } },
        });
        if (error) {
          return { success: false, error: error.message || 'Registration failed.' };
        }
        if (data.session) {
          await adoptSupabaseSession(data.session);
          return { success: true };
        }
        // Email confirmation is enabled: no session yet, so do not pretend
        // the user is signed in.
        return {
          success: false,
          error: 'Account created. Please confirm your email, then sign in.',
        };
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Network error';
        return { success: false, error: message };
      }
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name, email, password, confirmPassword }),
      });

      const data = await res.json();
      if (!res.ok) {
        const errMsg =
          data.error?.message ||
          (typeof data.error === 'string' ? data.error : null) ||
          (res.status === 501
            ? 'Registration is not available on this deployment. Use Guest Mode or Google Sign-In.'
            : 'Registration failed.');
        return { success: false, error: errMsg };
      }

      authSourceRef.current = 'express';
      syncUserState(data.user);
      return { success: true };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error';
      return { success: false, error: message };
    }
  };

  // Genuine Guest Mode (server-side session via HTTP-only cookie, or local
  // fallback session) — unchanged in all configurations.
  const guestLogin = async () => {
    try {
      const res = await fetch('/api/auth/guest-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      });

      if (res.ok) {
        const data = await res.json();
        if (data.user) {
          authSourceRef.current = 'guest';
          syncUserState(data.user);
          return { success: true };
        }
      }

      // Edge/fallback guest session
      const fallbackGuest: User = {
        id: `guest_${Date.now()}`,
        name: 'Guest Aspirant',
        email: `guest_${Date.now()}@guest.abhimocktest.com`,
        role: 'USER',
        isGuest: true,
      };
      authSourceRef.current = 'guest';
      syncUserState(fallbackGuest);
      return { success: true };
    } catch (_err: unknown) {
      const fallbackGuest: User = {
        id: `guest_${Date.now()}`,
        name: 'Guest Aspirant',
        email: `guest_${Date.now()}@guest.abhimocktest.com`,
        role: 'USER',
        isGuest: true,
      };
      authSourceRef.current = 'guest';
      syncUserState(fallbackGuest);
      return { success: true };
    }
  };

  // Google Sign-In via Supabase OAuth (full-page redirect flow).
  const signInWithGoogle = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return {
        success: false,
        error: 'Google Sign-In is not configured on this deployment. Please sign in with Email & Password or click "Guest Mode" for instant access.',
      };
    }
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin },
      });
      if (error) {
        return { success: false, error: error.message || 'Google Sign-In failed. Please try again.' };
      }
      // Browser is redirecting to Google; the session is adopted on return
      // via getSession/onAuthStateChange in the mount effect.
      return { success: true };
    } catch (error: unknown) {
      logger.error('Google sign-in error:', error);
      const message = error instanceof Error ? error.message : 'Google Sign-In failed. Please try again.';
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch (e) {
      // Ignore
    }
    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.auth.signOut();
      } catch (e) {
        // Ignore
      }
    }
    syncUserState(null);
  };

  const updateProfileName = async (name: string) => {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const data = await res.json();
        syncUserState(data.user);
        return true;
      }
      return false;
    } catch (e) {
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        guestLogin,
        signInWithGoogle,
        logout,
        updateProfileName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
