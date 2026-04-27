export default function Navbar({ page, navigate }) {
  const links = [
    { id: "dashboard",   label: "Dashboard" },
    { id: "leaderboard", label: "Leaderboard" },
    { id: "compare",     label: "Compare" },
    { id: "fantasy",     label: "Fantasy Tips" },
    { id: "live",        label: "Live" },
  ];

  return (
    <nav className="navbar">
      <div className="navbar-brand">🏏 <span>CricPulse</span></div>
      {links.map(l => (
        <button
          key={l.id}
          className={`nav-btn ${page === l.id ? "active" : ""}`}
          onClick={() => navigate(l.id)}
        >
          {l.label}
        </button>
      ))}
      <div className="nav-spacer" />
      <div className="live-badge">
        <span className="live-dot" />
        LIVE
      </div>
    </nav>
  );
}
