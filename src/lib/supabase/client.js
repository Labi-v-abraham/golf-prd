import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Singleton — prevents "multiple GoTrueClient instances" warning
let _supabase;

function getSupabase() {
  if (!_supabase) {
    _supabase = createClient(supabaseUrl, supabaseAnonKey);
  }
  return _supabase;
}

// Named export used everywhere: import { supabase } from '@/lib/supabase/client'
export const supabase = getSupabase();

/**
 * Fetch the authenticated user's profile, bypassing potential RLS issues.
 * Uses the service role key via a server API route if available,
 * otherwise falls back to the client-side query.
 */
export async function fetchProfile() {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session) return null;

  // Try server API first (uses service role key, bypasses RLS)
  try {
    const res = await fetch('/api/profile', {
      headers: { 'Authorization': `Bearer ${session.access_token}` }
    });
    if (res.ok) {
      const json = await res.json();
      if (json.profile) return json.profile;
    }
  } catch (e) {
    // Server API not available or failed, fall through
  }

  // Fallback: direct Supabase query (works if RLS allows it)
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', session.user.id)
    .maybeSingle();

  return profile;
}