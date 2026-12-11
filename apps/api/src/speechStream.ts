import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { WebSocketServer, type RawData, type WebSocket } from 'ws';
import { appKeyMatches, clientIp, type RateLimiter } from './http.js';
import { analyzeLevels, hasUsableSpeech, pcmToWav } from './services/audio.js';
import { isAzureSpeechEnabled } from './services/azurePronunciation.js';
import { startLiveAssessment, type LiveAssessment } from './services/azureStream.js';

/**
 * WebSocket /api/speech/stream: evaluación de pronunciación mientras el alumno habla.
 *
 * Protocolo (la app es el cliente):
 *  1. → texto `{type:'start', appKey, language, referenceText, sampleRate, feedbackLanguage}`
 *     (el navegador no deja poner cabeceras en un WebSocket, por eso la clave va aquí).
 *  2. ← `{type:'ready'}`
 *  3. → binario: PCM 16 bits mono little-endian a `sampleRate` Hz, en trozos de ~100 ms.
 *     ← `{type:'partial', text}` cada vez que Azure entiende algo más.
 *  4. → texto `{type:'end'}` al soltar el micrófono.
 *     ← `{type:'final', transcript, confidence, durationSec, pronunciation, provider, audioId, reviewAvailable, silent?}`
 *     (mismo formato que POST /api/speech/transcribe) y el servidor cierra.
 *  ← `{type:'error', error}` ante cualquier fallo: la app vuelve a subir la grabación por el camino normal.
 */

export const SPEECH_STREAM_PATH = '/api/speech/stream';
const START_TIMEOUT_MS = 5_000;
const MAX_SESSION_MS = 4 * 60_000;
const MAX_FRAME_BYTES = 256 * 1024;

export interface SpeechStreamDeps {
  limiter: RateLimiter;
  /** Tras la evaluación: guarda el audio y arranca la revisión de Gemini. Devuelve su id (o null). */
  afterAssessment?: (wav: Buffer, meta: { language: string; referenceText: string; feedbackLanguage: 'es' | 'en' }) => string | null;
  log?: (msg: string) => void;
}

interface StartMessage {
  type: 'start';
  appKey?: unknown;
  language?: unknown;
  referenceText?: unknown;
  sampleRate?: unknown;
  feedbackLanguage?: unknown;
}

function parseJson(data: RawData): Record<string, unknown> | null {
  try {
    const v = JSON.parse(data.toString());
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function speechStreamEnabled(): boolean {
  return isAzureSpeechEnabled() && process.env.AZURE_STREAMING !== 'off';
}

/** Conecta el WebSocket al servidor HTTP existente (mismo puerto). */
export function attachSpeechStream(server: Server, deps: SpeechStreamDeps): WebSocketServer {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_FRAME_BYTES });
  const log = deps.log ?? ((m: string) => console.log(`[Baki API] ${m}`));

  server.on('upgrade', (req: IncomingMessage, socket: Duplex, head: Buffer) => {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (path !== SPEECH_STREAM_PATH) {
      socket.destroy();
      return;
    }
    if (!speechStreamEnabled()) {
      socket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
      return;
    }
    if (!deps.limiter.allow(clientIp(req))) {
      socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => handleConnection(ws, deps, log));
  });
  return wss;
}

function handleConnection(ws: WebSocket, deps: SpeechStreamDeps, log: (msg: string) => void) {
  let live: LiveAssessment | null = null;
  let sampleRate = 16_000;
  let meta = { language: 'en-US', referenceText: '', feedbackLanguage: 'es' as 'es' | 'en' };
  let finishing = false;
  let endedAt = 0;

  const send = (msg: Record<string, unknown>) => {
    if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg));
  };
  const fail = (error: string) => {
    send({ type: 'error', error });
    live?.cancel();
    live = null;
    ws.close(1011, error.slice(0, 100));
  };

  const startTimer = setTimeout(() => !live && fail('start_timeout'), START_TIMEOUT_MS);
  const sessionTimer = setTimeout(() => void finish(), MAX_SESSION_MS);

  const finish = async () => {
    if (!live || finishing) return;
    finishing = true;
    endedAt = Date.now();
    clearTimeout(sessionTimer);
    try {
      const { assessment, pcm } = await live.finish();
      live = null;
      const wav = pcmToWav(pcm);
      const levels = analyzeLevels(wav);
      if (!assessment.transcript && !hasUsableSpeech(levels)) {
        send({ type: 'final', transcript: '', confidence: null, durationSec: levels.durationSec, pronunciation: null, provider: 'azure', silent: true, levels });
      } else {
        const audioId = deps.afterAssessment?.(wav, meta) ?? null;
        send({ type: 'final', ...assessment, provider: 'azure', audioId, reviewAvailable: !!audioId, streamed: true });
      }
      log(`Azure en vivo: ${levels.durationSec.toFixed(1)} s de audio, resultado ${Date.now() - endedAt} ms después de soltar`);
      ws.close(1000);
    } catch (err) {
      log(`Azure en vivo falló: ${err instanceof Error ? err.message : err}`);
      fail('stt_failed');
    }
  };

  ws.on('message', (data, isBinary) => {
    if (isBinary) {
      if (live && !finishing) live.write(Buffer.isBuffer(data) ? data : Buffer.concat(Array.isArray(data) ? data : [Buffer.from(data)]), sampleRate);
      return;
    }
    const msg = parseJson(data);
    if (!msg) return;
    if (msg.type === 'start' && !live && !finishing) {
      const start = msg as unknown as StartMessage;
      if (!appKeyMatches(start.appKey)) return fail('unauthorized');
      clearTimeout(startTimer);
      const rate = Number(start.sampleRate);
      sampleRate = Number.isFinite(rate) && rate >= 8_000 && rate <= 96_000 ? Math.round(rate) : 16_000;
      meta = {
        language: start.language === 'en-GB' ? 'en-GB' : 'en-US',
        referenceText: String(start.referenceText ?? '').slice(0, 600),
        feedbackLanguage: start.feedbackLanguage === 'en' ? 'en' : 'es',
      };
      try {
        live = startLiveAssessment({
          language: meta.language,
          referenceText: meta.referenceText,
          onPartial: (text) => send({ type: 'partial', text }),
        });
      } catch (err) {
        log(`Azure en vivo no arrancó: ${err instanceof Error ? err.message : err}`);
        return fail('stt_failed');
      }
      send({ type: 'ready' });
      return;
    }
    if (msg.type === 'end') void finish();
  });

  ws.on('close', () => {
    clearTimeout(startTimer);
    clearTimeout(sessionTimer);
    if (!finishing) live?.cancel();
    live = null;
  });
  ws.on('error', () => undefined);
}
