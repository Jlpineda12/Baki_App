import { useSyncExternalStore } from 'react';
import { apiHeaders, getApiBaseUrl } from './config';

/**
 * ¿Responde el servidor de IA? Se pregunta rápido (2,5 s) y se recuerda un rato.
 *
 * Con la app instalada, el servidor (el Mac de casa o la nube) puede no estar disponible: fuera de la
 * Wi-Fi, con el Mac apagado o sin cobertura. Sin esta comprobación, cada voz, transcripción o
 * corrección esperaba su propio tiempo límite (hasta minutos) antes de usar el modo sin conexión.
 */

const OK_TTL_MS = 60_000;
const DOWN_TTL_MS = 20_000;
const PROBE_TIMEOUT_MS = 2500;

let state: { up: boolean; checkedAt: number } | null = null;
let probe: Promise<boolean> | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function fresh(): boolean | null {
  if (!state) return null;
  const ttl = state.up ? OK_TTL_MS : DOWN_TTL_MS;
  return Date.now() - state.checkedAt < ttl ? state.up : null;
}

function set(up: boolean) {
  const changed = state?.up !== up;
  state = { up, checkedAt: Date.now() };
  if (changed) notify();
}

/** true si el servidor respondió hace poco o responde ahora. Nunca lanza. */
export function isServerReachable(): Promise<boolean> {
  const known = fresh();
  if (known !== null) return Promise.resolve(known);
  probe ??= (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/health`, { headers: apiHeaders(), signal: controller.signal });
      set(res.ok);
    } catch {
      set(false);
    } finally {
      clearTimeout(timer);
      probe = null;
    }
    return state?.up ?? false;
  })();
  return probe;
}

/** Vuelve a preguntar ya (botón "Comprobar" de Ajustes). */
export function recheckServer(): Promise<boolean> {
  state = null;
  return isServerReachable();
}

/** Una petición real falló por red: se deja de esperar al servidor un rato. */
export function markServerDown() {
  set(false);
}

/** Una petición real funcionó. */
export function markServerUp() {
  set(true);
}

/** Estado para la interfaz: true/false o null si aún no se sabe. */
export function useServerReachable(): boolean | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state?.up ?? null,
    () => null
  );
}
