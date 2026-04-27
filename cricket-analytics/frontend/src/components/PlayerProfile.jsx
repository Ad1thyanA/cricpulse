import { useEffect, useState } from "react";
import { api } from "../api";

const FORMATS = ["All", "T20", "ODI", "Test"];

export default function PlayerProfile({ player, navigate }) {
  const [analytics, setAnalytics] = useState(null);
  const [stats,     setStats]     = useState(null);
  const [format,    setFormat]    = useState("All");
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    if (!player) { navigate("dashboard"); return; }
    setLoading(true);
    const fmt = format === "All" ? null : format;
    Promise.all([
      api.playerAnalytics(player.player_id, fmt),
      api.playerStats(player.player_id, fmt),
    ])
      .then(([a, s]) => { setAnalytics(a); setStats(s); })
      .finally(() => setLoading(false));
  }, [player, format]);

  if (!player) return null;

  const formColor = analytics
    ? analytics.fantasy.form_index > 110 ? "#00d4a0"
    : analytics.fantasy.form_index > 90  ? "#f59e0b"
    : "#ef4444"
    : "var(--muted)";

  const venueEntries = analytics
    ? Object.entries(analytics.venue_breakdown).sort((a,b) => b[1].runs - a[1].runs)
    : [];

  const maxRuns = venueEntries[0]?.[1]?.runs || 1;

  return (
    <div>
      <div style={{ display:"flex", alignItems:"center", gap:12, marginBottom:24 }}>
        <button className="btn btn-outline" onClick={() => navigate("dashboard")}>← Back</button>
        <div>
          <h1 style={{ fontFamily:"var(--font-head)", fontSize:"1.8rem", fontWeight:700 }}>{player.name}</h1>
          <p style={{ color:"var(--muted)", fontSize:"0.88rem" }}>{player.role} • {player.team}</p>
        </div>
      </div>

      {/* Format tabs */}
      <div className="format-tabs">
        {FORMATS.map(f => (
          <button key={f} className={`fmt-tab ${format === f ? "active" : ""}`} onClick={() => setFormat(f)}>
            {f}
          </button>
        ))}
      </div>

      {loading && <div className="loading"><div className="spinner"/><span>Querying DynamoDB…</span></div>}

      {!loading && analytics && (
        <>
          {/* Batting Stats */}
          <div className="grid-3" style={{ marginBottom: 16 }}>
            <div className="card">
              <p className="card-title">Batting</p>
              <div className="stat-grid">
                <div className="stat-item"><div className="stat-value">{analytics.batting.total_runs}</div><div className="stat-label">Runs</div></div>
                <div className="stat-item"><div className="stat-value">{analytics.batting.average}</div><div className="stat-label">Average</div></div>
                <div className="stat-item"><div className="stat-value">{analytics.batting.strike_rate}</div><div className="stat-label">Strike Rate</div></div>
                <div className="stat-item"><div className="stat-value">{analytics.batting.highest}</div><div className="stat-label">Highest</div></div>
                <div className="stat-item"><div className="stat-value" style={{color:"var(--accent2)"}}>{analytics.batting.sixes}</div><div className="stat-label">Sixes</div></div>
                <div className="stat-item"><div className="stat-value">{analytics.batting.fours}</div><div className="stat-label">Fours</div></div>
              </div>
            </div>

            <div className="card">
              <p className="card-title">Bowling</p>
              <div className="stat-grid">
                <div className="stat-item"><div className="stat-value" style={{color:"#ef4444"}}>{analytics.bowling.wickets}</div><div className="stat-label">Wickets</div></div>
                <div className="stat-item"><div className="stat-value">{analytics.bowling.economy}</div><div className="stat-label">Economy</div></div>
                <div className="stat-item"><div className="stat-value">{analytics.bowling.overs}</div><div className="stat-label">Overs</div></div>
              </div>
            </div>

            <div className="card">
              <p className="card-title">Fantasy & Form</p>
              <div style={{ marginBottom: 14 }}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6 }}>
                  <span style={{ fontSize:"0.82rem", color:"var(--muted)" }}>Form Index</span>
                  <span style={{ fontFamily:"var(--font-mono)", color: formColor }}>
                    {analytics.fantasy.form_index}
                  </span>
                </div>
                <div className="form-track">
                  <div className="form-fill" style={{
                    width: `${Math.min(analytics.fantasy.form_index, 150) / 1.5}%`,
                    background: formColor,
                  }}/>
                </div>
                <div style={{ fontSize:"0.72rem", color:"var(--muted)", marginTop:4 }}>
                  {analytics.fantasy.form_index > 110 ? "🔥 In great form" :
                   analytics.fantasy.form_index > 90  ? "✅ Consistent" : "⚠️ Poor form"}
                </div>
              </div>
              <div className="stat-grid">
                <div className="stat-item"><div className="stat-value" style={{color:"var(--accent2)"}}>{analytics.fantasy.average_points}</div><div className="stat-label">Avg Fantasy Pts</div></div>
                <div className="stat-item"><div className="stat-value">{analytics.fantasy.last5_fantasy}</div><div className="stat-label">Last 5 Avg</div></div>
              </div>
            </div>
          </div>

          {/* Venue Breakdown */}
          <div className="card" style={{ marginBottom: 16 }}>
            <p className="card-title">Venue Performance</p>
            <div className="bar-chart">
              {venueEntries.map(([venue, data]) => (
                <div key={venue} className="bar-row">
                  <div className="bar-label" title={venue}>{venue}</div>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${(data.runs / maxRuns) * 100}%` }} />
                  </div>
                  <div className="bar-val">{data.runs}r</div>
                  <div style={{ width:50, textAlign:"right", fontSize:"0.78rem", color:"#ef4444" }}>{data.wickets}w</div>
                </div>
              ))}
            </div>
          </div>

          {/* Match History */}
          {stats && (
            <div className="card">
              <p className="card-title">Match History ({stats.total_matches} matches)</p>
              <div style={{ overflowX:"auto" }}>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th><th>Format</th><th>Opponent</th><th>Venue</th>
                      <th>Runs</th><th>SR</th><th>Wkts</th><th>Fantasy</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...stats.stats].sort((a,b) => b.date?.localeCompare(a.date)).slice(0,15).map((s, i) => (
                      <tr key={i}>
                        <td style={{ fontFamily:"var(--font-mono)", fontSize:"0.8rem", color:"var(--muted)" }}>{s.date}</td>
                        <td><span style={{ fontSize:"0.75rem", color:"var(--accent)" }}>{s.format}</span></td>
                        <td>{s.opponent}</td>
                        <td style={{ fontSize:"0.8rem", color:"var(--muted)" }}>{s.venue}</td>
                        <td style={{ fontFamily:"var(--font-mono)", fontWeight:600 }}>{s.runs}</td>
                        <td style={{ fontFamily:"var(--font-mono)", color:"var(--muted)" }}>{s.strike_rate}</td>
                        <td style={{ color:"#ef4444" }}>{s.wickets}</td>
                        <td style={{ fontFamily:"var(--font-mono)", color:"var(--accent2)" }}>{s.fantasy_points?.toFixed(0)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
