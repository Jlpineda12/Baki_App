import {
  buildLocalFeedback,
  type CoachFeedback,
  type CoachRequest,
} from '@lingopulse/shared';

import { apiHeaders, getApiBaseUrl } from './config';
import { ensureAiConsent } from './aiConsent';
import { isServerReachable, markServerDown } from './serverStatus';

export type CoachEngine = 'claude' | 'local';

async function fetchJson<T>(path: string, init: RequestInit, timeoutMs: number): Promise<T> {
  if (!(await ensureAiConsent())) throw new Error('ai_consent_denied');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...apiHeaders(), ...(init.headers ?? {}) },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

/** ¿El backend tiene IA activa? Si no hay backend, se usa el motor local. */
export async function getCoachEngine(): Promise<CoachEngine> {
  try {
    const status = await fetchJson<{ aiEnabled: boolean }>('/api/coach/status', { method: 'GET' }, 1500);
    return status.aiEnabled ? 'claude' : 'local';
  } catch {
    return 'local';
  }
}

/**
 * Pide feedback al backend (IA si está activa) y, si no responde, usa el
 * motor local con las mismas reglas compartidas. Nunca deja al usuario sin feedback.
 */
export async function getCoachFeedback(req: CoachRequest): Promise<CoachFeedback> {
  // Sin servidor: corrector local al instante, sin esperar un minuto.
  if (!(await isServerReachable())) return buildLocalFeedback(req);
  try {
    return await fetchJson<CoachFeedback>(
      '/api/coach/feedback',
      { method: 'POST', body: JSON.stringify(req) },
      // El servidor se rinde antes (~45-50 s) y responde con el corrector local.
      65_000
    );
  } catch (err) {
    if (err instanceof TypeError) markServerDown();
    return buildLocalFeedback(req);
  }
}
