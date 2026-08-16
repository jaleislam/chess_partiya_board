import { useStore } from "../../../app/store/PartiyaStore.jsx";
import { gamesApi } from "../api/gamesApi.js";

export function useGameActions() {
  const { state, dispatch } = useStore();
  const uid = state.currentUserId;

  // Serverdən bu istifadəçinin partiyalarını gətirir (READ).
  // Uğursuz olsa, mövcud local siyahı olduğu kimi qalır — sadəcə xəta göstərilir.
  async function loadGames() {
    if (!uid) return;
    try {
      const games = await gamesApi.list(uid);
      dispatch({ type: "SET_GAMES", games });
    } catch {
      dispatch({ type: "SET_ERROR", error: "Serverə qoşulmadı — lokal məlumatlarla davam edilir." });
    }
  }

  // CREATE — optimistic: id-ni özümüz yaradıb dərhal UI-a əlavə edirik,
  // sonra serverə göndəririk. Uğursuz olsa, əlavə etdiyimiz sətri silirik.
  async function createGame(opponent, myColor) {
    const game = { id: "g" + Date.now(), opponent, myColor, moves: [] };
    dispatch({ type: "CREATE_GAME_LOCAL", game });
    try {
      await gamesApi.create({ ...game, userId: uid });
    } catch {
      dispatch({ type: "DELETE_GAME", gameId: game.id });
      dispatch({ type: "SET_ERROR", error: "Partiya yadda saxlanmadı, yenidən cəhd et." });
    }
  }

  // UPDATE (hərəkət əlavə etmək) — optimistic: dərhal əlavə edirik,
  // uğursuz olsa əvvəlki hərəkət siyahısına qaytarırıq.
  async function addMove(gameId, move) {
    const prevGames = state.gamesByUser[uid] || [];
    const game = prevGames.find((g) => g.id === gameId);
    if (!game) return;

    dispatch({ type: "ADD_MOVE", gameId, move });
    try {
      await gamesApi.update(gameId, { moves: [...game.moves, move] });
    } catch {
      dispatch({ type: "SET_GAMES", games: prevGames });
      dispatch({ type: "SET_ERROR", error: "Hərəkət saxlanmadı, yenidən cəhd et." });
    }
  }

  // DELETE — optimistic: dərhal siyahıdan çıxarırıq, uğursuz olsa geri qaytarırıq.
  async function deleteGame(gameId) {
    const prevGames = state.gamesByUser[uid] || [];
    dispatch({ type: "DELETE_GAME", gameId });
    try {
      await gamesApi.remove(gameId);
    } catch {
      dispatch({ type: "SET_GAMES", games: prevGames });
      dispatch({ type: "SET_ERROR", error: "Partiya silinmədi, yenidən cəhd et." });
    }
  }

  return { loadGames, createGame, addMove, deleteGame };
}
