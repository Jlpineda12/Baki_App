import type { BakiShapeId, DuelRoundResult, PracticeLevel } from '@lingopulse/shared';
import { apiHeaders, getApiBaseUrl } from './config';

export interface DuelPlayerCard {
  handle: string;
  playerName: string;
  level: PracticeLevel;
  xp: number;
  bakiShape: BakiShapeId;
  bodyColor: string;
  accessory?: string;
  eyeStyle?: string;
  eyeColor?: string;
}

export interface DuelRecordDTO {
  id: string;
  code: string;
  level: PracticeLevel;
  seed: string;
  status: 'invited' | 'active' | 'declined' | 'waiting' | 'completed';
  challenger_handle: string;
  opponent_handle: string | null;
  challenger_json: DuelPlayerCard;
  opponent_json: DuelPlayerCard | null;
  challenger_score: number | null;
  opponent_score: number | null;
  challenger_rounds: DuelRoundResult[] | null;
  opponent_rounds: DuelRoundResult[] | null;
  winner_handle: string | null;
  created_at: string;
  updated_at: string;
}

export type DuelApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; code?: string; error: string };

const TIMEOUT_MS = 15000;

async function postDuel<T>(path: string, body: Record<string, unknown>): Promise<DuelApiResponse<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      method: 'POST',
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...apiHeaders(),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || json.ok === false) {
      return {
        ok: false,
        code: typeof json.code === 'string' ? json.code : `http_${res.status}`,
        error: typeof json.error === 'string' ? json.error : 'No pudimos conectar con el servidor de duelos.',
      };
    }
    return { ok: true, data: json as unknown as T };
  } catch {
    return { ok: false, error: 'Sin conexión con el servidor para jugar duelos.' };
  } finally {
    clearTimeout(timer);
  }
}

export function fetchDuelLobby(handle: string, pin: string) {
  return postDuel<{
    me: DuelPlayerCard;
    peers: DuelPlayerCard[];
    duels: DuelRecordDTO[];
  }>('/api/duels/lobby', { handle, pin });
}

export function createNewDuel(handle: string, pin: string, opponentHandle?: string) {
  return postDuel<{ duel: DuelRecordDTO }>('/api/duels/create', { handle, pin, opponentHandle });
}

export function joinDuelCode(handle: string, pin: string, code: string) {
  return postDuel<{ duel: DuelRecordDTO }>('/api/duels/join', { handle, pin, code });
}

export function submitDuelScores(handle: string, pin: string, duelId: string, rounds: DuelRoundResult[]) {
  return postDuel<{ duel: DuelRecordDTO }>('/api/duels/submit', { handle, pin, duelId, rounds });
}

export function fetchPendingDuelInvites(handle: string, pin: string) {
  return postDuel<{ invites: DuelRecordDTO[]; recentCompleted?: DuelRecordDTO[] }>('/api/duels/pending', { handle, pin });
}

export function respondDuelInvite(handle: string, pin: string, duelId: string, action: 'accept' | 'decline') {
  return postDuel<{ duel: DuelRecordDTO }>('/api/duels/respond', { handle, pin, duelId, action });
}

export function fetchDuelStatus(handle: string, pin: string, duelId: string) {
  return postDuel<{ duel: DuelRecordDTO }>('/api/duels/status', { handle, pin, duelId });
}

export type DuelRankTier = 'rookie' | 'challenger' | 'champion' | 'legend';

export interface DuelLeaderboardEntryDTO {
  handle: string;
  playerName: string;
  level: PracticeLevel;
  bakiShape: BakiShapeId;
  bodyColor: string;
  accessory?: string;
  eyeStyle?: string;
  eyeColor?: string;
  rankPoints: number;
  wins: number;
  ties: number;
  losses: number;
  played: number;
  avgScore: number;
  tier: DuelRankTier;
}

export interface DuelLeaderboardResponse {
  winPoints: number;
  tiePoints: number;
  levelFilter: string;
  entries: DuelLeaderboardEntryDTO[];
}

export async function fetchDuelLeaderboard(level: string = 'ALL'): Promise<DuelApiResponse<DuelLeaderboardResponse>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(
      `${getApiBaseUrl()}/api/duels/leaderboard?level=${encodeURIComponent(level)}`,
      {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          ...apiHeaders(),
        },
        signal: controller.signal,
      }
    );
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || json.ok === false) {
      return {
        ok: false,
        error: typeof json.error === 'string' ? json.error : 'No pudimos cargar el ranking de duelos.',
      };
    }
    const data = json as unknown as DuelLeaderboardResponse;
    // Si la respuesta llega incompleta, el ranking queda vacío en vez de romper la pantalla.
    return { ok: true, data: { ...data, entries: Array.isArray(data.entries) ? data.entries : [] } };
  } catch {
    return { ok: false, error: 'Sin conexión para cargar el ranking de duelos.' };
  } finally {
    clearTimeout(timer);
  }
}
