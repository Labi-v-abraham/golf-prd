'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';

export default function Dashboard() {
  const [profile, setProfile] = useState(null);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  useEffect(() => {
    async function loadData() {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        await supabase.auth.signOut();
        window.location.href = '/login';
        return;
      }

      // 🔥 Fetch profile via server API (bypasses RLS)
      let profileData = null;
      try {
        const res = await fetch('/api/profile', {
          headers: { 'Authorization': `Bearer ${session.access_token}` }
        });
        const json = await res.json();
        profileData = json.profile;
      } catch (err) {
        console.error('Profile fetch failed:', err);
      }

      console.log('DASHBOARD - PROFILE:', profileData);
      console.log('DASHBOARD - ROLE:', profileData?.role);

      // 🔥 If user is admin, redirect to admin dashboard
      if (profileData?.role === 'admin') {
        window.location.href = '/admin';
        return;
      }

      // Scores table may not exist yet if schema hasn't been applied
      const { data: scoresData } = await supabase
        .from('scores')
        .select('*')
        .eq('user_id', session.user.id)
        .order('date', { ascending: false });

      setProfile(profileData);
      setScores(scoresData || []);
      setLoading(false);
    }

    loadData();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className="container flex items-center justify-center" style={{ minHeight: '80vh' }}>
        Loading...
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingBottom: '4rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <h1>Dashboard</h1>
        <button
          onClick={handleLogout}
          style={{
            padding: '0.6rem 1.5rem',
            borderRadius: '8px',
            border: '1px solid rgba(255,255,255,0.15)',
            background: 'rgba(239, 68, 68, 0.15)',
            color: '#ef4444',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '0.875rem',
            transition: 'all 0.2s ease',
          }}
          onMouseOver={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.3)';
          }}
          onMouseOut={(e) => {
            e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)';
          }}
        >
          🚪 Logout
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>

        {/* Profile */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <h3>Profile Overview</h3>

          <p style={{ marginTop: '1rem' }}>
            Email: <strong>{profile?.email || 'N/A'}</strong>
          </p>

          <p style={{ marginTop: '0.5rem' }}>
            Role: <strong>{profile?.role || 'user'}</strong>
          </p>

          <p style={{ marginTop: '0.5rem' }}>
            Subscription:
            <span
              style={{
                color:
                  profile?.subscription_status === 'active'
                    ? 'green'
                    : 'gray',
                marginLeft: '0.5rem',
                fontWeight: 600,
              }}
            >
              {profile?.subscription_status?.toUpperCase() || 'INACTIVE'}
            </span>
          </p>

          {/* Optional */}
          <button
            onClick={() => router.push('/dashboard/charity')}
            className="btn btn-secondary"
            style={{ marginTop: '1rem', width: '100%' }}
          >
            Manage Charity
          </button>
        </div>

        {/* Scores */}
        <div className="glass-panel" style={{ padding: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
            <h3>Your Recent Scores</h3>

            <button
              onClick={() => router.push('/dashboard/scores/new')}
              className="btn btn-primary"
            >
              + Add Score
            </button>
          </div>

          {scores.length === 0 ? (
            <p>No scores yet. Add your first score!</p>
          ) : (
            <ul style={{ listStyle: 'none', padding: 0 }}>
              {scores.map((score) => (
                <li
                  key={score.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '1rem',
                    borderBottom: '1px solid #ccc',
                  }}
                >
                  <span>{new Date(score.date).toLocaleDateString()}</span>
                  <span style={{ fontWeight: 'bold' }}>
                    {score.score} pts
                  </span>
                </li>
              ))}
            </ul>
          )}

          <p style={{ fontSize: '0.75rem', marginTop: '1rem' }}>
            * Only last 5 scores are stored.
          </p>
        </div>
      </div>
    </div>
  );
}