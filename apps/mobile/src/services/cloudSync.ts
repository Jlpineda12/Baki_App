import { apiHeaders, getApiBaseUrl } from './config';

export interface CloudBundlePayload {
  account: Record<string, unknown>;
  progress: Record<string, unknown>;
  pet: Record<string, unknown>;
  stats: Record<string, unknown>;
  updatedAt: number;
}

export type CloudSyncResponse<T = CloudBundlePayload> =
  | { ok: true; data: T }
  | { ok: false; offline?: boolean; code?: string; error: string };

const TIMEOUT_MS = 6500;

async function postCloud<T>(path: string, body: Record<string, unknown>): Promise<CloudSyncResponse<T>> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...apiHeaders(),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || json.ok === false) {
      // Un fallo del servidor (5xx) no es culpa del usuario: se trata como "sin conexión"
      // para no bloquear el registro ni el progreso; se sincroniza más tarde.
      const serverDown = res.status >= 500;
      return {
        ok: false,
        offline: serverDown || undefined,
        code: typeof json.code === 'string' ? json.code : `http_${res.status}`,
        error:
          typeof json.error === 'string'
            ? json.error
            : res.status === 401
              ? 'PIN incorrecto.'
              : serverDown
                ? 'Sin conexión con el servidor para sincronizar la cuenta.'
                : 'No pudimos conectar con el servidor de cuentas.',
      };
    }
    return { ok: true, data: json as unknown as T };
  } catch {
    return {
      ok: false,
      offline: true,
      error: 'Sin conexión con el servidor para sincronizar la cuenta.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export function cloudCheckAvailability(
  handle: string,
  playerName: string
): Promise<CloudSyncResponse<{ available: boolean; code?: string; error?: string }>> {
  return postCloud<{ available: boolean; code?: string; error?: string }>('/api/accounts/check', {
    handle,
    playerName,
  });
}

export function cloudRegister(payload: {
  handle: string;
  playerName: string;
  pin: string;
  account: Record<string, unknown>;
  progress: Record<string, unknown>;
  pet: Record<string, unknown>;
  stats: Record<string, unknown>;
}): Promise<CloudSyncResponse<CloudBundlePayload>> {
  return postCloud<CloudBundlePayload>('/api/accounts/register', payload);
}

export function cloudLogin(identifier: string, pin: string): Promise<CloudSyncResponse<CloudBundlePayload>> {
  return postCloud<CloudBundlePayload>('/api/accounts/login', { identifier, pin });
}

export function cloudSync(payload: {
  handle: string;
  playerName: string;
  pin: string;
  account: Record<string, unknown>;
  progress: Record<string, unknown>;
  pet: Record<string, unknown>;
  stats: Record<string, unknown>;
}): Promise<CloudSyncResponse<{ updatedAt: number }>> {
  return postCloud<{ updatedAt: number }>('/api/accounts/sync', payload);
}
