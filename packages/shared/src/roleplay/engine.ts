import type { PracticeLevel } from '../practice/types.js';
import { uiLanguageFor } from '../practice/language.js';
import { checkGrammar } from '../practice/text-coach.js';
import type {
  BeatOutcome,
  RoleplayScene,
  SceneBeat,
  SceneScore,
  SceneState,
  SceneTip,
  SceneTurnResult,
} from './types.js';

/**
 * Motor local de escenas de roleplay: decide qué responde el personaje según lo que dijo el
 * alumno, recuerda datos (slots), corrige con el revisor de gramática local y puntúa la escena.
 * Es determinista y no necesita conexión ni IA.
 */

const CONTRACTIONS: Array<[RegExp, string]> = [
  [/\bi'm\b/g, 'i am'],
  [/\bi'd\b/g, 'i would'],
  [/\bi'll\b/g, 'i will'],
  [/\bi've\b/g, 'i have'],
  [/\b(you|we|they)'re\b/g, '$1 are'],
  [/\b(you|we|they)'ve\b/g, '$1 have'],
  [/\b(you|we|they|he|she|it|that)'ll\b/g, '$1 will'],
  [/\b(you|we|they|he|she|it|that)'d\b/g, '$1 would'],
  [/\b(he|she|it|that|what|there|here|where|who|how)'s\b/g, '$1 is'],
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/\bshan't\b/g, 'shall not'],
  [/\b(\w+)n't\b/g, '$1 not'],
  [/\blet's\b/g, 'let us'],
];

/** Minúsculas, apóstrofes rectos, sin signos; incluye la forma original y la expandida. */
export function normalizeUtterance(text: string): string {
  const base = ` ${text.toLowerCase().replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim()} `;
  let expanded = base;
  for (const [re, to] of CONTRACTIONS) expanded = expanded.replace(re, to);
  const clean = (s: string) => s.replace(/[^a-z0-9'\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  const a = clean(base);
  const b = clean(expanded);
  return a === b ? ` ${a} ` : ` ${a} | ${b} `;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** ¿El texto (normalizado) contiene la parte? Coincide por inicio de palabra. */
function hasPart(normalized: string, part: string): boolean {
  const p = part
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/\bcannot\b/g, 'can not')
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!p) return true;
  return new RegExp(`(^|[\\s|-])${escapeRe(p)}`).test(normalized);
}

/** Un marcador "a+b" se cumple si están todas sus partes. */
export function matchesMarker(normalized: string, marker: string): boolean {
  return marker.split('+').every((part) => hasPart(normalized, part));
}

export function beatUnderstood(beat: SceneBeat, text: string): boolean {
  const n = normalizeUtterance(text);
  return beat.expect.some((m) => matchesMarker(n, m));
}

export function fillSlots(line: string, slots: Record<string, string>): string {
  return line.replace(/\{(\w+)\}/g, (_, k: string) => slots[k] ?? '').replace(/\s{2,}/g, ' ').trim();
}

/** Frases objetivo que aparecen en lo que dijo el alumno. */
export function scenePhrasesUsed(scene: RoleplayScene, learnerTexts: string[]): string[] {
  const n = normalizeUtterance(learnerTexts.join(' . '));
  return scene.targetPhrases.filter((p) =>
    normalizeUtterance(p)
      .split('|')
      .map((s) => s.trim())
      .some((form) => hasPart(n, form))
  );
}

function learnerTexts(state: SceneState): string[] {
  return state.lines.filter((l) => l.role === 'learner').map((l) => l.text);
}

const BRIDGES: Record<'basic' | 'mid' | 'high', string[]> = {
  basic: ['No problem!', 'Okay, no worries.', 'That’s okay!'],
  mid: ['No worries, let’s keep going.', 'Fair enough.', 'Alright, let’s move on.'],
  high: ['Understood — let’s move on.', 'Point taken. Moving on.', 'Fair enough; let’s continue.'],
};

function bridgeFor(level: PracticeLevel, i: number): string {
  const band = level === 'A1' || level === 'A2' ? 'basic' : level === 'B1' || level === 'B2' ? 'mid' : 'high';
  const list = BRIDGES[band];
  return list[i % list.length]!;
}

/** Primera corrección relevante (gramática o vocabulario) de lo dicho, en el idioma del nivel. */
export function sceneTipFor(text: string, level: PracticeLevel): SceneTip | null {
  if (text.trim().split(/\s+/).length < 2) return null;
  const { corrections } = checkGrammar(text, { spoken: true });
  const c = corrections.find((x) => x.type !== 'punctuation' && x.original && x.corrected && x.original !== x.corrected);
  if (!c) return null;
  return {
    original: c.original,
    corrected: c.corrected,
    explanation: uiLanguageFor(level) === 'es' ? c.explanationEs : c.explanationEn,
  };
}

export function startScene(scene: RoleplayScene): { state: SceneState; npc: string } {
  const npc = scene.beats[0]!.npc;
  return {
    npc,
    state: {
      sceneId: scene.id,
      beat: 0,
      misses: 0,
      slots: {},
      outcomes: [],
      lines: [{ role: 'npc', text: npc }],
      tips: [],
      done: false,
    },
  };
}

function captureSlot(beat: SceneBeat, text: string, slots: Record<string, string>): Record<string, string> {
  if (!beat.slot) return slots;
  const n = normalizeUtterance(text);
  const found = beat.slot.options.find((o) => matchesMarker(n, o));
  if (found) return { ...slots, [beat.slot.key]: found };
  if (slots[beat.slot.key]) return slots;
  return { ...slots, [beat.slot.key]: beat.slot.fallback };
}

/**
 * Procesa la respuesta del alumno. Si cumple el objetivo, avanza; si no, el personaje vuelve
 * a preguntar una vez (y se muestran ayudas); al segundo fallo se sigue igual para no bloquear.
 */
export function sceneTurn(scene: RoleplayScene, prev: SceneState, rawText: string): SceneTurnResult {
  const text = rawText.trim().slice(0, 600);
  if (prev.done || !text) {
    return {
      state: prev,
      npc: '',
      understood: false,
      showHelp: false,
      tip: null,
      usedPhrases: scenePhrasesUsed(scene, learnerTexts(prev)),
      progress: Math.round((prev.outcomes.length / scene.beats.length) * 100),
      done: prev.done,
    };
  }
  const beat = scene.beats[prev.beat]!;
  const understood = beatUnderstood(beat, text);
  const tip = sceneTipFor(text, scene.level);
  const tips = tip && !prev.tips.some((t) => t.original.toLowerCase() === tip.original.toLowerCase()) ? [...prev.tips, tip] : prev.tips;
  const lines = [...prev.lines, { role: 'learner' as const, text }];

  // No se entendió y es el primer intento: el personaje vuelve a preguntar.
  if (!understood && prev.misses === 0) {
    const npc = fillSlots(beat.retry, prev.slots);
    const state: SceneState = { ...prev, misses: 1, tips, lines: [...lines, { role: 'npc', text: npc }] };
    return {
      state,
      npc,
      understood: false,
      showHelp: true,
      tip,
      usedPhrases: scenePhrasesUsed(scene, learnerTexts(state)),
      progress: Math.round((prev.outcomes.length / scene.beats.length) * 100),
      done: false,
    };
  }

  const outcome: BeatOutcome = understood ? (prev.misses === 0 ? 'clean' : 'retry') : 'skipped';
  const slots = captureSlot(beat, text, prev.slots);
  const outcomes = [...prev.outcomes, outcome];
  const nextBeat = prev.beat + 1;
  const done = nextBeat >= scene.beats.length;
  let npc = done ? fillSlots(scene.closing, slots) : fillSlots(scene.beats[nextBeat]!.npc, slots);
  if (outcome === 'skipped') {
    // Quita una interjección corta inicial ("Perfect.", "Great!") para que el puente suene natural.
    const trimmed = npc.replace(/^[A-Za-z’']+(\s[A-Za-z’']+)?[.!]\s+/, '');
    npc = `${bridgeFor(scene.level, prev.beat)} ${trimmed}`;
  }
  const state: SceneState = {
    ...prev,
    beat: done ? prev.beat : nextBeat,
    misses: 0,
    slots,
    outcomes,
    tips,
    lines: [...lines, { role: 'npc', text: npc }],
    done,
  };
  return {
    state,
    npc,
    understood,
    showHelp: false,
    tip,
    usedPhrases: scenePhrasesUsed(scene, learnerTexts(state)),
    progress: Math.round((outcomes.length / scene.beats.length) * 100),
    done,
  };
}

/** Puntaje: objetivos cumplidos (70), frases útiles usadas (20) y precisión (10). */
export function scoreScene(scene: RoleplayScene, state: SceneState): SceneScore {
  const weights: Record<BeatOutcome, number> = { clean: 1, retry: 0.7, skipped: 0.25 };
  const total = scene.beats.length;
  const goals = state.outcomes.reduce((a, o) => a + weights[o], 0) / Math.max(1, total);
  const used = scenePhrasesUsed(scene, learnerTexts(state));
  const phraseShare = scene.targetPhrases.length ? Math.min(1, used.length / Math.min(3, scene.targetPhrases.length)) : 1;
  const accuracy = Math.max(0, 10 - state.tips.length * 4);
  const score = Math.round(goals * 70 + phraseShare * 20 + accuracy);
  const stars: 1 | 2 | 3 = score >= 85 ? 3 : score >= 65 ? 2 : 1;
  return {
    score: Math.min(100, score),
    stars,
    goalsMet: state.outcomes.filter((o) => o !== 'skipped').length,
    goalsTotal: total,
    usedPhrases: used,
    tips: state.tips,
  };
}
