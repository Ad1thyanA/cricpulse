import { useEffect, useState } from "react";
import { api } from "../api";

const FORMATS = ["T20", "ODI", "Test"];
const METRICS = ["fantasy", "runs", "wickets"];
const ROLE_CLR = {
  Batsman: "var(--accent)",
  Bowler: "#ef4444",
  "All-rounder": "var(--accent2)",
  Wicketkeeper: "#8b5cf6",
};

export default function Leaderboard({ navigate }) {
  const [data,    setData]   = useState([]);
  const [format,  setFormat] = useState("T20");
  const [metric,  setMetric] = useState("fantasy");
  const [loading, setLoad]   = useState(true);

  useEffect(() => {
    setLoad(true);
    api.leaderboard(format, metric).then(setData).finally(() => setLoad(false));
  }, [format, metric]);

  return (
    <div>
      <div className="page-header">
        <h1>🏆 Leaderboard</h1>
        <p>Top performers ranked by key metrics</p>
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        <div className="format-tabs" style={{ marginBottom: 0 }}>
          {FORMATS.map(f => (
            <button key={f} className={`fmt-tab ${format === f ? "active" : ""}`} onClick={() => setFormat(f)}>{f}</button>
          ))}
        </div>
        <div className="format-tabs" style={{ marginBottom: 0 }}>
          {METRICS.map(m => (
            <button key={m}
              className={`fmt-tab ${metric === m ? "active" : ""}`}
              onClick={() => setMetric(m)}
              style={metric === m ? { background: "var(--accent2)", borderColor: "var(--accent2)" } : {}}
            >
              {m.charAt(0).toUpperCase() + m.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : (
        <div className="card">
          <table className="data-table">
            <thead>
              <tr><th>#</th><th>Player</th><th>Role</th><th>Matches</th><th>Runs</th><th>Wickets</th><th>Avg Fantasy</th></tr>
            </thead>
            <tbody>
              {data.map((p, i) => (
                <tr key={p.player_id} style={{ cursor: "pointer" }} onClick={() => navigate("player", p)}>
                  <td style={{ fontFamily: "var(--font-mono)", color: i < 3 ? "var(--accent2)" : "var(--muted)" }}>
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                  </td>
                  <td style={{ fontWeight: 600 }}>{p.name}</td>
                  <td><span style={{ fontSize: "0.75rem", color: ROLE_CLR[p.role] }}>{p.role}</span></td>
                  <td>{p.matches}</td>
                  <td style={{ fontFamily: "var(--font-mono)" }}>{p.runs}</td>
                  <td style={{ color: "#ef4444" }}>{p.wickets}</td>
                  <td style={{ fontFamily: "var(--font-mono)", color: "var(--accent2)", fontWeight: 600 }}>{p.avg_fantasy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
