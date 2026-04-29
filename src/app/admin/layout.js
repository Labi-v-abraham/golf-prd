'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { usePathname } from 'next/navigation';
import styles from './admin.module.css';

const NAV = [
  { href: '/admin',           label: 'Overview',   icon: '📊' },
  { href: '/admin/users',     label: 'Users',      icon: '👥' },
  { href: '/admin/charities', label: 'Charities',  icon: '🤝' },
  { href: '/admin/draws',     label: 'Draws',      icon: '🏆' },
];

export default function AdminLayout({ children }) {
  const [checking, setChecking] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    async function checkAdmin() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.href = '/login'; return; }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      if (profile?.role !== 'admin') {
        window.location.href = '/dashboard';
        return;
      }
      setAuthorized(true);
      setChecking(false);
    }
    checkAdmin();
  }, []);

  if (checking) {
    return (
      <div className={styles.authCheck}>
        <div className={styles.spinner} />
        <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>Verifying access…</p>
      </div>
    );
  }

  if (!authorized) return null;

  return (
    <div className={styles.shell}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <div className={styles.sidebarTop}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>⚡</span>
            <div>
              <div className={styles.logoText}>Admin Panel</div>
              <div className={styles.logoBrand}>Digital Heroes</div>
            </div>
          </div>

          <nav className={styles.nav}>
            {NAV.map(item => (
              <a
                key={item.href}
                href={item.href}
                className={`${styles.navItem} ${pathname === item.href ? styles.navItemActive : ''}`}
              >
                <span className={styles.navIcon}>{item.icon}</span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
        </div>

        <div className={styles.sidebarBottom}>
          <a href="/dashboard" className={styles.navItem} style={{ fontSize: '0.8rem' }}>
            <span className={styles.navIcon}>←</span>
            <span>Back to Dashboard</span>
          </a>
        </div>
      </aside>

      {/* Main content */}
      <main className={styles.main}>
        {children}
      </main>
    </div>
  );
}
