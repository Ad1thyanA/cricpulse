import { useEffect, useState } from "react";
import { api } from "../api";

export default function LiveScores() {
  const [data,    setData]  = useState(null);
  const [loading, setLoad]  = useState(true);
  const [lastUpd, setUpd]   = useState(null);

  const fetchLive = () => {
    setLoad(true);
    api.live()
      .then(d => { setData(d); setUpd(new Date().toLocaleTimeString()); })
      .finally(() => setLoad(false));
  };

  useEffect(() => {
    fetchLive();
    const interval = setInterval(fetchLive, 60000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <div className="page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1>📡 Live Scores</h1>
          <p>Auto-refreshes every 60 seconds {lastUpd && `• Last updated ${lastUpd}`}</p>
        </div>
        <button className="btn btn-outline" onClick={fetchLive}>↻ Refresh</button>
      </div>

      {loading && <div className="loading"><div className="spinner" /><span>Fetching live scores…</span></div>}

      {data?.note && (
        <div style={{
          background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.2)",
          borderRadius: 10, padding: 14, marginBottom: 16, fontSize: "0.85rem", color: "var(--accent2)",
        }}>
          ℹ️ {data.note} — Showing demo data below.
        </div>
      )}

      {data?.matches?.map(m => (
        <div key={m.id} className="live-card">
          <div className="live-match-name">{m.name}</div>
          <div className="live-status">{m.venue}</div>
          <div style={{ marginBottom: 8 }}>
            {m.score?.map((s, i) => (
              <div key={i} className="score-line">
                <span style={{ color: "var(--muted)" }}>{s.inning}</span>
                <span style={{ fontWeight: 600 }}>{s.r}/{s.w} <span style={{ color: "var(--muted)" }}>({s.o} ov)</span></span>
              </div>
            ))}
          </div>
          <div style={{ fontSize: "0.82rem", color: m.status.includes("Live") ? "var(--accent)" : "var(--muted)" }}>
            {m.status.includes("Live") && "🔴 "}{m.status}
          </div>
        </div>
      ))}
    </div>
  );
}
