const BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

async function get(path) {
  const res = await fetch(`${BASE}${path}`);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "API error");
  return json.data;
}

export const api = {
  players:         ()           => get("/api/players"),
  player:          (id)         => get(`/api/players/${id}`),
  playerStats:     (id, fmt)    => get(`/api/players/${id}/stats${fmt ? `?format=${fmt}` : ""}`),
  playerAnalytics: (id, fmt)    => get(`/api/players/${id}/analytics${fmt ? `?format=${fmt}` : ""}`),
  compare:         (ids, fmt)   => get(`/api/compare?ids=${ids.join(",")}${fmt ? `&format=${fmt}` : ""}`),
  leaderboard:     (fmt, metric)=> get(`/api/leaderboard?format=${fmt || "T20"}&metric=${metric || "fantasy"}`),
  matches:         (fmt)        => get(`/api/matches${fmt ? `?format=${fmt}` : ""}`),
  scorecard:       (id)         => get(`/api/matches/${id}/scorecard`),
  live:            ()           => get("/api/live"),
  fantasy:         (fmt)        => get(`/api/fantasy/tips${fmt ? `?format=${fmt}` : "?format=T20"}`),
};
