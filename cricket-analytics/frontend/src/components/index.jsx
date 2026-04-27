// Leaderboard.jsx
import { useEffect, useState } from "react";
import { api } from "../api";

const FORMATS  = ["T20", "ODI", "Test"];
const METRICS  = ["fantasy", "runs", "wickets"];
const ROLE_CLR = { Batsman:"var(--accent)", Bowler:"#ef4444", "All-rounder":"var(--accent2)", Wicketkeeper:"#8b5cf6" };

export function Leaderboard({ navigate }) {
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
      <div style={{ display:"flex", gap:12, marginBottom:20, flexWrap:"wrap" }}>
        <div className="format-tabs" style={{ marginBottom:0 }}>
          {FORMATS.map(f => <button key={f} className={`fmt-tab ${format===f?"active":""}`} onClick={()=>setFormat(f)}>{f}</button>)}
        </div>
        <div className="format-tabs" style={{ marginBottom:0 }}>
          {METRICS.map(m => <button key={m} className={`fmt-tab ${metric===m?"active":""}`} onClick={()=>setMetric(m)} style={metric===m?{background:"var(--accent2)",borderColor:"var(--accent2)"}:{}}>{m.charAt(0).toUpperCase()+m.slice(1)}</button>)}
        </div>
      </div>
      {loading ? <div className="loading"><div className="spinner"/></div> : (
        <div className="card">
          <table className="data-table">
            <thead><tr><th>#</th><th>Player</th><th>Role</th><th>Matches</th><th>Runs</th><th>Wickets</th><th>Avg Fantasy</th></tr></thead>
            <tbody>
              {data.map((p, i) => (
                <tr key={p.player_id} style={{ cursor:"pointer" }} onClick={()=>navigate("player",p)}>
                  <td style={{ fontFamily:"var(--font-mono)", color: i<3?"var(--accent2)":"var(--muted)" }}>
                    {i===0?"🥇":i===1?"🥈":i===2?"🥉":`#${i+1}`}
                  </td>
                  <td style={{ fontWeight:600 }}>{p.name}</td>
                  <td><span style={{ fontSize:"0.75rem", color: ROLE_CLR[p.role] }}>{p.role}</span></td>
                  <td>{p.matches}</td>
                  <td style={{ fontFamily:"var(--font-mono)" }}>{p.runs}</td>
                  <td style={{ color:"#ef4444" }}>{p.wickets}</td>
                  <td style={{ fontFamily:"var(--font-mono)", color:"var(--accent2)", fontWeight:600 }}>{p.avg_fantasy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Compare.jsx
export function Compare() {
  const [players,  setPlayers]  = useState([]);
  const [selected, setSelected] = useState([]);
  const [format,   setFormat]   = useState("T20");
  const [results,  setResults]  = useState(null);
  const [loading,  setLoad]     = useState(false);

  useEffect(() => { api.players().then(setPlayers); }, []);

  const toggle = (pid) => {
    setSelected(s => s.includes(pid) ? s.filter(x=>x!==pid) : s.length<4 ? [...s,pid] : s);
  };

  const compare = () => {
    if (selected.length < 2) return;
    setLoad(true);
    api.compare(selected, format).then(setResults).finally(() => setLoad(false));
  };

  const metrics = results ? ["runs","average","strike_rate","wickets","avg_fantasy"] : [];

  return (
    <div>
      <div className="page-header"><h1>⚖️ Player Comparison</h1><p>Select 2–4 players to compare head-to-head</p></div>
      <div className="format-tabs">
        {["T20","ODI","Test"].map(f=><button key={f} className={`fmt-tab ${format===f?"active":""}`} onClick={()=>setFormat(f)}>{f}</button>)}
      </div>
      <div className="grid-auto" style={{ marginBottom:20 }}>
        {players.map(p=>(
          <div key={p.player_id} className="player-card" onClick={()=>toggle(p.player_id)}
            style={{ borderColor: selected.includes(p.player_id)?"var(--accent)":"var(--border)",
                     background: selected.includes(p.player_id)?"rgba(0,212,160,0.06)":"var(--card)" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <div className="player-name">{p.name}</div>
              {selected.includes(p.player_id) && <span style={{ color:"var(--accent)", fontSize:"1.2rem" }}>✓</span>}
            </div>
            <span className={`role-badge role-${p.role?.toLowerCase().replace("-","")}`}>{p.role}</span>
          </div>
        ))}
      </div>
      <div style={{ display:"flex", gap:12, marginBottom:24, alignItems:"center" }}>
        <button className="btn btn-primary" onClick={compare} disabled={selected.length<2}>
          Compare {selected.length>0?`(${selected.length})`:""}
        </button>
        {selected.length<2 && <span style={{ color:"var(--muted)", fontSize:"0.85rem" }}>Select at least 2 players</span>}
      </div>
      {loading && <div className="loading"><div className="spinner"/></div>}
      {results && !loading && (
        <div className="card" style={{ overflowX:"auto" }}>
          <p className="card-title">Comparison — {format}</p>
          <table className="data-table">
            <thead>
              <tr>
                <th>Metric</th>
                {results.map(r=><th key={r.player_id}>{r.name}</th>)}
              </tr>
            </thead>
            <tbody>
              {[
                ["Matches","matches"],["Runs","runs"],["Average","average"],
                ["Strike Rate","strike_rate"],["Wickets","wickets"],["Avg Fantasy","avg_fantasy"]
              ].map(([label,key])=>{
                const vals = results.map(r=>r[key]);
                const best = Math.max(...vals);
                return (
                  <tr key={key}>
                    <td style={{ color:"var(--muted)", fontSize:"0.82rem" }}>{label}</td>
                    {results.map(r=>(
                      <td key={r.player_id} style={{
                        fontFamily:"var(--font-mono)", fontWeight:600,
                        color: r[key]===best?"var(--accent)":"var(--text)"
                      }}>
                        {typeof r[key]==="number"?r[key]:r[key]}
                        {r[key]===best && vals.filter(v=>v===best).length===1 && " ✓"}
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

// LiveScores.jsx
export function LiveScores() {
  const [data,    setData]  = useState(null);
  const [loading, setLoad]  = useState(true);
  const [lastUpd, setUpd]   = useState(null);

  const fetchLive = () => {
    setLoad(true);
    api.live().then(d => { setData(d); setUpd(new Date().toLocaleTimeString()); }).finally(()=>setLoad(false));
  };

  useEffect(() => {
    fetchLive();
    const interval = setInterval(fetchLive, 60000); // refresh every 60s
    return () => clearInterval(interval);
  }, []);

  return (
    <div>
      <div className="page-header" style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
        <div>
          <h1>📡 Live Scores</h1>
          <p>Auto-refreshes every 60 seconds {lastUpd && `• Last updated ${lastUpd}`}</p>
        </div>
        <button className="btn btn-outline" onClick={fetchLive}>↻ Refresh</button>
      </div>
      {loading && <div className="loading"><div className="spinner"/><span>Fetching live scores…</span></div>}
      {data?.note && (
        <div style={{ background:"rgba(245,158,11,0.08)", border:"1px solid rgba(245,158,11,0.2)", borderRadius:10, padding:14, marginBottom:16, fontSize:"0.85rem", color:"var(--accent2)" }}>
          ℹ️ {data.note} — Showing demo data below.
        </div>
      )}
      {data?.matches?.map(m => (
        <div key={m.id} className="live-card">
          <div className="live-match-name">{m.name}</div>
          <div className="live-status">{m.venue}</div>
          <div style={{ marginBottom:8 }}>
            {m.score?.map((s, i) => (
              <div key={i} className="score-line">
                <span style={{ color:"var(--muted)" }}>{s.inning}</span>
                <span style={{ fontWeight:600 }}>{s.r}/{s.w} <span style={{color:"var(--muted)"}}>({s.o} ov)</span></span>
              </div>
            ))}
          </div>
          <div style={{ fontSize:"0.82rem", color: m.status.includes("Live")?"var(--accent)":"var(--muted)" }}>
            {m.status.includes("Live") && "🔴 "}{m.status}
          </div>
        </div>
      ))}
    </div>
  );
}

// FantasyTips.jsx
export function FantasyTips() {
  const [tips,   setTips]  = useState([]);
  const [format, setFmt]   = useState("T20");
  const [loading,setLoad]  = useState(true);

  useEffect(() => {
    setLoad(true);
    api.fantasy(format).then(setTips).finally(()=>setLoad(false));
  }, [format]);

  const hot   = tips.filter(t=>t.recommendation.includes("Hot"));
  const safe  = tips.filter(t=>t.recommendation.includes("Safe"));
  const avoid = tips.filter(t=>t.recommendation.includes("Avoid"));

  return (
    <div>
      <div className="page-header">
        <h1>🎯 Fantasy & Betting Tips</h1>
        <p>AI-powered player recommendations based on form index & historical performance</p>
      </div>
      <div className="format-tabs">
        {["T20","ODI","Test"].map(f=><button key={f} className={`fmt-tab ${format===f?"active":""}`} onClick={()=>setFmt(f)}>{f}</button>)}
      </div>
      {loading ? <div className="loading"><div className="spinner"/></div> : (
        <>
          <div className="grid-3" style={{ marginBottom:20 }}>
            {[
              { label:"🔥 Hot Picks",  items:hot,   color:"var(--accent2)" },
              { label:"✅ Safe Picks", items:safe,  color:"var(--accent)" },
              { label:"⚠️ Avoid",      items:avoid, color:"#ef4444" },
            ].map(({ label, items, color }) => (
              <div key={label} className="card">
                <p className="card-title" style={{ color }}>{label}</p>
                {items.map(t => (
                  <div key={t.player_id} style={{ padding:"10px 0", borderBottom:"1px solid var(--border)" }}>
                    <div style={{ fontWeight:600, marginBottom:4 }}>{t.name}</div>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:"0.8rem" }}>
                      <span style={{ color:"var(--muted)" }}>{t.role}</span>
                      <span style={{ fontFamily:"var(--font-mono)", color }}>Form: {t.form_index}</span>
                    </div>
                    <div style={{ fontSize:"0.78rem", color:"var(--muted)" }}>Avg Fantasy: {t.avg_fantasy} pts</div>
                  </div>
                ))}
                {items.length===0 && <div style={{ color:"var(--muted)", fontSize:"0.85rem" }}>None in this category</div>}
              </div>
            ))}
          </div>

          {/* Full table */}
          <div className="card">
            <p className="card-title">All Players — Form Analysis</p>
            <table className="data-table">
              <thead><tr><th>Player</th><th>Role</th><th>Form Index</th><th>Avg Fantasy</th><th>Recommendation</th></tr></thead>
              <tbody>
                {tips.map(t=>(
                  <tr key={t.player_id}>
                    <td style={{ fontWeight:600 }}>{t.name}</td>
                    <td style={{ fontSize:"0.8rem", color:"var(--muted)" }}>{t.role}</td>
                    <td>
                      <div className="form-bar">
                        <div className="form-track">
                          <div className="form-fill" style={{
                            width:`${Math.min(t.form_index,150)/1.5}%`,
                            background: t.form_index>110?"var(--accent2)":t.form_index>90?"var(--accent)":"#ef4444"
                          }}/>
                        </div>
                        <span style={{ fontFamily:"var(--font-mono)", fontSize:"0.82rem", minWidth:40 }}>{t.form_index}</span>
                      </div>
                    </td>
                    <td style={{ fontFamily:"var(--font-mono)", color:"var(--accent2)" }}>{t.avg_fantasy}</td>
                    <td className={t.recommendation.includes("Hot")?"rec-hot":t.recommendation.includes("Safe")?"rec-safe":"rec-avoid"}>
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
