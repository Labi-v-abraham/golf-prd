'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import styles from './scores.module.css';

// Stableford scoring guide rows
const GUIDE = [
  { result: 'Albatross (3 under)', points: 5, emoji: '🦅' },
  { result: 'Eagle (2 under)',     points: 4, emoji: '🦅' },
  { result: 'Birdie (1 under)',    points: 3, emoji: '🐦' },
  { result: 'Par',                 points: 2, emoji: '✅' },
  { result: 'Bogey (1 over)',      points: 1, emoji: '🟡' },
  { result: 'Double Bogey+',       points: 0, emoji: '❌' },
];

function getLabel(pts) {
  if (pts >= 40) return { label: 'Exceptional', color: '#a78bfa' };
  if (pts >= 32) return { label: 'Great Round', color: 'var(--secondary)' };
  if (pts >= 24) return { label: 'Solid Play',  color: 'var(--primary)' };
  if (pts >= 16) return { label: 'Average',     color: '#eab308' };
  return              { label: 'Tough Day',    color: 'var(--text-muted)' };
}

export default function NewScorePage() {
  const [score, setScore]       = useState('');
  const [date, setDate]         = useState(() => new Date().toISOString().split('T')[0]);
  const [scores, setScores]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast]       = useState(null);
  const [userId, setUserId]     = useState(null);

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { window.location.href = '/login'; return; }
      setUserId(user.id);

      const { data } = await supabase
        .from('scores')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });

      setScores(data || []);
      setLoading(false);
    }
    load();
  }, []);

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const val = parseInt(score, 10);
    if (!val || val < 1 || val > 45) {
      showToast('Score must be between 1 and 45 (Stableford points).', 'error');
      return;
    }
    if (!date) {
      showToast('Please select a date.', 'error');
      return;
    }

    setSubmitting(true);

    const { error } = await supabase
      .from('scores')
      .insert([{ user_id: userId, score: val, date }]);

    setSubmitting(false);

    if (error) {
      if (error.code === '23505') {
        showToast('You already have a score for this date.', 'error');
      } else {
        showToast('Failed to save score. Please try again.', 'error');
      }
      return;
    }

    showToast(`Score of ${val} pts saved for ${new Date(date + 'T00:00:00').toLocaleDateString()}! 🏌️`);
    setScore('');

    // Refresh list
    const { data: updated } = await supabase
      .from('scores')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false });
    setScores(updated || []);
  }

  async function handleDelete(id) {
    const { error } = await supabase.from('scores').delete().eq('id', id);
    if (!error) {
      setScores(prev => prev.filter(s => s.id !== id));
      showToast('Score removed.');
    }
  }

  const best = scores.length ? Math.max(...scores.map(s => s.score)) : null;
  const avg  = scores.length ? Math.round(scores.reduce((a, s) => a + s.score, 0) / scores.length) : null;

  if (loading) {
    return (
      <div className={styles.loadingWrap}>
        <div className={styles.spinner} />
        <p className="text-muted">Loading your scores…</p>
      </div>
    );
  }

  const scoreNum = parseInt(score, 10);
  const previewValid = scoreNum >= 1 && scoreNum <= 45;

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
        <h1 className={styles.title}>Log Your <span className="text-gradient">Score</span></h1>
        <p className="text-muted" style={{ marginTop: '0.5rem' }}>
          Track your Stableford points. We keep your 5 most recent rounds.
        </p>
      </div>

      <div className={styles.layout}>
        {/* Left Column */}
        <div className={styles.left}>

          {/* Stat cards */}
          {scores.length > 0 && (
            <div className={styles.stats}>
              <div className={`glass-panel ${styles.statCard}`}>
                <div className={styles.statEmoji}>🏆</div>
                <div className={styles.statVal}>{best}</div>
                <div className={styles.statLabel}>Best Score</div>
              </div>
              <div className={`glass-panel ${styles.statCard}`}>
                <div className={styles.statEmoji}>📊</div>
                <div className={styles.statVal}>{avg}</div>
                <div className={styles.statLabel}>Average</div>
              </div>
              <div className={`glass-panel ${styles.statCard}`}>
                <div className={styles.statEmoji}>🗓️</div>
                <div className={styles.statVal}>{scores.length}</div>
                <div className={styles.statLabel}>Rounds Logged</div>
              </div>
            </div>
          )}

          {/* Entry form */}
          <div className={`glass-panel ${styles.formCard}`}>
            <h3 style={{ marginBottom: '1.75rem' }}>New Round Entry</h3>
            <form onSubmit={handleSubmit} className={styles.form}>
              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor="score-input">Stableford Points</label>
                <div className={styles.scoreInputWrap}>
                  <input
                    id="score-input"
                    type="number"
                    min="1"
                    max="45"
                    value={score}
                    onChange={e => setScore(e.target.value)}
                    placeholder="e.g. 36"
                    className={styles.scoreInput}
                    required
                  />
                  <span className={styles.scoreUnit}>pts</span>
                </div>
                <p className={styles.hint}>Valid range: 1–45 points per round</p>
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.label} htmlFor="date-input">Round Date</label>
                <input
                  id="date-input"
                  type="date"
                  value={date}
                  max={new Date().toISOString().split('T')[0]}
                  onChange={e => setDate(e.target.value)}
                  className={styles.dateInput}
                  required
                />
              </div>

              {/* Live performance preview */}
              {previewValid && (
                <div className={styles.preview}>
                  <span style={{ color: getLabel(scoreNum).color, fontWeight: 700 }}>
                    {getLabel(scoreNum).label}
                  </span>
                  <span className="text-muted"> · {score} Stableford pts</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className={`btn btn-primary ${styles.submitBtn}`}
              >
                {submitting ? 'Saving…' : '🏌️ Log This Round'}
              </button>
            </form>
          </div>

          {/* Score History */}
          <div className={`glass-panel ${styles.historyCard}`}>
            <h3 style={{ marginBottom: '1.25rem' }}>Recent Rounds</h3>
            {scores.length === 0 ? (
              <p className="text-muted" style={{ textAlign: 'center', padding: '2rem 0' }}>
                No rounds logged yet. Submit your first score above!
              </p>
            ) : (
              <ul className={styles.scoreList}>
                {scores.map((s, i) => {
                  const { label, color } = getLabel(s.score);
                  return (
                    <li key={s.id} className={styles.scoreItem}>
                      <div className={styles.scoreItemLeft}>
                        <span className={styles.scoreRank}>#{i + 1}</span>
                        <div>
                          <div style={{ fontWeight: 600 }}>
                            {new Date(s.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </div>
                          <div style={{ fontSize: '0.75rem', color }}>{label}</div>
                        </div>
                      </div>
                      <div className={styles.scoreItemRight}>
                        <span className={styles.scorePoints} style={{ color }}>
                          {s.score} pts
                        </span>
                        <button
                          onClick={() => handleDelete(s.id)}
                          className={styles.deleteBtn}
                          title="Remove score"
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-muted" style={{ fontSize: '0.7rem', marginTop: '1rem' }}>
              * Only the 5 most recent rounds are retained automatically.
            </p>
          </div>
        </div>

        {/* Right Column: Stableford guide */}
        <aside className={styles.right}>
          <div className={`glass-panel ${styles.guideCard}`}>
            <h3 style={{ marginBottom: '0.5rem' }}>Stableford Guide</h3>
            <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '1.5rem' }}>
              Points per hole based on net score vs. par:
            </p>
            <ul className={styles.guideList}>
              {GUIDE.map(row => (
                <li key={row.result} className={styles.guideRow}>
                  <span className={styles.guideEmoji}>{row.emoji}</span>
                  <span className={styles.guideResult}>{row.result}</span>
                  <span className={styles.guidePts}>{row.points} pt{row.points !== 1 ? 's' : ''}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className={`glass-panel ${styles.tipsCard}`}>
            <h4 style={{ marginBottom: '0.75rem' }}>💡 Tips</h4>
            <ul className={styles.tipsList}>
              <li>Add up your points across all 18 holes for your total Stableford score.</li>
              <li>A score of 36 equates to playing to your exact handicap.</li>
              <li>Your highest score from recent rounds counts towards the monthly draw.</li>
              <li>Only one score per calendar day is allowed.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
