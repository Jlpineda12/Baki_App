import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { timingSafeEqual } from 'node:crypto';
import {
  B1_MODULE_1_SYLLABUS_OVERVIEW,
  getSeededLessonByLocale,
  buildLocalFeedback,
  type AudioStatus,
  type SupportedLocale,
} from '@lingopulse/shared';
import {
  describeProviderError,
  generateAiFeedback,
  isAiCoachEnabled,
} from './services/aiCoach.js';
import { isSpeechToTextEnabled, transcribeAudio } from './services/speechToText.js';
import { analyzeLevels, hasUsableSpeech, normalizeGain, toWav16k } from './services/audio.js';
import { AudioCache } from './services/audioCache.js';
import {
  accessKeyProblem,
  AUDIO_BODY_LIMIT,
  clientIp,
  HttpError,
  isAuthorized,
  parseCoachRequest,
  RateLimiter,
  readJsonBody,
} from './http.js';
import { assessPronunciation, isAzureSpeechEnabled } from './services/azurePronunciation.js';
import { isAzureTtsEnabled, synthesizeSpeech } from './services/azureTts.js';
import { fastTranscribe, isFastSttEnabled } from './services/fastStt.js';
import {
  assessPronunciationWithGemini,
  generateGeminiFeedback,
  isGeminiCoachEnabled,
  isGeminiEnabled,
  isGeminiFastTranscriptEnabled,
  transcribeWithGemini,
  type GeminiAssessment,
} from './services/gemini.js';
import {
  ArenaSessionError,
  evaluateInputComprehension,
  evaluateWritingSubmission,
  generateVoiceScorecard,
  processLearnerVoiceTurn,
  startVoiceArenaSession,
} from './services/orchestrator.js';
import { phraseArenaTurnWithAi } from './services/arenaAgent.js';
import { attachSpeechStream, speechStreamEnabled } from './speechStream.js';
import { findMission, parseHistory, roleplayTurn } from './services/roleplay.js';
import {
  checkAccountAvailability,
  cloudAccountBackend,
  listLeagueStandings,
  loginCloudAccount,
  registerCloudAccount,
  syncCloudAccount,
} from './services/accountStore.js';
import {
  createDuel,
  getDuelLeaderboard,
  getDuelLobby,
  getDuelStatus,
  getPendingDuelInvites,
  joinDuelByCode,
  respondToDuelInvite,
  submitDuelResult,
} from './services/duelStore.js';

const PORT = Number(process.env.PORT ?? 4000);

function setCorsHeaders(req: IncomingMessage, res: ServerResponse) {
  const allowedOrigin = (process.env.ALLOWED_ORIGIN || process.env.RENDER_EXTERNAL_URL || '').trim().replace(/\/+$/, '');
  const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.replace(/\/+$/, '') : '';
  if (allowedOrigin && process.env.NODE_ENV === 'production') {
    if (reqOrigin && reqOrigin === allowedOrigin) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
      res.setHeader('Vary', 'Origin');
    }
  } else {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-App-Key');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

/** Proveedor de voz activo: Azure (transcribe + pronunciación) > Gemini (transcribe) > Deepgram. */
function speechProvider(): 'azure' | 'gemini' | 'deepgram' | 'none' {
  if (isAzureSpeechEnabled()) return 'azure';
  if (isGeminiEnabled()) return 'gemini';
  if (isSpeechToTextEnabled()) return 'deepgram';
  return 'none';
}

function coachProvider(): 'gemini' | 'anthropic' | 'local' {
  if (isGeminiCoachEnabled()) return 'gemini';
  if (isAiCoachEnabled()) return 'anthropic';
  return 'local';
}

/** Límites por IP y minuto + techo diario global para proteger presupuesto de IA en colegios. */
const aiLimiter = new RateLimiter(Number(process.env.RATE_LIMIT_AI_PER_MIN) || 30);
const generalLimiter = new RateLimiter(Number(process.env.RATE_LIMIT_PER_MIN) || 240);
const DAILY_AI_BUDGET = Math.max(100, Number(process.env.DAILY_AI_BUDGET) || 1800);
const MAX_AUDIO_SECONDS = Math.max(30, Number(process.env.MAX_AUDIO_SECONDS) || 95);
let dailyAiBucket = { day: new Date().toISOString().slice(0, 10), used: 0 };

function getDailyAiUsage() {
  const today = new Date().toISOString().slice(0, 10);
  if (dailyAiBucket.day !== today) dailyAiBucket = { day: today, used: 0 };
  return dailyAiBucket;
}

function consumeDailyAiBudget(cost = 1): boolean {
  const b = getDailyAiUsage();
  if (b.used + cost > DAILY_AI_BUDGET) return false;
  b.used += cost;
  return true;
}

/** Turnos de roleplay libre con IA por conexión y día (las escenas guionadas no usan IA). */
const FREE_ROLEPLAY_TURNS_PER_DAY = Math.max(0, Number(process.env.FREE_ROLEPLAY_TURNS_PER_DAY) || 12);
let freeRoleplayBucket: { day: string; byIp: Map<string, number> } = { day: '', byIp: new Map() };

function allowFreeRoleplayTurn(ip: string): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (freeRoleplayBucket.day !== today) freeRoleplayBucket = { day: today, byIp: new Map() };
  const used = freeRoleplayBucket.byIp.get(ip) ?? 0;
  if (used >= FREE_ROLEPLAY_TURNS_PER_DAY) return false;
  freeRoleplayBucket.byIp.set(ip, used + 1);
  return true;
}

const AI_ROUTES = new Set([
  '/api/speech/transcribe',
  '/api/speech/review',
  '/api/coach/feedback',
  '/api/tts',
  '/api/voice-arena/turn-audio',
  '/api/voice-arena/turn',
  '/api/roleplay/turn',
]);

/** Grabaciones convertidas y revisiones de pronunciación en curso (ver audioCache.ts). */
const audioCache = new AudioCache<GeminiAssessment>();

/** Milisegundos que manda la app: solo números razonables (si no, el servidor los estima). */
function finiteMs(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.min(value, 30 * 60_000) : undefined;
}

function parseAudioStatus(value: unknown): AudioStatus | undefined {
  return value === 'usable' || value === 'uncertain' || value === 'unusable' ? value : undefined;
}

function feedbackLanguageOf(value: unknown): 'es' | 'en' {
  return value === 'en' ? 'en' : 'es';
}

/** Decodifica el audio en base64 que manda la app y comprueba el tamaño. */
function decodeAudio(audioBase64: unknown): Buffer {
  if (typeof audioBase64 !== 'string' || !audioBase64) throw new HttpError(400, 'audioBase64 is required');
  const audio = Buffer.from(audioBase64, 'base64');
  if (audio.length > 40 * 1024 * 1024) throw new HttpError(413, 'audio too large (max 40 MB)');
  return audio;
}

/**
 * En desarrollo guarda la última grabación recibida (original + WAV) para poder diagnosticar
 * problemas de micrófono. Desactívalo con SAVE_LAST_AUDIO=0; en producción no se guarda.
 */
async function saveLastAudio(original: Buffer, mimeType: string, wav: Buffer): Promise<string | null> {
  if (process.env.NODE_ENV === 'production' || process.env.SAVE_LAST_AUDIO === '0') return null;
  try {
    const dir = join(tmpdir(), 'lingopulse-last-audio');
    await mkdir(dir, { recursive: true });
    const ext = mimeType.includes('mp4') || mimeType.includes('m4a') ? 'm4a' : mimeType.split('/')[1]?.split(';')[0] ?? 'bin';
    await writeFile(join(dir, `original.${ext}`), original);
    await writeFile(join(dir, 'audio-16k.wav'), wav);
    return dir;
  } catch {
    return null;
  }
}

const __here = dirname(fileURLToPath(import.meta.url));
const PWA_DIR = resolve(process.env.PWA_DIST_DIR || join(__here, '../../mobile/dist'));
const PWA_INDEX = join(PWA_DIR, 'index.html');

const STATIC_MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.riv': 'application/octet-stream',
  '.wasm': 'application/wasm',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
};

function schoolCodeMatches(given: unknown, expected: string): boolean {
  if (typeof given !== 'string') return false;
  const a = Buffer.from(given.trim().toLowerCase());
  const b = Buffer.from(expected.trim().toLowerCase());
  return a.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

/** Sirve la PWA de Baki (`apps/mobile/dist`) en el mismo dominio HTTPS que la API (cero CORS, un solo deploy). */
async function tryServePwa(req: IncomingMessage, res: ServerResponse, pathname: string): Promise<boolean> {
  if ((req.method !== 'GET' && req.method !== 'HEAD') || pathname.startsWith('/api/')) return false;
  if (!existsSync(PWA_INDEX)) return false;

  let cleanPath: string;
  try {
    cleanPath = decodeURIComponent(pathname).replace(/^\/+/, '');
  } catch {
    return false;
  }
  let target = cleanPath ? resolve(PWA_DIR, cleanPath) : PWA_INDEX;
  // Evita directory traversal fuera de PWA_DIR
  if (target !== PWA_DIR && !target.startsWith(PWA_DIR + sep)) return false;

  try {
    const info = await stat(target);
    if (info.isDirectory()) target = join(target, 'index.html');
  } catch {
    // Si tiene extensión explícita (ej. .js/.png) y no existe, responder 404 real; si es ruta SPA, servir index.html
    if (extname(cleanPath)) return false;
    target = PWA_INDEX;
  }

  try {
    const body = await readFile(target);
    const ext = extname(target).toLowerCase();
    const isImmutable = target.includes(`${sep}_expo${sep}static${sep}`);
    const cache =
      ext === '.html' ||
      target.endsWith(`${sep}sw.js`) ||
      target.endsWith(`${sep}manifest.json`) ||
      target.endsWith(`${sep}version.json`)
        ? 'no-store, no-cache, must-revalidate'
        : isImmutable
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=86400';
    res.writeHead(200, {
      'Content-Type': STATIC_MIME[ext] ?? 'application/octet-stream',
      'Cache-Control': cache,
      'Content-Length': body.length,
    });
    if (req.method === 'HEAD') res.end();
    else res.end(body);
    return true;
  } catch {
    return false;
  }
}

const schoolVerifyLimiter = new RateLimiter(10);
const accountLimiter = new RateLimiter(30);

const server = createServer(async (req, res) => {
  try {
    setCorsHeaders(req, res);
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(req.url ?? '/', `http://localhost:${PORT}`);

    // 0. Si la petición NO es /api/* y existe la PWA compilada, servir Baki en el mismo origen HTTPS
    if (!url.pathname.startsWith('/api/')) {
      if (await tryServePwa(req, res, url.pathname)) return;
    }

    // 1. Health check
    if (req.method === 'GET' && url.pathname === '/api/health') {
      const budget = getDailyAiUsage();
      sendJson(res, 200, {
        status: 'ok',
        service: 'baki-api',
        version: '1.0.0',
        accountBackend: cloudAccountBackend(),
        dailyAiUsed: budget.used,
        dailyAiBudget: DAILY_AI_BUDGET,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    // 1B. Acceso privado por código del colegio (público y con límite estricto por IP)
    if (req.method === 'GET' && url.pathname === '/api/school/status') {
      const code = process.env.SCHOOL_ACCESS_CODE?.trim() ?? '';
      sendJson(res, 200, {
        required: code.length > 0,
        schoolName: process.env.SCHOOL_NAME?.trim() || '',
      });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/school/verify') {
      if (!schoolVerifyLimiter.allow(`school:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const expected = process.env.SCHOOL_ACCESS_CODE?.trim() ?? '';
      if (!expected) {
        // Nunca entregar APP_ACCESS_KEY sin un SCHOOL_ACCESS_CODE verificado.
        sendJson(res, 200, {
          ok: true,
          schoolName: process.env.SCHOOL_NAME?.trim() || '',
          appKey: '',
        });
        return;
      }
      const body = await readJsonBody<{ code?: string }>(req);
      if (!schoolCodeMatches(body.code, expected)) {
        sendJson(res, 403, { ok: false, error: 'Código incorrecto. Pídeselo a tu profesor.' });
        return;
      }
      sendJson(res, 200, {
        ok: true,
        schoolName: process.env.SCHOOL_NAME?.trim() || '',
        appKey: process.env.APP_ACCESS_KEY?.trim() || '',
      });
      return;
    }

    if (!isAuthorized(req)) {
      sendJson(res, 401, { error: 'unauthorized' });
      return;
    }

    const limiter = AI_ROUTES.has(url.pathname) ? aiLimiter : generalLimiter;
    if (!limiter.allow(`${AI_ROUTES.has(url.pathname) ? 'ai' : 'all'}:${clientIp(req)}`)) {
      res.setHeader('Retry-After', '60');
      sendJson(res, 429, { error: 'too_many_requests' });
      return;
    }

    // 1C. Sincronización de cuentas entre dispositivos (celular <-> computador)
    if (req.method === 'POST' && url.pathname === '/api/accounts/check') {
      if (!accountLimiter.allow(`acc:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await checkAccountAvailability(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      res.setHeader('Cache-Control', 'no-store');
      sendJson(res, 200, out);
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/accounts/register') {
      if (!accountLimiter.allow(`acc:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await registerCloudAccount(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, backend: out.backend, ...out.data });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/accounts/login') {
      if (!accountLimiter.allow(`acc:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await loginCloudAccount(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, backend: out.backend, ...out.data });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/accounts/sync') {
      if (!accountLimiter.allow(`acc:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await syncCloudAccount(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, backend: out.backend, ...out.data });
      return;
    }

    // 1D. Duelos 1v1 estilo Preguntados (solo entre compañeros del mismo nivel CEFR)
    if (req.method === 'POST' && url.pathname === '/api/duels/lobby') {
      if (!accountLimiter.allow(`duel:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await getDuelLobby(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, ...out.data });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/duels/create') {
      if (!accountLimiter.allow(`duel:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await createDuel(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, duel: out.data });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/duels/join') {
      if (!accountLimiter.allow(`duel:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await joinDuelByCode(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, duel: out.data });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/duels/pending') {
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await getPendingDuelInvites(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, ...out.data });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/duels/respond') {
      if (!accountLimiter.allow(`duel:${clientIp(req)}`)) {
        res.setHeader('Retry-After', '60');
        sendJson(res, 429, { ok: false, error: 'Demasiados intentos. Espera un minuto.' });
        return;
      }
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await respondToDuelInvite(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, duel: out.data });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/duels/status') {
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await getDuelStatus(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, duel: out.data });
      return;
    }

    if (req.method === 'POST' && url.pathname === '/api/duels/submit') {
      const body = await readJsonBody<Record<string, unknown>>(req);
      const out = await submitDuelResult(body);
      if (!out.ok) {
        sendJson(res, out.status, { ok: false, code: out.code, error: out.error });
        return;
      }
      sendJson(res, 200, { ok: true, duel: out.data });
      return;
    }

    if (req.method === 'GET' && url.pathname === '/api/duels/leaderboard') {
      const level = (url.searchParams.get('level') ?? 'ALL').trim();
      const data = await getDuelLeaderboard(level);
      res.setHeader('Cache-Control', 'no-store');
      sendJson(res, 200, { ok: true, ...data });
      return;
    }

    // 1E. Ligas reales conectadas a Supabase (agrupadas en A1+A2, B1+B2 y C1+C2)
    if (req.method === 'GET' && url.pathname === '/api/league/standings') {
      const week = (url.searchParams.get('week') ?? '').trim();
      const data = await listLeagueStandings(week);
      res.setHeader('Cache-Control', 'no-store');
      sendJson(res, 200, { ok: true, ...data });
      return;
    }

    // 2. Currículo público B1 (NUNCA expone privateArenaConfig al cliente)
    if (req.method === 'GET' && url.pathname === '/api/curriculum') {
      const localeParam = url.searchParams.get('locale');
      const locale: SupportedLocale =
        localeParam === 'en-US' ? 'en-US' : 'en-GB';
      const slug = url.searchParams.get('slug') ?? 'b1-m1-s1-put-off';
      const bundle = getSeededLessonByLocale(locale, slug);

      sendJson(res, 200, {
        unitSyllabus: B1_MODULE_1_SYLLABUS_OVERVIEW,
        activeLesson: bundle.publicLesson,
      });
      return;
    }

    // 3. Fase 2: Evaluación de Reading & Listening
    if (req.method === 'POST' && url.pathname === '/api/input/check') {
      const body = await readJsonBody<{
        locale?: SupportedLocale;
        lessonSlug?: string;
        learnerAnswer: string;
      }>(req);

      const result = evaluateInputComprehension({
        locale: body.locale === 'en-US' ? 'en-US' : 'en-GB',
        lessonSlug: body.lessonSlug,
        learnerAnswer: body.learnerAnswer ?? '',
      });
      sendJson(res, 200, result);
      return;
    }

    // 4. Fase 3: Evaluación de Writing + 2 reformulaciones (casual y profesional)
    if (req.method === 'POST' && url.pathname === '/api/writing/evaluate') {
      const body = await readJsonBody<{
        locale?: SupportedLocale;
        lessonSlug?: string;
        text: string;
      }>(req);

      const result = evaluateWritingSubmission({
        locale: body.locale === 'en-US' ? 'en-US' : 'en-GB',
        lessonSlug: body.lessonSlug,
        text: body.text ?? '',
      });
      sendJson(res, 200, result);
      return;
    }

    // 5. Fase 4: Iniciar sesión de Voice Arena
    if (req.method === 'POST' && url.pathname === '/api/voice-arena/start') {
      const body = await readJsonBody<{
        locale?: SupportedLocale;
        lessonSlug?: string;
      }>(req);

      const sessionPayload = startVoiceArenaSession({
        locale: body.locale === 'en-US' ? 'en-US' : 'en-GB',
        lessonSlug: body.lessonSlug,
      });
      sendJson(res, 200, sessionPayload);
      return;
    }

    // 6. Fase 4: Enviar turno del estudiante a Voice Arena
    if (req.method === 'POST' && url.pathname === '/api/voice-arena/turn') {
      const body = await readJsonBody<{
        sessionId: string;
        transcript: string;
        audioStatus?: AudioStatus;
        responseWindowMs?: number;
        voicedMs?: number;
      }>(req);

      const turnPayload = await processLearnerVoiceTurn(
        {
          sessionId: body.sessionId,
          transcript: String(body.transcript ?? ''),
          audioStatus: parseAudioStatus(body.audioStatus),
          responseWindowMs: finiteMs(body.responseWindowMs),
          voicedMs: finiteMs(body.voicedMs),
        },
        { phraser: phraseArenaTurnWithAi }
      );
      sendJson(res, 200, turnPayload);
      return;
    }

    // 6b. Fase 4 en un solo viaje (baja latencia): audio → transcripción rápida → turno →
    // respuesta de la mascota ya sintetizada con voz neuronal. La app no espera tres peticiones.
    if (req.method === 'POST' && url.pathname === '/api/voice-arena/turn-audio') {
      const body = await readJsonBody<{
        sessionId: string;
        transcript?: string;
        audioBase64?: string;
        mimeType?: string;
        language?: string;
        responseWindowMs?: number;
        voicedMs?: number;
        withSpeech?: boolean;
        voice?: { pitch?: number; rate?: number; character?: string };
      }>(req, AUDIO_BODY_LIMIT);
      const started = Date.now();
      const language = body.language === 'en-GB' ? 'en-GB' : 'en-US';
      let transcript = String(body.transcript ?? '').trim().slice(0, 2000);
      // Sin texto ni audio no hay nada que evaluar: se pide repetir sin gastar un turno.
      let audioStatus: AudioStatus = transcript || body.audioBase64 ? 'usable' : 'unusable';
      let sttMs = 0;
      if (!transcript && body.audioBase64) {
        if (!isFastSttEnabled()) {
          sendJson(res, 503, { error: 'stt_disabled' });
          return;
        }
        try {
          const fast = await fastTranscribe(decodeAudio(body.audioBase64), String(body.mimeType ?? 'audio/mp4'), language);
          transcript = fast.transcript;
          if (fast.silent || !transcript) audioStatus = 'unusable';
        } catch (err) {
          console.warn(`[Baki API] transcripción rápida falló: ${err instanceof Error ? err.message : err}`);
          sendJson(res, 502, { error: 'stt_failed' });
          return;
        }
        sttMs = Date.now() - started;
      }
      const turn = await processLearnerVoiceTurn(
        {
          sessionId: body.sessionId,
          transcript,
          audioStatus,
          responseWindowMs: finiteMs(body.responseWindowMs),
          voicedMs: finiteMs(body.voicedMs),
        },
        { phraser: phraseArenaTurnWithAi }
      );
      let speechAudioBase64: string | null = null;
      const ttsStarted = Date.now();
      if (body.withSpeech && isAzureTtsEnabled() && turn.speak) {
        speechAudioBase64 = await synthesizeSpeech(turn.speak, {
          locale: language,
          style: 'cheerful',
          pitch: body.voice?.pitch,
          rate: body.voice?.rate,
          character: body.voice?.character,
        })
          .then((b) => b.toString('base64'))
          .catch(() => null);
      }
      const totalMs = Date.now() - started;
      console.log(`[Baki API] turno de voz en ${totalMs} ms (stt ${sttMs} ms · voz ${Date.now() - ttsStarted} ms)`);
      sendJson(res, 200, { transcript, audioStatus, turn, speechAudioBase64, timings: { sttMs, totalMs } });
      return;
    }

    // 7. Fase 4: Cerrar sesión y obtener Scorecard con evidencia + FSRS
    if (req.method === 'POST' && url.pathname === '/api/voice-arena/scorecard') {
      const body = await readJsonBody<{ sessionId: string }>(req);
      const scorecard = generateVoiceScorecard(body.sessionId);
      sendJson(res, 200, scorecard);
      return;
    }

    // Voz neuronal expresiva (Azure SSML, estilo cheerful) para la mascota y la retroalimentación.
    if (req.method === 'GET' && url.pathname === '/api/tts/status') {
      sendJson(res, 200, { enabled: isAzureTtsEnabled(), provider: isAzureTtsEnabled() ? 'azure' : 'none' });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/api/tts') {
      if (!isAzureTtsEnabled()) {
        sendJson(res, 503, { error: 'tts_disabled' });
        return;
      }
      const body = await readJsonBody<{ text?: string; locale?: string; style?: string; pitch?: number; rate?: number; character?: string }>(req);
      const text = String(body.text ?? '').trim();
      if (!text) {
        sendJson(res, 400, { error: 'empty_text' });
        return;
      }
      try {
        const audio = await synthesizeSpeech(text, {
          locale: body.locale,
          style: body.style,
          pitch: body.pitch,
          rate: body.rate,
          character: body.character,
        });
        setCorsHeaders(req, res);
        res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': audio.length, 'Cache-Control': 'private, max-age=86400' });
        res.end(audio);
      } catch (err) {
        console.warn(`[Baki API] voz neuronal falló: ${err instanceof Error ? err.message : err}`);
        sendJson(res, 502, { error: 'tts_failed' });
      }
      return;
    }

    // 8a. Transcripción de audio grabado en el teléfono (Expo Go)
    if (req.method === 'GET' && url.pathname === '/api/speech/status') {
      const provider = speechProvider();
      sendJson(res, 200, {
        sttEnabled: provider !== 'none',
        provider,
        pronunciation: provider === 'azure' ? 'precise' : provider === 'gemini' ? 'approximate' : 'none',
        // Evaluación en vivo por WebSocket (Azure Speech SDK): la app manda el audio mientras se habla.
        streaming: speechStreamEnabled(),
      });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/api/speech/transcribe') {
      const provider = speechProvider();
      if (provider === 'none') {
        sendJson(res, 503, { error: 'stt_disabled' });
        return;
      }
      const body = await readJsonBody<{
        audioBase64?: string;
        mimeType?: string;
        language?: string;
        referenceText?: string;
        feedbackLanguage?: string;
      }>(req, AUDIO_BODY_LIMIT);
      const audio = decodeAudio(body.audioBase64);
      const mimeType = String(body.mimeType ?? 'audio/mp4');
      const language = body.language === 'en-GB' ? 'en-GB' : 'en-US';
      const referenceText = String(body.referenceText ?? '').slice(0, 600);
      const feedbackLanguage = feedbackLanguageOf(body.feedbackLanguage);
      const started = Date.now();
      try {
        if (provider === 'deepgram') {
          sendJson(res, 200, { ...(await transcribeAudio(audio, mimeType, language)), pronunciation: null, provider });
          return;
        }
        const rawWav = await toWav16k(audio, mimeType);
        const levels = analyzeLevels(rawWav);
        const lastDir = await saveLastAudio(audio, mimeType, rawWav);
        console.log(
          `[Baki API] audio ${levels.durationSec.toFixed(1)} s · pico ${levels.peakDb} dB · medio ${levels.rmsDb} dB · voz ${levels.voicedSec} s` +
            (lastDir ? ` · guardado en ${lastDir}` : '')
        );
        if (levels.durationSec > MAX_AUDIO_SECONDS) {
          sendJson(res, 413, { error: `audio_too_long_max_${MAX_AUDIO_SECONDS}s` });
          return;
        }
        if (!hasUsableSpeech(levels)) {
          // Audio vacío o casi mudo: no se manda a la IA (inventaría un texto).
          sendJson(res, 200, { transcript: '', confidence: null, durationSec: levels.durationSec, pronunciation: null, provider, silent: true, levels });
          return;
        }
        if (!consumeDailyAiBudget(1)) {
          sendJson(res, 429, { error: 'daily_budget_reached' });
          return;
        }
        // Grabaciones bajas (teléfono lejos): se sube el volumen para no perder las últimas palabras.
        const wav = normalizeGain(rawWav);

        // La revisión de Gemini (pronunciación + transcripción literal) arranca YA, en paralelo,
        // y la app la recoge luego con el audioId sin volver a subir el audio.
        let audioId: string | null = null;
        if (isGeminiEnabled()) {
          audioId = audioCache.put(wav, { language, referenceText });
          audioCache.startReview(audioId, (e) => assessPronunciationWithGemini(e.wav, e.language, e.referenceText, feedbackLanguage));
        }

        if (provider === 'azure') {
          try {
            const result = await assessPronunciation(wav, language, referenceText);
            // Si Azure no entendió nada pero hay Gemini, al menos devolvemos la transcripción.
            if (!result.transcript && isGeminiEnabled()) {
              result.transcript = await transcribeWithGemini(wav, { fast: true, referenceText }).catch(() => '');
            }
            console.log(`[Baki API] Azure en ${((Date.now() - started) / 1000).toFixed(1)} s`);
            sendJson(res, 200, { ...result, provider, audioId, reviewAvailable: !!audioId });
            return;
          } catch (err) {
            // Clave vencida, región mal puesta o Azure caído: si Gemini ya está revisando el audio,
            // se sigue por el camino de solo Google en vez de devolver error.
            if (!audioId) throw err;
            console.warn(`[Baki API] Azure falló (${err instanceof Error ? err.message : err}); se usa Gemini`);
          }
        }

        // Solo Google: transcripción rápida (Flash-Lite, ~3 s) mientras la pronunciación sigue en paralelo.
        if (audioId && isGeminiFastTranscriptEnabled()) {
          const transcript = await transcribeWithGemini(wav, { fast: true, referenceText }).catch((err) => {
            console.warn(`[Baki API] transcripción rápida falló: ${err instanceof Error ? err.message : err}`);
            return null;
          });
          if (transcript !== null) {
            console.log(`[Baki API] transcripción rápida en ${((Date.now() - started) / 1000).toFixed(1)} s`);
            sendJson(res, 200, {
              transcript,
              confidence: null,
              durationSec: levels.durationSec,
              pronunciation: null,
              provider,
              audioId,
              reviewAvailable: true,
            });
            return;
          }
        }
        // Sin transcripción rápida: se espera la evaluación completa (transcripción + pronunciación).
        const result = audioId
          ? await audioCache.startReview(audioId, (e) => assessPronunciationWithGemini(e.wav, e.language, e.referenceText, feedbackLanguage))
          : null;
        if (!result) throw new Error('Gemini no devolvió resultado');
        sendJson(res, 200, { ...result, confidence: null, durationSec: levels.durationSec, provider });
      } catch (err) {
        console.warn(`[Baki API] speech (${provider}) failed: ${err instanceof Error ? err.message : err}`);
        sendJson(res, 502, { error: 'stt_failed' });
      }
      return;
    }

    // 8b. Segunda pasada: Gemini escucha la misma grabación y detecta lo que la medición acústica
    // no vio (sustituciones típicas como "tink" por "think") + transcripción literal con errores.
    // Con audioId se recoge la revisión que ya empezó en /transcribe; si caducó, la app reenvía el audio.
    if (req.method === 'POST' && url.pathname === '/api/speech/review') {
      if (!isGeminiEnabled()) {
        sendJson(res, 503, { error: 'review_disabled' });
        return;
      }
      const body = await readJsonBody<{
        audioId?: string;
        audioBase64?: string;
        mimeType?: string;
        language?: string;
        referenceText?: string;
        feedbackLanguage?: string;
      }>(req, AUDIO_BODY_LIMIT);
      const feedbackLanguage = feedbackLanguageOf(body.feedbackLanguage);
      const started = Date.now();
      try {
        if (body.audioId && !body.audioBase64) {
          const pending = audioCache.get(body.audioId)
            ? audioCache.startReview(body.audioId, (e) => assessPronunciationWithGemini(e.wav, e.language, e.referenceText, feedbackLanguage))
            : null;
          if (!pending) {
            sendJson(res, 404, { error: 'audio_expired' });
            return;
          }
          const result = await pending;
          if (!result) {
            sendJson(res, 502, { error: 'review_failed' });
            return;
          }
          console.log(`[Baki API] revisión recogida tras ${((Date.now() - started) / 1000).toFixed(1)} s de espera`);
          sendJson(res, 200, result);
          return;
        }
        const audio = decodeAudio(body.audioBase64);
        const rawWav = await toWav16k(audio, String(body.mimeType ?? 'audio/mp4'));
        if (!hasUsableSpeech(analyzeLevels(rawWav))) {
          sendJson(res, 200, { transcript: '', pronunciation: null, silent: true });
          return;
        }
        const result = await assessPronunciationWithGemini(
          normalizeGain(rawWav),
          body.language === 'en-GB' ? 'en-GB' : 'en-US',
          String(body.referenceText ?? '').slice(0, 600),
          feedbackLanguage
        );
        console.log(`[Baki API] revisión Gemini en ${((Date.now() - started) / 1000).toFixed(1)} s`);
        sendJson(res, 200, result);
      } catch (err) {
        if (err instanceof HttpError) throw err;
        console.warn(`[Baki API] review failed: ${err instanceof Error ? err.message : err}`);
        sendJson(res, 502, { error: 'review_failed' });
      }
      return;
    }

    // Roleplay rápido con IA (misiones por nivel). Sin IA responde con el guion de la misión.
    if (req.method === 'POST' && url.pathname === '/api/roleplay/turn') {
      const body = await readJsonBody<{ missionId?: string; sceneId?: string; history?: unknown; learnerText?: string }>(req);
      const learnerText = String(body.learnerText ?? '').trim();
      if (!learnerText) {
        sendJson(res, 400, { error: 'learnerText is required' });
        return;
      }
      const mission = findMission(body.sceneId ?? body.missionId);
      // Modo libre con IA: cuenta en el presupuesto diario y tiene un tope por conexión al día.
      const aiAllowed = allowFreeRoleplayTurn(clientIp(req)) && consumeDailyAiBudget(1);
      sendJson(res, 200, await roleplayTurn({ mission, history: parseHistory(body.history), learnerText, aiAllowed }));
      return;
    }

    // 8. Práctica libre: estado del coach (para que la app muestre "IA activa" o "motor local")
    if (req.method === 'GET' && url.pathname === '/api/coach/status') {
      const provider = coachProvider();
      sendJson(res, 200, { aiEnabled: provider !== 'local', provider });
      return;
    }

    // 9. Práctica libre: feedback de Writing / Speaking (IA si está activa y hay presupuesto; motor local si no)
    if (req.method === 'POST' && url.pathname === '/api/coach/feedback') {
      const request = parseCoachRequest(await readJsonBody<unknown>(req));
      if (!consumeDailyAiBudget(1)) {
        sendJson(res, 200, buildLocalFeedback(request));
        return;
      }
      if (isGeminiCoachEnabled()) {
        try {
          sendJson(res, 200, await generateGeminiFeedback(request));
          return;
        } catch (err) {
          console.warn(`[Baki API] Gemini coach unavailable (${err instanceof Error ? err.message : err}); trying next`);
        }
      }
      if (isAiCoachEnabled()) {
        try {
          sendJson(res, 200, await generateAiFeedback(request));
          return;
        } catch (err) {
          console.warn(`[Baki API] AI coach unavailable (${describeProviderError(err)}); using local engine`);
        }
      }
      sendJson(res, 200, buildLocalFeedback(request));
      return;
    }

    sendJson(res, 404, { error: `Route not found: ${req.method} ${url.pathname}` });
  } catch (err) {
    if (res.headersSent) {
      res.end();
      return;
    }
    if (err instanceof HttpError) {
      // 413: el cliente aún puede estar enviando; se cierra la conexión tras responder.
      if (err.status === 413) res.setHeader('Connection', 'close');
      sendJson(res, err.status, { error: err.message });
      return;
    }
    if (err instanceof ArenaSessionError) {
      sendJson(res, err.code === 'not_found' ? 404 : 409, { error: err.code === 'not_found' ? 'session_not_found' : 'session_closed' });
      return;
    }
    console.error('[Baki API] error interno:', err);
    sendJson(res, 500, { error: 'internal_error' });
  }
});

// Una promesa olvidada (p. ej. un proveedor de IA que falla tarde) no debe tumbar el servidor.
process.on('unhandledRejection', (reason) => {
  console.error('[Baki API] promesa rechazada sin manejar:', reason);
});

// Evaluación en vivo (WebSocket en el mismo puerto). Al terminar, la revisión de Gemini arranca
// igual que en /api/speech/transcribe, así la app la recoge con el audioId.
attachSpeechStream(server, {
  limiter: aiLimiter,
  afterAssessment: (wav, meta) => {
    if (!isGeminiEnabled()) return null;
    const audioId = audioCache.put(normalizeGain(wav), { language: meta.language, referenceText: meta.referenceText });
    audioCache.startReview(audioId, (e) => assessPronunciationWithGemini(e.wav, e.language, e.referenceText, meta.feedbackLanguage));
    return audioId;
  },
});

if (process.env.NODE_ENV !== 'test') {
  const keyProblem = accessKeyProblem();
  if (keyProblem) {
    console.error(`[Baki API] ${keyProblem}`);
    process.exit(1);
  }
  if (!process.env.APP_ACCESS_KEY) {
    console.warn('[Baki API] Aviso: APP_ACCESS_KEY vacía; cualquiera en tu red puede usar el servidor.');
  }
  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[Baki API] Listening on http://0.0.0.0:${PORT}`
    );
  });
}

export { server };
