import { Platform } from 'react-native';
import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import type { SupportedLocale } from '@lingopulse/shared';
import { stopBabble } from './babble';
import { apiHeaders, getApiBaseUrl } from './config';
import { initAppAudio } from './sfx';
import { registerSpeechPreempt, speakEnglishPhrase, stopSpeaking } from './speech';
import { isServerReachable, markServerDown } from './serverStatus';
import { getVoicePrefs } from './voicePrefs';

/**
 * Voz neuronal expresiva (Azure, SSML) para la mascota y las prácticas de inglés.
 * Garantiza reproducción de canal único: tocar cualquier otro audio, cambiar de pantalla
 * o abrir el micrófono cancela de inmediato descargas y audios previos sin dejar bloqueos.
 */

export interface NeuralSpeakOptions {
  pitch?: number;
  rate?: number;
  style?: 'cheerful' | 'friendly' | 'excited' | 'hopeful' | 'calm';
  /** Personaje Baki activo (p. ej. chocoramo, tinto, empanada) para usar su voz HD natural. */
  character?: string;
  deviceRate?: number;
  onStart?: () => void;
  onDone?: () => void;
}

let activeVoiceCharacter: string | undefined;
let ttsStatus: { enabled: boolean; until: number } | null = null;
let statusPromise: Promise<boolean> | null = null;

export function setActiveBakiVoiceCharacter(character?: string) {
  activeVoiceCharacter = character?.trim() || undefined;
}

/** Limpia el caché de disponibilidad (llamar al desbloquear código escolar o cambiar red). */
export function resetNeuralTtsCache() {
  ttsStatus = null;
  statusPromise = null;
}

export function neuralTtsAvailable(): Promise<boolean> {
  if (getVoicePrefs().voice === 'device') return Promise.resolve(false);
  if (ttsStatus && Date.now() < ttsStatus.until) {
    return ttsStatus.enabled ? isServerReachable() : Promise.resolve(false);
  }
  statusPromise ??= (async () => {
    try {
      if (!(await isServerReachable())) return false;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6000);
      const res = await fetch(`${getApiBaseUrl()}/api/tts/status`, { headers: apiHeaders(), signal: controller.signal });
      clearTimeout(timer);
      const enabled = res.ok && Boolean(((await res.json()) as { enabled?: boolean }).enabled);
      ttsStatus = { enabled, until: Date.now() + (enabled ? 5 * 60_000 : 10_000) };
      return enabled;
    } catch {
      markServerDown();
      return false;
    } finally {
      statusPromise = null;
    }
  })();
  return statusPromise;
}

let webAudio: HTMLAudioElement | null = null;
let player: AudioPlayer | null = null;
let activeFetch: AbortController | null = null;
let activeDone: (() => void) | null = null;
let slot = 0;
let generation = 0;
const cache = new Map<string, string>();
const externalStoppers = new Set<() => void>();

/** Registra otros reproductores (p. ej. reproducción de grabaciones del usuario) para detenerlos al cambiar de acción. */
export function registerExternalAudioStopper(stopper: () => void): () => void {
  externalStoppers.add(stopper);
  return () => externalStoppers.delete(stopper);
}

function stopNeuralOnly() {
  generation++;
  const fetchCtrl = activeFetch;
  activeFetch = null;
  try {
    fetchCtrl?.abort();
  } catch {
    // ignore
  }
  const el = webAudio;
  webAudio = null;
  try {
    if (el) {
      el.onended = null;
      el.onerror = null;
      el.onpause = null;
      el.pause();
      el.currentTime = 0;
    }
    player?.pause();
  } catch {
    // El reproductor ya estaba liberado.
  }
  const done = activeDone;
  activeDone = null;
  done?.();
}

// Si se llama directamente speakSequence/speakEnglishPhrase, también corta cualquier TTS neuronal o grabación previa.
registerSpeechPreempt(() => {
  stopNeuralOnly();
  stopBabble();
  for (const fn of externalStoppers) {
    try {
      fn();
    } catch {
      // ignore
    }
  }
});

/** Detiene absolutamente todo el audio activo: TTS neuronal, voz del dispositivo, balbuceo y grabaciones. */
export function stopAllAudio() {
  stopNeuralOnly();
  stopSpeaking();
  stopBabble();
  for (const fn of externalStoppers) {
    try {
      fn();
    } catch {
      // ignore
    }
  }
}

export function stopNeural() {
  stopAllAudio();
}

function base64ToBytes(b64: string): Uint8Array {
  const bin = globalThis.atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

const SLOTS = 24;
const MAX_CACHE = SLOTS - 4;

function forgetUrl(url: string) {
  for (const [key, value] of cache) {
    if (value !== url) continue;
    cache.delete(key);
    if (Platform.OS === 'web') URL.revokeObjectURL(value);
  }
}

function storeMp3(bytes: Uint8Array): string {
  if (Platform.OS === 'web') return URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'audio/mpeg' }));
  slot = (slot + 1) % SLOTS;
  const file = new File(Paths.cache, `baki-voice-${slot}.mp3`);
  forgetUrl(file.uri);
  file.create({ overwrite: true });
  file.write(bytes);
  return file.uri;
}

function once(fn?: () => void) {
  let called = false;
  return () => {
    if (called) return;
    called = true;
    fn?.();
  };
}

async function playUrl(url: string, opts: NeuralSpeakOptions, gen: number) {
  const done = once(() => {
    if (activeDone === done) activeDone = null;
    opts.onDone?.();
  });
  if (gen !== generation) return done();
  activeDone = done;
  opts.onStart?.();
  try {
    if (Platform.OS === 'web') {
      const el = new (window as unknown as { Audio: typeof Audio }).Audio(url);
      webAudio = el;
      el.onended = done;
      el.onerror = done;
      el.onpause = () => {
        if (webAudio !== el) done();
      };
      await el.play().catch(done);
      return;
    }
    await initAppAudio();
    if (gen !== generation) return done();
    player?.release();
    player = createAudioPlayer({ uri: url }, { keepAudioSessionActive: true });
    const sub = player.addListener('playbackStatusUpdate', (st) => {
      if (st.didJustFinish) {
        sub.remove();
        done();
      }
    });
    player.play();
  } catch {
    done();
  }
}

export function playSpeechBase64(b64: string, opts: NeuralSpeakOptions = {}) {
  stopAllAudio();
  const gen = generation;
  try {
    void playUrl(storeMp3(base64ToBytes(b64)), opts, gen);
  } catch {
    opts.onDone?.();
  }
}

export async function speakNeural(text: string, locale: SupportedLocale, opts: NeuralSpeakOptions = {}) {
  stopAllAudio();
  const gen = generation;
  const done = once(opts.onDone);
  const fallback = () => {
    if (gen !== generation) return done();
    speakEnglishPhrase(text, locale, {
      pitch: opts.pitch,
      rate: opts.deviceRate ?? opts.rate,
      onStart: opts.onStart,
      onDone: done,
    });
  };
  if (!text.trim()) return done();
  const character = opts.character ?? activeVoiceCharacter;
  const key = `${locale}|${character ?? ''}|${opts.style ?? 'cheerful'}|${opts.pitch ?? 1}|${opts.rate ?? 1}|${text}`;
  const cached = cache.get(key);
  if (cached) return playUrl(cached, { ...opts, onDone: done }, gen);
  activeDone = done;
  const available = await neuralTtsAvailable();
  if (gen !== generation) return done();
  if (!available) return fallback();
  const controller = new AbortController();
  activeFetch = controller;
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(`${getApiBaseUrl()}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...apiHeaders() },
      body: JSON.stringify({
        text,
        locale,
        style: opts.style ?? 'cheerful',
        pitch: opts.pitch,
        rate: opts.rate,
        character,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (activeFetch === controller) activeFetch = null;
    if (gen !== generation) return done();
    if (!res.ok) return fallback();
    const buf = await res.arrayBuffer();
    if (gen !== generation) return done();
    const url = storeMp3(new Uint8Array(buf));
    if (cache.size >= MAX_CACHE) forgetUrl(cache.values().next().value!);
    cache.set(key, url);
    if (gen !== generation) return done();
    return playUrl(url, { ...opts, onDone: done }, gen);
  } catch {
    clearTimeout(timer);
    if (activeFetch === controller) activeFetch = null;
    if (gen !== generation) return done();
    markServerDown();
    fallback();
  }
}

export function sayEnglish(
  text: string,
  locale: SupportedLocale,
  opts: { slow?: boolean; onStart?: () => void; onDone?: () => void } = {}
) {
  const base = opts.slow ? 0.72 : 1;
  if (getVoicePrefs().voice === 'device') {
    stopAllAudio();
    speakEnglishPhrase(text, locale, { rate: opts.slow ? 0.7 : 0.95, onStart: opts.onStart, onDone: opts.onDone });
    return;
  }
  void speakNeural(text, locale, {
    style: 'friendly',
    pitch: 1,
    rate: Math.max(0.5, Math.min(1.5, base * getVoicePrefs().speed)),
    deviceRate: opts.slow ? 0.7 : 0.95,
    onStart: opts.onStart,
    onDone: opts.onDone,
  });
}
