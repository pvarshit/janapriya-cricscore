import { calcCRR, calcEco, fmtOvers } from '../hooks/useMatch.js';
import ScorecardView from './ScorecardView.jsx';
import { useState } from 'react';

/* ── Ball indicator ──────────────────────────────────────────── */
function BallDot({ ball, idx }) {
  if (!ball) return <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(255,255,255,0.06)', border: '1.5px dashed rgba(255,255,255,0.12)', flexShrink: 0 }} />;
  let bg, label, textColor = '#fff';
  if (ball.isWicket) { bg = 'linear-gradient(135deg,#ff1744,#b71c1c)'; label = '🔴'; }
  else if (ball.isWide) { bg = 'linear-gradient(135deg,#ff8f00,#ffd600)'; label = 'Wd'; textColor = '#000'; }
  else if (ball.isNoBall) { bg = 'linear-gradient(135deg,#ff6f00,#ff3d00)'; label = 'NB'; }
  else if (ball.runs === 6) { bg = 'linear-gradient(135deg,#7c4dff,#c084fc)'; label = '6'; }
  else if (ball.runs === 4) { bg = 'linear-gradient(135deg,#0288d1,#00bcd4)'; label = '4'; }
  else if (ball.runs === 0) { bg = 'rgba(255,255,255,0.1)'; label = '•'; }
  else { bg = 'rgba(0,230,118,0.2)'; label = ball.runs; textColor = '#00e676'; }

  return (
    <div style={{
      width: 34, height: 34, borderRadius: '50%', background: bg,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 12, fontFamily: 'var(--font-heading)', fontWeight: 700, color: textColor,
      flexShrink: 0, boxShadow: ball.runs === 6 ? '0 0 10px rgba(124,77,255,0.5)' : ball.runs === 4 ? '0 0 10px rgba(0,188,212,0.4)' : 'none',
      animation: 'ballPop 0.3s ease',
    }}>{label}</div>
  );
}

/* ── Run button ──────────────────────────────────────────────── */
function RunBtn({ label, runs, color, onClick, fullWidth }) {
  const colors = {
    green: { bg: 'rgba(0,230,118,0.12)', border: 'rgba(0,230,118,0.3)', text: '#00e676', glow: '0 0 12px rgba(0,230,118,0.3)' },
    blue: { bg: 'rgba(0,188,212,0.15)', border: 'rgba(0,188,212,0.4)', text: '#00bcd4', glow: '0 0 12px rgba(0,188,212,0.4)' },
    purple: { bg: 'rgba(124,77,255,0.2)', border: 'rgba(124,77,255,0.5)', text: '#c084fc', glow: '0 0 14px rgba(124,77,255,0.5)' },
    gold: { bg: 'rgba(245,197,24,0.12)', border: 'rgba(245,197,24,0.3)', text: '#f5c518', glow: 'none' },
    orange: { bg: 'rgba(255,111,0,0.12)', border: 'rgba(255,111,0,0.3)', text: '#ff6f00', glow: 'none' },
    red: { bg: 'rgba(255,23,68,0.15)', border: 'rgba(255,23,68,0.4)', text: '#ff1744', glow: '0 0 12px rgba(255,23,68,0.3)' },
    grey: { bg: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.12)', text: 'var(--text-secondary)', glow: 'none' },
  };
  const c = colors[color] || colors.grey;
  return (
    <button id={`run-btn-${label}`} onClick={onClick} style={{
      padding: '16px 8px', borderRadius: 14, border: `1.5px solid ${c.border}`,
      background: c.bg, color: c.text, cursor: 'pointer', transition: 'all 0.15s',
      fontFamily: 'var(--font-display)', fontSize: fullWidth ? 16 : 22, fontWeight: 900,
      boxShadow: c.glow, width: fullWidth ? '100%' : undefined,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2,
      minWidth: 0,
    }}>
      <span>{label}</span>
      {runs !== undefined && <span style={{ fontSize: 10, fontFamily: 'var(--font-heading)', opacity: 0.7, fontWeight: 600 }}>RUNS</span>}
    </button>
  );
}

/* ── Main component ──────────────────────────────────────────── */
export default function LiveScoring({ match, teams, settings, onAddBall, onEndOverManually, onStartSecondInnings, onReset, onUndo, onForceEnd, canUndo }) {
  const [showScorecard, setShowScorecard] = useState(false);
  const [celebration, setCelebration] = useState(null);
  const [warnBowler, setWarnBowler] = useState(false);
  const [warnBatter, setWarnBatter] = useState(false);

  const inn = match.innings[match.inningsIndex];
  if (!inn) return null;

  const handleAddBall = (ballData) => {
    let finalIsNoBall = ballData.isNoBall;
    let finalIsWicket = ballData.isWicket;
    let finalRuns = ballData.runs;

    const bWarns = inn.bowlerStats?.[inn.currentOver?.bowlerId]?.warnings || 0;
    const stWarns = inn.batterStats?.[inn.strikerId]?.warnings || 0;

    if (warnBowler && bWarns >= 1) finalIsNoBall = true;
    if (warnBatter && stWarns >= 1) {
      finalIsWicket = true;
      finalRuns = 0;
    }

    const payload = {
      ...ballData,
      runs: finalRuns,
      isNoBall: finalIsNoBall,
      isWicket: finalIsWicket,
      warnBowler,
      warnBatter
    };

    let eventType = null;
    let eventText = '';
    let eventSubtext = '';

    const strikerStats = inn.batterStats?.[inn.strikerId] || { runs: 0 };
    const newBatterScore = strikerStats.runs + payload.runs;
    
    if (payload.isWicket) {
      const overBalls = inn.currentOver?.balls || [];
      let consecutiveWickets = 0;
      for (let i = overBalls.length - 1; i >= 0; i--) {
        if (overBalls[i].isWicket) consecutiveWickets++;
        else break;
      }
      if (consecutiveWickets === 2) {
        eventType = 'hattrick';
        eventText = 'HAT-TRICK! 🎩🔥';
        eventSubtext = 'Unbelievable bowling!';
      } else {
        eventType = 'wicket';
        eventText = 'OUT! 🔴';
        eventSubtext = 'Wicket falls!';
      }
    } else if (payload.runs === 6) {
      eventType = 'six';
      eventText = 'SIX! 🚀';
      eventSubtext = 'Out of the park!';
    } else if (payload.runs === 4) {
      eventType = 'four';
      eventText = 'FOUR! ✨';
      eventSubtext = 'Beautiful shot!';
    }

    if (!payload.isWicket && !payload.isWide && !payload.isNoBall) {
      if (strikerStats.runs < 50 && newBatterScore >= 50 && newBatterScore < 100) {
        eventType = 'fifty';
        eventText = '50! 🏏👏';
        eventSubtext = 'Half Century!';
      } else if (strikerStats.runs < 100 && newBatterScore >= 100) {
        eventType = 'century';
        eventText = '100! 💯🔥';
        eventSubtext = 'Magnificent Century!';
      }
    }

    if (eventType) {
      setCelebration({ type: eventType, text: eventText, subtext: eventSubtext, id: Date.now() });
      setTimeout(() => setCelebration(null), 2500);
    }

    onAddBall(payload);
    setWarnBowler(false);
    setWarnBatter(false);
  };

  const battingTeam = teams[inn.battingTeamKey];
  const bowlingTeam = teams[inn.bowlingTeamKey];
  const over = inn.currentOver;

  // ── Batter stats
  const strikerId = inn.strikerId;
  const nonStrikerId = inn.nonStrikerId;
  const striker = battingTeam?.players?.find(p => p.id === strikerId);
  const nonStriker = battingTeam?.players?.find(p => p.id === nonStrikerId);
  const strikerStats = inn.batterStats?.[strikerId] || { runs: 0, balls: 0, fours: 0, sixes: 0 };
  const nonStrikerStats = inn.batterStats?.[nonStrikerId] || { runs: 0, balls: 0, fours: 0, sixes: 0 };
  const bpo = over?.type === 'baby' ? 3 : 6;
  const oversCompleted = inn.completedOvers.length;
  const crr = calcCRR(inn.runs, inn.legalBalls);

  // Current bowler
  const currentBowler = over ? bowlingTeam?.players?.find(p => p.id === over.bowlerId) : null;
  const bowlerStat = over ? (inn.bowlerStats[over.bowlerId] || {}) : {};

  // Build ball slot array for current over (expands dynamically for extras)
  const slotCount = over ? bpo + (over.balls.length - over.legalBalls) : 0;
  const slots = over ? Array.from({ length: Math.max(bpo, slotCount) }, (_, i) => over.balls[i] ?? null) : [];

  // Innings over / done states
  const isInningsBreak = match.status === 'innings_break';
  const isSuperOverBreak = match.status === 'super_over_break';
  const isDone = match.status === 'done';
  const currentInnBaseIndex = match.inningsIndex >= 2 ? 2 : 0;
  const firstInn = match.innings[currentInnBaseIndex];
  const target = match.inningsIndex % 2 === 1 && firstInn ? firstInn.runs + 1 : null;
  const maxOvers = inn.isSuperOver ? 1 : settings.overs;
  const remainingBalls = (maxOvers * 6) - inn.legalBalls;
  const runsNeeded = target ? Math.max(0, target - inn.runs) : 0;

  if (isDone) {
    const lastInnIndex = match.innings.length - 1;
    const inn1 = match.innings[lastInnIndex - 1];
    const inn2 = match.innings[lastInnIndex];
    
    let winner = null;
    let marginText = '';

    if (inn2.runs > inn1.runs) {
      winner = inn2.battingTeamKey;
      marginText = `by ${Math.abs(inn1.runs - inn2.runs)} runs`;
    } else if (inn1.runs > inn2.runs) {
      winner = inn1.battingTeamKey;
      marginText = `by ${Math.abs(inn1.runs - inn2.runs)} runs`;
    } else {
      // Tie breaker: boundaries
      let aBound = 0, bBound = 0;
      match.innings.forEach(i => {
        let b = 0;
        Object.values(i.batterStats).forEach(bs => { b += (bs.fours || 0) + (bs.sixes || 0); });
        if (i.battingTeamKey === 'team-a') aBound += b;
        else bBound += b;
      });
      if (aBound > bBound) {
        winner = 'team-a'; marginText = `on boundary count (${aBound}-${bBound})`;
      } else if (bBound > aBound) {
        winner = 'team-b'; marginText = `on boundary count (${bBound}-${aBound})`;
      } else {
        marginText = 'Perfect Tie!';
      }
    }

    const winnerName = winner ? teams[winner]?.name : 'MATCH DRAWN';

    return (
      <div style={{ textAlign: 'center', padding: '40px 20px' }}>
        <div style={{ fontSize: 60, marginBottom: 16 }}>🏆</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 900, background: 'linear-gradient(135deg,#f5c518,#ff8f00)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', marginBottom: 8 }}>{winner ? `${winnerName} WINS!` : winnerName}</div>
        <div style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-heading)', fontSize: 15, marginBottom: 32 }}>{marginText}</div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 28, maxWidth: 400, margin: '0 auto 28px' }}>
          {[inn1, inn2].filter(Boolean).map((inn, i) => (
            <div key={i} className="team-card" style={{ padding: 16, textAlign: 'center' }}>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>{teams[inn.battingTeamKey]?.name}</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 900, color: '#f5c518' }}>{inn.runs}/{inn.wickets}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)' }}>{fmtOvers(inn.legalBalls, 6)} ov</div>
            </div>
          ))}
        </div>
        
        <div style={{ textAlign: 'left', marginTop: 24, marginBottom: 24 }}>
          {match.innings.map((inn, idx) => (
            <div key={idx}>
               {inn.isSuperOver && <div style={{ fontFamily: 'var(--font-heading)', fontSize: 18, color: 'var(--accent-gold)', marginTop: 20, marginBottom: 10 }}>SUPER OVER {Math.floor(idx/2)}</div>}
               <ScorecardView innings={inn} teams={teams} />
            </div>
          ))}
        </div>

        <button onClick={onReset} className="cta-btn" style={{ maxWidth: 320, margin: '0 auto' }}>🔄 NEW MATCH</button>
      </div>
    );
  }

  if (isSuperOverBreak) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 20px' }}>
        <div style={{ fontSize: 60, marginBottom: 16 }}>⚔️</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 32, fontWeight: 900, color: 'var(--accent-gold)', marginBottom: 8 }}>MATCH TIED!</div>
        <div style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-heading)', fontSize: 16, marginBottom: 32 }}>Get ready for the SUPER OVER</div>
        <button onClick={onStartSecondInnings} className="cta-btn" style={{ background: 'linear-gradient(135deg, #f5c518, #ff8f00)', color: '#000', boxShadow: '0 4px 20px rgba(245,197,24,0.4)', maxWidth: 300, margin: '0 auto' }}>
          START SUPER OVER ⚡
        </button>
      </div>
    );
  }

  if (isInningsBreak) {
    return (
      <div style={{ textAlign: 'center', padding: '32px 20px' }}>
        <div style={{ fontSize: 48, marginBottom: 12 }}>⚡</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 900, color: 'var(--accent-gold)', marginBottom: 8 }}>INNINGS BREAK</div>
        <div style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-heading)', fontSize: 14, marginBottom: 24 }}>
          {teams['team-a'].name}: {firstInn?.runs}/{firstInn?.wickets} ({fmtOvers(firstInn?.legalBalls ?? 0)} ov)
        </div>
        <div style={{ background: 'rgba(245,197,24,0.1)', border: '1px solid rgba(245,197,24,0.3)', borderRadius: 14, padding: '16px 24px', marginBottom: 24, display: 'inline-block' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: 13, color: 'var(--text-muted)', marginBottom: 4 }}>TARGET</div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 40, fontWeight: 900, color: 'var(--accent-gold)' }}>{target}</div>
        </div>

        <div style={{ textAlign: 'left', marginBottom: 24 }}>
          {firstInn && <ScorecardView innings={firstInn} teams={teams} />}
        </div>

        <button id="start-2nd-innings-btn" onClick={onStartSecondInnings} className="cta-btn" style={{ maxWidth: 340, margin: '0 auto' }}>
          🏏 START {match.inningsIndex >= 2 ? 'SUPER OVER CHASE' : '2ND INNINGS'} — {teams[firstInn?.bowlingTeamKey]?.name}
        </button>
      </div>
    );
  }

  const canCaptainDismiss = settings.captainDismiss && over && over.legalBalls >= settings.captainDismissAfter;

  return (
    <div id="live-scoring-screen" style={{ maxWidth: 600, margin: '0 auto' }}>

      {/* ── SCOREBOARD ─────────────────────────────────────── */}
      <div style={{ background: 'linear-gradient(135deg, rgba(245,197,24,0.08), rgba(0,188,212,0.06))', border: '1px solid rgba(245,197,24,0.2)', borderRadius: 20, padding: '20px', marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
          <div>
            <div style={{ fontSize: 11, fontFamily: 'var(--font-heading)', color: 'var(--text-muted)', letterSpacing: 1.5, marginBottom: 4 }}>
              {battingTeam?.name} — BATTING
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 42, fontWeight: 900, lineHeight: 1, background: 'linear-gradient(135deg,#fff,#f5c518)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
              {inn.runs}<span style={{ fontSize: 24, opacity: 0.7 }}>/{inn.wickets}</span>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 11, fontFamily: 'var(--font-heading)', color: 'var(--text-muted)', marginBottom: 4 }}>OVERS</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 22, fontWeight: 700, color: 'var(--accent-teal)' }}>
              {over ? `${oversCompleted}.${over.legalBalls}` : `${oversCompleted}.0`}
              <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>/{settings.overs}</span>
            </div>
          </div>
        </div>

        {/* CRR + Over runs row */}
        <div style={{ display: 'flex', gap: 10 }}>
          <div style={{ flex: 1, background: 'rgba(0,0,0,0.2)', borderRadius: 10, padding: '8px 12px', textAlign: 'center' }}>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)', letterSpacing: 1 }}>CRR</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 900, color: crr > 8 ? '#00e676' : crr > 5 ? '#f5c518' : '#ff6f00' }}>{crr.toFixed(2)}</div>
          </div>
          {over && (
            <div style={{ flex: 1, background: 'rgba(0,0,0,0.2)', borderRadius: 10, padding: '8px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)', letterSpacing: 1 }}>THIS OVER</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 900, color: 'var(--accent-teal)' }}>{over.runs}</div>
            </div>
          )}
          {match.inningsIndex % 2 === 1 && target && (
            <div style={{ flex: 1, background: 'rgba(0,0,0,0.2)', borderRadius: 10, padding: '8px 12px', textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)', letterSpacing: 1 }}>RRR</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 900, color: 'var(--accent-red)' }}>{remainingBalls > 0 ? ((runsNeeded / remainingBalls) * 6).toFixed(2) : '0.00'}</div>
            </div>
          )}
        </div>

        {/* Target & Required Banner */}
        {match.inningsIndex % 2 === 1 && target && (
          <div style={{ marginTop: 14, padding: '10px 14px', background: 'rgba(255,23,68,0.1)', border: '1px solid rgba(255,23,68,0.3)', borderRadius: 10, textAlign: 'center', animation: 'slideIn 0.3s ease' }}>
            <span style={{ fontFamily: 'var(--font-heading)', fontSize: 14, color: 'var(--text-primary)', fontWeight: 700, letterSpacing: 0.5 }}>
              Target: {target} <span style={{ opacity: 0.5, margin: '0 8px' }}>|</span> Need <span style={{ color: 'var(--accent-gold)', fontSize: 16 }}>{runsNeeded}</span> runs off <span style={{ color: 'var(--accent-gold)', fontSize: 16 }}>{remainingBalls}</span> balls
            </span>
          </div>
        )}
      </div>

      {/* ── BATTERS ───────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
        <div style={{ flex: 1, background: striker ? 'rgba(0,188,212,0.1)' : 'rgba(255,255,255,0.03)', border: striker ? '1px solid rgba(0,188,212,0.3)' : '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '12px', transition: 'all 0.3s' }}>
          <div style={{ fontSize: 10, fontFamily: 'var(--font-heading)', color: striker ? 'var(--accent-teal)' : 'var(--text-muted)', letterSpacing: 1, marginBottom: 4 }}>🏏 STRIKER</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: 15, fontWeight: 700, color: striker ? '#fff' : 'var(--text-muted)', marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {striker?.name || 'Batsman'} {striker?.isCaptain && <span style={{ color: 'var(--accent-gold)' }}>©</span>}
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 900, color: striker ? 'var(--accent-teal)' : 'var(--text-muted)' }}>
            {strikerStats.runs}<span style={{ fontSize: 12, opacity: 0.7, fontWeight: 700 }}> ({strikerStats.balls})</span>
          </div>
        </div>

        <div style={{ flex: 1, background: nonStriker ? 'rgba(245,197,24,0.08)' : 'rgba(255,255,255,0.03)', border: nonStriker ? '1px solid rgba(245,197,24,0.2)' : '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '12px', transition: 'all 0.3s' }}>
          <div style={{ fontSize: 10, fontFamily: 'var(--font-heading)', color: nonStriker ? 'var(--accent-gold)' : 'var(--text-muted)', letterSpacing: 1, marginBottom: 4 }}>🏃 NON-STRIKER</div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: 15, fontWeight: 700, color: nonStriker ? '#fff' : 'var(--text-muted)', marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {nonStriker?.name || 'Batsman'} {nonStriker?.isCaptain && <span style={{ color: 'var(--accent-gold)' }}>©</span>}
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: 18, fontWeight: 900, color: nonStriker ? 'var(--accent-gold)' : 'var(--text-muted)' }}>
            {nonStrikerStats.runs}<span style={{ fontSize: 12, opacity: 0.7, fontWeight: 700 }}> ({nonStrikerStats.balls})</span>
          </div>
        </div>
      </div>

      {/* ── CURRENT OVER BALLS ─────────────────────────────── */}
      {over && (
        <div className="team-card" style={{ padding: '14px 16px', marginBottom: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontFamily: 'var(--font-heading)', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)' }}>
              OVER {over.number} — {over.type === 'baby' ? '👶 Baby' : '🏏 Regular'} ({bpo} balls)
            </span>
            {over.noBallCount > 0 && (
              <span style={{ fontSize: 11, color: 'var(--accent-orange)', fontFamily: 'var(--font-heading)', fontWeight: 700, background: 'rgba(255,111,0,0.12)', padding: '3px 8px', borderRadius: 8, border: '1px solid rgba(255,111,0,0.25)' }}>
                {over.noBallCount}/3 NB {settings.autoDismissNoBalls ? '⚠️' : ''}
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {slots.map((ball, i) => <BallDot key={i} ball={ball} idx={i} />)}
          </div>
        </div>
      )}

      {/* ── BOWLER STATS ───────────────────────────────────── */}
      {currentBowler && (
        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '12px 16px', marginBottom: 14, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(0,188,212,0.15)', border: '1px solid rgba(0,188,212,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>🎳</div>
            <div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: 14, fontWeight: 700 }}>{currentBowler.name || 'Bowler'}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)' }}>
                {fmtOvers(bowlerStat.balls ?? 0, 6)} overs
              </div>
            </div>
          </div>
          <div style={{ textAlign: 'right', display: 'flex', gap: 12 }}>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)' }}>R-W</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: '#fff' }}>{bowlerStat.runs ?? 0}-{bowlerStat.wickets ?? 0}</div>
            </div>
            {bowlerStat.noBalls > 0 && (
              <div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)' }}>NB</div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--accent-orange)' }}>{bowlerStat.noBalls}</div>
              </div>
            )}
            <div>
              <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)' }}>ECO</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 16, fontWeight: 700, color: 'var(--accent-teal)' }}>
                {calcEco(bowlerStat.runs ?? 0, bowlerStat.balls ?? 0).toFixed(1)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TOGGLE SCORECARD ───────────────────────────────── */}
      <div style={{ marginBottom: 14 }}>
        <button onClick={() => setShowScorecard(!showScorecard)} style={{
          width: '100%', padding: '10px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
          color: 'var(--text-secondary)', fontFamily: 'var(--font-heading)', fontSize: 12, fontWeight: 700, borderRadius: 10,
          cursor: 'pointer', transition: 'all 0.2s', letterSpacing: 1
        }}>
          {showScorecard ? 'HIDE SCORECARD ▴' : 'SHOW FULL SCORECARD ▾'}
        </button>
      </div>

      {showScorecard && (
        <ScorecardView innings={inn} teams={teams} />
      )}

      {/* ── QUICK RUN BUTTONS ──────────────────────────────── */}
      {over && (
        <div className="team-card" style={{ padding: '16px' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: 12, color: 'var(--text-muted)', letterSpacing: 1.5, marginBottom: 12 }}>QUICK RUNS</div>

          {/* Main run buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8, marginBottom: 10 }}>
            <RunBtn label="0" onClick={() => handleAddBall({ runs: 0, isWide: false, isNoBall: false, isWicket: false })} color="grey" />
            <RunBtn label="1" onClick={() => handleAddBall({ runs: 1, isWide: false, isNoBall: false, isWicket: false })} color="green" />
            <RunBtn label="2" onClick={() => handleAddBall({ runs: 2, isWide: false, isNoBall: false, isWicket: false })} color="green" />
            <RunBtn label="3" onClick={() => handleAddBall({ runs: 3, isWide: false, isNoBall: false, isWicket: false })} color="green" />
            <RunBtn label="4" onClick={() => handleAddBall({ runs: 4, isWide: false, isNoBall: false, isWicket: false })} color="blue" />
            <RunBtn label="6" onClick={() => handleAddBall({ runs: 6, isWide: false, isNoBall: false, isWicket: false })} color="purple" />
          </div>

          {/* Extras + wicket row */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginBottom: 10 }}>
            <RunBtn label="WIDE" onClick={() => handleAddBall({ runs: 0, isWide: true, isNoBall: false, isWicket: false })} color="gold" fullWidth />
            <RunBtn label="NO-BALL" onClick={() => handleAddBall({ runs: 0, isWide: false, isNoBall: true, isWicket: false })} color="orange" fullWidth />
            <RunBtn label="WICKET" onClick={() => handleAddBall({ runs: 0, isWide: false, isNoBall: false, isWicket: true })} color="red" fullWidth />
          </div>

          {/* Warnings toggles */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: canCaptainDismiss ? 10 : 0 }}>
            <button onClick={() => setWarnBowler(!warnBowler)} style={{ padding: '8px', background: warnBowler ? 'rgba(255,111,0,0.2)' : 'rgba(255,255,255,0.05)', border: warnBowler ? '1px solid var(--accent-orange)' : '1px solid rgba(255,255,255,0.1)', color: warnBowler ? 'var(--accent-orange)' : 'var(--text-muted)', borderRadius: 8, cursor: 'pointer', fontFamily: 'var(--font-heading)', fontSize: 11, fontWeight: 700, transition: 'all 0.2s' }}>
              ⚠️ WARN BOWLER
            </button>
            <button onClick={() => setWarnBatter(!warnBatter)} style={{ padding: '8px', background: warnBatter ? 'rgba(255,23,68,0.2)' : 'rgba(255,255,255,0.05)', border: warnBatter ? '1px solid var(--accent-red)' : '1px solid rgba(255,255,255,0.1)', color: warnBatter ? 'var(--accent-red)' : 'var(--text-muted)', borderRadius: 8, cursor: 'pointer', fontFamily: 'var(--font-heading)', fontSize: 11, fontWeight: 700, transition: 'all 0.2s' }}>
              ⚠️ WARN BATTER
            </button>
          </div>

          {/* Captain dismiss */}
          {canCaptainDismiss && (
            <button id="captain-dismiss-btn" onClick={onEndOverManually} style={{
              width: '100%', padding: '12px', border: '1.5px solid rgba(192,132,252,0.4)', borderRadius: 12,
              background: 'rgba(192,132,252,0.08)', color: '#c084fc', cursor: 'pointer', transition: 'all 0.2s',
              fontFamily: 'var(--font-heading)', fontSize: 14, fontWeight: 700, letterSpacing: 0.5,
            }}>
              👑 CAPTAIN ENDS OVER (after {over.legalBalls} balls)
            </button>
          )}
        </div>
      )}

      {/* ── COMPLETED OVERS LOG ────────────────────────────── */}
      {inn.completedOvers.length > 0 && (
        <div className="team-card" style={{ marginTop: 14, padding: '14px 16px' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>OVERS LOG</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[...inn.completedOvers].reverse().map((co, i) => {
              const bowler = bowlingTeam?.players?.find(p => p.id === co.bowlerId);
              const ballStr = co.balls.map(b => b.isWicket ? 'W' : b.isWide ? 'Wd' : b.isNoBall ? 'NB' : b.runs).join(' · ');
              return (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', fontSize: 12, fontFamily: 'var(--font-heading)' }}>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 700, flexShrink: 0 }}>OV {co.number}</span>
                  <span style={{ color: 'var(--text-secondary)', flex: 1, textAlign: 'center', padding: '0 8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ballStr}</span>
                  <span style={{ color: 'var(--accent-gold)', fontWeight: 700, flexShrink: 0 }}>{co.runs} runs</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── MATCH CONTROLS (UNDO & FORCE END) ──────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 14 }}>
        <button onClick={onUndo} disabled={!canUndo} style={{
          padding: '12px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
          color: canUndo ? 'var(--text-secondary)' : 'var(--text-muted)', borderRadius: 12, cursor: canUndo ? 'pointer' : 'not-allowed',
          fontFamily: 'var(--font-heading)', fontSize: 12, fontWeight: 700, opacity: canUndo ? 1 : 0.5, transition: 'all 0.2s'
        }}>
          ↩️ UNDO LAST ACTION
        </button>
        <button onClick={() => {
          if (window.confirm("Are you sure you want to end this match immediately?")) {
            onForceEnd();
          }
        }} style={{
          padding: '12px', background: 'rgba(255,23,68,0.1)', border: '1px solid rgba(255,23,68,0.3)',
          color: 'var(--accent-red)', borderRadius: 12, cursor: 'pointer',
          fontFamily: 'var(--font-heading)', fontSize: 12, fontWeight: 700, transition: 'all 0.2s'
        }}>
          🛑 END MATCH NOW
        </button>
      </div>

      {/* ── CELEBRATION OVERLAY ──────────────────────────── */}
      {celebration && (
        <div key={celebration.id} className="celebration-overlay">
          <div className="celebration-text" style={{ 
            color: celebration.type === 'wicket' || celebration.type === 'hattrick' ? '#ff1744' : 
                   celebration.type === 'six' ? '#c084fc' : 
                   celebration.type === 'four' ? '#00bcd4' : '#f5c518' 
          }}>
            {celebration.text}
          </div>
          <div className="celebration-subtext">{celebration.subtext}</div>
        </div>
      )}
    </div>
  );
}
