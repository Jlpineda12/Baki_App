import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

export interface PublicPlayerCard {
  handle: string;
  playerName: string;
  level: string;
  xp: number;
  bakiShape: string;
  bodyColor: string;
  accessory?: string;
  eyeStyle?: string;
  eyeColor?: string;
}

export interface CloudAccountBundle {
  account: Record<string, unknown>;
  progress: Record<string, unknown>;
  pet: Record<string, unknown>;
  stats: Record<string, unknown>;
  updatedAt: number;
}

interface StoredCloudRow {
  handle: string;
  account_id: string;
  player_name: string;
  pin_hash: string;
  pin_salt: string;
  account_json: Record<string, unknown>;
  progress_json: Record<string, unknown>;
  pet_json: Record<string, unknown>;
  stats_json: Record<string, unknown>;
  updated_at: string;
}

export type AccountStoreResult<T = CloudAccountBundle> =
  | { ok: true; data: T; backend: 'supabase' | 'file' }
  | { ok: false; status: number; code: string; error: string };

const MAX_PAYLOAD_BYTES = 256 * 1024;
const SCRYPT_KEYLEN = 32;

export function normalizeHandle(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/^@+/, '').replace(/\s+/g, '');
  if (!cleaned) return '';
  return `@${cleaned.slice(0, 48)}`;
}

export function normalizePin(raw: unknown): string {
  return String(raw ?? '').replace(/\D/g, '').trim().slice(0, 8);
}

function hashPin(pin: string, saltHex: string): string {
  return scryptSync(pin, saltHex, SCRYPT_KEYLEN).toString('hex');
}

function verifyPin(pin: string, saltHex: string, expectedHashHex: string): boolean {
  if (!pin || !saltHex || !expectedHashHex) return false;
  const computed = Buffer.from(hashPin(pin, saltHex), 'hex');
  const expected = Buffer.from(expectedHashHex, 'hex');
  return computed.length === expected.length && timingSafeEqual(computed, expected);
}

function stripPinFromAccount(account: Record<string, unknown>): Record<string, unknown> {
  const copy = { ...account };
  delete copy.pin;
  return copy;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function checkPayloadSize(payload: unknown): boolean {
  try {
    return Buffer.byteLength(JSON.stringify(payload), 'utf8') <= MAX_PAYLOAD_BYTES;
  } catch {
    return false;
  }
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

export function supabaseHeaders(key: string, extra: Record<string, string> = {}): Record<string, string> {
  // Las llaves nuevas `sb_secret_...` de Supabase NO son JWT y deben enviarse solo en `apikey`
  // (enviarlas en `Authorization: Bearer` hace que PostgREST devuelva 401/403).
  if (key.startsWith('sb_secret_')) {
    return { apikey: key, ...extra };
  }
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra };
}

export function cloudAccountBackend(): 'supabase' | 'file' {
  return supabaseConfig() ? 'supabase' : 'file';
}

function fileStorePath(): string {
  const custom = process.env.ACCOUNT_STORE_FILE?.trim();
  if (custom) return custom;
  const dataDir = process.env.DATA_DIR?.trim();
  if (dataDir) return join(dataDir, 'baki-accounts.json');
  return join(tmpdir(), 'baki-accounts.json');
}

let fileQueue: Promise<void> = Promise.resolve();

function withFileLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = fileQueue.then(fn, fn);
  fileQueue = run.then(
    () => undefined,
    () => undefined
  );
  return run;
}

async function readLocalMap(): Promise<Record<string, StoredCloudRow>> {
  const p = fileStorePath();
  try {
    const raw = await readFile(p, 'utf8');
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? (parsed as Record<string, StoredCloudRow>) : {};
  } catch {
    return {};
  }
}

async function writeLocalMap(map: Record<string, StoredCloudRow>): Promise<void> {
  const p = fileStorePath();
  await mkdir(dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, JSON.stringify(map), 'utf8');
  await rename(tmp, p);
}

async function findRowByIdentifier(identifier: string): Promise<StoredCloudRow | null> {
  const trimmed = identifier.trim();
  if (!trimmed) return null;
  const handle = normalizeHandle(trimmed);
  const nameLower = trimmed.toLowerCase();

  const sb = supabaseConfig();
  if (sb) {
    const query = `or=(handle.eq.${encodeURIComponent(handle)},player_name.ilike.${encodeURIComponent(trimmed)})&limit=1`;
    const res = await fetch(`${sb.url}/rest/v1/baki_accounts?${query}`, {
      headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase lookup failed (${res.status}): ${detail}`);
    }
    const rows = (await res.json()) as StoredCloudRow[];
    return rows[0] ?? null;
  }

  const map = await readLocalMap();
  if (map[handle]) return map[handle]!;
  for (const row of Object.values(map)) {
    if (row.handle.toLowerCase() === handle || row.player_name.toLowerCase() === nameLower) {
      return row;
    }
  }
  return null;
}

async function findConflictRow(
  handle: string,
  playerName: string
): Promise<{ row: StoredCloudRow; reason: 'handle_taken' | 'name_taken' } | null> {
  const cleanHandle = normalizeHandle(handle);
  const cleanName = playerName.trim();
  const cleanNameLower = cleanName.toLowerCase();
  const nameAsHandle = normalizeHandle(cleanName);

  const sb = supabaseConfig();
  if (sb) {
    const clauses: string[] = [];
    if (cleanHandle) clauses.push(`handle.eq.${encodeURIComponent(cleanHandle)}`);
    if (nameAsHandle && nameAsHandle !== cleanHandle) {
      clauses.push(`handle.eq.${encodeURIComponent(nameAsHandle)}`);
    }
    if (cleanName) clauses.push(`player_name.ilike.${encodeURIComponent(cleanName)}`);
    if (clauses.length === 0) return null;
    const query = `or=(${clauses.join(',')})&limit=5`;
    const res = await fetch(`${sb.url}/rest/v1/baki_accounts?${query}`, {
      headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase conflict check failed (${res.status}): ${detail}`);
    }
    const rows = (await res.json()) as StoredCloudRow[];
    for (const r of rows) {
      if (r.handle.toLowerCase() === cleanHandle) return { row: r, reason: 'handle_taken' };
    }
    for (const r of rows) {
      if (r.player_name.trim().toLowerCase() === cleanNameLower || r.handle.toLowerCase() === nameAsHandle) {
        return { row: r, reason: 'name_taken' };
      }
    }
    return null;
  }

  const map = await readLocalMap();
  if (cleanHandle && map[cleanHandle]) {
    return { row: map[cleanHandle]!, reason: 'handle_taken' };
  }
  for (const row of Object.values(map)) {
    if (cleanHandle && row.handle.toLowerCase() === cleanHandle) {
      return { row, reason: 'handle_taken' };
    }
    if (
      cleanNameLower &&
      (row.player_name.trim().toLowerCase() === cleanNameLower || (nameAsHandle && row.handle.toLowerCase() === nameAsHandle))
    ) {
      return { row, reason: 'name_taken' };
    }
  }
  return null;
}

export async function checkAccountAvailability(input: {
  handle?: unknown;
  playerName?: unknown;
}): Promise<
  | { ok: true; available: true }
  | { ok: true; available: false; code: 'handle_taken' | 'name_taken'; error: string }
  | { ok: false; status: number; code: string; error: string }
> {
  const playerName = String(input.playerName ?? '').trim().slice(0, 60);
  const handle = normalizeHandle(String(input.handle ?? playerName));
  if (!playerName || !handle) {
    return { ok: false, status: 400, code: 'invalid_handle', error: 'Escribe un nombre de usuario válido.' };
  }
  const conflict = await findConflictRow(handle, playerName);
  if (!conflict) {
    return { ok: true, available: true };
  }
  if (conflict.reason === 'handle_taken') {
    return {
      ok: true,
      available: false,
      code: 'handle_taken',
      error: `El usuario ${handle} ya está en uso. Elige otro nombre o inicia sesión con tu PIN.`,
    };
  }
  return {
    ok: true,
    available: false,
    code: 'name_taken',
    error: `El nombre "${playerName}" ya está registrado. Elige un nombre único o inicia sesión.`,
  };
}

async function saveRow(row: StoredCloudRow): Promise<void> {
  const sb = supabaseConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/baki_accounts?on_conflict=handle`, {
      method: 'POST',
      headers: supabaseHeaders(sb.key, {
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      }),
      body: JSON.stringify(row),
    });
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase upsert failed (${res.status}): ${detail}`);
    }
    return;
  }

  await withFileLock(async () => {
    const map = await readLocalMap();
    map[row.handle] = row;
    await writeLocalMap(map);
  });
}

function rowToBundle(row: StoredCloudRow): CloudAccountBundle {
  return {
    account: row.account_json,
    progress: row.progress_json,
    pet: row.pet_json,
    stats: row.stats_json,
    updatedAt: Date.parse(row.updated_at) || Date.now(),
  };
}

export async function registerCloudAccount(input: {
  handle?: unknown;
  playerName?: unknown;
  pin?: unknown;
  account?: unknown;
  progress?: unknown;
  pet?: unknown;
  stats?: unknown;
}): Promise<AccountStoreResult> {
  const playerName = String(input.playerName ?? '').trim().slice(0, 60);
  const handle = normalizeHandle(String(input.handle ?? playerName));
  const pin = normalizePin(input.pin);

  if (!playerName || !handle) {
    return { ok: false, status: 400, code: 'invalid_handle', error: 'Nombre o @usuario inválido.' };
  }
  if (pin.length < 4) {
    return { ok: false, status: 400, code: 'invalid_pin', error: 'El PIN debe tener al menos 4 dígitos.' };
  }
  if (
    !isPlainObject(input.account) ||
    !isPlainObject(input.progress) ||
    !isPlainObject(input.pet) ||
    !isPlainObject(input.stats)
  ) {
    return { ok: false, status: 400, code: 'invalid_payload', error: 'Datos de cuenta incompletos.' };
  }
  if (!checkPayloadSize({ account: input.account, progress: input.progress, pet: input.pet, stats: input.stats })) {
    return { ok: false, status: 413, code: 'payload_too_large', error: 'Datos de cuenta demasiado grandes.' };
  }

  const conflict = await findConflictRow(handle, playerName);
  if (conflict) {
    if (conflict.reason === 'handle_taken') {
      return {
        ok: false,
        status: 409,
        code: 'handle_taken',
        error: `El usuario ${handle} ya existe. Elige otro nombre de usuario o inicia sesión con tu PIN.`,
      };
    }
    return {
      ok: false,
      status: 409,
      code: 'name_taken',
      error: `El nombre "${playerName}" ya está en uso. Elige otro nombre de usuario o inicia sesión.`,
    };
  }

  const salt = randomBytes(16).toString('hex');
  const row: StoredCloudRow = {
    handle,
    account_id: String(input.account.id ?? `player-${Date.now()}`).slice(0, 80),
    player_name: playerName,
    pin_salt: salt,
    pin_hash: hashPin(pin, salt),
    account_json: stripPinFromAccount(input.account),
    progress_json: input.progress,
    pet_json: input.pet,
    stats_json: input.stats,
    updated_at: new Date().toISOString(),
  };

  await saveRow(row);
  return { ok: true, data: rowToBundle(row), backend: cloudAccountBackend() };
}

export async function loginCloudAccount(input: {
  identifier?: unknown;
  pin?: unknown;
}): Promise<AccountStoreResult> {
  const identifier = String(input.identifier ?? '').trim();
  const pin = normalizePin(input.pin);
  if (!identifier) {
    return { ok: false, status: 400, code: 'missing_identifier', error: 'Escribe tu nombre o @usuario.' };
  }
  if (pin.length < 4) {
    return { ok: false, status: 400, code: 'invalid_pin', error: 'Ingresa tu PIN de al menos 4 dígitos.' };
  }

  const row = await findRowByIdentifier(identifier);
  if (!row) {
    return {
      ok: false,
      status: 404,
      code: 'not_found',
      error: 'No encontramos esa cuenta en la nube. Verifica tu @usuario o créala primero.',
    };
  }
  if (!verifyPin(pin, row.pin_salt, row.pin_hash)) {
    return { ok: false, status: 401, code: 'wrong_pin', error: 'PIN incorrecto. Inténtalo de nuevo.' };
  }
  return { ok: true, data: rowToBundle(row), backend: cloudAccountBackend() };
}

export async function syncCloudAccount(input: {
  handle?: unknown;
  playerName?: unknown;
  pin?: unknown;
  account?: unknown;
  progress?: unknown;
  pet?: unknown;
  stats?: unknown;
}): Promise<AccountStoreResult<{ updatedAt: number }>> {
  const handle = normalizeHandle(String(input.handle ?? ''));
  const pin = normalizePin(input.pin);
  if (!handle || pin.length < 4) {
    return { ok: false, status: 400, code: 'invalid_credentials', error: 'Faltan @usuario o PIN.' };
  }
  if (
    !isPlainObject(input.account) ||
    !isPlainObject(input.progress) ||
    !isPlainObject(input.pet) ||
    !isPlainObject(input.stats)
  ) {
    return { ok: false, status: 400, code: 'invalid_payload', error: 'Datos incompletos para sincronizar.' };
  }
  if (!checkPayloadSize({ account: input.account, progress: input.progress, pet: input.pet, stats: input.stats })) {
    return { ok: false, status: 413, code: 'payload_too_large', error: 'Datos demasiado grandes.' };
  }

  const existing = await findRowByIdentifier(handle);
  if (!existing) {
    // Auto-registra cuentas creadas localmente antes de la nube si tienen PIN válido.
    const created = await registerCloudAccount({
      handle,
      playerName: input.playerName ?? input.account.playerName ?? handle.slice(1),
      pin,
      account: input.account,
      progress: input.progress,
      pet: input.pet,
      stats: input.stats,
    });
    if (!created.ok) return created;
    return { ok: true, data: { updatedAt: created.data.updatedAt }, backend: created.backend };
  }

  if (!verifyPin(pin, existing.pin_salt, existing.pin_hash)) {
    return { ok: false, status: 401, code: 'wrong_pin', error: 'PIN incorrecto para sincronizar.' };
  }

  const requestedName = String(input.playerName ?? existing.player_name).trim().slice(0, 60) || existing.player_name;
  let nextPlayerName = existing.player_name;
  if (requestedName.toLowerCase() !== existing.player_name.trim().toLowerCase()) {
    const nameConflict = await findConflictRow('', requestedName);
    if (!nameConflict || nameConflict.row.handle.toLowerCase() === existing.handle.toLowerCase()) {
      nextPlayerName = requestedName;
    }
  }

  const updatedAtIso = new Date().toISOString();
  const updated: StoredCloudRow = {
    ...existing,
    player_name: nextPlayerName,
    account_json: stripPinFromAccount(input.account),
    progress_json: input.progress,
    pet_json: input.pet,
    stats_json: input.stats,
    updated_at: updatedAtIso,
  };
  await saveRow(updated);
  return { ok: true, data: { updatedAt: Date.parse(updatedAtIso) }, backend: cloudAccountBackend() };
}

function rowToPublicCard(row: StoredCloudRow): PublicPlayerCard {
  const prog = isPlainObject(row.progress_json) ? row.progress_json : {};
  const pet = isPlainObject(row.pet_json) ? row.pet_json : {};
  const level = typeof prog.level === 'string' ? prog.level : 'A1';
  const xp = typeof prog.xp === 'number' && Number.isFinite(prog.xp) ? Math.max(0, Math.round(prog.xp)) : 0;
  const bakiShape = typeof pet.bakiShape === 'string' && pet.bakiShape ? pet.bakiShape : 'chocoramo';
  const bodyColor = typeof pet.bodyColor === 'string' && pet.bodyColor ? pet.bodyColor : '#6D4AFF';
  const accessory = typeof pet.accessory === 'string' && pet.accessory ? pet.accessory : 'none';
  const eyeStyle = typeof pet.eyeStyle === 'string' && pet.eyeStyle ? pet.eyeStyle : 'round';
  const eyeColor = typeof pet.eyeColor === 'string' && pet.eyeColor ? pet.eyeColor : undefined;
  return {
    handle: row.handle,
    playerName: row.player_name,
    level,
    xp,
    bakiShape,
    bodyColor,
    accessory,
    eyeStyle,
    eyeColor,
  };
}

/** Verifica credenciales de un estudiante para acciones autenticadas (ej. Duelos 1v1). */
export async function verifyAccountCredentials(
  identifier: unknown,
  pinRaw: unknown
): Promise<AccountStoreResult<PublicPlayerCard>> {
  const idStr = String(identifier ?? '').trim();
  const pin = normalizePin(pinRaw);
  if (!idStr || pin.length < 4) {
    return { ok: false, status: 401, code: 'invalid_credentials', error: 'Inicia sesión con tu @usuario y PIN.' };
  }
  const row = await findRowByIdentifier(idStr);
  if (!row) {
    return { ok: false, status: 404, code: 'not_found', error: 'Sincroniza tu cuenta primero para jugar duelos.' };
  }
  if (!verifyPin(pin, row.pin_salt, row.pin_hash)) {
    return { ok: false, status: 401, code: 'wrong_pin', error: 'PIN incorrecto.' };
  }
  return { ok: true, data: rowToPublicCard(row), backend: cloudAccountBackend() };
}

/** Busca el perfil público de un compañero por @usuario (nunca devuelve PIN ni progreso privado). */
export async function findPublicPlayer(identifier: unknown): Promise<PublicPlayerCard | null> {
  const row = await findRowByIdentifier(String(identifier ?? '').trim());
  return row ? rowToPublicCard(row) : null;
}

/**
 * Carga en lote los perfiles públicos más recientes (forma, color, accesorio, ojos y color de ojos)
 * para un conjunto de @handles. Permite que en Duelos, Invitaciones y Rankings todos vean siempre
 * la personalización actual de cada compañero.
 */
export async function listPublicPlayersByHandles(handles: string[]): Promise<Map<string, PublicPlayerCard>> {
  const cleanSet = new Set<string>();
  for (const h of handles) {
    const norm = normalizeHandle(h);
    if (norm) cleanSet.add(norm);
  }
  const out = new Map<string, PublicPlayerCard>();
  if (cleanSet.size === 0) return out;

  const sb = supabaseConfig();
  if (sb) {
    const list = Array.from(cleanSet)
      .slice(0, 100)
      .map((h) => `"${h.replace(/"/g, '')}"`)
      .join(',');
    const res = await fetch(
      `${sb.url}/rest/v1/baki_accounts?select=handle,player_name,progress_json,pet_json,updated_at&handle=in.(${encodeURIComponent(list)})`,
      {
        headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
      }
    );
    if (res.ok) {
      const rows = (await res.json()) as StoredCloudRow[];
      for (const r of rows) {
        const card = rowToPublicCard(r);
        out.set(card.handle.toLowerCase(), card);
      }
      return out;
    }
  }

  const map = await readLocalMap();
  for (const row of Object.values(map)) {
    const key = row.handle.toLowerCase();
    if (cleanSet.has(key)) {
      out.set(key, rowToPublicCard(row));
    }
  }
  return out;
}

export type LeagueBandId = 'A1-A2' | 'B1-B2' | 'C1-C2';

export interface LeaguePlayerEntry {
  handle: string;
  playerName: string;
  level: string;
  band: LeagueBandId;
  weekXp: number;
  totalXp: number;
  streak: number;
  bakiShape: string;
  bodyColor: string;
  accessory?: string;
  eyeStyle?: string;
  eyeColor?: string;
}

export function leagueBandForLevel(level: string): LeagueBandId {
  const up = level.toUpperCase();
  if (up === 'C1' || up === 'C2') return 'C1-C2';
  if (up === 'B1' || up === 'B2') return 'B1-B2';
  return 'A1-A2';
}

function rowToLeagueEntry(row: StoredCloudRow, weekKey: string): LeaguePlayerEntry {
  const prog = isPlainObject(row.progress_json) ? row.progress_json : {};
  const pet = isPlainObject(row.pet_json) ? row.pet_json : {};
  const level = typeof prog.level === 'string' ? prog.level : 'A1';
  const totalXp = typeof prog.xp === 'number' && Number.isFinite(prog.xp) ? Math.max(0, Math.round(prog.xp)) : 0;
  const streak = typeof prog.streak === 'number' && Number.isFinite(prog.streak) ? Math.max(0, Math.round(prog.streak)) : 0;
  const weeklyMap = isPlainObject(prog.weeklyXp) ? prog.weeklyXp : {};
  const rawWeekXp = weeklyMap[weekKey];
  const weekXp = typeof rawWeekXp === 'number' && Number.isFinite(rawWeekXp) ? Math.max(0, Math.round(rawWeekXp)) : 0;
  const bakiShape = typeof pet.bakiShape === 'string' && pet.bakiShape ? pet.bakiShape : 'chocoramo';
  const bodyColor = typeof pet.bodyColor === 'string' && pet.bodyColor ? pet.bodyColor : '#6D4AFF';
  const accessory = typeof pet.accessory === 'string' && pet.accessory ? pet.accessory : 'none';
  const eyeStyle = typeof pet.eyeStyle === 'string' && pet.eyeStyle ? pet.eyeStyle : 'round';
  const eyeColor = typeof pet.eyeColor === 'string' && pet.eyeColor ? pet.eyeColor : undefined;
  return {
    handle: row.handle,
    playerName: row.player_name,
    level,
    band: leagueBandForLevel(level),
    weekXp,
    totalXp,
    streak,
    bakiShape,
    bodyColor,
    accessory,
    eyeStyle,
    eyeColor,
  };
}

/**
 * Tabla real de Ligas por banda CEFR (A1+A2, B1+B2, C1+C2) desde la base de datos.
 * Nunca devuelve PINs, hashes ni datos privados.
 */
export async function listLeagueStandings(weekKey: string): Promise<{
  weekKey: string;
  bands: Record<LeagueBandId, LeaguePlayerEntry[]>;
  totalPlayers: number;
  backend: 'supabase' | 'file';
}> {
  const cleanWeek = String(weekKey ?? '').trim().slice(0, 16) || 'current';
  let rows: StoredCloudRow[] = [];
  const sb = supabaseConfig();
  if (sb) {
    const res = await fetch(
      `${sb.url}/rest/v1/baki_accounts?select=handle,player_name,progress_json,pet_json,updated_at&order=updated_at.desc&limit=250`,
      {
        headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
      }
    );
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase league lookup failed (${res.status}): ${detail}`);
    }
    rows = (await res.json()) as StoredCloudRow[];
  } else {
    rows = Object.values(await readLocalMap());
  }

  const bands: Record<LeagueBandId, LeaguePlayerEntry[]> = {
    'A1-A2': [],
    'B1-B2': [],
    'C1-C2': [],
  };
  for (const row of rows) {
    const entry = rowToLeagueEntry(row, cleanWeek);
    bands[entry.band].push(entry);
  }
  const sortEntries = (a: LeaguePlayerEntry, b: LeaguePlayerEntry) =>
    b.weekXp - a.weekXp || b.totalXp - a.totalXp || b.streak - a.streak || a.playerName.localeCompare(b.playerName);
  bands['A1-A2'].sort(sortEntries);
  bands['B1-B2'].sort(sortEntries);
  bands['C1-C2'].sort(sortEntries);

  return {
    weekKey: cleanWeek,
    bands,
    totalPlayers: rows.length,
    backend: cloudAccountBackend(),
  };
}

/** Lista estudiantes públicos del MISMO nivel CEFR (para retar en Duelos 1v1). */
export async function listPeersByLevel(level: string, excludeHandle: string, limit = 24): Promise<PublicPlayerCard[]> {
  const cleanExclude = normalizeHandle(excludeHandle);
  const sb = supabaseConfig();
  if (sb) {
    const res = await fetch(
      `${sb.url}/rest/v1/baki_accounts?select=handle,player_name,progress_json,pet_json,updated_at&order=updated_at.desc&limit=120`,
      {
        headers: supabaseHeaders(sb.key, { Accept: 'application/json' }),
      }
    );
    if (!res.ok) {
      const detail = (await res.text().catch(() => '')).slice(0, 200);
      throw new Error(`Supabase peers lookup failed (${res.status}): ${detail}`);
    }
    const rows = (await res.json()) as StoredCloudRow[];
    return rows
      .map(rowToPublicCard)
      .filter((c) => c.level === level && c.handle.toLowerCase() !== cleanExclude.toLowerCase())
      .slice(0, limit);
  }

  const map = await readLocalMap();
  return Object.values(map)
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at))
    .map(rowToPublicCard)
    .filter((c) => c.level === level && c.handle.toLowerCase() !== cleanExclude.toLowerCase())
    .slice(0, limit);
}
