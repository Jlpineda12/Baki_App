import type { SupportedLocale } from '@lingopulse/shared';
import { apiHeaders, getApiBaseUrl } from './config';
import { getUiLanguage } from '../i18n';
import type { ServerTranscript } from './transcribe';

/**
 * Evaluación de pronunciación EN VIVO (Azure Speech por WebSocket).
 *
 * Mientras el alumno habla, la app manda el audio en trozos de ~100 ms (PCM 16 kHz) al servidor,
 * que lo pasa a Azure al instante. Al soltar el micrófono el resultado llega en ~0,2–0,5 s, en vez de
 * subir toda la grabación y esperar 1–4 s. Si algo falla, la app usa el camino normal (subir el audio).
 */

export const LIVE_SAMPLE_RATE = 16_000;
const STATUS_TTL_MS = 5 * 60_000;
const STATUS_TIMEOUT_MS = 2_000;

let status: { streaming: boolean; at: number } | null = null;
let statusProbe: Promise<boolean> | null = null;

/** ¿El servidor ofrece evaluación en vivo? Se pregunta una vez y se recuerda 5 minutos. Nunca lanza. */
export function isLiveAssessmentAvailable(): Promise<boolean> {
  if (status && Date.now() - status.at < STATUS_TTL_MS) return Promise.resolve(status.streaming);
  statusProbe ??= (async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), STATUS_TIMEOUT_MS);
    try {
      const res = await fetch(`${getApiBaseUrl()}/api/speech/status`, { headers: apiHeaders(), signal: controller.signal });
      const data = res.ok ? ((await res.json()) as { streaming?: boolean }) : null;
      status = { streaming: !!data?.streaming, at: Date.now() };
    } catch {
      status = { streaming: false, at: Date.now() };
    } finally {
      clearTimeout(timer);
      statusProbe = null;
    }
    return status.streaming;
  })();
  return statusProbe;
}

/* ------------------------------ Audio PCM ------------------------------ */

/**
 * Pasa audio a 16 kHz promediando las muestras de cada ventana (filtro de caja): más limpio que
 * tomar una muestra de cada tres, que mete ruido de aliasing.
 */
function downsample(read: (i: number) => number, length: number, fromRate: number): Int16Array {
  if (fromRate === LIVE_SAMPLE_RATE) {
    const out = new Int16Array(length);
    for (let i = 0; i < length; i++) out[i] = read(i);
    return out;
  }
  const ratio = fromRate / LIVE_SAMPLE_RATE;
  const outLen = Math.floor(length / ratio);
  const out = new Int16Array(outLen);
  for (let o = 0; o < outLen; o++) {
    const start = Math.floor(o * ratio);
    const end = Math.max(start + 1, Math.min(length, Math.floor((o + 1) * ratio)));
    let sum = 0;
    for (let i = start; i < end; i++) sum += read(i);
    out[o] = Math.round(sum / (end - start));
  }
  return out;
}

const clamp16 = (v: number) => Math.max(-32768, Math.min(32767, Math.round(v)));

/** PCM de 32 bits flotante (Web Audio) a 16 bits 16 kHz. */
export function floatTo16k(samples: Float32Array, fromRate: number): Int16Array {
  return downsample((i) => clamp16(samples[i]! * 32767), samples.length, fromRate);
}

/** PCM de 16 bits (micrófono nativo, quizá estéreo o a otra frecuencia) a mono 16 kHz. */
export function int16To16k(data: ArrayBuffer, fromRate: number, channels = 1): Int16Array {
  const all = new Int16Array(data, 0, Math.floor(data.byteLength / 2));
  const ch = Math.max(1, channels);
  return downsample((i) => all[i * ch]!, Math.floor(all.length / ch), fromRate);
}

/** Nivel RMS (0–1) de un trozo, misma escala que el medidor de la web. */
export function rmsLevel(pcm: Int16Array): number {
  if (!pcm.length) return 0;
  let sum = 0;
  for (let i = 0; i < pcm.length; i++) {
    const v = pcm[i]! / 32768;
    sum += v * v;
  }
  return Math.sqrt(sum / pcm.length);
}

/** WAV 16 kHz mono 16 bits a partir de trozos PCM (para reproducir la grabación o subirla si falla el vivo). */
export function wavFromPcm(chunks: Int16Array[]): Uint8Array {
  const samples = chunks.reduce((a, c) => a + c.length, 0);
  const bytes = new Uint8Array(44 + samples * 2);
  const view = new DataView(bytes.buffer);
  const ascii = (at: number, s: string) => [...s].forEach((ch, i) => view.setUint8(at + i, ch.charCodeAt(0)));
  ascii(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  ascii(8, 'WAVE');
  ascii(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, LIVE_SAMPLE_RATE, true);
  view.setUint32(28, LIVE_SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, 'data');
  view.setUint32(40, samples * 2, true);
  let pos = 44;
  for (const c of chunks) {
    bytes.set(new Uint8Array(c.buffer, c.byteOffset, c.byteLength), pos);
    pos += c.byteLength;
  }
  return bytes;
}

/* ------------------------------ Sesión ------------------------------ */

export interface LiveSession {
  /** Manda un trozo de PCM 16 kHz mono. Antes de que el servidor esté listo, se guarda en cola. */
  send(pcm: Int16Array): void;
  /** Avisa que el alumno terminó y espera el resultado. null = falló (usar el camino normal). */
  finish(timeoutMs?: number): Promise<ServerTranscript | null>;
  cancel(): void;
}

/** Máximo de audio en cola mientras se conecta (30 s): si el servidor no responde, no crece sin límite. */
const MAX_QUEUE = 300;

export function openLiveAssessment(opts: {
  locale: SupportedLocale;
  referenceText?: string;
  onPartial?: (text: string) => void;
}): LiveSession {
  const url = `${getApiBaseUrl().replace(/^http/, 'ws')}/api/speech/stream`;
  let ws: WebSocket | null = null;
  let ready = false;
  let dead = false;
  let endRequested = false;
  const queue: ArrayBuffer[] = [];
  let resolveFinal: (value: ServerTranscript | null) => void = () => undefined;
  const final = new Promise<ServerTranscript | null>((resolve) => (resolveFinal = resolve));

  const die = () => {
    dead = true;
    queue.length = 0;
    resolveFinal(null);
  };
  const sendEnd = () => {
    try {
      ws?.send(JSON.stringify({ type: 'end' }));
    } catch {
      die();
    }
  };

  try {
    ws = new WebSocket(url);
    ws.binaryType = 'arraybuffer';
  } catch {
    die();
  }
  if (ws) {
    ws.onopen = () => {
      ws?.send(
        JSON.stringify({
          type: 'start',
          // El WebSocket del navegador no admite cabeceras: la clave de la app va en el primer mensaje.
          appKey: process.env.EXPO_PUBLIC_APP_KEY ?? '',
          language: opts.locale,
          referenceText: opts.referenceText ?? '',
          sampleRate: LIVE_SAMPLE_RATE,
          feedbackLanguage: getUiLanguage(),
        })
      );
    };
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') return;
      let msg: Record<string, any>;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (msg.type === 'ready') {
        ready = true;
        for (const buf of queue.splice(0)) ws?.send(buf);
        if (endRequested) sendEnd();
      } else if (msg.type === 'partial') {
        if (typeof msg.text === 'string') opts.onPartial?.(msg.text);
      } else if (msg.type === 'final') {
        if (msg.silent) resolveFinal({ transcript: '', confidence: null, pronunciation: null, silent: true });
        else if (!msg.transcript && !msg.pronunciation) resolveFinal(null);
        else
          resolveFinal({
            transcript: msg.transcript ?? '',
            confidence: msg.confidence ?? null,
            pronunciation: msg.pronunciation ?? null,
            reviewAvailable: !!msg.reviewAvailable,
            audioId: msg.audioId ?? null,
          });
      } else if (msg.type === 'error') {
        die();
      }
    };
    ws.onerror = () => die();
    ws.onclose = () => die();
  }

  return {
    send(pcm) {
      if (dead || endRequested || !pcm.length) return;
      // Copia propia: el WebSocket de React Native manda el ArrayBuffer entero, no la vista.
      const buf = pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength) as ArrayBuffer;
      if (!ready) {
        if (queue.length < MAX_QUEUE) queue.push(buf);
        return;
      }
      try {
        ws?.send(buf);
      } catch {
        die();
      }
    },
    async finish(timeoutMs = 6_000) {
      if (dead) return null;
      endRequested = true;
      if (ready) sendEnd();
      let timer: ReturnType<typeof setTimeout> | undefined;
      const result = await Promise.race([
        final,
        new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), timeoutMs))),
      ]);
      clearTimeout(timer);
      try {
        ws?.close();
      } catch {
        // ignore
      }
      return result;
    },
    cancel() {
      die();
      try {
        ws?.close();
      } catch {
        // ignore
      }
    },
  };
}
