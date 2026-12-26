import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Supabase project defaults
const DEFAULT_SUPABASE_URL = 'https://jwajqrrizbjlubdijffu.supabase.co';

export const SUPABASE_URL =
  (import.meta.env.VITE_SUPABASE_URL as string) || DEFAULT_SUPABASE_URL;

export const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string) || '';

export const isHostedDemo = import.meta.env.VITE_PUBLIC_DEMO === 'true';
export const isSupabaseConfigured = (!isHostedDemo || import.meta.env.VITE_PUBLIC_SIGN_IN === 'true') && Boolean(
  SUPABASE_ANON_KEY && SUPABASE_ANON_KEY.length > 20
);

let clientInstance: SupabaseClient | null = null;

if (isSupabaseConfigured) {
  try {
    clientInstance = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    });
  } catch (err) {
    console.error('Failed to initialize Supabase client:', err);
  }
} else {
  // Graceful fallback dummy client if anon key is not yet configured in .env
  console.info(
    '[Finance Companion] Supabase Anon Key is not yet configured in frontend/.env. Authentication features will guide the user to configure VITE_SUPABASE_ANON_KEY.'
  );
}

export const supabase = clientInstance;
