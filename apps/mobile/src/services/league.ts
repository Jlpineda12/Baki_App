import type { BakiShapeId } from '@lingopulse/shared';
import { apiHeaders, getApiBaseUrl } from './config';

export type LeagueBandId = 'A1-A2' | 'B1-B2' | 'C1-C2';

export interface LiveLeagueEntry {
  handle: string;
  playerName: string;
  level: string;
  band: LeagueBandId;
  weekXp: number;
  totalXp: number;
  streak: number;
  bakiShape: BakiShapeId;
  bodyColor: string;
  accessory?: string;
  eyeStyle?: string;
  eyeColor?: string;
}

export interface LiveLeagueResponse {
  ok: true;
  weekKey: string;
  bands: Record<LeagueBandId, LiveLeagueEntry[]>;
  totalPlayers: number;
}

export function leagueBandFor(level: string): LeagueBandId {
  const up = level.toUpperCase();
  if (up === 'C1' || up === 'C2') return 'C1-C2';
  if (up === 'B1' || up === 'B2') return 'B1-B2';
  return 'A1-A2';
}

export async function fetchLeagueStandings(
  weekKey: string
): Promise<{ ok: true; data: LiveLeagueResponse } | { ok: false; error: string }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/league/standings?week=${encodeURIComponent(weekKey)}`, {
      method: 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...apiHeaders(),
      },
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok || json.ok === false) {
      return {
        ok: false,
        error: typeof json.error === 'string' ? json.error : 'No pudimos cargar la liga en vivo.',
      };
    }
    // Respuesta incompleta (proxy, versión vieja del servidor…): nunca debe tumbar la pantalla.
    const rawBands = (json.bands ?? null) as Record<string, unknown> | null;
    if (!rawBands || typeof rawBands !== 'object') {
      return { ok: false, error: 'No pudimos cargar la liga en vivo.' };
    }
    const clean = (list: unknown): LiveLeagueEntry[] =>
      Array.isArray(list)
        ? (list as LiveLeagueEntry[]).filter((e) => e && typeof e.handle === 'string' && typeof e.playerName === 'string')
        : [];
    const bands: Record<LeagueBandId, LiveLeagueEntry[]> = {
      'A1-A2': clean(rawBands['A1-A2']),
      'B1-B2': clean(rawBands['B1-B2']),
      'C1-C2': clean(rawBands['C1-C2']),
    };
    return { ok: true, data: { ...(json as unknown as LiveLeagueResponse), bands } };
  } catch {
    return { ok: false, error: 'Sin conexión para actualizar la tabla de la liga.' };
  } finally {
    clearTimeout(timer);
  }
}
