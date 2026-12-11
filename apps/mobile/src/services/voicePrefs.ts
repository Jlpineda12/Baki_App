import { useSyncExternalStore } from 'react';
import { loadJson, saveJson } from './storage';

/**
 * Preferencias de voz del jugador (Ajustes):
 *  - voice: 'natural' = voz neuronal del servidor (si responde) con respaldo a la del teléfono;
 *           'device'  = siempre la voz del teléfono (funciona sin conexión y sin esperas).
 *  - speed: multiplicador de velocidad para todo el inglés que suena en la app.
 */
export interface VoicePrefs {
  voice: 'natural' | 'device';
  speed: number;
}

export const VOICE_SPEEDS = [
  { value: 0.8, label: 'Lenta' },
  { value: 1, label: 'Normal' },
  { value: 1.15, label: 'Rápida' },
] as const;

const KEY = 'voice_prefs_v1';
const DEFAULTS: VoicePrefs = { voice: 'natural', speed: 1 };

let prefs: VoicePrefs = DEFAULTS;
const listeners = new Set<() => void>();

void loadJson<Partial<VoicePrefs>>(KEY, DEFAULTS).then((p) => {
  prefs = sanitize(p);
  listeners.forEach((l) => l());
});

function sanitize(p: Partial<VoicePrefs>): VoicePrefs {
  const speed = typeof p.speed === 'number' && p.speed >= 0.6 && p.speed <= 1.4 ? p.speed : DEFAULTS.speed;
  return { voice: p.voice === 'device' ? 'device' : 'natural', speed };
}

export function getVoicePrefs(): VoicePrefs {
  return prefs;
}

export function setVoicePrefs(patch: Partial<VoicePrefs>) {
  prefs = sanitize({ ...prefs, ...patch });
  void saveJson(KEY, prefs);
  listeners.forEach((l) => l());
}

export function useVoicePrefs(): VoicePrefs {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => prefs,
    () => prefs
  );
}
