import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import type { SupportedLocale } from '@lingopulse/shared';
import { initAppAudio } from './sfx';
import { getVoicePrefs } from './voicePrefs';

interface SpeakOptions {
  rate?: number;
  pitch?: number;
  /** Silencio entre fragmentos (ms). Sin él, se encadenan sin pausa. */
  gapMs?: number;
  /** Alterna acento US/UK entre la voz 0 y la voz 1 (listening B2+). */
  mixAccents?: boolean;
  onStart?: () => void;
  onDone?: () => void;
}

/** Cada reproducción nueva o stopSpeaking() invalida la anterior (corta pausas pendientes). */
let generation = 0;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let activeDone: (() => void) | null = null;
const extraStoppers = new Set<() => void>();

/** Permite que otros módulos de audio (neural TTS, grabaciones) se cancelen cuando empieza una nueva voz. */
export function registerSpeechPreempt(fn: () => void): () => void {
  extraStoppers.add(fn);
  return () => extraStoppers.delete(fn);
}

const hasWebSpeech = () =>
  Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window;

function webVoicesFor(locale: SupportedLocale): SpeechSynthesisVoice[] {
  const voices = window.speechSynthesis.getVoices();
  const exact = voices.filter((v) => v.lang.replace('_', '-') === locale);
  const sameLang = voices.filter((v) => v.lang.startsWith('en'));
  const pool = exact.length ? exact : sameLang;
  const score = (v: SpeechSynthesisVoice) =>
    /natural|neural|google|samantha|daniel|serena|karen|aria|jenny/i.test(v.name) ? 1 : 0;
  return [...pool].sort((a, b) => score(b) - score(a));
}

if (hasWebSpeech()) {
  window.speechSynthesis.getVoices();
}

function finishActive() {
  if (pendingTimer) {
    clearTimeout(pendingTimer);
    pendingTimer = null;
  }
  const done = activeDone;
  activeDone = null;
  done?.();
}

export function stopSpeaking() {
  generation++;
  finishActive();
  if (hasWebSpeech()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  } else {
    try {
      Speech.stop();
    } catch {
      // ignore
    }
  }
}

export function speakEnglishPhrase(
  text: string,
  locale: SupportedLocale,
  callbacks?: SpeakOptions
) {
  speakSequence([{ text }], locale, callbacks);
}

/**
 * Reproduce varios fragmentos seguidos. `voice` 0/1 alterna voces (o tono) para
 * distinguir hablantes en los diálogos de Listening.
 */
export function speakSequence(
  segments: Array<{ text: string; voice?: number }>,
  locale: SupportedLocale,
  options: SpeakOptions = {}
) {
  const clean = segments.filter((s) => s.text.trim());
  if (!clean.length) {
    options.onDone?.();
    return;
  }
  const rate = Math.max(0.4, Math.min(1.6, (options.rate ?? 0.95) * getVoicePrefs().speed));
  const other: SupportedLocale = locale === 'en-GB' ? 'en-US' : 'en-GB';
  const localeFor = (voice: number) => (options.mixAccents && voice === 1 ? other : locale);

  const chained = (options.gapMs ?? 0) > 0 || !!options.mixAccents;

  // Cancela cualquier otro audio activo (TTS neuronal, balbuceo, grabación) antes de hablar.
  for (const fn of extraStoppers) {
    try {
      fn();
    } catch {
      // ignore
    }
  }
  stopSpeaking();
  const gen = generation;

  let doneCalled = false;
  const doneOnce = () => {
    if (doneCalled) return;
    doneCalled = true;
    if (activeDone === doneOnce) activeDone = null;
    options.onDone?.();
  };
  activeDone = doneOnce;

  if (hasWebSpeech()) {
    const synth = window.speechSynthesis;
    const makeUtterance = (seg: { text: string; voice?: number }) => {
      const voiceIdx = seg.voice ?? 0;
      const lang = localeFor(voiceIdx);
      const voices = webVoicesFor(lang);
      const u = new SpeechSynthesisUtterance(seg.text);
      u.lang = lang;
      u.rate = rate;
      const voice = options.mixAccents ? voices[0] : voices[voiceIdx % Math.max(voices.length, 1)];
      if (voice) u.voice = voice;
      u.pitch = options.pitch ?? (voiceIdx === 1 && voices.length < 2 ? 1.25 : 1);
      return u;
    };
    if (!chained) {
      clean.forEach((seg, idx) => {
        const u = makeUtterance(seg);
        if (idx === 0) {
          u.onstart = () => {
            if (gen === generation) options.onStart?.();
          };
        }
        if (idx === clean.length - 1) {
          u.onend = () => {
            if (gen === generation) doneOnce();
          };
          u.onerror = () => {
            if (gen === generation) doneOnce();
          };
        }
        synth.speak(u);
      });
      return;
    }
    options.onStart?.();
    const playAt = (idx: number) => {
      if (gen !== generation) return;
      if (idx >= clean.length) return doneOnce();
      const u = makeUtterance(clean[idx]!);
      const next = () => {
        if (gen !== generation) return;
        const delay = idx < clean.length - 1 ? options.gapMs ?? 0 : 0;
        pendingTimer = setTimeout(() => {
          pendingTimer = null;
          playAt(idx + 1);
        }, delay);
      };
      u.onend = next;
      u.onerror = next;
      synth.speak(u);
    };
    playAt(0);
    return;
  }

  void initAppAudio().then(() => {
    if (gen !== generation) return;
    speakNative(clean, locale, options, rate, chained, localeFor, gen, doneOnce);
  });
}

function speakNative(
  clean: Array<{ text: string; voice?: number }>,
  locale: SupportedLocale,
  options: SpeakOptions,
  rate: number,
  chained: boolean,
  localeFor: (voice: number) => SupportedLocale,
  gen: number,
  doneOnce: () => void
) {
  if (gen !== generation) return;
  options.onStart?.();
  if (!chained) {
    clean.forEach((seg, idx) => {
      const isLast = idx === clean.length - 1;
      Speech.speak(seg.text, {
        language: locale,
        rate,
        pitch: options.pitch ?? (seg.voice === 1 ? 1.2 : 1),
        onDone: isLast ? () => { if (gen === generation) doneOnce(); } : undefined,
        onStopped: isLast ? () => { if (gen === generation) doneOnce(); } : undefined,
        onError: () => { if (gen === generation) doneOnce(); },
      });
    });
    return;
  }
  const playAt = (idx: number) => {
    if (gen !== generation) return;
    if (idx >= clean.length) return doneOnce();
    const seg = clean[idx]!;
    const next = () => {
      if (gen !== generation) return;
      const delay = idx < clean.length - 1 ? options.gapMs ?? 0 : 0;
      pendingTimer = setTimeout(() => {
        pendingTimer = null;
        playAt(idx + 1);
      }, delay);
    };
    Speech.speak(seg.text, {
      language: localeFor(seg.voice ?? 0),
      rate,
      pitch: options.pitch ?? (seg.voice === 1 ? 1.2 : 1),
      onDone: next,
      onError: next,
      onStopped: () => {
        if (gen === generation) doneOnce();
      },
    });
  };
  playAt(0);
}
