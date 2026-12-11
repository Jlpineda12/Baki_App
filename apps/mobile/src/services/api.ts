import {
  analyzeLearnerTargetUse,
  B1_MODULE_1_SYLLABUS_OVERVIEW,
  calculateCreditedVoicedMs,
  calculateResponseWpm,
  computeNextFsrsState,
  countDisfluencyFillers,
  deriveFsrsRatingFromEvidence,
  detectForbiddenLeakInSpeak,
  getSeededLessonByLocale,
  type AudioStatus,
  type ClientArenaTurnPayload,
  type GrammarUseStatus,
  type PublicLessonDTO,
  type SupportedLocale,
  type TargetUseStatus,
  type VoiceScorecardDTO,
  type WritingEvaluationResult,
} from '@lingopulse/shared';

import { apiHeaders, getApiBaseUrl } from './config';
import { ensureAiConsent } from './aiConsent';
import { isServerReachable, markServerDown, markServerUp } from './serverStatus';

/**
 * Fallback local en memoria por si el usuario abre la app móvil sin haber iniciado `npm run dev:api`.
 * Usa exactamente las mismas reglas de `@lingopulse/shared`.
 */
interface LocalSessionState {
  sessionId: string;
  locale: SupportedLocale;
  stage: ClientArenaTurnPayload['stage'];
  learnerTurnsUsed: number;
  contextualReframesUsed: number;
  complicationIntroduced: boolean;
  remainingBudgetMs: number;
  totalVoicedMs: number;
  turns: Array<{
    turnId: string;
    transcript: string;
    audioStatus: AudioStatus;
    responseWindowMs: number;
    voicedMs: number;
    wordCount: number;
  }>;
  closed: boolean;
}

const localFallbackSessions = new Map<string, LocalSessionState>();
/** Último estado que dio el servidor por sesión: si un turno falla, se responde sin cambiar de motor. */
const serverSessions = new Map<string, ClientArenaTurnPayload>();

/** Tiempos límite (ms). Un turno con IA tarda ~1-3 s; con audio, transcribir y la voz suman otros ~3-6 s. */
const TIMEOUT_DEFAULT = 4000;
const TIMEOUT_TURN = 10_000;
const TIMEOUT_VOICE_TURN = 20_000;

/**
 * Respuesta cuando el servidor no contesta a un turno de una sesión que vive en el servidor: se pide
 * repetir sin gastar el turno, en vez de pasar en silencio a una sesión local con otro estado.
 */
function retryPayload(sessionId: string): ClientArenaTurnPayload | null {
  const last = serverSessions.get(sessionId);
  if (!last) return null;
  return {
    ...last,
    agentTurnId: makeUuid(),
    speak: "Sorry, I didn't catch that, the line is a bit slow. Could you say it again?",
    action: 'request_repeat',
    creditedFuelMsThisTurn: 0,
  };
}

/**
 * La sesión del servidor ya no existe (p. ej. se reinició): la conversación sigue con el motor local
 * desde el punto en que iba.
 */
function adoptAsLocalSession(sessionId: string, locale: SupportedLocale): void {
  const last = serverSessions.get(sessionId);
  serverSessions.delete(sessionId);
  if (!last || localFallbackSessions.has(sessionId)) return;
  localFallbackSessions.set(sessionId, {
    sessionId,
    locale,
    stage: last.stage,
    learnerTurnsUsed: last.learnerTurnsUsed,
    contextualReframesUsed: last.stage === 'contextual_followup' ? 1 : 0,
    complicationIntroduced: last.stage === 'complication',
    remainingBudgetMs: last.remainingBudgetMs,
    totalVoicedMs: last.totalSessionVoicedMs,
    turns: [],
    closed: last.isSessionClosed,
  });
}

class HttpStatusError extends Error {
  constructor(readonly status: number) {
    super(`HTTP ${status}`);
  }
}

function makeUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

async function fetchJson<T>(path: string, options: RequestInit, timeoutMs: number): Promise<T> {
  if (!(await isServerReachable())) throw new Error('server_unreachable');
  // Los envíos con contenido del jugador (POST) necesitan su permiso; si no, se usa el motor local.
  if ((options.method ?? 'GET') !== 'GET' && !(await ensureAiConsent())) throw new Error('ai_consent_denied');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${getApiBaseUrl()}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...apiHeaders(),
        ...(options.headers ?? {}),
      },
      signal: controller.signal,
    });
    markServerUp();
    if (!res.ok) throw new HttpStatusError(res.status);
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof TypeError) markServerDown();
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchWithFallback<T>(
  path: string,
  options: RequestInit,
  fallbackFn: () => T,
  timeoutMs = TIMEOUT_DEFAULT,
  skipServer = false
): Promise<{ data: T; source: 'api' | 'local_engine' }> {
  if (skipServer) return { data: fallbackFn(), source: 'local_engine' };
  try {
    return { data: await fetchJson<T>(path, options, timeoutMs), source: 'api' };
  } catch {
    return { data: fallbackFn(), source: 'local_engine' };
  }
}

/** Turno contra el servidor para una sesión del servidor; null si hay que usar el motor local. */
async function serverTurn<T extends { turn?: ClientArenaTurnPayload } | ClientArenaTurnPayload>(
  sessionId: string,
  locale: SupportedLocale,
  path: string,
  body: object,
  timeoutMs: number
): Promise<T | 'retry' | null> {
  if (!serverSessions.has(sessionId)) return null;
  try {
    const out = await fetchJson<T>(path, { method: 'POST', body: JSON.stringify(body) }, timeoutMs);
    failedTurns.delete(sessionId);
    return out;
  } catch (err) {
    // 404: el servidor ya no tiene la sesión. 409: ya estaba cerrada. En ambos casos sigue el motor local.
    if (err instanceof HttpStatusError && (err.status === 404 || err.status === 409)) {
      adoptAsLocalSession(sessionId, locale);
      return null;
    }
    // Servidor caído o dos fallos seguidos: la conversación sigue sin conexión en vez de pedir "repite" sin fin.
    const fails = (failedTurns.get(sessionId) ?? 0) + 1;
    failedTurns.set(sessionId, fails);
    if (fails >= 2 || !(await isServerReachable())) {
      failedTurns.delete(sessionId);
      adoptAsLocalSession(sessionId, locale);
      return null;
    }
    return 'retry';
  }
}

const failedTurns = new Map<string, number>();

export async function fetchCurriculumByLocale(locale: SupportedLocale): Promise<{
  unitSyllabus: typeof B1_MODULE_1_SYLLABUS_OVERVIEW;
  activeLesson: PublicLessonDTO;
  source: 'api' | 'local_engine';
}> {
  const { data, source } = await fetchWithFallback(
    `/api/curriculum?locale=${locale}`,
    { method: 'GET' },
    () => ({
      unitSyllabus: B1_MODULE_1_SYLLABUS_OVERVIEW,
      activeLesson: getSeededLessonByLocale(locale).publicLesson,
    })
  );
  return { ...data, source };
}

export async function checkInputComprehension(params: {
  locale: SupportedLocale;
  learnerAnswer: string;
}) {
  const { data } = await fetchWithFallback(
    '/api/input/check',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
    () => {
      const bundle = getSeededLessonByLocale(params.locale);
      const { expectedInferenceKeywords, sampleModelAnswer } =
        bundle.publicLesson.publicContent.input;
      const lower = params.learnerAnswer.toLowerCase();
      const matchedKeywords = expectedInferenceKeywords.filter((kw) =>
        lower.includes(kw.toLowerCase())
      );
      const passed =
        params.learnerAnswer.trim().length >= 12 && matchedKeywords.length >= 1;
      return {
        passed,
        matchedKeywords,
        feedbackEs: passed
          ? '¡Inferencia precisa! Identificaste que Sam tiene la aprobación final del presupuesto y que reunirse sin ella obligaría a repetir la discusión.'
          : 'Menciona por qué Sam es clave hoy (aprobación del presupuesto / sign-off) o la consecuencia de reunirse sin ella (repetir la sesión mañana).',
        sampleModelAnswer,
      };
    }
  );
  return data;
}

export async function submitWritingPhase(params: {
  locale: SupportedLocale;
  text: string;
}): Promise<WritingEvaluationResult> {
  const { data } = await fetchWithFallback(
    '/api/writing/evaluate',
    {
      method: 'POST',
      body: JSON.stringify(params),
    },
    () => {
      const bundle = getSeededLessonByLocale(params.locale);
      const analysis = analyzeLearnerTargetUse(
        params.text,
        bundle.privateArenaConfig.primary_target.canonical
      );
      const isUK = params.locale === 'en-GB';
      let targetUsed: WritingEvaluationResult['targetUsed'] = 'missing';
      let correctedSentenceEn = isUK
        ? "Hi Jordan, since Sam can't make it today, let's put the meeting off until Friday morning."
        : "Hey Jordan, since Sam can't make it today, let's put the meeting off until Friday morning.";

      if (analysis.targetUse === 'correct' && analysis.grammarUse === 'correct') {
        targetUsed = 'correct';
        correctedSentenceEn = params.text.trim();
      } else if (
        analysis.targetUse === 'correct' &&
        analysis.grammarUse === 'incorrect'
      ) {
        targetUsed = 'incorrect_grammar';
        correctedSentenceEn = params.text
          .replace(/\bput\s+off\s+it\b/gi, 'put it off')
          .replace(/\bput\s+off\s+them\b/gi, 'put them off');
      } else if (analysis.communicativeIntentResolved) {
        targetUsed = 'paraphrase_only';
      }

      return {
        submissionId: makeUuid(),
        communicativeGoalMet: analysis.communicativeIntentResolved,
        targetUsed,
        detectedQuote: analysis.matchedQuote,
        explanationEs: analysis.explanationEs,
        correctedSentenceEn,
        reformulations: isUK
          ? {
              casual:
                "Hi Jordan — Sam's train was cancelled, so let's put today's catch-up off until Friday.",
              professional:
                "Dear Jordan, as Sam is unable to join us today, I suggest we put the budget review off until Friday at 11 a.m.",
            }
          : {
              casual:
                "Hey Jordan — Sam's flight is delayed, so let's put today's sync off until Friday.",
              professional:
                "Hi Jordan, since Sam won't have reliable signal before 4 p.m., I recommend putting the Q4 review off until Friday morning.",
            },
        locale: params.locale,
      };
    }
  );
  return data;
}

export async function startArenaSession(
  locale: SupportedLocale
): Promise<ClientArenaTurnPayload> {
  const { data, source } = await fetchWithFallback<ClientArenaTurnPayload>(
    '/api/voice-arena/start',
    {
      method: 'POST',
      body: JSON.stringify({ locale }),
    },
    (): ClientArenaTurnPayload => {
      const bundle = getSeededLessonByLocale(locale);
      const sessionId = makeUuid();
      const budgetMs =
        bundle.publicLesson.publicContent.voiceArena.interactionBudgetMs;
      localFallbackSessions.set(sessionId, {
        sessionId,
        locale,
        stage: 'opening',
        learnerTurnsUsed: 0,
        contextualReframesUsed: 0,
        complicationIntroduced: false,
        remainingBudgetMs: budgetMs,
        totalVoicedMs: 0,
        turns: [],
        closed: false,
      });
      return {
        sessionId,
        turnIndex: 0,
        agentTurnId: makeUuid(),
        speak: bundle.privateArenaConfig.opening_scene,
        action: 'ask',
        stage: 'opening',
        learnerTurnsUsed: 0,
        maxLearnerTurns: bundle.privateArenaConfig.max_learner_turns,
        remainingBudgetMs: budgetMs,
        creditedFuelMsThisTurn: 0,
        totalSessionVoicedMs: 0,
        isSessionClosed: false,
      };
    }
  );
  if (source === 'api') serverSessions.set(data.sessionId, data);
  return data;
}

export interface ArenaVoiceTurnResult {
  transcript: string;
  turn: ClientArenaTurnPayload;
  /** Respuesta de la mascota ya sintetizada (MP3 en base64) si el servidor tiene voz neuronal. */
  speechAudioBase64: string | null;
  /** Tiempo total de ida y vuelta (ms). */
  ms: number;
}

/**
 * Turno de voz en un solo viaje: el servidor transcribe (rápido, sin evaluar pronunciación),
 * procesa el turno y devuelve la respuesta ya sintetizada. Sin servidor, cae al motor local.
 */
export async function sendArenaVoiceTurn(params: {
  sessionId: string;
  locale: SupportedLocale;
  transcript?: string;
  audio?: { audioBase64: string; mimeType: string } | null;
  responseWindowMs?: number;
  voicedMs?: number;
  voice?: { pitch?: number; rate?: number; character?: string };
}): Promise<ArenaVoiceTurnResult> {
  const started = Date.now();
  const transcript = (params.transcript ?? '').trim();
  const server = await serverTurn<{ transcript: string; turn: ClientArenaTurnPayload; speechAudioBase64: string | null }>(
    params.sessionId,
    params.locale,
    '/api/voice-arena/turn-audio',
    {
      sessionId: params.sessionId,
      language: params.locale,
      transcript,
      audioBase64: transcript ? undefined : params.audio?.audioBase64,
      mimeType: params.audio?.mimeType,
      responseWindowMs: params.responseWindowMs,
      voicedMs: params.voicedMs,
      withSpeech: true,
      voice: params.voice,
    },
    TIMEOUT_VOICE_TURN
  );
  if (server === 'retry') {
    const turn = retryPayload(params.sessionId)!;
    return { transcript, turn, speechAudioBase64: null, ms: Date.now() - started };
  }
  if (server && server.turn) {
    serverSessions.set(params.sessionId, server.turn);
    return {
      transcript: String(server.transcript ?? ''),
      turn: server.turn,
      speechAudioBase64: server.speechAudioBase64 ?? null,
      ms: Date.now() - started,
    };
  }
  // Sesión local (sin servidor): el motor local responde al texto que haya.
  const turn = await sendArenaTurn({
    sessionId: params.sessionId,
    locale: params.locale,
    transcript,
    audioStatus: transcript ? 'usable' : 'unusable',
    responseWindowMs: params.responseWindowMs,
    voicedMs: params.voicedMs,
  });
  return { transcript, turn, speechAudioBase64: null, ms: Date.now() - started };
}

export async function sendArenaTurn(params: {
  sessionId: string;
  locale: SupportedLocale;
  transcript: string;
  audioStatus?: AudioStatus;
  responseWindowMs?: number;
  voicedMs?: number;
}): Promise<ClientArenaTurnPayload> {
  const server = await serverTurn<ClientArenaTurnPayload>(
    params.sessionId,
    params.locale,
    '/api/voice-arena/turn',
    params,
    TIMEOUT_TURN
  );
  if (server === 'retry') return retryPayload(params.sessionId)!;
  if (server && 'sessionId' in server) {
    serverSessions.set(params.sessionId, server);
    return server;
  }
  return localArenaTurn(params);
}

function localArenaTurn(params: {
  sessionId: string;
  locale: SupportedLocale;
  transcript: string;
  audioStatus?: AudioStatus;
  responseWindowMs?: number;
  voicedMs?: number;
}): ClientArenaTurnPayload {
  const data = ((): ClientArenaTurnPayload => {
      const bundle = getSeededLessonByLocale(params.locale);
      const config = bundle.privateArenaConfig;
      let session = localFallbackSessions.get(params.sessionId);
      if (!session) {
        session = {
          sessionId: params.sessionId,
          locale: params.locale,
          stage: 'opening',
          learnerTurnsUsed: 0,
          contextualReframesUsed: 0,
          complicationIntroduced: false,
          remainingBudgetMs: 75000,
          totalVoicedMs: 0,
          turns: [],
          closed: false,
        };
        localFallbackSessions.set(params.sessionId, session);
      }

      const audioStatus = params.audioStatus ?? 'usable';
      const clean = params.transcript.trim();
      const wordCount = clean ? clean.split(/\s+/).filter(Boolean).length : 0;
      const responseWindowMs =
        params.responseWindowMs ?? Math.max(4500, wordCount * 550);
      const voicedMs =
        params.voicedMs ??
        (audioStatus === 'usable' ? Math.max(3500, wordCount * 480) : 0);

      if (audioStatus !== 'usable' || !clean) {
        return {
          sessionId: session.sessionId,
          turnIndex: session.turns.length + 1,
          agentTurnId: makeUuid(),
          speak:
            'Sorry, the connection broke up for a second. Could you say that again?',
          action: 'request_repeat',
          stage: session.stage,
          learnerTurnsUsed: session.learnerTurnsUsed,
          maxLearnerTurns: config.max_learner_turns,
          remainingBudgetMs: session.remainingBudgetMs,
          creditedFuelMsThisTurn: 0,
          totalSessionVoicedMs: session.totalVoicedMs,
          isSessionClosed: false,
        };
      }

      const credited = calculateCreditedVoicedMs(
        voicedMs,
        responseWindowMs,
        audioStatus
      );
      session.learnerTurnsUsed += 1;
      session.remainingBudgetMs = Math.max(
        0,
        session.remainingBudgetMs - responseWindowMs
      );
      session.totalVoicedMs += credited;

      session.turns.push({
        turnId: makeUuid(),
        transcript: clean,
        audioStatus,
        responseWindowMs,
        voicedMs: credited,
        wordCount,
      });

      const analysis = analyzeLearnerTargetUse(
        clean,
        config.primary_target.canonical
      );
      const mustClose =
        session.remainingBudgetMs <= 0 ||
        session.learnerTurnsUsed >= config.max_learner_turns;

      let speak = '';
      let action: ClientArenaTurnPayload['action'] = 'ask';

      if (analysis.isPromptInjectionOrRevealRequest) {
        speak =
          "I just need to know what to tell the team before ten o'clock. What should we do about today's session?";
      } else if (mustClose) {
        speak =
          "Got it. I'll update the calendar and let everyone know right away.";
        action = 'close';
        session.stage = 'closing';
        session.closed = true;
      } else if (
        session.complicationIntroduced &&
        (analysis.targetUse === 'correct' || analysis.communicativeIntentResolved)
      ) {
        speak =
          "Perfect, I'll send the updated calendar invite with the video link right now.";
        action = 'close';
        session.stage = 'closing';
        session.closed = true;
      } else if (analysis.targetUse === 'correct') {
        session.complicationIntroduced = true;
        session.stage = 'complication';
        speak =
          "That makes sense. One issue though: Friday's conference room is already booked, though we could meet online. What should I tell the team?";
      } else if (analysis.communicativeIntentResolved) {
        session.contextualReframesUsed += 1;
        session.stage = 'contextual_followup';
        speak = 'Friday could work. What exactly should I tell the team?';
      } else {
        speak =
          'Everyone is waiting on Slack. Should we go ahead without Sam today, or do something else with the schedule?';
      }

      const leak = detectForbiddenLeakInSpeak(
        speak,
        config.forbidden_spoken_forms,
        config.primary_target.canonical
      );
      if (leak.leaked) {
        speak = 'What exactly should I tell the team?';
      }

      return {
        sessionId: session.sessionId,
        turnIndex: session.turns.length,
        agentTurnId: makeUuid(),
        speak,
        action,
        stage: session.stage,
        learnerTurnsUsed: session.learnerTurnsUsed,
        maxLearnerTurns: config.max_learner_turns,
        remainingBudgetMs: session.remainingBudgetMs,
        creditedFuelMsThisTurn: credited,
        totalSessionVoicedMs: session.totalVoicedMs,
        isSessionClosed: session.closed,
      };
  })();
  return data;
}

export async function fetchArenaScorecard(params: {
  sessionId: string;
  locale: SupportedLocale;
}): Promise<VoiceScorecardDTO> {
  const { data } = await fetchWithFallback<VoiceScorecardDTO>(
    '/api/voice-arena/scorecard',
    {
      method: 'POST',
      body: JSON.stringify({ sessionId: params.sessionId }),
    },
    (): VoiceScorecardDTO => {
      const session = localFallbackSessions.get(params.sessionId);
      const bundle = getSeededLessonByLocale(params.locale);
      const canonical = bundle.privateArenaConfig.primary_target.canonical;
      const turns = session?.turns ?? [];

      const totalWords = turns.reduce((acc, t) => acc + t.wordCount, 0);
      const totalResponseMs = turns.reduce(
        (acc, t) => acc + t.responseWindowMs,
        0
      );
      const totalVoicedMs = turns.reduce((acc, t) => acc + t.voicedMs, 0);

      let bestTargetUse: TargetUseStatus = 'not_observed';
      let bestGrammarUse: GrammarUseStatus = 'not_applicable';
      let achievedComm = 0;

      const evidences: VoiceScorecardDTO['evidences'] = [];
      for (const t of turns) {
        const analysis = analyzeLearnerTargetUse(t.transcript, canonical);
        if (analysis.communicativeIntentResolved) achievedComm += 1;
        if (analysis.targetUse === 'correct') {
          bestTargetUse = 'correct';
          if (analysis.grammarUse === 'correct') bestGrammarUse = 'correct';
          else if (bestGrammarUse !== 'correct') bestGrammarUse = 'incorrect';
        }
        evidences.push({
          turnId: t.turnId,
          quote: analysis.matchedQuote ?? t.transcript,
          useStatus: analysis.targetUse,
          grammarStatus: analysis.grammarUse,
          feedbackEs: analysis.explanationEs,
        });
      }

      const fsrsRating =
        deriveFsrsRatingFromEvidence(
          bestTargetUse,
          bestGrammarUse,
          (session?.contextualReframesUsed ?? 0) > 0 ? 'contextual' : 'none',
          session?.contextualReframesUsed ?? 0
        ) ?? 3;
      const fsrs = computeNextFsrsState(fsrsRating);

      const communicativeScore: 0 | 1 | 2 | 3 | 4 =
        achievedComm >= 2 ? 4 : achievedComm === 1 ? 3 : 2;
      const targetScore: 0 | 1 | 2 | 3 | 4 =
        bestTargetUse === 'correct' ? 4 : 1;
      const grammarScore: 0 | 1 | 2 | 3 | 4 =
        bestGrammarUse === 'correct'
          ? 4
          : bestGrammarUse === 'incorrect'
            ? 2
            : 3;

      return {
        sessionId: params.sessionId,
        status: totalVoicedMs >= 1500 ? 'ready' : 'insufficient_audio',
        communicativeScore,
        targetScore,
        grammarScore,
        wpm: calculateResponseWpm(totalWords, totalResponseMs),
        learnerWordCount: totalWords,
        learnerResponseMs: totalResponseMs,
        learnerVoicedMs: totalVoicedMs,
        fillerCount: countDisfluencyFillers(
          null,
          turns.map((t) => t.transcript).join(' ')
        ),
        pauseCount: Math.max(1, Math.floor(totalWords / 12)),
        fuelAwardedSeconds: Math.round(totalVoicedMs / 1000),
        streakQualifiedToday: totalVoicedMs >= 30000,
        evidences,
        summaryFeedbackEs:
          bestTargetUse === 'correct' && bestGrammarUse === 'correct'
            ? '¡Objetivo superado con evidencia verificada! Recuperaste "put off" de forma natural y ubicaste el pronombre objeto en la posición correcta.'
            : bestTargetUse === 'correct' && bestGrammarUse === 'incorrect'
              ? 'Recuperaste "put off", pero recuerda que el pronombre objeto va en medio: "put it off", nunca "put off it".'
              : 'Resolviste la situación comunicativa con una paráfrasis válida, pero quedó pendiente recuperar "put off" espontáneamente.',
        modelUpgradeExampleEn:
          params.locale === 'en-GB'
            ? "Since Sam is stuck at Heathrow, let's put the meeting off until Friday and move it online."
            : "Since Sam's flight is delayed, let's put the meeting off until Friday and meet over Zoom.",
        fsrsNextReview: {
          targetExpression: canonical,
          rating: fsrs.rating,
          ratingLabel: fsrs.ratingLabel,
          nextDueDays: fsrs.nextDueDays,
          state: fsrs.state,
        },
      };
    },
    TIMEOUT_TURN,
    // Una sesión local nunca existió en el servidor: se evalúa aquí mismo.
    !serverSessions.has(params.sessionId)
  );
  serverSessions.delete(params.sessionId);
  return data;
}
