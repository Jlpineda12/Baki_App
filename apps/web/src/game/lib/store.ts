import { useSyncExternalStore } from 'react';
import {
  applyActivityToStreak,
  localDateKey,
  visibleStreak,
  type PracticeLevel,
  type StreakState,
  type StreakUpdate,
} from '@lingopulse/shared';

/**
 * Estado del juego web, guardado en este navegador (localStorage).
 * Las reglas de racha, niveles y contenido vienen de @lingopulse/shared, igual que en la app.
 */
export interface Profile {
  name: string;
  level: PracticeLevel;
  createdAt: string;
}

export interface GameState {
  version: 1;
  profile: Profile | null;
  coins: number;
  xp: number;
  streak: StreakState;
  /** Actividades hechas por día: { '2026-12-10': ['daily', 'quiz:abc'] } */
  done: Record<string, string[]>;
  savedWords: string[];
}

const KEY = 'lingopulse.web.v1';

const EMPTY_STREAK: StreakState = {
  streak: 0,
  bestStreak: 0,
  lastActiveDate: null,
  shields: 0,
  lastShieldWeek: null,
  protectedDays: [],
  claimedMilestones: [],
};

const INITIAL: GameState = { version: 1, profile: null, coins: 25, xp: 0, streak: EMPTY_STREAK, done: {}, savedWords: [] };

function load(): GameState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return INITIAL;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return { ...INITIAL, ...parsed, streak: { ...EMPTY_STREAK, ...parsed.streak } };
  } catch {
    return INITIAL;
  }
}

let state: GameState = typeof window === 'undefined' ? INITIAL : load();
const listeners = new Set<() => void>();

function set(next: GameState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Navegación privada o almacenamiento lleno: el juego sigue en memoria.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useGame(): GameState {
  return useSyncExternalStore(subscribe, () => state, () => INITIAL);
}

export function getGame(): GameState {
  return state;
}

/* -------------------------------- Acciones -------------------------------- */

export function createProfile(name: string, level: PracticeLevel) {
  set({ ...state, profile: { name: name.trim(), level, createdAt: new Date().toISOString() } });
}

export function setLevel(level: PracticeLevel) {
  if (!state.profile) return;
  set({ ...state, profile: { ...state.profile, level } });
}

export function isDone(activityId: string, dateKey: string = localDateKey()): boolean {
  return state.done[dateKey]?.includes(activityId) ?? false;
}

export interface Reward {
  coins: number;
  xp: number;
  streak: StreakUpdate;
}

/** Marca una actividad del día y entrega la recompensa (solo la primera vez en el día). */
export function completeActivity(activityId: string, reward: { coins: number; xp: number }): Reward | null {
  const today = localDateKey();
  if (isDone(activityId, today)) return null;
  const streak = applyActivityToStreak(state.streak, today);
  const bonus = streak.milestone?.coins ?? 0;
  set({
    ...state,
    coins: state.coins + reward.coins + bonus,
    xp: state.xp + reward.xp,
    streak: streak.state,
    done: { ...state.done, [today]: [...(state.done[today] ?? []), activityId] },
  });
  return { coins: reward.coins + bonus, xp: reward.xp, streak };
}

export function toggleSavedWord(id: string) {
  const has = state.savedWords.includes(id);
  set({ ...state, savedWords: has ? state.savedWords.filter((w) => w !== id) : [...state.savedWords, id] });
}

export function resetGame() {
  set(INITIAL);
}

/* ------------------------------- Derivados -------------------------------- */

export function streakNow(s: GameState) {
  return visibleStreak(s.streak, localDateKey());
}

/** Nivel de jugador por XP: cada nivel pide un poco más que el anterior. */
export function playerLevel(xp: number) {
  let level = 1;
  let need = 100;
  let rest = xp;
  while (rest >= need) {
    rest -= need;
    level += 1;
    need = Math.round(need * 1.15);
  }
  return { level, into: rest, need };
}
