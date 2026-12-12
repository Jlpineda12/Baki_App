import { seededShuffle } from '../units/engine.js';
import { dailyItemLevel } from './daily-drops.js';
import type { DailyItem } from './types.js';

export interface DailyMeaningChallenge {
  /** Oración real de contexto donde aparece el término. */
  contextSentence: string;
  /** Pregunta en español (A1–B1) o inglés (B2–C2). */
  prompt: string;
  /** 3 opciones plausibles de significado (NUNCA es la palabra en sí). */
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface DailyBuilderTile {
  id: number;
  text: string;
  isTrap: boolean;
}

export interface DailyBuilderChallenge {
  /** Frase correcta completa (para audio de pista y corrección). */
  sentence: string;
  /** Fichas en el orden exacto esperado (sin la ficha trampa). */
  target: string[];
  /** Fichas mezcladas incluyendo 1 ficha trampa que debe quedar por fuera. */
  shuffled: DailyBuilderTile[];
  /** Texto de la ficha trampa (para explicación si falla). */
  trapText: string | null;
}

export interface DailyChestQuiz {
  meaning: DailyMeaningChallenge;
  builder: DailyBuilderChallenge;
}

function cleanMeaningText(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  if (trimmed.length <= 92) return trimmed;
  const cut = trimmed.slice(0, 89);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:\s]+$/, '')}…`;
}

function containsTerm(text: string, term: string): boolean {
  const a = text.toLowerCase();
  const b = term.toLowerCase().trim();
  if (!b || b.length < 3) return false;
  return a.includes(b);
}

/**
 * Construye un quiz inteligente de 2 retos para cualquier ítem del Cofre Diario:
 * - Reto 1 (Comprensión en contexto): muestra el ejemplo real y pregunta qué significa en ese contexto.
 *   Las opciones son significados reales de la misma categoría y nivel — NUNCA pone `item.term` como respuesta obvia.
 * - Reto 2 (Construye la oración con ficha trampa): divide una oración real en 4–6 fichas e inyecta
 *   1 ficha trampa plausible que el estudiante debe dejar por fuera.
 */
export function buildDailyChestQuiz(
  item: DailyItem,
  pool: readonly DailyItem[],
  seedSalt: string = item.id
): DailyChestQuiz {
  const level = dailyItemLevel(item);
  // A1–A2 explican en español; de B1 en adelante el quiz y sus explicaciones van en inglés.
  const isEs = level === 'A1' || level === 'A2';

  const contextSentence = item.examples[0] ?? item.quiz.sentence.replace('___', item.quiz.answer);
  const correctMeaning = cleanMeaningText(isEs ? item.spanish : item.definitionEn);

  // Distractores de la MISMA categoría y nivel, priorizando longitud similar para que no haya respuestas obvias.
  const others = pool.filter((o) => o.id !== item.id && o.term.toLowerCase() !== item.term.toLowerCase());
  const sameCat = others.filter((o) => o.category === item.category);
  const diffCat = others.filter((o) => o.category !== item.category);

  const pickDistractors = (candidates: DailyItem[], tag: string): string[] => {
    return seededShuffle(candidates, `dcq-${item.id}-${seedSalt}-${tag}`)
      .map((cand) => {
        const text = cleanMeaningText(isEs ? cand.spanish : cand.definitionEn);
        const lenDiff = Math.abs(text.length - correctMeaning.length);
        return { text, lenDiff };
      })
      .sort((a, b) => a.lenDiff - b.lenDiff)
      .map((x) => x.text);
  };

  const distractorCandidates = [...pickDistractors(sameCat, 'sc'), ...pickDistractors(diffCat, 'dc')];
  const wrongs: string[] = [];
  const seen = new Set<string>([correctMeaning.toLowerCase()]);

  for (const cand of distractorCandidates) {
    const low = cand.toLowerCase();
    if (!cand || seen.has(low) || containsTerm(cand, item.term)) continue;
    seen.add(low);
    wrongs.push(cand);
    if (wrongs.length >= 2) break;
  }

  // Fallback seguro si el pool recibido fuera muy pequeño (ej. en tests unitarios aislados)
  const fallbackWrongs = isEs
    ? ['cancelar un plan a último minuto', 'explicar una regla con demasiado detalle']
    : ['To cancel an arrangement at the very last minute.', 'To repeat a simple instruction without changing it.'];
  for (const fb of fallbackWrongs) {
    if (wrongs.length >= 2) break;
    if (!seen.has(fb.toLowerCase())) {
      seen.add(fb.toLowerCase());
      wrongs.push(fb);
    }
  }

  const rawOptions = [correctMeaning, wrongs[0]!, wrongs[1]!];
  const mixed = seededShuffle(
    rawOptions.map((text, idx) => ({ text, isCorrect: idx === 0 })),
    `dcq-opts-${item.id}-${seedSalt}`
  );
  const answerIndex = mixed.findIndex((m) => m.isCorrect);

  const prompt = isEs
    ? `¿Qué significa «${item.term}» en esta oración?`
    : `What does «${item.term}» mean in this sentence?`;

  const explanation = isEs
    ? `«${item.term}» significa: ${item.spanish}.`
    : `«${item.term}» means: ${item.definitionEn}`;

  // Reto 2: Construir oración (si hay 2 ejemplos usa el 2.º para que no sea idéntico al Reto 1) + 1 ficha trampa.
  const builderSentence = (item.examples[1] && item.examples[1].trim().split(/\s+/).length >= 4
    ? item.examples[1]
    : contextSentence
  )
    .trim()
    .replace(/\s+/g, ' ');

  const words = builderSentence.split(' ').filter(Boolean);
  const target: string[] = [];
  if (words.length <= 6) {
    target.push(...words);
  } else {
    const step = Math.ceil(words.length / 5);
    for (let k = 0; k < words.length; k += step) {
      target.push(words.slice(k, k + step).join(' '));
    }
  }

  // Escoger 1 ficha trampa plausible que NO aparezca en la oración objetivo
  const lowerSentence = builderSentence.toLowerCase();
  const quizTraps = (item.quiz.options ?? []).filter(
    (opt) => opt.toLowerCase() !== item.quiz.answer.toLowerCase() && !lowerSentence.includes(opt.toLowerCase())
  );
  const poolTraps = seededShuffle(sameCat.length ? sameCat : others, `dcq-trap-${item.id}-${seedSalt}`)
    .map((o) => o.term)
    .filter((t) => !lowerSentence.includes(t.toLowerCase()));
  const trapText = quizTraps[0] ?? poolTraps[0] ?? null;

  const tiles: DailyBuilderTile[] = target.map((text, id) => ({ id, text, isTrap: false }));
  if (trapText && !tiles.some((t) => t.text.toLowerCase() === trapText.toLowerCase())) {
    tiles.push({ id: target.length, text: trapText, isTrap: true });
  }

  let shuffled = seededShuffle(tiles, `dcq-blk-${item.id}-${seedSalt}`);
  // Evita que las fichas válidas queden ya exactamente en orden al inicio
  const validInOrder = shuffled.filter((t) => !t.isTrap).every((t, idx) => t.id === idx);
  if (shuffled.length > 2 && validInOrder) {
    shuffled = [...shuffled.slice(1), shuffled[0]!];
  }

  return {
    meaning: {
      contextSentence,
      prompt,
      options: mixed.map((m) => m.text),
      answerIndex,
      explanation,
    },
    builder: {
      sentence: builderSentence,
      target,
      shuffled,
      trapText,
    },
  };
}
