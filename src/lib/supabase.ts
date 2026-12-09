/**
 * Supabase client (replaces Firebase).
 *
 * Configuration comes from build-time Vite env vars:
 *   VITE_SUPABASE_URL      — e.g. https://<project-ref>.supabase.co
 *   VITE_SUPABASE_ANON_KEY — the project's anon (public) key
 *
 * When either value is missing (or the URL does not look like a Supabase
 * project URL), `supabase` is null and `isSupabaseConfigured` is false: the app
 * keeps running on the Express email/password + guest flows, and Google
 * sign-in degrades to an honest "not configured on this deployment" message.
 * See ~/workspace/abhi-mock-test-audit/SUPABASE_SETUP.md for setup steps.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured: boolean = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(supabaseUrl.trim())
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!.trim(), supabaseAnonKey!)
  : null;
