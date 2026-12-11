import { z } from 'zod';
import {
  phonemeInfo,
  type CoachFeedback,
  type CoachRequest,
  type PronunciationReport,
  type PronunciationWord,
  type UiLanguage,
} from '@lingopulse/shared';
import { buildUserMessage, CoachSchema, finalizeFeedback, SYSTEM_PROMPT } from './aiCoach.js';

/**
 * Google Gemini (API de Google AI Studio). Opción barata para:
 *  - corregir Writing y Speaking (LLM_PROVIDER=gemini), con la misma salida estructurada que Claude;
 *  - transcribir el audio del teléfono y ESTIMAR la pronunciación cuando no hay Azure configurado;
 *  - dar voz natural al compañero de la Voice Arena (ver arenaAgent.ts).
 * Configuración: GEMINI_API_KEY y opcionalmente GEMINI_MODEL.
 *
 * Robustez: cada intento tiene su propio tiempo límite. Si un modelo se queda colgado, no existe (404),
 * está saturado (503/429) o agotó su cupo diario, se pasa al siguiente de la cadena en vez de
 * hacer esperar al estudiante hasta el final.
 */

const API = 'https://generativelanguage.googleapis.com/v1beta/models';

/**
 * Modelo principal. Se fija una versión concreta: el alias "gemini-flash-latest" pasó a apuntar a un
 * modelo mucho más lento (55-97 s por corrección o evaluación frente a 5-8 s de gemini-3.5-flash).
 * gemini-3.5-flash quedó en desuso el 8-oct-2026 (Google ya redirige sus pedidos a gemini-3.6-flash).
 */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.6-flash';
/** Modelo ligero para tareas cortas y sensibles a la latencia (transcribir, conversar). */
export const DEFAULT_GEMINI_LITE_MODEL = 'gemini-flash-lite-latest';

/**
 * Cadena de respaldo. En el nivel gratuito CADA modelo tiene su propio límite diario (p. ej. 20 pedidos/día),
 * así que si uno se agota se pasa al siguiente. Configurable con GEMINI_FALLBACK_MODELS (separados por coma).
 */
const FALLBACK_MODELS = (process.env.GEMINI_FALLBACK_MODELS ?? 'gemini-3.5-flash-lite,gemini-flash-lite-latest')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);

/** Modelos sin cupo diario (o que no existen) y hasta cuándo (se reintentan pasado ese tiempo). */
const exhaustedUntil = new Map<string, number>();

export function isGeminiEnabled(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

export function isGeminiCoachEnabled(): boolean {
  return (process.env.LLM_PROVIDER ?? '').toLowerCase() === 'gemini' && isGeminiEnabled();
}

function models(override?: string): string[] {
  const primary = override || process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  const chain = [primary, ...FALLBACK_MODELS].filter((m, i, arr) => arr.indexOf(m) === i);
  const available = chain.filter((m) => (exhaustedUntil.get(m) ?? 0) < Date.now());
  // Si todos están agotados se intenta igual con la cadena completa (puede que ya se haya reiniciado).
  return available.length ? available : chain;
}

/** Detecta el límite DIARIO (no tiene sentido reintentar ese modelo hoy) y recuerda hasta cuándo. */
function markIfDailyQuota(model: string, body: string): boolean {
  if (!/PerDay/i.test(body)) return false;
  const secs = Number(body.match(/"retryDelay":\s*"(\d+)s"/)?.[1] ?? 3600);
  exhaustedUntil.set(model, Date.now() + secs * 1000);
  console.warn(`[Baki API] Gemini ${model}: cupo diario agotado; se usa el siguiente modelo por ${Math.round(secs / 3600)} h`);
  return true;
}

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> }; finishReason?: string }>;
  promptFeedback?: { blockReason?: string };
}

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

export interface GenerateOptions {
  /** 'minimal'/'low' = pensar poco: respuestas más rápidas (transcripción y pronunciación). */
  thinking?: 'minimal' | 'low';
  /** Tiempo total para todos los intentos y modelos. */
  timeoutMs: number;
  /** Tiempo máximo de cada intento: si un modelo tarda más, se pasa al siguiente. */
  attemptTimeoutMs?: number;
  /** Modelo para esta tarea (si no, GEMINI_MODEL o DEFAULT_GEMINI_MODEL). */
  model?: string;
  temperature?: number;
  /** Cancela la petición (p. ej. cuando otra petición en paralelo ya respondió). */
  signal?: AbortSignal;
}

/** Error que ningún otro modelo arreglaría (petición inválida, clave mala, contenido bloqueado). */
class GeminiFatalError extends Error {}

const RETRYABLE = new Set([429, 500, 502, 503, 504]);
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Llama a Gemini pidiendo JSON y devuelve el objeto ya parseado (sin validar: eso lo hace quien llama). */
export async function generateGeminiJson(
  system: string,
  parts: Part[],
  schema: object | null,
  opts: GenerateOptions
): Promise<unknown> {
  const deadline = Date.now() + opts.timeoutMs;
  let lastError: Error = new Error('Gemini: sin respuesta');
  const chain = models(opts.model);
  for (let i = 0; i < chain.length; i++) {
    const model = chain[i]!;
    const isLastModel = i === chain.length - 1;
    let thinking = opts.thinking;
    for (let attempt = 0; attempt < 2; attempt++) {
      if (opts.signal?.aborted) throw new GeminiFatalError('Gemini: cancelado');
      const remaining = deadline - Date.now();
      if (remaining < 1000) throw lastError;
      // El último modelo de la cadena puede usar todo el tiempo que queda.
      const budget = opts.attemptTimeoutMs && !isLastModel ? Math.min(remaining, opts.attemptTimeoutMs) : remaining;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), budget);
      const onCancel = () => controller.abort();
      opts.signal?.addEventListener('abort', onCancel);
      try {
        const res = await fetch(`${API}/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY! },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts }],
            generationConfig: {
              temperature: opts.temperature ?? 0.2,
              responseMimeType: 'application/json',
              ...(schema ? { responseJsonSchema: schema } : {}),
              ...(thinking ? { thinkingConfig: { thinkingLevel: thinking } } : {}),
            },
          }),
          signal: controller.signal,
        });
        if (!res.ok) {
          const body = await res.text();
          lastError = new Error(`Gemini ${model} HTTP ${res.status}: ${body.slice(0, 300)}`);
          if (res.status === 400 && thinking && /think/i.test(body)) {
            // El modelo no acepta ese nivel de razonamiento: se baja un escalón (minimal → low → por defecto).
            thinking = thinking === 'minimal' ? 'low' : undefined;
            attempt--;
            continue;
          }
          if (res.status === 404) {
            // Modelo retirado o mal escrito: se salta durante una hora.
            exhaustedUntil.set(model, Date.now() + 3600_000);
            console.warn(`[Baki API] Gemini ${model} no existe (404); se usa el siguiente modelo`);
            break;
          }
          if (res.status === 429 && markIfDailyQuota(model, body)) break; // siguiente modelo, sin esperar
          if (RETRYABLE.has(res.status)) {
            if (attempt === 0) await sleep(Math.min(1200, Math.max(0, deadline - Date.now()) / 4));
            continue;
          }
          throw new GeminiFatalError(lastError.message);
        }
        const data = (await res.json()) as GeminiResponse;
        if (data.promptFeedback?.blockReason) throw new GeminiFatalError(`Gemini blocked: ${data.promptFeedback.blockReason}`);
        const candidate = data.candidates?.[0];
        const text = candidate?.content?.parts?.filter((p) => !p.thought).map((p) => p.text ?? '').join('') ?? '';
        if (!text.trim()) {
          lastError = new Error(`Gemini ${model}: respuesta vacía (${candidate?.finishReason ?? 'sin motivo'})`);
          break;
        }
        try {
          return JSON.parse(text);
        } catch {
          lastError = new Error(`Gemini ${model}: JSON inválido (${candidate?.finishReason ?? 'sin motivo'})`);
          continue;
        }
      } catch (err) {
        if (err instanceof GeminiFatalError) throw err;
        if (opts.signal?.aborted) throw new GeminiFatalError('Gemini: cancelado');
        if (controller.signal.aborted) {
          lastError = new Error(`Gemini ${model}: sin respuesta en ${Math.round(budget / 1000)} s`);
          if (!isLastModel) console.warn(`[Baki API] ${lastError.message}; se usa el siguiente modelo`);
          break;
        }
        // Fallo de red: un reintento corto con el mismo modelo.
        lastError = err instanceof Error ? err : new Error(String(err));
        await sleep(400);
      } finally {
        clearTimeout(timer);
        opts.signal?.removeEventListener('abort', onCancel);
      }
    }
  }
  throw lastError;
}

/**
 * Carrera con respaldo: arranca `primary`; si no termina en `hedgeAfterMs`, arranca también `backup`
 * y se queda con la primera respuesta válida (la otra se cancela). Acota la espera cuando el modelo
 * principal está lento sin pagar siempre dos llamadas.
 */
export async function raceWithBackup<T>(
  primary: (signal: AbortSignal) => Promise<T>,
  backup: (signal: AbortSignal) => Promise<T>,
  hedgeAfterMs: number
): Promise<T> {
  const a = new AbortController();
  const b = new AbortController();
  return new Promise<T>((resolve, reject) => {
    let pending = 1;
    let done = false;
    let firstError: unknown = null;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const settle = (ok: boolean, value: unknown, loser: AbortController | null) => {
      if (done) return;
      if (ok) {
        done = true;
        if (timer) clearTimeout(timer);
        loser?.abort();
        resolve(value as T);
        return;
      }
      firstError ??= value;
      pending--;
      if (pending === 0 && !startedBackup) {
        // El principal falló antes de lanzar el respaldo: se lanza ya.
        startBackup();
        return;
      }
      if (pending === 0) {
        done = true;
        if (timer) clearTimeout(timer);
        reject(firstError);
      }
    };
    let startedBackup = false;
    const startBackup = () => {
      if (startedBackup || done) return;
      startedBackup = true;
      pending++;
      backup(b.signal).then(
        (v) => settle(true, v, a),
        (e) => settle(false, e, null)
      );
    };
    primary(a.signal).then(
      (v) => settle(true, v, b),
      (e) => settle(false, e, null)
    );
    if (hedgeAfterMs > 0) timer = setTimeout(startBackup, hedgeAfterMs);
  });
}

/* ------------------------------------------------------------------ */
/* Corrección de Writing / Speaking                                    */
/* ------------------------------------------------------------------ */

const COACH_JSON_SCHEMA = z.toJSONSchema(CoachSchema);

/** Razonamiento del corrector: 'low' (por defecto, ~2× más rápido) o 'default' vía GEMINI_COACH_THINKING. */
function coachThinking(): 'low' | undefined {
  return (process.env.GEMINI_COACH_THINKING ?? 'low') === 'default' ? undefined : 'low';
}

/**
 * Gemini a veces devuelve puntajes con decimales o fuera de rango: se redondean y limitan antes
 * de validar, para no tirar una corrección buena por un 72.5.
 */
function coerceCoachRaw(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const r = { ...(raw as Record<string, unknown>) };
  const fix = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : v);
  r.overallScore = fix(r.overallScore);
  if (r.scores && typeof r.scores === 'object') {
    r.scores = Object.fromEntries(Object.entries(r.scores as Record<string, unknown>).map(([k, v]) => [k, fix(v)]));
  }
  if (typeof r.cefrEstimate === 'string') r.cefrEstimate = r.cefrEstimate.toUpperCase().trim();
  for (const key of ['corrections', 'strengths', 'improvements', 'vocabularyUpgrades', 'targetWordsUsed']) {
    if (r[key] === undefined || r[key] === null) r[key] = [];
  }
  return r;
}

/** Tras cuántos ms sin respuesta se lanza en paralelo el modelo ligero (0 = nunca). */
function coachHedgeMs(): number {
  const n = Number(process.env.GEMINI_COACH_HEDGE_MS ?? 9000);
  return Number.isFinite(n) && n >= 0 ? n : 9000;
}

async function requestCoachJson(user: string, model: string | undefined, signal: AbortSignal): Promise<z.infer<typeof CoachSchema>> {
  let raw: unknown;
  try {
    raw = await generateGeminiJson(SYSTEM_PROMPT, [{ text: user }], COACH_JSON_SCHEMA, {
      thinking: coachThinking(),
      timeoutMs: 45_000,
      attemptTimeoutMs: 22_000,
      model,
      signal,
    });
  } catch (err) {
    // Algunos modelos no aceptan el esquema completo: se reintenta describiéndolo en el texto.
    if (!(err instanceof Error) || !/HTTP 400/.test(err.message)) throw err;
    raw = await generateGeminiJson(
      `${SYSTEM_PROMPT}\n\nReturn ONLY a JSON object that matches this JSON Schema:\n${JSON.stringify(COACH_JSON_SCHEMA)}`,
      [{ text: user }],
      null,
      { timeoutMs: 30_000, attemptTimeoutMs: 15_000, model, signal }
    );
  }
  const parsed = CoachSchema.safeParse(coerceCoachRaw(raw));
  if (!parsed.success) throw new Error('Gemini returned feedback in an unexpected shape');
  return parsed.data;
}

export async function generateGeminiFeedback(req: CoachRequest): Promise<CoachFeedback> {
  const user = buildUserMessage(req);
  // Flash corrige mejor; si tarda, Flash-Lite (~2× más rápido, algo menos fino) responde en paralelo.
  const model = process.env.GEMINI_COACH_MODEL || undefined;
  const liteModel = process.env.GEMINI_COACH_BACKUP_MODEL || DEFAULT_GEMINI_LITE_MODEL;
  const hedgeMs = coachHedgeMs();
  const data =
    hedgeMs > 0 && liteModel !== model
      ? await raceWithBackup(
          (signal) => requestCoachJson(user, model, signal),
          (signal) => requestCoachJson(user, liteModel, signal),
          hedgeMs
        )
      : await requestCoachJson(user, model, new AbortController().signal);
  return finalizeFeedback(data, req, 'gemini');
}

/* ------------------------------------------------------------------ */
/* Transcripción simple (respaldo de Azure)                            */
/* ------------------------------------------------------------------ */

const TRANSCRIBE_PROMPT = `You transcribe recordings of Spanish-speaking learners practising English.
Write exactly what was said, word for word, in English spelling: keep grammar mistakes, repetitions and fillers (um, uh, like, "este", "o sea").
Do not correct, translate or summarise. If nothing intelligible was said, return an empty transcript.
Only write words you actually hear in THIS recording. Never guess, complete or invent sentences from context or from the reference text. If a stretch is unintelligible write [inaudible]. If the learner speaks Spanish, write those Spanish words as heard.`;

const TranscriptSchema = z.object({ transcript: z.string() });

/**
 * Modelo para la transcripción rápida. Flash-Lite transcribe bien, tarda ~2-4 s y en el nivel
 * gratuito tiene su propio cupo, así no gasta el de Flash (que se usa para la pronunciación).
 */
function fastTranscriptModel(): string {
  return process.env.GEMINI_STT_MODEL || DEFAULT_GEMINI_LITE_MODEL;
}

/** ¿Se transcribe aparte (rápido) mientras la pronunciación se calcula en paralelo? GEMINI_FAST_TRANSCRIPT=0 lo apaga. */
export function isGeminiFastTranscriptEnabled(): boolean {
  return isGeminiEnabled() && process.env.GEMINI_FAST_TRANSCRIPT !== '0';
}

/* ------------------------------------------------------------------ */
/* Gemini Transcribe 1: modelo dedicado de voz a texto                 */
/* ------------------------------------------------------------------ */

/**
 * Modelo de transcripción dedicado (dic-2026). Es más rápido (~1 s) y más barato (~0,003 USD/min) que pedirle
 * la transcripción a un modelo de texto, y en modo VERBATIM (el de por defecto) escribe lo que se dijo tal cual,
 * con los errores del alumno. GEMINI_TRANSCRIBE_MODEL=off lo desactiva (se usa la transcripción con Flash-Lite).
 */
export const DEFAULT_GEMINI_TRANSCRIBE_MODEL = 'gemini-transcribe-1';

function transcribeModel(): string | null {
  const m = (process.env.GEMINI_TRANSCRIBE_MODEL ?? DEFAULT_GEMINI_TRANSCRIBE_MODEL).trim();
  return !m || m.toLowerCase() === 'off' ? null : m;
}

/** Palabras muy comunes que no vale la pena "sugerir" al reconocedor. */
const COMMON_WORDS = new Set(
  'because before should would could people little really always another something thinking through around without between'.split(' ')
);

/**
 * Palabras clave para el reconocedor (customVocabulary): el término objetivo y las palabras poco comunes del
 * texto de referencia. NO se pasa la frase entera: así no "escucha" palabras que el alumno no dijo.
 */
export function transcriptionTerms(referenceText = '', extra: string[] = []): string[] {
  const words = referenceText.match(/[A-Za-z][A-Za-z'-]*/g) ?? [];
  const rare = words.filter((w) => w.length >= 6 && !COMMON_WORDS.has(w.toLowerCase()));
  const seen = new Set<string>();
  const out: string[] = [];
  for (const t of [...extra, ...rare]) {
    const term = t.trim();
    const k = term.toLowerCase();
    if (!term || term.length > 60 || seen.has(k)) continue;
    seen.add(k);
    out.push(term);
    if (out.length >= 50) break;
  }
  return out;
}

interface TranscribeResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string; audioTranscription?: { text?: string } }> } }>;
}

/** Transcribe con Gemini Transcribe 1. Lanza error si falla (quien llama decide el respaldo). */
export async function transcribeWithTranscribeModel(
  wav: Buffer,
  opts: { terms?: string[]; timeoutMs?: number; signal?: AbortSignal } = {}
): Promise<string> {
  const model = transcribeModel();
  if (!model) throw new Error('Gemini Transcribe desactivado');
  if ((exhaustedUntil.get(model) ?? 0) > Date.now()) throw new Error(`Gemini ${model}: sin cupo o no disponible por ahora`);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15_000);
  const onCancel = () => controller.abort();
  opts.signal?.addEventListener('abort', onCancel);
  try {
    const res = await fetch(`${API}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY! },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'audio/wav', data: wav.toString('base64') } }] }],
        generationConfig: {
          // Sin languageCodes: detecta el idioma solo y acepta palabras en español dentro del inglés.
          audioTranscriptionConfig: opts.terms?.length ? { customVocabulary: opts.terms.slice(0, 1000) } : {},
        },
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text();
      if (res.status === 404) exhaustedUntil.set(model, Date.now() + 3600_000);
      else if (res.status === 429) markIfDailyQuota(model, body);
      throw new Error(`Gemini ${model} HTTP ${res.status}: ${body.slice(0, 200)}`);
    }
    const data = (await res.json()) as TranscribeResponse;
    const parts = data.candidates?.[0]?.content?.parts ?? [];
    return parts
      .map((p) => (p.audioTranscription?.text ?? p.text ?? '').trim())
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
  } catch (err) {
    if (controller.signal.aborted && !opts.signal?.aborted) throw new Error(`Gemini ${model}: sin respuesta a tiempo`);
    throw err;
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener('abort', onCancel);
  }
}

/**
 * Transcripción literal. Primero Gemini Transcribe 1 (rápido y dedicado); si falla, la transcripción
 * con un modelo de texto (Flash-Lite) de siempre.
 */
export async function transcribeWithGemini(
  wav: Buffer,
  opts: { fast?: boolean; referenceText?: string; terms?: string[] } = {}
): Promise<string> {
  if (transcribeModel()) {
    try {
      return await transcribeWithTranscribeModel(wav, {
        terms: transcriptionTerms(opts.referenceText, opts.terms),
        timeoutMs: opts.fast ? 10_000 : 30_000,
      });
    } catch (err) {
      console.warn(`[Baki API] ${err instanceof Error ? err.message : err}; se usa la transcripción con Flash-Lite`);
    }
  }
  return transcribeWithLlm(wav, opts);
}

/** Transcripción con un modelo de texto (Flash-Lite): el respaldo cuando Transcribe 1 no está disponible. */
export async function transcribeWithLlm(wav: Buffer, opts: { fast?: boolean } = {}): Promise<string> {
  const raw = await generateGeminiJson(
    TRANSCRIBE_PROMPT,
    [{ inlineData: { mimeType: 'audio/wav', data: wav.toString('base64') } }, { text: 'Transcribe this recording.' }],
    z.toJSONSchema(TranscriptSchema),
    opts.fast
      ? { thinking: 'minimal', timeoutMs: 25_000, attemptTimeoutMs: 12_000, model: fastTranscriptModel() }
      : { thinking: 'low', timeoutMs: 90_000, attemptTimeoutMs: 45_000 }
  );
  const parsed = TranscriptSchema.safeParse(raw);
  if (!parsed.success) throw new Error('Gemini returned a transcript in an unexpected shape');
  return parsed.data.transcript.trim();
}

/* ------------------------------------------------------------------ */
/* Transcripción + pronunciación estimada                              */
/* ------------------------------------------------------------------ */

const PRONUNCIATION_PROMPT = `You are an expert English phonetics coach for Spanish-speaking learners. You LISTEN to one recording and judge pronunciation.

Return:
- transcript: exactly what was said, word for word, keeping grammar mistakes and fillers (um, uh). Do not correct it. Only write words you actually hear in THIS recording. Never guess, complete or invent sentences from context or from the reference text. If a stretch is unintelligible write [inaudible]. If the learner speaks Spanish, write those Spanish words as heard.
- words: one entry per word.
  - If a REFERENCE TEXT is given, use exactly the reference words in order. Mark words that were not said as errorType "Omission" with score 0. Ignore extra words.
  - If there is no reference text, list the words actually spoken (max 120).
  - score 0-100 for how clearly and correctly the word was pronounced: 90-100 clear and natural; 75-89 clearly understandable with a mild accent; 55-74 a noticeable error a listener may notice; below 55 hard to understand or a different word.
  - errorType: "None", "Mispronunciation" (score below 75) or "Omission".
  - issueSound: when score < 75, the IPA symbol of the main problem sound (for example θ, ð, v, b, ɪ, i, æ, ʌ, ʃ, z, h, ŋ, ɹ, ə, oʊ, eɪ, s, t, d). Otherwise null.
  - tipEs: when score < 75, one short practical tip in the feedback language given in the request (max 20 words) about how to fix it. Otherwise null.
- accuracy: overall correctness of the sounds; fluency: smoothness, rhythm and pauses; prosody: stress and intonation; completeness: share of the reference text that was said (null without reference); overall: your global pronunciation score. All 0-100.

Judge ONLY pronunciation, never grammar: a wrong word form such as "buyed" or "I go" (past) is a grammar issue handled elsewhere; score how that word was pronounced as said.
Be honest but conservative: only flag errors you can clearly hear. A typical Spanish accent that stays understandable is NOT an error (score 80+). Do not invent problems. If there is no intelligible speech, return an empty transcript, empty words and zeros.`;

const GeminiPronSchema = z.object({
  transcript: z.string(),
  overall: z.number(),
  accuracy: z.number(),
  fluency: z.number(),
  prosody: z.number(),
  completeness: z.number().nullable(),
  words: z.array(
    z.object({
      word: z.string(),
      score: z.number(),
      errorType: z.enum(['None', 'Mispronunciation', 'Omission']),
      issueSound: z.string().nullable(),
      tipEs: z.string().nullable(),
    })
  ),
});

/**
 * Lectura tolerante de la respuesta (el esquema estricto de arriba es el que se le pide a Gemini):
 * un campo que falta o un tipo de error inesperado no debe tirar toda la evaluación.
 */
const num = z.coerce.number().catch(0);
const GeminiPronLenient = z.object({
  transcript: z.string().catch(''),
  overall: num,
  accuracy: num,
  fluency: num,
  prosody: num,
  completeness: z.coerce.number().nullable().catch(null),
  words: z
    .array(
      z.object({
        word: z.string(),
        score: num,
        errorType: z.enum(['None', 'Mispronunciation', 'Omission']).catch('None'),
        issueSound: z.string().nullable().catch(null),
        tipEs: z.string().nullable().catch(null),
      })
    )
    .catch([]),
});

const clampScore = (n: number) => (Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0);

export interface GeminiAssessment {
  transcript: string;
  pronunciation: PronunciationReport | null;
}

/** Escucha la grabación y devuelve transcripción + pronunciación estimada (aproximada). */
export async function assessPronunciationWithGemini(
  wav: Buffer,
  locale: string,
  referenceText = '',
  feedbackLanguage: UiLanguage = 'es'
): Promise<GeminiAssessment> {
  const reference = referenceText.trim();
  const accent = locale === 'en-GB' ? 'British English (en-GB)' : 'American English (en-US)';
  const header = `Target accent: ${accent}.\nFeedback language for tips: ${feedbackLanguage === 'en' ? 'simple English' : 'Spanish'}.`;
  const raw = await generateGeminiJson(
    PRONUNCIATION_PROMPT,
    [
      { inlineData: { mimeType: 'audio/wav', data: wav.toString('base64') } },
      {
        text: reference
          ? `${header}\nREFERENCE TEXT (what the learner tried to read):\n${reference}`
          : `${header}\nNo reference text: the learner spoke freely.`,
      },
    ],
    z.toJSONSchema(GeminiPronSchema),
    { thinking: 'low', timeoutMs: 110_000, attemptTimeoutMs: 55_000 }
  );
  const parsed = GeminiPronLenient.parse(raw);
  const transcript = parsed.transcript.trim();
  if (!transcript || !parsed.words.length) return { transcript, pronunciation: null };

  const words: PronunciationWord[] = parsed.words.map((w) => {
    const accuracy = w.errorType === 'Omission' ? 0 : clampScore(w.score);
    const sound = w.issueSound?.replace(/\//g, '').trim();
    return {
      word: w.word,
      accuracy,
      errorType: w.errorType,
      phonemes: sound && accuracy < 75 ? [{ phoneme: sound, ipa: phonemeInfo(sound).ipa, accuracy }] : [],
      tipEs: w.tipEs?.trim() || undefined,
    };
  });

  return {
    transcript,
    pronunciation: {
      provider: 'gemini',
      approximate: true,
      scripted: !!reference,
      referenceText: reference || undefined,
      recognizedText: transcript,
      pronScore: clampScore(parsed.overall),
      accuracy: clampScore(parsed.accuracy),
      fluency: clampScore(parsed.fluency),
      completeness: reference && parsed.completeness !== null ? clampScore(parsed.completeness) : null,
      prosody: clampScore(parsed.prosody),
      words,
    },
  };
}
