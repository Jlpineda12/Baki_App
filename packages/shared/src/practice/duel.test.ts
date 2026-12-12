import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDuelMatch, scoreDuelMcRound, scoreDuelPronRound } from './duel.js';
import type { PracticeLevel } from './types.js';

const LEVELS: PracticeLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

test('buildDuelMatch creates 5 deterministic, fair, same-level rounds (4 MC + 1 voice)', () => {
  for (const level of LEVELS) {
    const a = buildDuelMatch(level, 'duel-seed-42');
    const b = buildDuelMatch(level, 'duel-seed-42');
    assert.deepEqual(a, b, `${level}: same seed must produce identical rounds for both players`);
    assert.equal(a.length, 5);
    for (let i = 0; i < 4; i++) {
      const r = a[i]!;
      assert.equal(r.kind, 'mc');
      assert.ok(r.opts.length >= 2 && r.a >= 0 && r.a < r.opts.length);
    }
    const r5 = a[4]!;
    assert.equal(r5.kind, 'pronunciation');
    assert.ok(r5.sentence.length >= 20);
  }
});

test('duel scoring rewards accuracy, speed, and pronunciation clarity', () => {
  assert.equal(scoreDuelMcRound(false, 1000), 0);
  assert.equal(scoreDuelMcRound(true, 0, 20_000), 150);
  assert.equal(scoreDuelMcRound(true, 20_000, 20_000), 100);
  assert.equal(scoreDuelPronRound(100), 150);
  assert.equal(scoreDuelPronRound(80), 120);
  assert.equal(scoreDuelPronRound(0), 0);
});
