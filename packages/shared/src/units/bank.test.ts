import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGrammarPractice,
  buildUnitQuiz,
  buildVocabPractice,
  EXPANDED_UNIT_BANK,
  questionKey,
  shuffleChoices,
  unitsForLevel,
} from './index.js';

const BANK_LEVELS = ['A2', 'B1', 'B2', 'C1', 'C2'] as const;
const SPANISH = /[áéíóúñ¿¡]/i;

describe('Banco ampliado de preguntas (A2–C2)', () => {
  it('cada isla de A2 a C2 tiene al menos 10 preguntas escritas a mano y bien formadas', () => {
    for (const level of BANK_LEVELS) {
      for (const unit of unitsForLevel(level)) {
        const items = EXPANDED_UNIT_BANK[unit.id] ?? [];
        assert.ok(items.length >= 10, `${unit.id} tiene ${items.length}`);
        for (const q of items) {
          const where = `${unit.id}: ${q.q}`;
          assert.ok(q.cat, `sin cat: ${where}`);
          assert.ok(q.opts.length >= 3 && q.opts.length <= 4, `opciones: ${where}`);
          assert.equal(new Set(q.opts.map((o) => o.trim().toLowerCase())).size, q.opts.length, `opciones repetidas: ${where}`);
          assert.ok(q.a >= 0 && q.a < q.opts.length, `respuesta fuera de rango: ${where}`);
          assert.ok(q.why && q.why.length > 8, `sin explicación: ${where}`);
        }
      }
    }
  });

  it('no repite enunciados dentro de una isla y apenas entre islas del mismo nivel', () => {
    for (const level of BANK_LEVELS) {
      const all = unitsForLevel(level).flatMap((u) => (EXPANDED_UNIT_BANK[u.id] ?? []).map((q) => ({ id: u.id, q })));
      for (const u of unitsForLevel(level)) {
        const own = (EXPANDED_UNIT_BANK[u.id] ?? []).map((q) => q.q);
        assert.equal(new Set(own).size, own.length, `enunciado repetido en ${u.id}`);
      }
      // Instrucciones genéricas ("Odd one out:", "Which sentence has a mistake?") se repiten a propósito
      // con opciones distintas; lo que no puede repetirse es la pregunta completa.
      const full = all.map(({ q }) => `${q.q}|${q.opts.join('|')}`);
      assert.equal(new Set(full).size, full.length, `pregunta completa repetida en ${level}`);
    }
  });

  it('respeta el idioma: enunciados B1–C2 en inglés y explicaciones B2–C2 en inglés', () => {
    for (const level of ['B1', 'B2', 'C1', 'C2'] as const) {
      for (const unit of unitsForLevel(level)) {
        for (const q of EXPANDED_UNIT_BANK[unit.id] ?? []) {
          assert.ok(!SPANISH.test(q.q), `${unit.id} enunciado en español: ${q.q}`);
          if (level !== 'B1') assert.ok(!SPANISH.test(q.why ?? ''), `${unit.id} explicación en español: ${q.why}`);
        }
      }
    }
  });

  it('las explicaciones en español de A2 y B1 llegan al estudiante (no se cambian por una genérica)', () => {
    const unit = unitsForLevel('B1')[0]!;
    const quiz = Array.from({ length: 6 }, (_, a) => buildUnitQuiz(unit, a)).flat();
    const fromBank = quiz.filter((q) => q.cat);
    assert.ok(fromBank.length > 0);
    assert.ok(fromBank.some((q) => SPANISH.test(q.why ?? '')), 'las explicaciones de B1 deberían ser en español');
  });

  it('al re-mezclar las opciones la respuesta correcta sigue siendo la misma', () => {
    for (const unit of unitsForLevel('B2')) {
      for (const q of EXPANDED_UNIT_BANK[unit.id] ?? []) {
        for (const seed of ['a', 'b', 'c']) {
          const s = shuffleChoices(q, seed);
          assert.equal(s.opts[s.a], q.opts[q.a]);
          assert.deepEqual([...s.opts].sort(), [...q.opts].sort());
        }
      }
    }
  });

  it('la respuesta correcta queda repartida entre las posiciones', () => {
    for (const level of BANK_LEVELS) {
      const counts = [0, 0, 0, 0];
      let total = 0;
      for (const unit of unitsForLevel(level)) {
        for (let attempt = 0; attempt < 8; attempt++) {
          for (const q of buildUnitQuiz(unit, attempt)) {
            if (q.kind && q.kind !== 'mc') continue;
            if (q.opts.length !== 4) continue;
            counts[q.a]! += 1;
            total++;
          }
        }
      }
      for (const c of counts) {
        const share = c / total;
        assert.ok(share > 0.15 && share < 0.36, `${level}: posición desequilibrada ${counts.join('/')}`);
      }
    }
  });

  it('cada quiz final incluye preguntas escritas a mano y la práctica también las usa', () => {
    for (const level of BANK_LEVELS) {
      for (const unit of unitsForLevel(level)) {
        const quiz = buildUnitQuiz(unit, 3);
        assert.equal(quiz.length, 10, unit.id);
        assert.ok(quiz.filter((q) => q.cat).length >= 3, `${unit.id}: quiz sin banco ampliado`);
      }
      const unit = unitsForLevel(level)[0]!;
      assert.ok(buildVocabPractice(unit, 1).some((q) => q.cat === 'vocab'), `${level}: repaso de vocabulario sin banco`);
      assert.ok(buildGrammarPractice(unit, 1).some((q) => q.cat === 'grammar'), `${level}: gramática sin banco`);
    }
  });

  it('un estudiante no ve preguntas repetidas en sus primeros 5 quizzes de una isla', () => {
    for (const level of BANK_LEVELS) {
      for (const unit of unitsForLevel(level)) {
        const seen = new Set<string>();
        for (let attempt = 0; attempt < 5; attempt++) {
          const quiz = buildUnitQuiz(unit, attempt, 10, seen);
          for (const q of quiz) {
            const key = questionKey(q);
            assert.ok(!seen.has(key), `${unit.id}: repitió "${q.q}" en el intento ${attempt + 1}`);
            seen.add(key);
          }
        }
      }
    }
  });
});
