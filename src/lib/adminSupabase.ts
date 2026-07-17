import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl) throw new Error('Missing VITE_SUPABASE_URL environment variable');
if (!supabaseAnonKey) throw new Error('Missing VITE_SUPABASE_ANON_KEY environment variable');

// Separate Supabase client for the admin portal.
// Uses a different localStorage key ('sb-admin-auth-token') so that admin
// sign-in/sign-out never disturbs the regular user's session stored under
// Supabase's default key.
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storageKey: 'sb-admin-auth-token',
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    storage: {
      getItem: (key) => { try { return localStorage.getItem(key); } catch { return null; } },
      setItem: (key, value) => { try { localStorage.setItem(key, value); } catch { /* noop */ } },
      removeItem: (key) => { try { localStorage.removeItem(key); } catch { /* noop */ } },
    },
  },
  global: {
    headers: { 'x-application-name': 'medicshelp-admin' },
    fetch: (url, options = {}) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 30000);
      return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timeoutId));
    },
  },
  db: { schema: 'public' },
  realtime: { params: { eventsPerSecond: 10 } },
});
