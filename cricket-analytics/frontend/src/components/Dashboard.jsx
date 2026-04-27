import { useEffect, useState } from "react";
import { api } from "../api";

const ROLE_CLASS = {
  Batsman: "role-batsman",
  Bowler: "role-bowler",
  "All-rounder": "role-allrounder",
  Wicketkeeper: "role-wicketkeeper",
};

export default function Dashboard({ navigate }) {
  const [players,  setPlayers]  = useState([]);
  const [matches,  setMatches]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [error,    setError]    = useState(null);

  useEffect(() => {
    Promise.all([api.players(), api.matches()])
      .then(([p, m]) => { setPlayers(p); setMatches(m); })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner"/><span>Loading dashboard…</span></div>;
  if (error)   return <div className="loading" style={{color:"#ef4444"}}>⚠ {error}<br/><small>Is the Flask API running on port 5000?</small></div>;

  const recentMatches = matches.slice(0, 5);

  return (
    <div>
      <div className="page-header">
        <h1>🏏 Cricket Analytics Dashboard by Adithyan A</h1>
        <p>Cloud-powered player performance analytics • AWS DynamoDB</p>
      </div>

      {/* Summary stats */}
      <div className="stat-grid" style={{ marginBottom: 28 }}>
        <div className="stat-item">
          <div className="stat-value">{players.length}</div>
          <div className="stat-label">Players Tracked</div>
        </div>
        <div className="stat-item">
          <div className="stat-value">{matches.length}</div>
          <div className="stat-label">Matches in DB</div>
        </div>
        <div className="stat-item">
          <div className="stat-value">{players.length * matches.length}</div>
          <div className="stat-label">Data Points</div>
        </div>
        <div className="stat-item">
          <div className="stat-value" style={{ color: "var(--accent2)" }}>Live</div>
          <div className="stat-label">Score Feed</div>
        </div>
      </div>

      <div className="grid-2" style={{ gap: 20 }}>
        {/* Player List */}
        <div>
          <p className="card-title">Players</p>
          <div className="grid-auto">
            {players.map(p => (
              <div key={p.player_id} className="player-card" onClick={() => navigate("player", p)}>
                <div>
                  <div className="player-name">{p.name}</div>
                  <span className={`role-badge ${ROLE_CLASS[p.role] || ""}`}>{p.role}</span>
                </div>
                <div style={{ fontSize: "0.8rem", color: "var(--muted)" }}>
                  {p.team} • Click to view analytics →
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Matches */}
        <div>
          <p className="card-title">Recent Matches</p>
          <div className="card">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Fixture</th>
                  <th>Format</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {recentMatches.map(m => (
                  <tr key={m.match_id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: "var(--muted)" }}>{m.date}</td>
                    <td>{m.team_a} vs {m.team_b}</td>
                    <td>
                      <span style={{
                        background: m.format === "T20" ? "rgba(0,212,160,0.1)" :
                                    m.format === "ODI" ? "rgba(245,158,11,0.1)" : "rgba(139,92,246,0.1)",
                        color: m.format === "T20" ? "var(--accent)" :
                               m.format === "ODI" ? "var(--accent2)" : "#8b5cf6",
                        padding: "2px 8px", borderRadius: 20, fontSize: "0.75rem",
                      }}>
                        {m.format}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.82rem", color: "var(--muted)" }}>{m.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
