import React, { createContext, useContext, useReducer, useMemo, useEffect } from "react";

// ------------------------------------------------------------------
// SESSİYA / TOKEN — localStorage-da saxlanılır ki, səhifə yenilənəndə
// (refresh) istifadəçi yenidən login etmək məcburiyyətində qalmasın.
// ------------------------------------------------------------------
const SESSION_KEY = "partiya_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 gün

function makeToken(userId) {
  return `tok_${userId}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session?.userId || !session?.token || !session?.issuedAt) return null;
    if (Date.now() - session.issuedAt > SESSION_TTL_MS) {
      localStorage.removeItem(SESSION_KEY); // müddəti bitmiş token
      return null;
    }
    return session;
  } catch {
    return null;
  }
}

function writeSession(userId) {
  const session = { userId, token: makeToken(userId), issuedAt: Date.now() };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

const seedUser = { id: "u_demo", name: "Kamran", email: "demo@partiya.app", password: "partiya1" };

const baseState = {
  users: [seedUser],
  currentUserId: null,
  error: null,
  gamesByUser: {
    u_demo: [
      { id: "g1", opponent: "Elvin Məmmədov", myColor: "w", moves: ["e4", "e5", "Nf3", "Nc6", "Bb5"] },
      { id: "g2", opponent: "Nərmin Qasımova", myColor: "b", moves: ["d4", "d5", "c4"] },
      { id: "g3", opponent: "Rəşad Əliyev", myColor: "w", moves: ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3"] },
    ],
  },
};

// Lazy initializer: komponent ilk dəfə render olunmazdan əvvəl, saxlanmış
// token etibarlıdırsa, istifadəçini avtomatik daxil edilmiş vəziyyətdə açır.
function loadInitialState() {
  const session = readSession();
  if (session && baseState.users.some((u) => u.id === session.userId)) {
    return { ...baseState, currentUserId: session.userId };
  }
  return baseState;
}

function reducer(state, action) {
  switch (action.type) {
    case "SIGNUP": {
      if (state.users.some((u) => u.email === action.email)) return state;
      const id = "u" + Date.now();
      const user = { id, name: action.name, email: action.email, password: action.password };
      // Diqqət: qeydiyyatdan sonra istifadəçini avtomatik daxil ETMİRİK —
      // currentUserId dəyişmir, o, Daxil ol formuna yönləndirilir.
      return {
        ...state,
        users: [...state.users, user],
        gamesByUser: { ...state.gamesByUser, [id]: [] },
      };
    }
    case "LOGIN": {
      const user = state.users.find((u) => u.email === action.email && u.password === action.password);
      if (!user) return state;
      return { ...state, currentUserId: user.id };
    }
    case "LOGOUT":
      return { ...state, currentUserId: null };

    // ----------------------------------------------------------------
    // Aşağıdakı üçü mock API-yə qarşı CRUD üçündür (bax: useGameActions.js).
    // Reducer özü heç vaxt fetch çağırmır — sırf local state-i dəyişir.
    // Optimistic UI elə bununla təmin olunur: dispatch dərhal UI-ı yeniləyir,
    // API çağırışı arxa planda gedir; uğursuz olsa, eyni action-lardan
    // istifadə edərək əvvəlki vəziyyətə qaytarılır (rollback).
    // ----------------------------------------------------------------
    case "CREATE_GAME_LOCAL": {
      const uid = state.currentUserId;
      const list = state.gamesByUser[uid] || [];
      return { ...state, gamesByUser: { ...state.gamesByUser, [uid]: [action.game, ...list] } };
    }
    case "SET_GAMES": {
      const uid = state.currentUserId;
      return { ...state, gamesByUser: { ...state.gamesByUser, [uid]: action.games } };
    }
    case "SET_ERROR":
      return { ...state, error: action.error };
    case "CLEAR_ERROR":
      return { ...state, error: null };

    case "ADD_MOVE": {
      const uid = state.currentUserId;
      const list = (state.gamesByUser[uid] || []).map((g) =>
        g.id === action.gameId ? { ...g, moves: [...g.moves, action.move] } : g
      );
      return { ...state, gamesByUser: { ...state.gamesByUser, [uid]: list } };
    }
    case "DELETE_GAME": {
      const uid = state.currentUserId;
      const list = (state.gamesByUser[uid] || []).filter((g) => g.id !== action.gameId);
      return { ...state, gamesByUser: { ...state.gamesByUser, [uid]: list } };
    }
    default:
      return state;
  }
}

const StoreCtx = createContext(null);

export function PartiyaProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, loadInitialState);
  const value = useMemo(() => ({ state, dispatch }), [state]);

  // currentUserId dəyişəndə sessiyanı sinxronlaşdırır:
  // login/qeydiyyatdan sonra token yaradıb yazır, logout-da silir.
  // Səhifə yenilənəndə eyni istifadəçi üçün mövcud token varsa, təzəsini yaratmır.
  useEffect(() => {
    if (!state.currentUserId) {
      clearSession();
      return;
    }
    const existing = readSession();
    if (!existing || existing.userId !== state.currentUserId) {
      writeSession(state.currentUserId);
    }
  }, [state.currentUserId]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreCtx);
  if (!ctx) throw new Error("useStore must be used inside <PartiyaProvider>");
  return ctx;
}
