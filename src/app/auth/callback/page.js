'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';

export default function AuthCallback() {
  const router = useRouter();

  useEffect(() => {
    const handleAuth = async () => {
      // Check for a stale / invalid refresh token in the URL hash
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      if (hashParams.get('error') === 'invalid_request' ||
        hashParams.get('error_description')?.includes('Token')) {
        await supabase.auth.signOut();
        router.push('/login');
        return;
      }

      const { data, error } = await supabase.auth.getSession();

      // Stale/invalid token → sign out and go to login
      if (error) {
        await supabase.auth.signOut();
        router.push('/login');
        return;
      }

      if (!data.session) {
        router.push('/login');
        return;
      }

      const user = data.session.user;

      // Use maybeSingle() — returns null instead of throwing when 0 rows
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', user.id)
        .maybeSingle();

      if (!existing) {
        await supabase.from('profiles').insert([{
          id: user.id,
          email: user.email,
          role: 'user',
          subscription_status: 'inactive',
        }]);
      }

      // 🔥 Role-based redirect via server API (bypasses RLS)
      try {
        const res = await fetch('/api/profile', {
          headers: { 'Authorization': `Bearer ${data.session.access_token}` }
        });
        const json = await res.json();

        if (json.profile?.role === 'admin') {
          window.location.href = '/admin';
        } else {
          window.location.href = '/dashboard';
        }
      } catch (err) {
        console.error('Profile fetch failed:', err);
        window.location.href = '/dashboard';
      }
    };

    handleAuth();
  }, [router]);

  return <p>Logging in...</p>;
}