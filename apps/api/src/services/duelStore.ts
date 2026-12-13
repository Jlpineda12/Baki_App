import { randomBytes } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  cloudAccountBackend,
  findPublicPlayer,
  listLeagueStandings,
  listPeersByLevel,
  listPublicPlayersByHandles,
  normalizeHandle,
  supabaseHeaders,
  verifyAccountCredentials,
  type PublicPlayerCard,
} from './accountStore.js';

export interface DuelRoundScore {
  index: number;
  correct: boolean;
  score: number;
  timeMs?: number;
  pronScore?: number;
}

export interface DuelRecord {
  id: string;
  code: string;
  level: string;
  seed: string;
  status: 'invited' | 'active' | 'declined' | 'waiting' | 'completed';
  challenger_handle: string;
  opponent_handle: string | null;
  challenger_json: PublicPlayerCard;
  opponent_json: PublicPlayerCard | null;
  challenger_score: number | null;
  opponent_score: number | null;
  challenger_rounds: DuelRoundScore[] | null;
  opponent_rounds: DuelRoundScore[] | null;
  winner_handle: string | null;
  created_at: string;
  updated_at: string;
}

export type DuelStoreResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; code: string; error: string };

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_DUELS_PER_DAY = 3;
const DUEL_ALLOWED_LEVELS = new Set(['B1', 'B2', 'C1', 'C2']);

function isDuelUnlocked(level: string): boolean {
  return DUEL_ALLOWED_LEVELS.has(level.toUpperCase());
}

const DUEL_LOCKED_ERR = {
  ok: false as const,
  status: 403,
  code: 'duel_level_locked',
  error: 'Los Duelos 1v1 se desbloquean a partir del nivel B1.',
};

function countDuelsToday(duels: DuelRecord[], handle: string): number {
  const clean = normalizeHandle(handle).toLowerCase();
  const todayUtc = new Date().toISOString().slice(0, 10);
  return duels.filter(
    (d) =>
      d.status !== 'declined' &&
      d.created_at.slice(0, 10) === todayUtc &&
      (d.challenger_handle.toLowerCase() === clean || d.opponent_handle?.toLowerCase() === clean)
  ).length;
}

function makeCode(): string {
  const bytes = randomBytes(6);
  let out = '';
  for (let i = 0; i < 6; i++) out += CODE_CHARS[bytes[i]! % CODE_CHARS.length];
  return out;
}

function supabaseConfig(): { url: string; key: string } | null {
  const url = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();
  if (!url || !key) return null;
  if (!url.startsWith('https://') || url.includes('your-project') || key.includes('your-service-role')) {
    return null;
  }
  return { url, key };
}

function duelFilePath(): string {
  const custom = process.env.DUEL_STORE_FILE?.trim();
  if (custom) return custom;
  const dataDir = process.env.DATA_DIR?.trim();
  if (dataDir) return join(dataDir, 'baki-duels.json');
  return join(tmpdir(), 'baki-duels.json');
}

let duelQueue: Promise<void> = Promise.resolve();
function withDuelLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = duelQueue.then(fn, fn);
  duelQueue = run.then(() => undefined, () => undefined);
  return run;
}

async function readLocalDuels(): Promise<Record<string, DuelRecord>> {
  try {
    const raw = await readFile(duelFilePath(), 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, DuelRecord>) : {};
  } catch {
    return {};
  }
}

async function writeLocalDuels(map: Record<string, DuelRecord>): Promise<void> {
  const p = duelFilePath();
  await mkdir(dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(map), 'utf8');
  await rename(tmp, p);
}

async function saveDuel(row: DuelRecord): Promise<void> {
  const sb = supabaseConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/baki_duels?on_conflict=id`, {
      method: 'POST',
      headers: supabaseHeaders(sb.key, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      }),
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase duel upsert failed (${res.status}): ${detail}`);
    }
    return;
  }

  await withDuelLock(async () => {
    const map = await readLocalDuels();
    map[row.id] = row;
    await writeLocalDuels(map);
  });
}

/**
 * Actualización atómica parcial por columna: evita que dos jugadores terminando
 * al mismo segundo se pisen el puntaje mutuamente con `null`.
 */
async function patchDuel(id: string, patch: Partial<DuelRecord>): Promise<DuelRecord | null> {
  const sb = supabaseConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/baki_duels?id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: supabaseHeaders(sb.key, {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify(patch),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase duel patch failed (${res.status}): ${detail}`);
    }
    const rows = (await res.json()) as DuelRecord[];
    return rows[0] ?? null;
  }

  return withDuelLock(async () => {
    const map = await readLocalDuels();
    const existing = map[id];
    if (!existing) return null;
    const merged: DuelRecord = { ...existing, ...patch };
    map[id] = merged;
    await writeLocalDuels(map);
    return merged;
  });
}

async function findDuelById(id: string): Promise<DuelRecord | null> {
  const sb = supabaseConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/baki_duels?id=eq.${encodeURIComponent(id)}&limit=1`, {
      headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase duel fetch failed (${res.status}): ${detail}`);
    }
    const rows = (await res.json()) as DuelRecord[];
    return rows[0] ?? null;
  }
  const map = await readLocalDuels();
  return map[id] ?? null;
}

async function findDuelByCode(code: string): Promise<DuelRecord | null> {
  const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!clean) return null;
  const sb = supabaseConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/baki_duels?code=eq.${encodeURIComponent(clean)}&limit=1`, {
      headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase duel code fetch failed (${res.status}): ${detail}`);
    }
    const rows = (await res.json()) as DuelRecord[];
    return rows[0] ?? null;
  }
  const map = await readLocalDuels();
  return Object.values(map).find((d) => d.code === clean) ?? null;
}

async function listDuelsForPlayer(handle: string): Promise<DuelRecord[]> {
  const clean = normalizeHandle(handle);
  const sb = supabaseConfig();
  if (sb) {
    const q = `or=(challenger_handle.eq.${encodeURIComponent(clean)},opponent_handle.eq.${encodeURIComponent(clean)})&order=updated_at.desc&limit=25`;
    const res = await fetch(`${sb.url}/rest/v1/baki_duels?${q}`, {
      headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase duels list failed (${res.status}): ${detail}`);
    }
    return (await res.json()) as DuelRecord[];
  }
  const map = await readLocalDuels();
  return Object.values(map)
    .filter((d) => d.challenger_handle === clean || d.opponent_handle === clean)
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
    .slice(0, 25);
}

function sanitizeRounds(raw: unknown): DuelRoundScore[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > 5) return null;
  const out: DuelRoundScore[] = [];
  for (let i = 0; i < raw.length; i++) {
    const r = raw[i];
    if (!r || typeof r !== 'object') return null;
    const obj = r as Record<string, unknown>;
    const score = typeof obj.score === 'number' && Number.isFinite(obj.score) ? Math.max(0, Math.min(150, Math.round(obj.score))) : 0;
    const correct = obj.correct === true;
    const timeMs = typeof obj.timeMs === 'number' && Number.isFinite(obj.timeMs) ? Math.max(0, Math.min(60_000, Math.round(obj.timeMs))) : undefined;
    const pronScore = typeof obj.pronScore === 'number' && Number.isFinite(obj.pronScore) ? Math.max(0, Math.min(100, Math.round(obj.pronScore))) : undefined;
    out.push({ index: i, correct, score, timeMs, pronScore });
  }
  return out;
}

/**
 * Hidrata `challenger_json` y `opponent_json` con la personalización más reciente en vivo
 * desde `baki_accounts` (forma, skin, accesorio, ojos, color de ojos) para que todos los
 * jugadores vean siempre el Baki actualizado de sus compañeros en duelos, invitaciones y resultados.
 */
async function hydrateDuelsWithLiveProfiles(duels: DuelRecord[]): Promise<DuelRecord[]> {
  if (duels.length === 0) return duels;
  const handles: string[] = [];
  for (const d of duels) {
    if (d.challenger_handle) handles.push(d.challenger_handle);
    if (d.opponent_handle) handles.push(d.opponent_handle);
  }
  const liveMap = await listPublicPlayersByHandles(handles).catch(() => new Map<string, PublicPlayerCard>());
  if (liveMap.size === 0) return duels;
  return duels.map((d) => {
    const liveCh = liveMap.get(normalizeHandle(d.challenger_handle).toLowerCase());
    const liveOp = d.opponent_handle ? liveMap.get(normalizeHandle(d.opponent_handle).toLowerCase()) : undefined;
    return {
      ...d,
      challenger_json: liveCh ?? d.challenger_json,
      opponent_json: liveOp ?? d.opponent_json,
    };
  });
}

async function hydrateSingleDuel(duel: DuelRecord): Promise<DuelRecord> {
  const [hydrated] = await hydrateDuelsWithLiveProfiles([duel]);
  return hydrated ?? duel;
}

export async function getDuelLobby(input: {
  handle?: unknown;
  pin?: unknown;
}): Promise<DuelStoreResult<{ me: PublicPlayerCard; peers: PublicPlayerCard[]; duels: DuelRecord[]; backend: 'supabase' | 'file' }>> {
  const auth = await verifyAccountCredentials(input.handle, input.pin);
  if (!auth.ok) return auth;
  const me = auth.data;
  if (!isDuelUnlocked(me.level)) return DUEL_LOCKED_ERR;
  const [peers, rawDuels] = await Promise.all([
    listPeersByLevel(me.level, me.handle),
    listDuelsForPlayer(me.handle),
  ]);
  const duels = await hydrateDuelsWithLiveProfiles(rawDuels);
  return { ok: true, data: { me, peers, duels, backend: cloudAccountBackend() } };
}

export async function createDuel(input: {
  handle?: unknown;
  pin?: unknown;
  opponentHandle?: unknown;
}): Promise<DuelStoreResult<DuelRecord>> {
  const auth = await verifyAccountCredentials(input.handle, input.pin);
  if (!auth.ok) return auth;
  const me = auth.data;
  if (!isDuelUnlocked(me.level)) return DUEL_LOCKED_ERR;

  const existingDuels = await listDuelsForPlayer(me.handle);

  let opponent: PublicPlayerCard | null = null;
  const rawOpp = String(input.opponentHandle ?? '').trim();
  if (rawOpp) {
    opponent = await findPublicPlayer(rawOpp);
    if (!opponent) {
      return { ok: false, status: 404, code: 'opponent_not_found', error: 'No encontramos a ese compañero.' };
    }
    if (opponent.handle.toLowerCase() === me.handle.toLowerCase()) {
      return { ok: false, status: 400, code: 'self_duel', error: 'No puedes retarte a ti mismo.' };
    }
    if (opponent.level !== me.level) {
      return {
        ok: false,
        status: 403,
        code: 'level_mismatch',
        error: `Solo puedes retar a compañeros de tu mismo nivel (${me.level}). ${opponent.playerName} está en ${opponent.level}.`,
      };
    }

    // Si ese compañero YA me envió una invitación abierta recientemente, nos unimos a ESE mismo duelo
    // en lugar de crear dos partidas paralelas separadas (antes de contar el cupo diario).
    const cutoffMs = Date.now() - 15 * 60 * 1000;
    const oppLower = opponent.handle.toLowerCase();
    const meLower = me.handle.toLowerCase();
    const existingReverse = existingDuels.find(
      (d) =>
        (d.status === 'invited' || d.status === 'waiting') &&
        d.challenger_handle.toLowerCase() === oppLower &&
        d.opponent_handle?.toLowerCase() === meLower &&
        d.opponent_score === null &&
        Date.parse(d.created_at) >= cutoffMs
    );
    if (existingReverse) {
      const activated = await patchDuel(existingReverse.id, {
        status: 'active',
        opponent_json: me,
        updated_at: new Date().toISOString(),
      });
      if (activated) return { ok: true, data: activated };
    }
  }

  if (countDuelsToday(existingDuels, me.handle) >= MAX_DUELS_PER_DAY) {
    return {
      ok: false,
      status: 429,
      code: 'daily_duel_limit',
      error: `Ya alcanzaste tu cupo de ${MAX_DUELS_PER_DAY} duelos por hoy. ¡Vuelve mañana por más retos!`,
    };
  }

  const now = new Date().toISOString();
  const id = `duel-${Date.now()}-${randomBytes(3).toString('hex')}`;
  const duel: DuelRecord = {
    id,
    code: makeCode(),
    level: me.level,
    seed: `${id}-${randomBytes(4).toString('hex')}`,
    // Reto directo a un compañero → estado 'invited' para que pueda Aceptar o Rechazar y empezar al tiempo.
    status: opponent ? 'invited' : 'waiting',
    challenger_handle: me.handle,
    opponent_handle: opponent?.handle ?? null,
    challenger_json: me,
    opponent_json: opponent,
    challenger_score: null,
    opponent_score: null,
    challenger_rounds: null,
    opponent_rounds: null,
    winner_handle: null,
    created_at: now,
    updated_at: now,
  };
  await saveDuel(duel);
  return { ok: true, data: duel };
}

export async function joinDuelByCode(input: {
  handle?: unknown;
  pin?: unknown;
  code?: unknown;
}): Promise<DuelStoreResult<DuelRecord>> {
  const auth = await verifyAccountCredentials(input.handle, input.pin);
  if (!auth.ok) return auth;
  const me = auth.data;
  if (!isDuelUnlocked(me.level)) return DUEL_LOCKED_ERR;

  const duel = await findDuelByCode(String(input.code ?? ''));
  if (!duel) {
    return { ok: false, status: 404, code: 'duel_not_found', error: 'Código de duelo no encontrado.' };
  }
  if (duel.challenger_handle.toLowerCase() === me.handle.toLowerCase()) {
    return { ok: true, data: duel };
  }
  if (duel.level !== me.level) {
    return {
      ok: false,
      status: 403,
      code: 'level_mismatch',
      error: `Este duelo es para nivel ${duel.level}. Solo puedes retar a compañeros de tu nivel (${me.level}).`,
    };
  }
  if (duel.opponent_handle && duel.opponent_handle.toLowerCase() !== me.handle.toLowerCase()) {
    return { ok: false, status: 409, code: 'duel_full', error: 'Este duelo ya tiene retador.' };
  }
  if (!duel.opponent_handle) {
    const existingDuels = await listDuelsForPlayer(me.handle);
    if (countDuelsToday(existingDuels, me.handle) >= MAX_DUELS_PER_DAY) {
      return {
        ok: false,
        status: 429,
        code: 'daily_duel_limit',
        error: `Ya alcanzaste tu cupo de ${MAX_DUELS_PER_DAY} duelos por hoy. ¡Vuelve mañana por más retos!`,
      };
    }
  }

  const updated: DuelRecord = {
    ...duel,
    status: duel.status === 'completed' ? 'completed' : 'active',
    opponent_handle: me.handle,
    opponent_json: me,
    updated_at: new Date().toISOString(),
  };
  await saveDuel(updated);
  return { ok: true, data: await hydrateSingleDuel(updated) };
}

/** Devuelve invitaciones entrantes activas y duelos completados recientemente (para avisar el resultado en vivo). */
export async function getPendingDuelInvites(input: {
  handle?: unknown;
  pin?: unknown;
}): Promise<DuelStoreResult<{ invites: DuelRecord[]; recentCompleted: DuelRecord[] }>> {
  const auth = await verifyAccountCredentials(input.handle, input.pin);
  if (!auth.ok) {
    if (auth.status === 404) return { ok: true, data: { invites: [], recentCompleted: [] } };
    return auth;
  }
  const me = auth.data;
  if (!isDuelUnlocked(me.level)) return { ok: true, data: { invites: [], recentCompleted: [] } };

  const rawAll = await listDuelsForPlayer(me.handle);
  const cutoffMs = Date.now() - 10 * 60 * 1000;
  const myHandleLower = me.handle.toLowerCase();
  const rawInvites = rawAll.filter(
    (d) =>
      d.status === 'invited' &&
      d.opponent_handle?.toLowerCase() === myHandleLower &&
      Date.parse(d.created_at) >= cutoffMs
  );
  const rawCompleted = rawAll.filter(
    (d) => d.status === 'completed' && Date.parse(d.updated_at) >= cutoffMs
  );
  const [invites, recentCompleted] = await Promise.all([
    hydrateDuelsWithLiveProfiles(rawInvites),
    hydrateDuelsWithLiveProfiles(rawCompleted),
  ]);
  return { ok: true, data: { invites, recentCompleted } };
}

/** Acepta o rechaza un reto (el retador también puede cancelar su propia invitación pendiente). */
export async function respondToDuelInvite(input: {
  handle?: unknown;
  pin?: unknown;
  duelId?: unknown;
  action?: unknown;
}): Promise<DuelStoreResult<DuelRecord>> {
  const auth = await verifyAccountCredentials(input.handle, input.pin);
  if (!auth.ok) return auth;
  const me = auth.data;
  if (!isDuelUnlocked(me.level)) return DUEL_LOCKED_ERR;

  const action = input.action === 'accept' ? 'accept' : input.action === 'decline' ? 'decline' : null;
  if (!action) {
    return { ok: false, status: 400, code: 'invalid_action', error: 'Acción inválida.' };
  }

  const duel = await findDuelById(String(input.duelId ?? '').trim());
  if (!duel) {
    return { ok: false, status: 404, code: 'duel_not_found', error: 'Duelo no encontrado.' };
  }

  const isChallenger = duel.challenger_handle.toLowerCase() === me.handle.toLowerCase();
  const isOpponent = duel.opponent_handle?.toLowerCase() === me.handle.toLowerCase();

  if (action === 'accept') {
    if (!isOpponent) {
      return { ok: false, status: 403, code: 'not_invited', error: 'Solo el jugador retado puede aceptar.' };
    }
    if (duel.status === 'declined') {
      return { ok: false, status: 409, code: 'duel_declined', error: 'Esta invitación ya fue cancelada.' };
    }
    if (duel.level !== me.level) {
      return {
        ok: false,
        status: 403,
        code: 'level_mismatch',
        error: `Este duelo es para nivel ${duel.level}. Solo puedes retar a compañeros de tu nivel (${me.level}).`,
      };
    }
    const existingDuels = await listDuelsForPlayer(me.handle);
    if (countDuelsToday(existingDuels.filter((d) => d.id !== duel.id), me.handle) >= MAX_DUELS_PER_DAY) {
      return {
        ok: false,
        status: 429,
        code: 'daily_duel_limit',
        error: `Ya alcanzaste tu cupo de ${MAX_DUELS_PER_DAY} duelos por hoy. ¡Vuelve mañana por más retos!`,
      };
    }
    const updated: DuelRecord = {
      ...duel,
      status: 'active',
      opponent_json: me,
      updated_at: new Date().toISOString(),
    };
    await saveDuel(updated);
    return { ok: true, data: await hydrateSingleDuel(updated) };
  }

  // decline / cancel (nunca cancela un duelo ya aceptado o donde alguien ya envió puntaje)
  if (!isOpponent && !isChallenger) {
    return { ok: false, status: 403, code: 'not_participant', error: 'No eres parte de este duelo.' };
  }
  if (
    duel.status === 'completed' ||
    duel.status === 'active' ||
    duel.challenger_score !== null ||
    duel.opponent_score !== null
  ) {
    return { ok: true, data: duel };
  }
  const updated = await patchDuel(duel.id, {
    status: 'declined',
    updated_at: new Date().toISOString(),
  });
  return { ok: true, data: updated ?? { ...duel, status: 'declined' } };
}

/** Devuelve el estado actualizado de un duelo específico (usado en sala de espera y sincronización en vivo). */
export async function getDuelStatus(input: {
  handle?: unknown;
  pin?: unknown;
  duelId?: unknown;
}): Promise<DuelStoreResult<DuelRecord>> {
  const auth = await verifyAccountCredentials(input.handle, input.pin);
  if (!auth.ok) return auth;
  const me = auth.data;

  const duel = await findDuelById(String(input.duelId ?? '').trim());
  if (!duel) {
    return { ok: false, status: 404, code: 'duel_not_found', error: 'Duelo no encontrado.' };
  }
  const isChallenger = duel.challenger_handle.toLowerCase() === me.handle.toLowerCase();
  const isOpponent = duel.opponent_handle?.toLowerCase() === me.handle.toLowerCase();
  if (!isChallenger && !isOpponent) {
    return { ok: false, status: 403, code: 'not_participant', error: 'No eres parte de este duelo.' };
  }
  return { ok: true, data: await hydrateSingleDuel(duel) };
}

export const DUEL_WIN_POINTS = 30;
export const DUEL_TIE_POINTS = 15;

export type DuelRankTier = 'rookie' | 'challenger' | 'champion' | 'legend';

export interface DuelLeaderboardEntry {
  handle: string;
  playerName: string;
  level: string;
  bakiShape: string;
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

export interface DuelLeaderboardPayload {
  winPoints: number;
  tiePoints: number;
  levelFilter: string;
  entries: DuelLeaderboardEntry[];
  backend: 'supabase' | 'file';
}

function tierForDuelPoints(pts: number): DuelRankTier {
  if (pts >= 300) return 'legend';
  if (pts >= 150) return 'champion';
  if (pts >= 60) return 'challenger';
  return 'rookie';
}

async function listAllCompletedDuels(): Promise<DuelRecord[]> {
  const sb = supabaseConfig();
  if (sb) {
    const q = 'status=eq.completed&order=updated_at.desc&limit=1000';
    const res = await fetch(`${sb.url}/rest/v1/baki_duels?${q}`, {
      headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase completed duels fetch failed (${res.status}): ${detail}`);
    }
    return (await res.json()) as DuelRecord[];
  }
  const map = await readLocalDuels();
  return Object.values(map).filter((d) => d.status === 'completed');
}

/**
 * Tabla de clasificación real de Duelos 1v1 (conectada a Supabase baki_duels + baki_accounts):
 * - Victoria = +30 pts · Empate = +15 pts
 * - Ordenada por puntos de ranking, victorias, puntaje promedio (0-750) y duelos jugados.
 */
export async function getDuelLeaderboard(levelFilter?: string): Promise<DuelLeaderboardPayload> {
  const cleanLevel = String(levelFilter ?? 'ALL').trim().toUpperCase();
  const filterByLevel = DUEL_ALLOWED_LEVELS.has(cleanLevel) ? cleanLevel : 'ALL';

  const [completed, standings] = await Promise.all([
    listAllCompletedDuels(),
    listLeagueStandings('current').catch(() => ({ bands: { 'A1-A2': [], 'B1-B2': [], 'C1-C2': [] } })),
  ]);

  type Acc = {
    handle: string;
    playerName: string;
    level: string;
    bakiShape: string;
    bodyColor: string;
    accessory?: string;
    eyeStyle?: string;
    eyeColor?: string;
    hasFreshProfile?: boolean;
    wins: number;
    ties: number;
    losses: number;
    played: number;
    scoreSum: number;
  };

  const byHandle = new Map<string, Acc>();

  const ensurePlayer = (
    card: PublicPlayerCard | null | undefined,
    fallbackHandle: string,
    fallbackLevel: string,
    fromLiveAccount = false
  ): Acc => {
    const key = normalizeHandle(card?.handle || fallbackHandle);
    const existing = byHandle.get(key);
    if (existing) {
      if (fromLiveAccount || !existing.hasFreshProfile) {
        if (card?.playerName) existing.playerName = card.playerName;
        if (card?.level) existing.level = card.level;
        if (card?.bakiShape) existing.bakiShape = card.bakiShape;
        if (card?.bodyColor) existing.bodyColor = card.bodyColor;
        if (card?.accessory !== undefined) existing.accessory = card.accessory;
        if (card?.eyeStyle !== undefined) existing.eyeStyle = card.eyeStyle;
        if (card?.eyeColor !== undefined) existing.eyeColor = card.eyeColor;
        if (fromLiveAccount) existing.hasFreshProfile = true;
      }
      return existing;
    }
    const created: Acc = {
      handle: key,
      playerName: card?.playerName || key.replace(/^@/, ''),
      level: (card?.level || fallbackLevel || 'B1').toUpperCase(),
      bakiShape: card?.bakiShape || 'chocoramo',
      bodyColor: card?.bodyColor || '#6D4AFF',
      accessory: card?.accessory,
      eyeStyle: card?.eyeStyle,
      eyeColor: card?.eyeColor,
      hasFreshProfile: fromLiveAccount,
      wins: 0,
      ties: 0,
      losses: 0,
      played: 0,
      scoreSum: 0,
    };
    byHandle.set(key, created);
    return created;
  };

  // Incluimos todas las cuentas reales de baki_accounts con su personalización más reciente en vivo.
  const allAccounts = [
    ...(standings.bands['A1-A2'] ?? []),
    ...(standings.bands['B1-B2'] ?? []),
    ...(standings.bands['C1-C2'] ?? []),
  ];
  const liveByHandle = new Map<string, PublicPlayerCard>();
  for (const acc of allAccounts) {
    const card: PublicPlayerCard = {
      handle: acc.handle,
      playerName: acc.playerName,
      level: acc.level,
      xp: acc.totalXp,
      bakiShape: acc.bakiShape,
      bodyColor: acc.bodyColor,
      accessory: acc.accessory,
      eyeStyle: acc.eyeStyle,
      eyeColor: acc.eyeColor,
    };
    liveByHandle.set(normalizeHandle(acc.handle).toLowerCase(), card);
    if (DUEL_ALLOWED_LEVELS.has(acc.level.toUpperCase())) {
      ensurePlayer(card, acc.handle, acc.level, true);
    }
  }

  // Sumamos cada duelo completado real (+30 victoria, +15 empate), priorizando siempre la personalización viva
  for (const duel of completed) {
    const liveCh = liveByHandle.get(normalizeHandle(duel.challenger_handle).toLowerCase());
    const liveOp = duel.opponent_handle ? liveByHandle.get(normalizeHandle(duel.opponent_handle).toLowerCase()) : undefined;
    const ch = ensurePlayer(liveCh ?? duel.challenger_json, duel.challenger_handle, duel.level, Boolean(liveCh));
    const op = duel.opponent_handle
      ? ensurePlayer(liveOp ?? duel.opponent_json, duel.opponent_handle, duel.level, Boolean(liveOp))
      : null;
    const winner = duel.winner_handle ? normalizeHandle(duel.winner_handle) : null;

    ch.played += 1;
    ch.scoreSum += duel.challenger_score ?? 0;
    if (winner === null) ch.ties += 1;
    else if (winner === ch.handle) ch.wins += 1;
    else ch.losses += 1;

    if (op) {
      op.played += 1;
      op.scoreSum += duel.opponent_score ?? 0;
      if (winner === null) op.ties += 1;
      else if (winner === op.handle) op.wins += 1;
      else op.losses += 1;
    }
  }

  const entries: DuelLeaderboardEntry[] = Array.from(byHandle.values())
    .filter((p) => filterByLevel === 'ALL' || p.level.toUpperCase() === filterByLevel)
    .map((p) => {
      const rankPoints = p.wins * DUEL_WIN_POINTS + p.ties * DUEL_TIE_POINTS;
      const avgScore = p.played > 0 ? Math.round(p.scoreSum / p.played) : 0;
      return {
        handle: p.handle,
        playerName: p.playerName,
        level: p.level,
        bakiShape: p.bakiShape,
        bodyColor: p.bodyColor,
        accessory: p.accessory,
        eyeStyle: p.eyeStyle,
        eyeColor: p.eyeColor,
        rankPoints,
        wins: p.wins,
        ties: p.ties,
        losses: p.losses,
        played: p.played,
        avgScore,
        tier: tierForDuelPoints(rankPoints),
      };
    })
    .sort(
      (a, b) =>
        b.rankPoints - a.rankPoints ||
        b.wins - a.wins ||
        b.avgScore - a.avgScore ||
        b.played - a.played ||
        a.playerName.localeCompare(b.playerName)
    )
    .slice(0, 60);

  return {
    winPoints: DUEL_WIN_POINTS,
    tiePoints: DUEL_TIE_POINTS,
    levelFilter: filterByLevel,
    entries,
    backend: cloudAccountBackend(),
  };
}

export async function submitDuelResult(input: {
  handle?: unknown;
  pin?: unknown;
  duelId?: unknown;
  rounds?: unknown;
}): Promise<DuelStoreResult<DuelRecord>> {
  const auth = await verifyAccountCredentials(input.handle, input.pin);
  if (!auth.ok) return auth;
  const me = auth.data;

  const duel = await findDuelById(String(input.duelId ?? '').trim());
  if (!duel) {
    return { ok: false, status: 404, code: 'duel_not_found', error: 'Duelo no encontrado.' };
  }

  const rounds = sanitizeRounds(input.rounds);
  if (!rounds) {
    return { ok: false, status: 400, code: 'invalid_rounds', error: 'Resultados de rondas inválidos.' };
  }
  const totalScore = rounds.reduce((s, r) => s + r.score, 0);

  const isChallenger = duel.challenger_handle.toLowerCase() === me.handle.toLowerCase();
  const isOpponent = duel.opponent_handle?.toLowerCase() === me.handle.toLowerCase();
  if (!isChallenger && !isOpponent) {
    return { ok: false, status: 403, code: 'not_participant', error: 'No eres parte de este duelo.' };
  }

  // Impide sobrescribir un resultado ya enviado (anti-trampa)
  if ((isChallenger && duel.challenger_score !== null) || (isOpponent && duel.opponent_score !== null)) {
    return { ok: true, data: duel };
  }

  const now = new Date().toISOString();
  const myPatch: Partial<DuelRecord> = isChallenger
    ? {
        challenger_json: me,
        challenger_score: totalScore,
        challenger_rounds: rounds,
        updated_at: now,
      }
    : {
        opponent_json: me,
        opponent_score: totalScore,
        opponent_rounds: rounds,
        updated_at: now,
      };

  const patched = await patchDuel(duel.id, myPatch);
  if (!patched) {
    return { ok: false, status: 404, code: 'duel_not_found', error: 'Duelo no encontrado.' };
  }

  if (patched.challenger_score !== null && patched.opponent_score !== null && patched.status !== 'completed') {
    const winner_handle =
      patched.challenger_score > patched.opponent_score
        ? patched.challenger_handle
        : patched.opponent_score > patched.challenger_score
          ? patched.opponent_handle
          : null;
    const completed = await patchDuel(duel.id, {
      status: 'completed',
      winner_handle,
      updated_at: new Date().toISOString(),
    });
    return { ok: true, data: await hydrateSingleDuel(completed ?? { ...patched, status: 'completed', winner_handle }) };
  }

  return { ok: true, data: await hydrateSingleDuel(patched) };
}
