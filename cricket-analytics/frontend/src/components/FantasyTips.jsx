import { useEffect, useState } from "react";
import { api } from "../api";

export default function FantasyTips() {
  const [tips,    setTips]  = useState([]);
  const [format,  setFmt]   = useState("T20");
  const [loading, setLoad]  = useState(true);

  useEffect(() => {
    setLoad(true);
    api.fantasy(format).then(setTips).finally(() => setLoad(false));
  }, [format]);

  const hot   = tips.filter(t => t.recommendation.includes("Hot"));
  const safe  = tips.filter(t => t.recommendation.includes("Safe"));
  const avoid = tips.filter(t => t.recommendation.includes("Avoid"));

  return (
    <div>
      <div className="page-header">
        <h1>🎯 Fantasy & Betting Tips</h1>
        <p>Player recommendations based on form index & historical performance</p>
      </div>

      <div className="format-tabs">
        {["T20", "ODI", "Test"].map(f => (
          <button key={f} className={`fmt-tab ${format === f ? "active" : ""}`} onClick={() => setFmt(f)}>{f}</button>
        ))}
      </div>

      {loading ? (
        <div className="loading"><div className="spinner" /></div>
      ) : (
        <>
          <div className="grid-3" style={{ marginBottom: 20 }}>
            {[
              { label: "🔥 Hot Picks",  items: hot,   color: "var(--accent2)" },
              { label: "✅ Safe Picks", items: safe,  color: "var(--accent)"  },
              { label: "⚠️ Avoid",      items: avoid, color: "#ef4444"        },
            ].map(({ label, items, color }) => (
              <div key={label} className="card">
                <p className="card-title" style={{ color }}>{label}</p>
                {items.map(t => (
                  <div key={t.player_id} style={{ padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                    <div style={{ fontWeight: 600, marginBottom: 4 }}>{t.name}</div>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.8rem" }}>
                      <span style={{ color: "var(--muted)" }}>{t.role}</span>
                      <span style={{ fontFamily: "var(--font-mono)", color }}>Form: {t.form_index}</span>
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--muted)" }}>Avg Fantasy: {t.avg_fantasy} pts</div>
                  </div>
                ))}
                {items.length === 0 && <div style={{ color: "var(--muted)", fontSize: "0.85rem" }}>None in this category</div>}
              </div>
            ))}
          </div>

          <div className="card">
            <p className="card-title">All Players — Form Analysis</p>
            <table className="data-table">
              <thead>
                <tr><th>Player</th><th>Role</th><th>Form Index</th><th>Avg Fantasy</th><th>Recommendation</th></tr>
              </thead>
              <tbody>
                {tips.map(t => (
                  <tr key={t.player_id}>
                    <td style={{ fontWeight: 600 }}>{t.name}</td>
                    <td style={{ fontSize: "0.8rem", color: "var(--muted)" }}>{t.role}</td>
                    <td>
                      <div className="form-bar">
                        <div className="form-track">
                          <div className="form-fill" style={{
                            width: `${Math.min(t.form_index, 150) / 1.5}%`,
                            background: t.form_index > 110 ? "var(--accent2)" : t.form_index > 90 ? "var(--accent)" : "#ef4444",
                          }} />
                        </div>
                        <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.82rem", minWidth: 40 }}>{t.form_index}</span>
                      </div>
                    </td>
                    <td style={{ fontFamily: "var(--font-mono)", color: "var(--accent2)" }}>{t.avg_fantasy}</td>
                    <td className={
                      t.recommendation.includes("Hot")  ? "rec-hot"  :
                      t.recommendation.includes("Safe") ? "rec-safe" : "rec-avoid"
                    }>
                      {t.recommendation}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
