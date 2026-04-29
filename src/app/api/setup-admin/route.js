import { createClient } from '@supabase/supabase-js';

export async function GET(request) {

  // 🔐 Only allow in development
  if (process.env.NODE_ENV !== 'development') {
    return Response.json({ error: 'Forbidden' }, { status: 403 });
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!serviceKey) {
    return Response.json({ error: 'Missing service key' }, { status: 500 });
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const email = 'admin@prd.com';
  const password = 'adminprd';

  let adminUserId;

  // 🔹 Create user
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error) {
    if (error.message.includes('already')) {
      const { data: { users } } = await admin.auth.admin.listUsers();
      const existing = users.find(u => u.email === email);
      adminUserId = existing?.id;
    } else {
      return Response.json({ error: error.message });
    }
  } else {
    adminUserId = data.user.id;
  }

  // 🔹 Upsert profile
  const { error: profileError } = await admin
    .from('profiles')
    .upsert({
      id: adminUserId,
      email,
      role: 'admin',
    });

  if (profileError) {
    return Response.json({ error: profileError.message });
  }

  return Response.json({
    success: true,
    message: 'Admin created successfully',
    email,
    password
  });
}