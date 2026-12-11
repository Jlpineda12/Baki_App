import { createRequire } from 'node:module';
import type * as SpeechSdk from 'microsoft-cognitiveservices-speech-sdk';
import {
  alignToReference,
  azureLanguage,
  combineChunks,
  combineScriptedChunks,
  chunkFromAzureJson,
  type AzureAssessment,
  type AzureResponse,
  type ChunkResult,
} from './azurePronunciation.js';

/**
 * Evaluación de pronunciación EN VIVO con el SDK de Azure Speech (PushAudioInputStream por WebSocket).
 * La app manda trozos de ~100 ms mientras el alumno habla; Azure va evaluando frase por frase, así
 * que el resultado llega ~0,1–0,4 s después de que el alumno deja de hablar (en vez de subir todo el
 * audio al final y esperar 1–2 s o más). Además devuelve el texto parcial para pintarlo en vivo.
 */

const require = createRequire(import.meta.url);
const sdk = require('microsoft-cognitiveservices-speech-sdk') as typeof SpeechSdk;
try {
  // Node 26 trae un WebSocket propio (experimental) con el que el SDK no logra conectar (error 1006):
  // se le pide usar el paquete "ws", que sí funciona.
  require('microsoft-cognitiveservices-speech-sdk/distrib/lib/src/common.browser/WebsocketMessageAdapter.js').WebsocketMessageAdapter.forceNpmWebSocket = true;
} catch {
  // Si una versión futura del SDK mueve ese archivo, se sigue con su elección por defecto.
}

export const STREAM_SAMPLE_RATE = 16_000;
const TICKS_PER_SEC = 10_000_000;

/** Pasa PCM 16 bits mono de `fromRate` a 16 kHz (interpolación lineal; suficiente para voz). */
export function resampleTo16k(pcm: Buffer, fromRate: number): Buffer {
  const samples = Math.floor(pcm.length / 2);
  if (!samples || fromRate === STREAM_SAMPLE_RATE) return pcm.subarray(0, samples * 2);
  const ratio = fromRate / STREAM_SAMPLE_RATE;
  const outLen = Math.floor(samples / ratio);
  const out = Buffer.alloc(outLen * 2);
  for (let i = 0; i < outLen; i++) {
    const pos = i * ratio;
    const k = Math.floor(pos);
    const frac = pos - k;
    const a = pcm.readInt16LE(k * 2);
    const b = k + 1 < samples ? pcm.readInt16LE((k + 1) * 2) : a;
    out.writeInt16LE(Math.round(a + (b - a) * frac), i * 2);
  }
  return out;
}

export interface LiveAssessment {
  /** Agrega un trozo de PCM 16 bits mono (little-endian) grabado a `sampleRate` Hz. */
  write(pcm: Buffer, sampleRate: number): void;
  /** Cierra el audio y espera la evaluación final. `pcm` es todo lo recibido, a 16 kHz. */
  finish(timeoutMs?: number): Promise<{ assessment: AzureAssessment; pcm: Buffer }>;
  cancel(): void;
}

export function startLiveAssessment(opts: {
  language: string;
  referenceText?: string;
  /** Texto reconocido hasta ahora (frases terminadas + la frase en curso). */
  onPartial?: (text: string) => void;
  /** Tope de audio aceptado (segundos). */
  maxSec?: number;
}): LiveAssessment {
  const referenceText = (opts.referenceText ?? '').trim();
  const scripted = referenceText.length > 0;
  const maxBytes = (opts.maxSec ?? 210) * STREAM_SAMPLE_RATE * 2;

  const push = sdk.AudioInputStream.createPushStream(sdk.AudioStreamFormat.getWaveFormatPCM(STREAM_SAMPLE_RATE, 16, 1));
  const speech = sdk.SpeechConfig.fromSubscription(process.env.AZURE_SPEECH_KEY!, process.env.AZURE_SPEECH_REGION!);
  speech.speechRecognitionLanguage = azureLanguage(opts.language);
  speech.outputFormat = sdk.OutputFormat.Detailed;
  const recognizer = new sdk.SpeechRecognizer(speech, sdk.AudioConfig.fromStreamInput(push));
  const pa = new sdk.PronunciationAssessmentConfig(
    referenceText,
    sdk.PronunciationAssessmentGradingSystem.HundredMark,
    sdk.PronunciationAssessmentGranularity.Phoneme,
    scripted
  );
  pa.enableProsodyAssessment = true;
  pa.applyTo(recognizer);

  const parts: Buffer[] = [];
  let bytes = 0;
  const segments: ChunkResult[] = [];
  const finals: string[] = [];
  let error: string | null = null;
  let closed = false;

  let markStopped: () => void = () => undefined;
  const stopped = new Promise<void>((resolve) => (markStopped = resolve));

  recognizer.recognizing = (_s, e) => {
    if (e.result.text) opts.onPartial?.([...finals, e.result.text].join(' '));
  };
  recognizer.recognized = (_s, e) => {
    if (e.result.reason !== sdk.ResultReason.RecognizedSpeech) return;
    const json = e.result.properties.getProperty(sdk.PropertyId.SpeechServiceResponse_JsonResult);
    if (!json) return;
    try {
      const data = JSON.parse(json) as AzureResponse & { Duration?: number };
      const durationSec = typeof data.Duration === 'number' ? data.Duration / TICKS_PER_SEC : e.result.duration / TICKS_PER_SEC;
      // En streaming los tiempos de cada palabra ya vienen contados desde el inicio del audio.
      const chunk = chunkFromAzureJson(data, durationSec, scripted, 0);
      if (chunk?.text) {
        segments.push(chunk);
        finals.push(chunk.text);
        opts.onPartial?.(finals.join(' '));
      }
    } catch {
      // JSON inesperado: se ignora esa frase.
    }
  };
  recognizer.canceled = (_s, e) => {
    if (e.reason === sdk.CancellationReason.Error) error = `Azure ${e.errorCode}: ${e.errorDetails ?? ''}`.slice(0, 200);
    markStopped();
  };
  recognizer.sessionStopped = () => markStopped();
  recognizer.startContinuousRecognitionAsync(
    () => undefined,
    (err) => {
      error = String(err).slice(0, 200);
      markStopped();
    }
  );

  const close = () => {
    if (closed) return;
    closed = true;
    try {
      push.close();
    } catch {
      // ignore
    }
  };
  const dispose = () =>
    new Promise<void>((resolve) => {
      recognizer.stopContinuousRecognitionAsync(
        () => {
          recognizer.close();
          resolve();
        },
        () => {
          recognizer.close();
          resolve();
        }
      );
    });

  return {
    write(pcm, sampleRate) {
      if (closed || bytes >= maxBytes) return;
      const chunk = resampleTo16k(pcm, sampleRate);
      if (!chunk.length) return;
      parts.push(chunk);
      bytes += chunk.length;
      // El SDK espera un ArrayBuffer propio (no una vista de un Buffer más grande).
      push.write(chunk.buffer.slice(chunk.byteOffset, chunk.byteOffset + chunk.byteLength) as ArrayBuffer);
    },
    async finish(timeoutMs = 8_000) {
      close();
      await Promise.race([stopped, new Promise((r) => setTimeout(r, timeoutMs))]);
      await dispose();
      const pcm = Buffer.concat(parts);
      if (error && !segments.length) throw new Error(error);
      const totalSec = pcm.length / (STREAM_SAMPLE_RATE * 2);
      if (scripted && segments.length > 1) {
        const { words, said, total } = alignToReference(segments.flatMap((s) => s.words), referenceText);
        return { assessment: combineScriptedChunks(segments, words, said, total, referenceText, totalSec), pcm };
      }
      return { assessment: combineChunks(segments, totalSec, scripted, referenceText), pcm };
    },
    cancel() {
      close();
      void dispose();
    },
  };
}
