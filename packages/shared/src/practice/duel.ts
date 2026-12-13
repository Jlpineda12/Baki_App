import { unitsForLevel } from '../units/index.js';
import { seededShuffle, unitQuestionBank } from '../units/engine.js';
import { EXTRA_DUEL_PRONUNCIATION, EXTRA_DUEL_QUESTIONS } from './banks/expanded-duel-bank.js';
import { uiLanguageFor } from './language.js';
import { SPANGLISH_TRAPS } from './placement-test.js';
import type { PracticeLevel } from './types.js';

export type DuelCategory = 'vocab' | 'grammar' | 'spanglish' | 'situations' | 'pronunciation';

/** Los Duelos 1v1 se activan únicamente a partir del nivel B1 (A1 y A2 consolidan bases primero). */
export const DUEL_MIN_LEVEL: PracticeLevel = 'B1';
const DUEL_ALLOWED_LEVELS: ReadonlySet<string> = new Set(['B1', 'B2', 'C1', 'C2']);

export function isDuelUnlockedForLevel(level: string): boolean {
  return DUEL_ALLOWED_LEVELS.has(level.toUpperCase());
}

export interface DuelMcRound {
  index: number;
  kind: 'mc';
  category: Exclude<DuelCategory, 'pronunciation'>;
  categoryLabelEs: string;
  categoryLabelEn: string;
  q: string;
  opts: string[];
  a: number;
  why?: string;
}

export interface DuelPronunciationRound {
  index: number;
  kind: 'pronunciation';
  category: 'pronunciation';
  categoryLabelEs: string;
  categoryLabelEn: string;
  promptEs: string;
  promptEn: string;
  sentence: string;
  hintEs: string;
  hintEn: string;
}

export type DuelRound = DuelMcRound | DuelPronunciationRound;

export interface DuelRoundResult {
  index: number;
  correct: boolean;
  score: number; // 0-150
  timeMs?: number;
  pronScore?: number;
}

export const DUEL_CATEGORY_META: Record<
  DuelCategory,
  { color: string; soft: string; labelEs: string; labelEn: string }
> = {
  vocab: { color: '#6D4AFF', soft: '#F2EEFF', labelEs: 'Vocabulario', labelEn: 'Vocabulary' },
  grammar: { color: '#22B07D', soft: '#E8F8F0', labelEs: 'Gramática', labelEn: 'Grammar' },
  spanglish: { color: '#FF7A3D', soft: '#FFF1E8', labelEs: 'Uso real', labelEn: 'Natural English' },
  situations: { color: '#1B6EF3', soft: '#EAF2FF', labelEs: 'Situaciones', labelEn: 'Situations' },
  pronunciation: { color: '#EE428A', soft: '#FFEBF3', labelEs: 'Pronunciación', labelEn: 'Pronunciation' },
};

const PRONUNCIATION_SENTENCES: Record<PracticeLevel, string[]> = {
  A1: [
    'Nice to meet you, my name is Alex and I live in Bogotá.',
    'Could I have a warm coffee and a glass of water, please?',
    'I usually wake up at seven and walk to school with my friends.',
    'My favorite food is fresh fruit, and I love listening to music.',
  ],
  A2: [
    'We visited a quiet town last weekend and tried the local street food.',
    'Could you tell me how to get to the train station from here?',
    'I am planning to travel abroad next summer if I save enough money.',
    'She forgot her umbrella at home, so she got completely wet in the rain.',
  ],
  B1: [
    'Since the report is not ready yet, could we put off the meeting until Thursday?',
    'I used to get nervous speaking in public, but daily practice really helped.',
    'If we leave a little earlier tomorrow, we will avoid the worst morning traffic.',
    'Even though the movie got mixed reviews, I thought the ending was brilliant.',
  ],
  B2: [
    'Had I realized how tight the schedule was, I would have delegated the research earlier.',
    'While remote work offers remarkable flexibility, maintaining team cohesion requires intention.',
    'We should look forward to collaborating with partners who share our long-term vision.',
    'Although the proposal looked persuasive on paper, several practical bottlenecks emerged.',
  ],
  C1: [
    'Not only did the team exceed every quarterly benchmark, but they also streamlined the workflow.',
    'I see where you are coming from, though I would be remiss not to flag the hidden risks.',
    'Genuine credibility is built through transparent communication rather than polished slogans.',
    'Seldom have technological shifts reshaped everyday habits as rapidly as they have this decade.',
  ],
  C2: [
    'To call that policy an unqualified success is charitable to a fault given its unintended consequences.',
    'It is incumbent upon every institution to scrutinize assumptions that have gone unchallenged for years.',
    'His argument sounded rhetorically dazzling, yet under scrutiny it proved subtly specious.',
    'Navigating high-stakes negotiations demands calibrated diplomacy without sacrificing clarity.',
  ],
};

/** Calcula puntos de una ronda trivia: 100 base + hasta 50 por velocidad (de 20s). */
export function scoreDuelMcRound(correct: boolean, timeMs: number, limitMs = 20_000): number {
  if (!correct) return 0;
  const clamped = Math.max(0, Math.min(limitMs, timeMs));
  const speedRatio = 1 - clamped / limitMs;
  return 100 + Math.round(speedRatio * 50);
}

/** Calcula puntos de la ronda de pronunciación (0-100 pronScore → 0-150 pts). */
export function scoreDuelPronRound(pronScore: number): number {
  const clamped = Math.max(0, Math.min(100, Math.round(pronScore)));
  return Math.round(clamped * 1.5);
}

/**
 * Construye exactamente 5 rondas justas y deterministas (4 trivia estilo Preguntados + 1 reto de voz)
 * estrictamente calibradas al nivel CEFR (`A1..C2`) para ambos retadores.
 */
export function buildDuelMatch(level: PracticeLevel, seed: string): DuelRound[] {
  // Los duelos arrancan en B1: A1–A2 llevan apoyo en español y B1–C2 van 100% en inglés.
  const spanish = level === 'A1' || level === 'A2';
  const hasSpanish = (s: string | undefined) => Boolean(s && /[áéíóúñ¿¡]/.test(s));
  const units = unitsForLevel(level);
  const allBank = units
    .flatMap((u) => unitQuestionBank(u))
    .filter((q) => (!q.kind || q.kind === 'mc') && (spanish || !hasSpanish(q.q)));

  const extraForLevel = EXTRA_DUEL_QUESTIONS.filter((q) => q.level === level).map((q, qi) => {
    const indexed = q.opts.map((text, idx) => ({ text, isAnswer: idx === q.a }));
    const mixed = seededShuffle(indexed, `${seed}-extra-${qi}`);
    return {
      category: q.category,
      q: q.q,
      opts: mixed.map((m) => m.text),
      a: mixed.findIndex((m) => m.isAnswer),
      why: q.why,
    };
  });

  const vocabPool = [
    ...allBank.filter((q) => /^(¿Qué significa|Which word matches|Completa:|Complete:|En “|In “|¿Cómo se dice)/.test(q.q)),
    ...extraForLevel.filter((q) => q.category === 'vocab'),
  ];
  const grammarPool = [
    ...allBank.filter((q) => /^(Gramática|Grammar) ·/.test(q.q)),
    ...extraForLevel.filter((q) => q.category === 'grammar'),
  ];
  const situationPool = [
    ...allBank.filter((q) => /^(Función|Function|Situación|Expression) ·/.test(q.q)),
    ...extraForLevel.filter((q) => q.category === 'situations'),
  ];

  const levelTraps = SPANGLISH_TRAPS.filter((t) => t.level === level);
  const trapPool = (levelTraps.length > 0 ? levelTraps : SPANGLISH_TRAPS).map((t, ti): Omit<DuelMcRound, 'index'> => {
    const indexed = t.options.map((text, idx) => ({ text, isAnswer: idx === t.answerIndex }));
    const mixed = seededShuffle(indexed, `${seed}-trap-${ti}`);
    return {
      kind: 'mc',
      category: 'spanglish',
      categoryLabelEs: DUEL_CATEGORY_META.spanglish.labelEs,
      categoryLabelEn: DUEL_CATEGORY_META.spanglish.labelEn,
      q: spanish
        ? `Evita decir “${t.spanglishSentence}”. ¿Qué suena natural?`
        : `Avoid “${t.spanglishSentence}”. Which option sounds natural?`,
      opts: mixed.map((m) => m.text),
      a: mixed.findIndex((m) => m.isAnswer),
      why: spanish
        ? `${t.naturalSentence} — ${t.whyEs}`
        : `Natural phrasing: "${t.naturalSentence}" (instead of "${t.spanglishSentence}").`,
    };
  });

  const usedQuestions = new Set<string>();
  const pickFrom = (
    pool: typeof allBank,
    fallback: typeof allBank,
    category: Exclude<DuelCategory, 'pronunciation'>,
    salt: string
  ): Omit<DuelMcRound, 'index'> => {
    const candidates = [...seededShuffle(pool, `${seed}-${salt}`), ...seededShuffle(fallback, `${seed}-${salt}-fb`)];
    const hit = candidates.find((q) => !usedQuestions.has(q.q) && q.opts.length >= 2) ?? candidates[0]!;
    usedQuestions.add(hit.q);
    const safeWhy =
      hit.why && (spanish || !hasSpanish(hit.why))
        ? hit.why
        : spanish
          ? `Respuesta correcta: «${hit.opts[hit.a] ?? ''}».`
          : `Correct answer: "${hit.opts[hit.a] ?? ''}".`;
    return {
      kind: 'mc',
      category,
      categoryLabelEs: DUEL_CATEGORY_META[category].labelEs,
      categoryLabelEn: DUEL_CATEGORY_META[category].labelEn,
      q: hit.q,
      opts: hit.opts,
      a: hit.a,
      why: safeWhy,
    };
  };

  const r1 = pickFrom(vocabPool, allBank, 'vocab', 'r1');
  const r2 = pickFrom(grammarPool, allBank, 'grammar', 'r2');
  const r3 = seededShuffle(trapPool, `${seed}-r3`)[0] ?? pickFrom(allBank, allBank, 'spanglish', 'r3');
  const r4 = pickFrom(situationPool, allBank, 'situations', 'r4');

  const voicePool = [
    ...(PRONUNCIATION_SENTENCES[level] ?? PRONUNCIATION_SENTENCES.B1),
    ...(EXTRA_DUEL_PRONUNCIATION[level] ?? []),
  ];
  const sentence = seededShuffle(voicePool, `${seed}-voice`)[0]!;

  const r5: DuelPronunciationRound = {
    index: 4,
    kind: 'pronunciation',
    category: 'pronunciation',
    categoryLabelEs: DUEL_CATEGORY_META.pronunciation.labelEs,
    categoryLabelEn: DUEL_CATEGORY_META.pronunciation.labelEn,
    promptEs: 'Ronda final de voz · Lee la frase con claridad y ritmo natural',
    promptEn: 'Final voice showdown · Read the sentence clearly with natural rhythm',
    sentence,
    hintEs: 'Vale hasta 150 puntos según tu pronunciación y precisión.',
    hintEn: 'Worth up to 150 points based on pronunciation clarity and accuracy.',
  };

  return [
    { ...r1, index: 0 },
    { ...r2, index: 1 },
    { ...r3, index: 2 },
    { ...r4, index: 3 },
    r5,
  ];
}
