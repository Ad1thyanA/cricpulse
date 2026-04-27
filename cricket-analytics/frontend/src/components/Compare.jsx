import { useEffect, useState } from "react";
import { api } from "../api";

export default function Compare() {
  const [players,  setPlayers]  = useState([]);
  const [selected, setSelected] = useState([]);
  const [format,   setFormat]   = useState("T20");
  const [results,  setResults]  = useState(null);
  const [loading,  setLoad]     = useState(false);

  useEffect(() => { api.players().then(setPlayers); }, []);

  const toggle = (pid) => {
    setSelected(s =>
      s.includes(pid) ? s.filter(x => x !== pid) : s.length < 4 ? [...s, pid] : s
    );
  };

  const compare = () => {
    if (selected.length < 2) return;
    setLoad(true);
    api.compare(selected, format).then(setResults).finally(() => setLoad(false));
  };

  return (
    <div>
      <div className="page-header">
        <h1>⚖️ Player Comparison</h1>
        <p>Select 2–4 players to compare head-to-head</p>
      </div>

      <div className="format-tabs">
        {["T20", "ODI", "Test"].map(f => (
          <button key={f} className={`fmt-tab ${format === f ? "active" : ""}`} onClick={() => setFormat(f)}>{f}</button>
        ))}
      </div>

      <div className="grid-auto" style={{ marginBottom: 20 }}>
        {players.map(p => (
          <div
            key={p.player_id}
            className="player-card"
            onClick={() => toggle(p.player_id)}
            style={{
              borderColor: selected.includes(p.player_id) ? "var(--accent)" : "var(--border)",
              background:  selected.includes(p.player_id) ? "rgba(0,212,160,0.06)" : "var(--card)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div className="player-name">{p.name}</div>
              {selected.includes(p.player_id) && <span style={{ color: "var(--accent)", fontSize: "1.2rem" }}>✓</span>}
            </div>
            <span className={`role-badge role-${p.role?.toLowerCase().replace("-", "")}`}>{p.role}</span>
          </div>
        ))}
      </div>

      <div style={{ display: "flex", gap: 12, marginBottom: 24, alignItems: "center" }}>
        <button className="btn btn-primary" onClick={compare} disabled={selected.length < 2}>
          Compare {selected.length > 0 ? `(${selected.length})` : ""}
        </button>
        {selected.length < 2 && <span style={{ color: "var(--muted)", fontSize: "0.85rem" }}>Select at least 2 players</span>}
      </div>

      {loading && <div className="loading"><div className="spinner" /></div>}

      {results && !loading && (
        <div className="card" style={{ overflowX: "auto" }}>
          <p className="card-title">Comparison — {format}</p>
          <table className="data-table">
            <thead>
              <tr>
                <th>Metric</th>
                {results.map(r => <th key={r.player_id}>{r.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {[
                ["Matches",     "matches"],
                ["Runs",        "runs"],
                ["Average",     "average"],
                ["Strike Rate", "strike_rate"],
                ["Wickets",     "wickets"],
                ["Avg Fantasy", "avg_fantasy"],
              ].map(([label, key]) => {
                const vals = results.map(r => r[key]);
                const best = Math.max(...vals);
                return (
                  <tr key={key}>
                    <td style={{ color: "var(--muted)", fontSize: "0.82rem" }}>{label}</td>
                    {results.map(r => (
                      <td key={r.player_id} style={{
                        fontFamily: "var(--font-mono)", fontWeight: 600,
                        color: r[key] === best ? "var(--accent)" : "var(--text)",
                      }}>
                        {r[key]}
                        {r[key] === best && vals.filter(v => v === best).length === 1 && " ✓"}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
