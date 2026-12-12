import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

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
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        Accept: 'application/json',
      },
    });
    if (!res.ok) throw new Error(`Supabase lookup failed (${res.status})`);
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

async function saveRow(row: StoredCloudRow): Promise<void> {
  const sb = supabaseConfig();
  if (sb) {
    const res = await fetch(`${sb.url}/rest/v1/baki_accounts?on_conflict=handle`, {
      method: 'POST',
      headers: {
        apikey: sb.key,
        Authorization: `Bearer ${sb.key}`,
        'Content-Type': 'application/json',
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(row),
    });
    if (!res.ok) throw new Error(`Supabase upsert failed (${res.status})`);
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

  const existing = await findRowByIdentifier(handle);
  if (existing) {
    if (!verifyPin(pin, existing.pin_salt, existing.pin_hash)) {
      return {
        ok: false,
        status: 409,
        code: 'handle_taken',
        error: `El usuario ${handle} ya existe. Inicia sesión con tu PIN o elige otro @usuario.`,
      };
    }
    // Si ya existe con el mismo PIN, sincronizamos sin sobrescribir con un estado vacío.
    const mergedRow: StoredCloudRow = {
      ...existing,
      account_json: stripPinFromAccount(input.account),
      progress_json: input.progress,
      pet_json: input.pet,
      stats_json: input.stats,
      updated_at: new Date().toISOString(),
    };
    await saveRow(mergedRow);
    return { ok: true, data: rowToBundle(mergedRow), backend: cloudAccountBackend() };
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

  const updatedAtIso = new Date().toISOString();
  const updated: StoredCloudRow = {
    ...existing,
    player_name: String(input.playerName ?? existing.player_name).trim().slice(0, 60) || existing.player_name,
    account_json: stripPinFromAccount(input.account),
    progress_json: input.progress,
    pet_json: input.pet,
    stats_json: input.stats,
    updated_at: updatedAtIso,
  };
  await saveRow(updated);
  return { ok: true, data: { updatedAt: Date.parse(updatedAtIso) }, backend: cloudAccountBackend() };
}
