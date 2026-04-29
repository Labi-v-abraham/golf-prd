'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import styles from './charity.module.css';

export default function CharityPage() {
  const [charities, setCharities] = useState([]);
  const [profile, setProfile] = useState(null);
  const [selectedCharity, setSelectedCharity] = useState(null);
  const [contribution, setContribution] = useState(10);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.href = '/login'; return; }

      const [{ data: profileData }, { data: charitiesData }] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', user.id).single(),
        supabase.from('charities').select('*').order('name'),
      ]);

      setProfile(profileData);
      setCharities(charitiesData || []);
      setSelectedCharity(profileData?.charity_id || null);
      setContribution(profileData?.charity_contribution_percentage || 10);
      setLoading(false);
    }
    load();
  }, []);

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  async function handleSave() {
    if (!selectedCharity) { showToast('Please select a charity first.', 'error'); return; }
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('profiles')
      .update({ charity_id: selectedCharity, charity_contribution_percentage: contribution })
      .eq('id', user.id);

    setSaving(false);
    if (error) { showToast('Failed to save. Please try again.', 'error'); }
    else { showToast('Charity preference saved! 🎉'); }
  }

  if (loading) {
    return (
      <div className={styles.loadingWrap}>
        <div className={styles.spinner} />
        <p className="text-muted">Loading charities…</p>
      </div>
    );
  }

  const activeCharity = charities.find(c => c.id === selectedCharity);

  return (
    <div className={`container ${styles.page}`}>
      {/* Toast */}
      {toast && (
        <div className={`${styles.toast} ${toast.type === 'error' ? styles.toastError : styles.toastSuccess}`}>
          {toast.type === 'success' ? '✅' : '❌'} {toast.msg}
        </div>
      )}

      {/* Header */}
      <div className={styles.header}>
        <a href="/dashboard" className={styles.backBtn}>← Dashboard</a>
        <div>
          <h1 className={styles.title}>Support a <span className="text-gradient">Charity</span></h1>
          <p className="text-muted" style={{ marginTop: '0.5rem' }}>
            A portion of every subscription goes to a cause you love. Minimum 10%.
          </p>
        </div>
      </div>

      <div className={styles.layout}>
        {/* Charity Grid */}
        <section className={styles.grid}>
          {charities.length === 0 ? (
            <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center', gridColumn: '1/-1' }}>
              <p className="text-muted">No charities available yet. Check back soon!</p>
            </div>
          ) : (
            charities.map(charity => (
              <button
                key={charity.id}
                onClick={() => setSelectedCharity(charity.id)}
                className={`${styles.card} ${selectedCharity === charity.id ? styles.cardActive : ''}`}
              >
                <div className={styles.cardEmoji}>🤝</div>
                <h3 className={styles.cardName}>{charity.name}</h3>
                <p className={styles.cardDesc}>{charity.description || 'Making a difference in the world.'}</p>
                {selectedCharity === charity.id && (
                  <div className={styles.selectedBadge}>✓ Selected</div>
                )}
              </button>
            ))
          )}
        </section>

        {/* Sidebar: Settings */}
        <aside className={styles.sidebar}>
          <div className="glass-panel" style={{ padding: '2rem' }}>
            <h3 style={{ marginBottom: '1.5rem' }}>Your Contribution</h3>

            {activeCharity ? (
              <div className={styles.activeCharity}>
                <span className={styles.activeEmoji}>🤝</span>
                <div>
                  <p style={{ fontWeight: 600 }}>{activeCharity.name}</p>
                  <p className="text-muted" style={{ fontSize: '0.8rem' }}>Currently selected</p>
                </div>
              </div>
            ) : (
              <p className="text-muted" style={{ marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                Select a charity from the list.
              </p>
            )}

            <div className={styles.sliderGroup}>
              <label className={styles.sliderLabel}>
                <span>Contribution</span>
                <span className={styles.sliderValue}>{contribution}%</span>
              </label>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={contribution}
                onChange={e => setContribution(Number(e.target.value))}
                className={styles.slider}
              />
              <div className={styles.sliderTicks}>
                <span>10%</span>
                <span>55%</span>
                <span>100%</span>
              </div>
            </div>

            <div className={styles.breakdownBox}>
              <div className={styles.breakdownRow}>
                <span className="text-muted">Your charity share</span>
                <span style={{ color: 'var(--secondary)', fontWeight: 700 }}>{contribution}%</span>
              </div>
              <div className={styles.breakdownRow}>
                <span className="text-muted">Prize pool share</span>
                <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{100 - contribution}%</span>
              </div>
            </div>

            <button
              onClick={handleSave}
              disabled={saving || !selectedCharity}
              className={`btn btn-primary ${styles.saveBtn}`}
            >
              {saving ? 'Saving…' : 'Save Preferences'}
            </button>
          </div>

          {/* Info Card */}
          <div className="glass-panel" style={{ padding: '1.5rem', marginTop: '1.5rem' }}>
            <h4 style={{ marginBottom: '0.75rem', fontSize: '0.9rem' }}>💡 How it works</h4>
            <ul className={styles.infoList}>
              <li>Minimum 10% of your subscription goes to charity</li>
              <li>You choose which charity receives your donation</li>
              <li>Remaining % funds the monthly prize pool</li>
              <li>You can change your preference anytime</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
