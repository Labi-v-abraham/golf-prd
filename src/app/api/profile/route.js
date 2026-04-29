import { createClient } from '@supabase/supabase-js';

export async function GET(request) {
  try {
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    // Get the authorization header from the request
    const authHeader = request.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return Response.json({ error: 'Missing auth token' }, { status: 401 });
    }

    const token = authHeader.replace('Bearer ', '');

    // Validate the JWT using anon client
    const anonClient = createClient(supabaseUrl, anonKey);
    const { data: { user }, error: userError } = await anonClient.auth.getUser(token);

    if (userError || !user) {
      return Response.json({ error: 'Invalid token' }, { status: 401 });
    }

    // Use service role client if available (bypasses RLS)
    // Otherwise use anon client (subject to RLS)
    let dbClient;
    if (serviceKey) {
      dbClient = createClient(supabaseUrl, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false }
      });
    } else {
      // Fall back to anon client with the user's token
      dbClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: `Bearer ${token}` } }
      });
    }

    const { data: profile, error: profileError } = await dbClient
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      console.error('Profile fetch error:', profileError);
      return Response.json({ error: 'Failed to fetch profile' }, { status: 500 });
    }

    console.log('PROFILE API - user.id:', user.id, 'profile:', JSON.stringify(profile));

    return Response.json({ profile });
  } catch (err) {
    console.error('Profile API error:', err);
    return Response.json({ error: 'Internal error' }, { status: 500 });
  }
}
