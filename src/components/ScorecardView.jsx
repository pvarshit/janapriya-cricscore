import { fmtOvers, calcEco } from '../hooks/useMatch.js';

export default function ScorecardView({ innings, teams }) {
  if (!innings) return null;

  const battingTeam = teams[innings.battingTeamKey];
  const bowlingTeam = teams[innings.bowlingTeamKey];

  // Players who haven't batted yet
  const yetToBat = battingTeam?.players?.filter(p => 
    !innings.batterStats[p.id] && innings.strikerId !== p.id && innings.nonStrikerId !== p.id
  ) || [];

  return (
    <div style={{ background: 'rgba(10, 14, 26, 0.95)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 20, overflow: 'hidden', marginBottom: '24px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
      {/* Header */}
      <div style={{ background: 'linear-gradient(90deg, rgba(245,197,24,0.15), rgba(0,188,212,0.1))', padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: 18, fontWeight: 800, color: '#fff', letterSpacing: 0.5 }}>{battingTeam?.name}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 900, color: '#f5c518' }}>{innings.runs}<span style={{fontSize: 18, color: 'rgba(255,255,255,0.7)'}}>/{innings.wickets}</span></div>
            <div style={{ fontSize: 14, color: 'var(--text-muted)', fontFamily: 'var(--font-heading)', fontWeight: 600 }}>({fmtOvers(innings.legalBalls, 6)})</div>
          </div>
        </div>
      </div>

      {/* Batting Scorecard */}
      <div style={{ padding: '0' }}>
        <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 20px', fontFamily: 'var(--font-heading)', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: 1 }}>BATTING</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 500 }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-body)', fontWeight: 600, background: 'rgba(0,0,0,0.2)' }}>
                <th style={{ padding: '12px 20px', width: '35%' }}>Batter</th>
                <th style={{ padding: '12px 6px', textAlign: 'center', color: '#fff' }}>R</th>
                <th style={{ padding: '12px 6px', textAlign: 'center' }}>B</th>
                <th style={{ padding: '12px 6px', textAlign: 'center' }}>0s</th>
                <th style={{ padding: '12px 6px', textAlign: 'center' }}>4s</th>
                <th style={{ padding: '12px 6px', textAlign: 'center' }}>6s</th>
                <th style={{ padding: '12px 20px', textAlign: 'right' }}>SR</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(innings.batterStats).map(([playerId, stats]) => {
                const player = battingTeam?.players?.find(p => p.id === playerId);
                if (!player) return null;
                const sr = stats.balls > 0 ? ((stats.runs / stats.balls) * 100).toFixed(1) : '0.0';
                const isOut = innings.outBatterIds.includes(playerId);
                const isBatting = innings.strikerId === playerId || innings.nonStrikerId === playerId;
                
                return (
                  <tr key={playerId} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.2s', background: isBatting ? 'rgba(0,188,212,0.04)' : 'transparent' }}>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, color: isBatting ? '#fff' : 'var(--text-primary)', marginBottom: 2 }}>
                        {player.name} {isBatting && <span style={{ color: 'var(--accent-teal)' }}>*</span>}
                      </div>
                      <div style={{ fontSize: 11, color: isOut ? 'var(--accent-red)' : 'var(--accent-teal)', fontFamily: 'var(--font-body)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isOut ? 'Dismissed' : 'Not out'}
                        {stats.warnings > 0 && <span style={{ background: 'rgba(255,23,68,0.15)', color: 'var(--accent-red)', padding: '2px 5px', borderRadius: 4, fontSize: 9, fontWeight: 800, letterSpacing: 0.5 }}>wbat {stats.warnings}</span>}
                      </div>
                    </td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 800, color: '#fff' }}>{stats.runs}</td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>{stats.balls}</td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-muted)' }}>{stats.dots || 0}</td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 14, color: stats.fours > 0 ? 'var(--accent-teal)' : 'var(--text-muted)', fontWeight: stats.fours > 0 ? 700 : 400 }}>{stats.fours}</td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 14, color: stats.sixes > 0 ? 'var(--accent-gold)' : 'var(--text-muted)', fontWeight: stats.sixes > 0 ? 700 : 400 }}>{stats.sixes}</td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>{sr}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {/* Yet to bat */}
        {yetToBat.length > 0 && (
          <div style={{ padding: '12px 20px', background: 'rgba(0,0,0,0.1)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-body)', fontWeight: 600, marginRight: 8 }}>YET TO BAT:</span>
            <span style={{ fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'var(--font-heading)', fontWeight: 500 }}>
              {yetToBat.map(p => p.name).join(', ')}
            </span>
          </div>
        )}
      </div>

      {/* Bowling Scorecard */}
      <div style={{ padding: '0' }}>
        <div style={{ background: 'rgba(255,255,255,0.03)', padding: '10px 20px', fontFamily: 'var(--font-heading)', fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', letterSpacing: 1 }}>BOWLING</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', minWidth: 500 }}>
            <thead>
              <tr style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-body)', fontWeight: 600, background: 'rgba(0,0,0,0.2)' }}>
                <th style={{ padding: '12px 20px', width: '35%' }}>Bowler</th>
                <th style={{ padding: '12px 6px', textAlign: 'center' }}>O</th>
                <th style={{ padding: '12px 6px', textAlign: 'center' }}>R</th>
                <th style={{ padding: '12px 6px', textAlign: 'center', color: '#fff' }}>W</th>
                <th style={{ padding: '12px 6px', textAlign: 'center' }}>NB</th>
                <th style={{ padding: '12px 20px', textAlign: 'right' }}>ECO</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(innings.bowlerStats).map(([playerId, stats]) => {
                const player = bowlingTeam?.players?.find(p => p.id === playerId);
                if (!player) return null;
                const isCurrent = innings.currentOver?.bowlerId === playerId;
                
                let totalLegalBalls = stats.balls;
                const overs = fmtOvers(totalLegalBalls, 6);
                const eco = calcEco(stats.runs, totalLegalBalls).toFixed(1);
                
                return (
                  <tr key={playerId} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.2s', background: isCurrent ? 'rgba(245,197,24,0.04)' : 'transparent' }}>
                    <td style={{ padding: '14px 20px' }}>
                      <div style={{ fontFamily: 'var(--font-heading)', fontSize: 16, fontWeight: 700, color: isCurrent ? '#fff' : 'var(--text-primary)' }}>
                        {player.name} {isCurrent && <span style={{ color: 'var(--accent-gold)' }}>*</span>}
                      </div>
                      {stats.warnings > 0 && <div style={{ fontSize: 9, background: 'rgba(255,111,0,0.15)', color: 'var(--accent-orange)', padding: '2px 5px', borderRadius: 4, display: 'inline-block', marginTop: 4, fontWeight: 800, letterSpacing: 0.5 }}>wbowl {stats.warnings}</div>}
                    </td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-secondary)' }}>{overs}</td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>{stats.runs}</td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: 17, fontWeight: 800, color: stats.wickets > 0 ? 'var(--accent-red)' : '#fff' }}>{stats.wickets}</td>
                    <td style={{ padding: '14px 6px', textAlign: 'center', fontFamily: 'var(--font-body)', fontSize: 13, color: 'var(--text-muted)' }}>{stats.noBalls}</td>
                    <td style={{ padding: '14px 20px', textAlign: 'right', fontFamily: 'var(--font-body)', fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>{eco}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
