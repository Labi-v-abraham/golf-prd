'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import styles from '../admin.module.css';

const EMPTY = { name: '', description: '', image_url: '' };

export default function AdminCharities() {
  const [charities, setCharities] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [modal, setModal]         = useState(false);
  const [editing, setEditing]     = useState(null); // null = create
  const [form, setForm]           = useState(EMPTY);
  const [saving, setSaving]       = useState(false);
  const [toast, setToast]         = useState(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('charities').select('*').order('name');
    setCharities(data || []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }

  function openCreate() { setEditing(null); setForm(EMPTY); setModal(true); }
  function openEdit(c)  { setEditing(c); setForm({ name: c.name, description: c.description || '', image_url: c.image_url || '' }); setModal(true); }

  async function handleSave() {
    if (!form.name.trim()) { showToast('Name is required.', 'error'); return; }
    setSaving(true);
    const payload = { name: form.name.trim(), description: form.description.trim() || null, image_url: form.image_url.trim() || null };
    const { error } = editing
      ? await supabase.from('charities').update(payload).eq('id', editing.id)
      : await supabase.from('charities').insert([payload]);
    setSaving(false);
    if (error) { showToast('Error: ' + error.message, 'error'); return; }
    showToast(editing ? 'Charity updated.' : 'Charity added! 🎉');
    setModal(false);
    load();
  }

  async function handleDelete(id) {
    if (!confirm('Delete this charity?')) return;
    const { error } = await supabase.from('charities').delete().eq('id', id);
    if (error) { showToast('Error: ' + error.message, 'error'); return; }
    showToast('Charity deleted.');
    load();
  }

  if (loading) return <div className={styles.centered}><div className={styles.spinner} /></div>;

  return (
    <div className={styles.page}>
      {toast && (
        <div className={`${styles.toast} ${toast.type === 'error' ? styles.toastError : styles.toastSuccess}`}>
          {toast.msg}
        </div>
      )}

      <div className={styles.pageHeader}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className={styles.pageTitle}>Charity Management</h1>
            <p className={styles.pageSub}>{charities.length} charities on the platform</p>
          </div>
          <button className="btn btn-primary" onClick={openCreate} style={{ fontSize: '0.875rem' }}>
            + Add Charity
          </button>
        </div>
      </div>

      {charities.length === 0 ? (
        <div className={`${styles.card} ${styles.empty}`}>
          <span style={{ fontSize: '2.5rem' }}>🤝</span>
          <p>No charities yet. Add one to get started.</p>
        </div>
      ) : (
        <div className={styles.charityGrid}>
          {charities.map(c => (
            <div key={c.id} className={styles.charityCard}>
              <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>🤝</div>
              <h4 style={{ fontWeight: 700, marginBottom: '0.4rem' }}>{c.name}</h4>
              <p className={styles.muted} style={{ fontSize: '0.8rem', flex: 1, lineHeight: 1.5 }}>
                {c.description || 'No description provided.'}
              </p>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button className={styles.actionBtn} style={{ flex: 1 }} onClick={() => openEdit(c)}>Edit</button>
                <button className={`${styles.actionBtn} ${styles.danger}`} style={{ flex: 1 }} onClick={() => handleDelete(c.id)}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modal && (
        <div className={styles.modalOverlay} onClick={() => setModal(false)}>
          <div className={styles.modal} onClick={e => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>{editing ? 'Edit Charity' : '+ New Charity'}</h3>

            <label className={styles.label}>Name *</label>
            <input className={styles.input} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Cancer Research UK" />

            <label className={styles.label} style={{ marginTop: '1rem' }}>Description</label>
            <textarea className={styles.input} style={{ minHeight: '80px', resize: 'vertical' }} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Briefly describe this charity…" />

            <label className={styles.label} style={{ marginTop: '1rem' }}>Image URL (optional)</label>
            <input className={styles.input} value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))} placeholder="https://…" />

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.5rem' }}>
              <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1 }} onClick={handleSave} disabled={saving}>
                {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Charity'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
