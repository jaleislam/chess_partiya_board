import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Crown, LogOut, Plus, Swords, AlertTriangle, X } from "lucide-react";
import { useStore } from "../../app/store/PartiyaStore.jsx";
import { useGameActions } from "./hooks/useGameActions.js";
import { ErrorBoundary } from "../../shared/components/ErrorBoundary.jsx";
import { GameRow } from "./GameRow.jsx";

export function Dashboard() {
  const navigate = useNavigate();
  const { state, dispatch } = useStore();
  const { loadGames, createGame, addMove, deleteGame } = useGameActions();
  const user = state.users.find((u) => u.id === state.currentUserId);
  const games = state.gamesByUser[state.currentUserId] || [];

  const [opponent, setOpponent] = useState("");
  const [myColor, setMyColor] = useState("w");

  // Dashboard açılan kimi mock API-dən (json-server) bu istifadəçinin
  // partiyalarını çəkir. Server ayağa qalxmayıbsa, xəta banneri göstərilir
  // və lokal (seed) siyahı ilə davam olunur.
  useEffect(() => {
    loadGames();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.currentUserId]);

  const myTurnCount = games.filter((g) => {
    const nextIsWhite = g.moves.length % 2 === 0;
    return (nextIsWhite && g.myColor === "w") || (!nextIsWhite && g.myColor === "b");
  }).length;
  const longest = games.reduce((max, g) => Math.max(max, g.moves.length), 0);

  function submitCreateGame(e) {
    e.preventDefault();
    if (!opponent.trim()) return;
    createGame(opponent.trim(), myColor);
    setOpponent("");
  }

  return (
    <div className="dashboard">
      <header className="topbar">
        <div className="brand"><Crown size={18} /><span>Partiya</span></div>
        <div className="who">
          <span>{user?.name}</span>
          <button className="btn-ghost" onClick={() => { dispatch({ type: "LOGOUT" }); navigate("/login"); }}>
            <LogOut size={15} /> Çıxış
          </button>
        </div>
      </header>

      {state.error && (
        <div className="api-error">
          <AlertTriangle size={15} />
          <span>{state.error}</span>
          <button className="icon-btn" onClick={() => dispatch({ type: "CLEAR_ERROR" })} aria-label="Bağla">
            <X size={15} />
          </button>
        </div>
      )}

      <section className="stats-strip">
        <div className="stat"><strong>{games.length}</strong><span>aktiv partiya</span></div>
        <div className="stat"><strong>{myTurnCount}</strong><span>sənin növbən</span></div>
        <div className="stat"><strong>{longest}</strong><span>ən uzun partiya (hərəkət)</span></div>
      </section>

      <form className="add-form" onSubmit={submitCreateGame}>
        <Swords size={16} className="add-icon" aria-hidden="true" />
        <input
          type="text" placeholder="Rəqibin adı…" value={opponent}
          onChange={(e) => setOpponent(e.target.value)}
        />
        <select value={myColor} onChange={(e) => setMyColor(e.target.value)} className="select-color">
          <option value="w">Mən ağla oynayıram</option>
          <option value="b">Mən qara ilə oynayıram</option>
        </select>
        <button type="submit" className="btn-primary small"><Plus size={15} /> Partiya aç</button>
      </form>

      <div className="games-list">
        {games.length === 0 && <div className="empty-state">Hələ partiya yoxdur. Yuxarıdan birini aç.</div>}
        {games.map((g) => (
          <ErrorBoundary
            key={g.id}
            title="Bu partiya göstərilə bilmədi"
            message="Digər partiyalar normal işləyir."
          >
            <GameRow game={g} onDelete={deleteGame} onAddMove={addMove} />
          </ErrorBoundary>
        ))}
      </div>
    </div>
  );
}
