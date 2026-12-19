import type {
  DailyCategory,
  DailyItem,
  ListeningTrack,
  MultipleChoiceQuestion,
  PracticeLevel,
  ReadingPassage,
  SpeakingTopic,
  WritingPrompt,
} from '../practice/types.js';
import { A1_UNITS } from './content/a1.js';
import { A2_UNITS } from './content/a2.js';
import { B1_UNITS } from './content/b1.js';
import { B2_UNITS } from './content/b2.js';
import { C1_UNITS } from './content/c1.js';
import { C2_UNITS } from './content/c2.js';
import { A1_LESSONS } from './content/lessons-a1.js';
import { A2_LESSONS } from './content/lessons-a2.js';
import { B1_LESSONS } from './content/lessons-b1.js';
import { B2_LESSONS } from './content/lessons-b2.js';
import { C1_LESSONS } from './content/lessons-c1.js';
import { C2_LESSONS } from './content/lessons-c2.js';
import { A2_BANK } from './content/bank-a2.js';
import { B1_BANK } from './content/bank-b1.js';
import { B2_BANK } from './content/bank-b2.js';
import { C1_BANK } from './content/bank-c1.js';
import { C2_BANK } from './content/bank-c2.js';
import { blankTerm, seededShuffle } from './engine.js';
import type { Unit, UnitLesson, UnitQuestion } from './types.js';

export * from './types.js';
export * from './engine.js';

const LESSONS: Record<string, UnitLesson[]> = {
  ...A1_LESSONS,
  ...A2_LESSONS,
  ...B1_LESSONS,
  ...B2_LESSONS,
  ...C1_LESSONS,
  ...C2_LESSONS,
};

/** Banco ampliado escrito a mano (10 preguntas variadas por isla de A2 a C2). */
export const EXPANDED_UNIT_BANK: Record<string, UnitQuestion[]> = {
  ...A2_BANK,
  ...B1_BANK,
  ...B2_BANK,
  ...C1_BANK,
  ...C2_BANK,
};

/**
 * Unidades con sus funciones comunicativas (viven en content/lessons-*.ts para no alargar cada
 * archivo) y su banco ampliado de preguntas (content/bank-*.ts), que se suma a las preguntas extra.
 */
export const ALL_UNITS: Unit[] = [...A1_UNITS, ...A2_UNITS, ...B1_UNITS, ...B2_UNITS, ...C1_UNITS, ...C2_UNITS].map((u) => ({
  ...u,
  lessons: LESSONS[u.id] ?? u.lessons ?? [],
  extraQuiz: [...(u.extraQuiz ?? []), ...(EXPANDED_UNIT_BANK[u.id] ?? [])],
}));

export function unitsForLevel(level: PracticeLevel): Unit[] {
  return ALL_UNITS.filter((u) => u.level === level).sort((a, b) => a.n - b.n);
}

export function getUnit(id: string): Unit | undefined {
  return ALL_UNITS.find((u) => u.id === id);
}

/* ------------------------------------------------------------------ */
/* Cada isla también alimenta los bancos de práctica libre              */
/* ------------------------------------------------------------------ */

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'that', 'with', 'this', 'from', 'have', 'what', 'when', 'where', 'which', 'about',
  'does', 'into', 'they', 'them', 'their', 'there', 'were', 'been', 'will', 'would', 'could', 'should',
  'que', 'los', 'las', 'una', 'unos', 'unas', 'para', 'como', 'porque', 'sobre', 'entre', 'pero', 'más',
]);

function extractEvidence(sentences: string[], q: UnitQuestion): string | null {
  const answer = q.opts[q.a] ?? '';
  const tokens = `${q.q} ${answer}`
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñ'\s]/gi, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  if (!tokens.length || !sentences.length) return null;
  let best = '';
  let bestScore = 0;
  for (const s of sentences) {
    const low = s.toLowerCase();
    let score = 0;
    for (const t of tokens) {
      if (low.includes(t)) score += t.length >= 5 ? 2 : 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = s.trim();
    }
  }
  if (!best || bestScore === 0) return null;
  return best.length > 155 ? `${best.slice(0, 152).trim()}…` : best;
}

const toMc = (
  q: UnitQuestion,
  sourceSentences: string[],
  level: PracticeLevel,
  sourceKind: 'text' | 'audio'
): MultipleChoiceQuestion => {
  const answer = q.opts[q.a] ?? '';
  const isEs = level === 'A1' || level === 'A2';
  let explanation = q.why?.trim() ?? '';
  if (!explanation) {
    const evidence = extractEvidence(sourceSentences, q);
    if (isEs) {
      explanation = evidence
        ? `Correcto: «${answer}». ${sourceKind === 'audio' ? 'En el audio' : 'En el texto'}: "${evidence}"`
        : `Respuesta correcta: «${answer}».`;
    } else {
      explanation = evidence
        ? `Answer: "${answer}" — ${sourceKind === 'audio' ? 'In the audio' : 'In the text'}: "${evidence}"`
        : `Correct answer: "${answer}".`;
    }
  }
  return {
    question: q.q,
    options: q.opts,
    answerIndex: q.a,
    explanationEn: explanation,
  };
};

/** Id del ejercicio de una isla en los bancos de práctica (lo usa la app para marcar el paso). */
export const unitActivityId = (unitId: string, step: 'speaking' | 'listening' | 'reading' | 'writing') => `unit:${unitId}:${step}`;

export const UNIT_SPEAKING_TOPICS: SpeakingTopic[] = ALL_UNITS.map((u) => ({
  id: unitActivityId(u.id, 'speaking'),
  level: u.level,
  emoji: u.emoji,
  title: u.title,
  promptEn: u.speaking.prompt,
  guidingQuestions: u.speaking.questions,
  usefulPhrases: u.speaking.phrases,
  targetWords: u.vocab.slice(0, 4).map((v) => v.term),
  suggestedSeconds: u.speaking.seconds,
  modelAnswer: u.speaking.model,
}));

export const UNIT_LISTENING_TRACKS: ListeningTrack[] = ALL_UNITS.map((u) => {
  const speakers: string[] = [];
  const sentences = u.listening.lines.map(([, text]) => text);
  return {
    id: unitActivityId(u.id, 'listening'),
    level: u.level,
    emoji: u.emoji,
    title: u.title,
    contextEs: u.listening.context,
    segments: u.listening.lines.map(([who, text]) => {
      if (!speakers.includes(who)) speakers.push(who);
      const idx = speakers.indexOf(who);
      return { speaker: idx === 0 ? ('A' as const) : idx === 1 ? ('B' as const) : ('Narrator' as const), text };
    }),
    questions: u.listening.questions.map((q) => toMc(q, sentences, u.level, 'audio')),
    dictation: u.listening.dictation,
  };
});

export const UNIT_READING_PASSAGES: ReadingPassage[] = ALL_UNITS.map((u) => {
  const sentences = u.reading.paragraphs.flatMap((p) => p.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [p]);
  const englishOnlyGlossary = u.level === 'B2' || u.level === 'C1' || u.level === 'C2';
  return {
    id: unitActivityId(u.id, 'reading'),
    level: u.level,
    emoji: u.emoji,
    title: u.reading.title,
    paragraphs: u.reading.paragraphs,
    glossary: Object.fromEntries(
      u.vocab.map((v) => [v.term.toLowerCase(), englishOnlyGlossary ? v.def : `${v.es} — ${v.def}`])
    ),
    questions: u.reading.questions.map((q) => toMc(q, sentences, u.level, 'text')),
    discussionPrompt: u.speaking.questions[0] ?? u.warmUp,
  };
});

export const UNIT_WRITING_PROMPTS: WritingPrompt[] = ALL_UNITS.map((u) => ({
  id: unitActivityId(u.id, 'writing'),
  level: u.level,
  emoji: u.emoji,
  type: u.writing.type,
  title: u.title,
  promptEn: u.writing.prompt,
  instructionsEs: u.writing.prompt,
  minWords: u.writing.minWords,
  targetWords: u.vocab.slice(0, 4).map((v) => v.term),
  checklist: u.writing.checklist,
}));

function categoryOf(pos: string): DailyCategory {
  const p = pos.toLowerCase();
  if (p.includes('phrasal')) return 'phrasal_verb';
  if (p.includes('idiom')) return 'idiom';
  if (p.includes('slang') || p.includes('informal')) return 'slang';
  if (p.startsWith('adj')) return 'adjective';
  if (p.startsWith('verb')) return 'verb';
  return 'vocabulary';
}

export const UNIT_DAILY_ITEMS: DailyItem[] = ALL_UNITS.flatMap((u) =>
  u.vocab.map((v, i) => {
    const others = u.vocab.filter((o) => o.term !== v.term).map((o) => o.term);
    const options = seededShuffle([v.term, ...seededShuffle(others, `${u.id}-${i}`).slice(0, 2)], `${u.id}-${v.term}`);
    return {
      id: `${u.id}-${v.term.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      category: categoryOf(v.pos),
      term: v.term,
      partOfSpeech: v.pos,
      ipa: v.ipa,
      definitionEn: v.def,
      usageEn: v.def,
      examples: [v.ex],
      spanish: v.es,
      register: categoryOf(v.pos) === 'slang' ? ('informal' as const) : ('neutral' as const),
      level: u.level,
      quiz: { sentence: blankTerm(v.ex, v.term) ?? `___ = ${v.def}`, options, answer: v.term },
    };
  })
);
