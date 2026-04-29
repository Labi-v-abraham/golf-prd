'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import styles from './admin.module.css';

export default function AdminOverview() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({ users: 0, active: 0, charities: 0, draws: 0 });
  const [recent, setRecent] = useState([]);

  const router = useRouter();

  useEffect(() => {
    async function load() {
      // ✅ get session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError || !session) {
        window.location.href = '/login';
        return;
      }

      // ✅ fetch profile via server API (bypasses RLS)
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

      console.log('ADMIN PAGE - PROFILE:', profileData);
      console.log('ADMIN PAGE - ROLE:', profileData?.role);

      // 🚨 Not admin → redirect to dashboard
      if (!profileData || profileData.role !== 'admin') {
        console.log('ADMIN PAGE - Not admin, redirecting to dashboard');
        window.location.href = '/dashboard';
        return;
      }

      setProfile(profileData);

      // ✅ now safe to load admin data (these queries also need service role, 
      // but we'll use anon client - if they fail, we show 0s)
      const [usersRes, charitiesRes, drawsRes, recentRes] = await Promise.all([
        supabase.from('profiles').select('id, subscription_status', { count: 'exact' }),
        supabase.from('charities').select('id', { count: 'exact' }),
        supabase.from('draws').select('id, status', { count: 'exact' }),
        supabase.from('profiles')
          .select('id, email, role, created_at')
          .order('created_at', { ascending: false })
          .limit(6),
      ]);

      const allUsers = usersRes.data || [];
      const active = allUsers.filter(u => u.subscription_status === 'active').length;
      const pendingDraws = (drawsRes.data || []).filter(d => d.status === 'pending').length;

      setStats({
        users: usersRes.count ?? allUsers.length,
        active,
        charities: charitiesRes.count ?? 0,
        draws: pendingDraws,
      });

      setRecent(recentRes.data || []);
      setLoading(false);
    }

    load();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.href = '/login';
  };

  if (loading) {
    return (
      <div className={styles.centered}>
        <div className={styles.spinner} />
        <p>Verifying access...</p>
      </div>
    );
  }

  const cards = [
    { icon: '👥', value: stats.users, label: 'Total Users', color: '#6366f1' },
    { icon: '✅', value: stats.active, label: 'Active Subs', color: '#22c55e' },
    { icon: '🤝', value: stats.charities, label: 'Charities', color: '#f59e0b' },
    { icon: '🏆', value: stats.draws, label: 'Pending Draws', color: '#ef4444' },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Dashboard Overview</h1>
          <p className={styles.pageSub}>Digital Heroes — Admin Panel</p>
        </div>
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

      {/* Stat cards */}
      <div className={styles.statGrid}>
        {cards.map(c => (
          <div key={c.label} className={styles.statCard}>
            <span className={styles.statIcon}>{c.icon}</span>
            <span className={styles.statVal} style={{ color: c.color }}>{c.value}</span>
            <span className={styles.statLabel}>{c.label}</span>
          </div>
        ))}
      </div>

      {/* Quick nav */}
      <div className={styles.quickNav}>
        {[
          { href: '/admin/users', icon: '👥', label: 'Manage Users' },
          { href: '/admin/draws', icon: '🏆', label: 'Run Draw' },
          { href: '/admin/charities', icon: '🤝', label: 'Manage Charities' },
        ].map(q => (
          <a key={q.href} href={q.href} className={styles.quickCard}>
            <span style={{ fontSize: '1.5rem' }}>{q.icon}</span>
            <span>{q.label}</span>
          </a>
        ))}
      </div>

      {/* Recent users */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h3 className={styles.cardTitle}>Recent Registrations</h3>
          <a href="/admin/users" className={styles.linkBtn}>View all →</a>
        </div>
        {recent.length === 0 ? (
          <p className={styles.empty}>No users yet.</p>
        ) : (
          <table className={styles.table}>
            <thead><tr><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
            <tbody>
              {recent.map(u => (
                <tr key={u.id}>
                  <td>{u.email}</td>
                  <td>
                    <span className={`${styles.badge} ${u.role === 'admin' ? styles.badgeBlue : styles.badgeGray}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className={styles.muted}>{new Date(u.created_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}