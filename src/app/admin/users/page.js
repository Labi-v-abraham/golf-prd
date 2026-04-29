'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import styles from '../admin.module.css';

export default function AdminUsers() {
  const [users, setUsers]       = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch]     = useState('');
  const [loading, setLoading]   = useState(true);
  const [editing, setEditing]   = useState(null);
  const [toast, setToast]       = useState(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from('profiles')
      .select('id, email, role, subscription_status, created_at')
      .order('created_at', { ascending: false });
    setUsers(data || []);
    setFiltered(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const q = search.toLowerCase();
    setFiltered(users.filter(u => u.email.toLowerCase().includes(q)));
  }, [search, users]);

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  async function saveRole(id, role) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', id);
    if (error) { showToast('Failed: ' + error.message, 'error'); return; }
    showToast('Role updated.');
    setEditing(null);
    load();
  }

  const total  = users.length;
  const active = users.filter(u => u.subscription_status === 'active').length;
  const admins = users.filter(u => u.role === 'admin').length;

  if (loading) return <div className={styles.centered}><div className={styles.spinner} /></div>;

  return (
    <div className={styles.page}>
      {toast && (
        <div className={`${styles.toast} ${toast.type === 'error' ? styles.toastError : styles.toastSuccess}`}>
          {toast.msg}
        </div>
      )}

      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>User Management</h1>
        <p className={styles.pageSub}>{total} total registered users</p>
      </div>

      {/* Stats */}
      <div className={styles.statGrid} style={{ gridTemplateColumns: 'repeat(3,1fr)' }}>
        <div className={styles.statCard}>
          <span className={styles.statIcon}>👥</span>
          <span className={styles.statVal} style={{ color: '#a78bfa' }}>{total}</span>
          <span className={styles.statLabel}>Total Users</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statIcon}>✅</span>
          <span className={styles.statVal} style={{ color: '#10b981' }}>{active}</span>
          <span className={styles.statLabel}>Active Subscribers</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statIcon}>🔐</span>
          <span className={styles.statVal} style={{ color: '#4f46e5' }}>{admins}</span>
          <span className={styles.statLabel}>Admins</span>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <h3 className={styles.cardTitle}>All Users</h3>
          <input
            type="text"
            placeholder="Search by email…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={styles.searchInput}
          />
        </div>

        {filtered.length === 0 ? (
          <p className={styles.empty}>No users found.</p>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Email</th>
                <th>Role</th>
                <th>Subscription</th>
                <th>Join Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(u => (
                <tr key={u.id}>
                  <td style={{ fontWeight: 500 }}>{u.email}</td>
                  <td>
                    <span className={`${styles.badge} ${u.role === 'admin' ? styles.badgeBlue : styles.badgeGray}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>
                    <span className={`${styles.badge} ${u.subscription_status === 'active' ? styles.badgeGreen : styles.badgeGray}`}>
                      {u.subscription_status || 'inactive'}
                    </span>
                  </td>
                  <td className={styles.muted}>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    <button className={styles.actionBtn} onClick={() => setEditing(u)}>Edit Role</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Edit Role Modal */}
      {editing && (
        <div className={styles.modalOverlay} onClick={() => setEditing(null)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>Edit Role</h3>
            <p className={styles.muted} style={{ marginBottom: '1.25rem', fontSize: '0.85rem' }}>{editing.email}</p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              {['user', 'admin'].map(r => (
                <button
                  key={r}
                  className={`btn ${editing.role === r ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => saveRole(editing.id, r)}
                >
                  {r === 'admin' ? '🔐 Admin' : '👤 User'}
                </button>
              ))}
            </div>
            <button className={`btn btn-secondary ${styles.cancelBtn}`} onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
