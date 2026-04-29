'use client';

import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase/client';
import styles from '../admin.module.css';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const PRIZE = { 3: '£50', 4: '£200', 5: '🎰 JACKPOT' };

// Generate N unique random numbers in range [1, max]
function generateNumbers(count = 5, max = 45) {
  const set = new Set();
  while (set.size < count) set.add(Math.floor(Math.random() * max) + 1);
  return [...set].sort((a, b) => a - b);
}

// Count how many of a user's scores appear in the drawn numbers
function countMatches(userScores, drawnNumbers) {
  return userScores.filter(s => drawnNumbers.includes(s)).length;
}

export default function AdminDraws() {
  const [draws, setDraws]         = useState([]);
  const [winners, setWinners]     = useState([]);
  const [tab, setTab]             = useState('draws');
  const [loading, setLoading]     = useState(true);
  const [running, setRunning]     = useState(false);
  const [toast, setToast]         = useState(null);
  const [drawResult, setDrawResult] = useState(null); // latest draw result to show

  const loadDraws = useCallback(async () => {
    const { data } = await supabase
      .from('draws')
      .select('*')
      .order('year', { ascending: false })
      .order('month', { ascending: false });
    setDraws(data || []);
  }, []);

  const loadWinners = useCallback(async () => {
    const { data } = await supabase
      .from('winners')
      .select('*, profiles:user_id(email), draws:draw_id(month,year)')
      .order('created_at', { ascending: false });
    setWinners(data || []);
  }, []);

  useEffect(() => {
    async function init() {
      await Promise.all([loadDraws(), loadWinners()]);
      setLoading(false);
    }
    init();
  }, [loadDraws, loadWinners]);

  function showToast(msg, type = 'success') {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  }

  // ─── CORE: Run the Monthly Draw ────────────────────────────────────────────
  async function runDraw() {
    if (!confirm('Run the draw for this month? This cannot be undone.')) return;
    setRunning(true);

    const now   = new Date();
    const month = now.getMonth() + 1;
    const year  = now.getFullYear();

    // 1. Generate 5 random numbers 1–45
    const drawnNumbers = generateNumbers(5, 45);

    // 2. Check draw doesn't already exist for this month
    const { data: existing } = await supabase
      .from('draws')
      .select('id')
      .eq('month', month)
      .eq('year', year)
      .maybeSingle();

    if (existing) {
      showToast(`Draw for ${MONTHS[month - 1]} ${year} already exists.`, 'error');
      setRunning(false);
      return;
    }

    // 3. Create draw record
    const { data: draw, error: drawErr } = await supabase
      .from('draws')
      .insert([{ month, year, status: 'pending', total_pool: 0 }])
      .select()
      .single();

    if (drawErr) { showToast('Error creating draw: ' + drawErr.message, 'error'); setRunning(false); return; }

    // 4. Get all users' recent scores
    const { data: scores } = await supabase
      .from('scores')
      .select('user_id, score');

    // Group scores by user
    const byUser = {};
    (scores || []).forEach(s => {
      if (!byUser[s.user_id]) byUser[s.user_id] = [];
      byUser[s.user_id].push(s.score);
    });

    // 5. Match scores against drawn numbers
    const winnersToInsert = [];
    for (const [userId, userScores] of Object.entries(byUser)) {
      const matches = countMatches(userScores, drawnNumbers);
      if (matches >= 3) {
        const prize = matches === 5 ? 1000 : matches === 4 ? 200 : 50;
        winnersToInsert.push({
          draw_id: draw.id,
          user_id: userId,
          match_type: matches,
          prize_amount: prize,
          verification_status: 'pending',
        });
      }
    }

    // 6. Insert winners
    if (winnersToInsert.length > 0) {
      await supabase.from('winners').insert(winnersToInsert);
    }

    // 7. Update total pool
    const totalPrize = winnersToInsert.reduce((sum, w) => sum + w.prize_amount, 0);
    await supabase.from('draws').update({ total_pool: totalPrize }).eq('id', draw.id);

    setDrawResult({
      month: MONTHS[month - 1],
      year,
      drawnNumbers,
      winners: winnersToInsert,
      totalPrize,
    });

    showToast(`Draw complete! ${winnersToInsert.length} winner(s) found. 🎉`);
    await Promise.all([loadDraws(), loadWinners()]);
    setRunning(false);
  }

  async function updateWinnerStatus(id, status) {
    const { error } = await supabase.from('winners').update({ verification_status: status }).eq('id', id);
    if (error) { showToast('Update failed.', 'error'); return; }
    showToast('Status updated.');
    loadWinners();
  }

  async function completeDraw(drawId) {
    await supabase.from('draws').update({ status: 'completed' }).eq('id', drawId);
    loadDraws();
    showToast('Draw marked as completed.');
  }

  function statusBadge(s) {
    const map = { pending: styles.badgeYellow, completed: styles.badgeGreen, approved: styles.badgeGreen, rejected: styles.badgeRed, paid: styles.badgeBlue };
    return <span className={`${styles.badge} ${map[s] || styles.badgeGray}`}>{s}</span>;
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
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h1 className={styles.pageTitle}>Monthly Draw System</h1>
            <p className={styles.pageSub}>Generate random numbers, match user scores, reward winners</p>
          </div>
          <button
            className="btn btn-primary"
            onClick={runDraw}
            disabled={running}
            style={{ fontSize: '1rem', padding: '0.75rem 1.75rem', boxShadow: '0 0 20px rgba(79,70,229,0.4)' }}
          >
            {running ? '⏳ Running Draw…' : '🎲 Run Monthly Draw'}
          </button>
        </div>
      </div>

      {/* Draw Result Banner */}
      {drawResult && (
        <div className={styles.resultBanner}>
          <div className={styles.resultHeader}>
            <span>🎲 Draw Result — {drawResult.month} {drawResult.year}</span>
            <button onClick={() => setDrawResult(null)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1.2rem' }}>×</button>
          </div>
          <div className={styles.drawnNumbers}>
            {drawResult.drawnNumbers.map(n => (
              <span key={n} className={styles.ball}>{n}</span>
            ))}
          </div>
          {drawResult.winners.length === 0 ? (
            <p className={styles.muted} style={{ marginTop: '1rem' }}>No winners this round. Prize rolls over to next month.</p>
          ) : (
            <div style={{ marginTop: '1rem' }}>
              <p style={{ fontWeight: 600, marginBottom: '0.5rem' }}>{drawResult.winners.length} winner(s) found:</p>
              {drawResult.winners.map((w, i) => (
                <div key={i} className={styles.winnerRow}>
                  <span className={`${styles.badge} ${w.match_type === 5 ? styles.badgeYellow : styles.badgeBlue}`}>
                    {w.match_type}-Match
                  </span>
                  <span style={{ fontWeight: 700, color: '#10b981' }}>£{w.prize_amount}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tabs */}
      <div className={styles.tabs}>
        {[
          { key: 'draws',   label: `Draws (${draws.length})` },
          { key: 'winners', label: `Winners (${winners.length})` },
        ].map(t => (
          <button key={t.key} className={`${styles.tab} ${tab === t.key ? styles.tabActive : ''}`} onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Draws Table */}
      {tab === 'draws' && (
        <div className={styles.card}>
          {draws.length === 0 ? (
            <div className={styles.empty}>
              <span style={{ fontSize: '2.5rem' }}>🏆</span>
              <p>No draws yet. Click "Run Monthly Draw" to start.</p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Status</th>
                  <th>Total Pool</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {draws.map(d => (
                  <tr key={d.id}>
                    <td style={{ fontWeight: 700 }}>{MONTHS[d.month - 1]} {d.year}</td>
                    <td>{statusBadge(d.status)}</td>
                    <td style={{ color: '#10b981', fontWeight: 700 }}>£{Number(d.total_pool || 0).toFixed(2)}</td>
                    <td className={styles.muted}>{new Date(d.created_at).toLocaleDateString()}</td>
                    <td>
                      {d.status === 'pending' && (
                        <button className={styles.actionBtn} onClick={() => completeDraw(d.id)}>
                          Mark Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Winners Table */}
      {tab === 'winners' && (
        <div className={styles.card}>
          {winners.length === 0 ? (
            <div className={styles.empty}>
              <span style={{ fontSize: '2.5rem' }}>🏅</span>
              <p>No winners recorded yet.</p>
            </div>
          ) : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Draw</th>
                  <th>User</th>
                  <th>Match</th>
                  <th>Prize</th>
                  <th>Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {winners.map(w => (
                  <tr key={w.id}>
                    <td style={{ fontWeight: 600 }}>
                      {w.draws ? `${MONTHS[w.draws.month - 1]} ${w.draws.year}` : '—'}
                    </td>
                    <td className={styles.muted} style={{ fontSize: '0.8rem' }}>
                      {w.profiles?.email || w.user_id}
                    </td>
                    <td>
                      <span className={`${styles.badge} ${w.match_type === 5 ? styles.badgeYellow : styles.badgeBlue}`}>
                        {w.match_type === 5 ? '🎰 Jackpot' : w.match_type === 4 ? '4-Match' : '3-Match'}
                      </span>
                    </td>
                    <td style={{ color: '#10b981', fontWeight: 700 }}>£{Number(w.prize_amount).toFixed(2)}</td>
                    <td>{statusBadge(w.verification_status)}</td>
                    <td>
                      <select
                        value={w.verification_status}
                        onChange={e => updateWinnerStatus(w.id, e.target.value)}
                        className={styles.select}
                      >
                        {['pending','approved','rejected','paid'].map(s => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
