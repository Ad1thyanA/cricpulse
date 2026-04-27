import { useState, useEffect } from "react";
import Navbar        from "./components/Navbar";
import Dashboard     from "./components/Dashboard";
import PlayerProfile from "./components/PlayerProfile";
import Leaderboard   from "./components/Leaderboard";
import Compare       from "./components/Compare";
import LiveScores    from "./components/LiveScores";
import FantasyTips   from "./components/FantasyTips";
import "./styles/global.css";

export default function App() {
  const [page, setPage]     = useState("dashboard");
  const [selectedPlayer, setSelectedPlayer] = useState(null);

  const navigate = (pg, data = null) => {
    setPage(pg);
    if (data?.player_id) setSelectedPlayer(data);
  };

  const renderPage = () => {
    switch (page) {
      case "dashboard":   return <Dashboard navigate={navigate} />;
      case "player":      return <PlayerProfile player={selectedPlayer} navigate={navigate} />;
      case "compare":     return <Compare />;
      case "live":        return <LiveScores />;
      case "leaderboard": return <Leaderboard navigate={navigate} />;
      case "fantasy":     return <FantasyTips />;
      default:            return <Dashboard navigate={navigate} />;
    }
  };

  return (
    <div className="app">
      <Navbar page={page} navigate={navigate} />
      <main className="main-content">
        {renderPage()}
      </main>
    </div>
  );
}
