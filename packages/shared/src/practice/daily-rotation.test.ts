import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyChestQuiz,
  completedIslandToday,
  DAILY_CATEGORIES,
  DAILY_ITEMS,
  dailyItemLevel,
  getDailyDrop,
  getDailyPractice,
  getDailyVoiceArenaTheme,
  getItemsForLevel,
  isDailyChestQuizDoneToday,
  pickNonRepeatingByDay,
  SPANGLISH_TRAPS,
  unitLockState,
  unitsForLevel,
  type PracticeLevel,
} from '../index.js';

test('pickNonRepeatingByDay traverses full pool before repeating', () => {
  const pool = ['a', 'b', 'c', 'd', 'e', 'f'];
  const seen = new Set<string>();
  for (let d = 1; d <= 6; d++) {
    const key = `2026-06-0${d}`;
    seen.add(pickNonRepeatingByDay(pool, key, 'test-cycle'));
  }
  assert.equal(seen.size, 6);
});

test('expanded banks cover every CEFR level across Daily categories and Spanglish', () => {
  const levels: PracticeLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  for (const level of levels) {
    const spanglishCount = SPANGLISH_TRAPS.filter((t) => t.level === level).length;
    assert.ok(spanglishCount >= 10, `${level} should have at least 10 Spanglish traps, got ${spanglishCount}`);
    const dropA = getDailyDrop('2026-07-01', level);
    const dropB = getDailyDrop('2026-07-02', level);
    assert.equal(dropA.items.length, DAILY_CATEGORIES.length);
    const sameCount = dropA.items.filter((it, idx) => dropB.items[idx]?.id === it.id).length;
    assert.ok(sameCount < DAILY_CATEGORIES.length, `${level} daily drop should rotate across consecutive days`);
    const p1 = getDailyPractice('2026-07-01', level);
    const p2 = getDailyPractice('2026-07-02', level);
    assert.notEqual(p1.speaking.id, p2.speaking.id);
    assert.notEqual(p1.reading.id, p2.reading.id);
    assert.ok(getDailyVoiceArenaTheme('2026-07-01', level).length > 5);
    assert.ok(DAILY_ITEMS.filter((i) => dailyItemLevel(i) === level).length >= 100);
  }
});

test('strict 1-island-per-day rule locks next unstarted island globally on the same day', () => {
  const b1 = unitsForLevel('B1');
  const b2 = unitsForLevel('B2');
  const today = '2026-07-10';
  const todayNoon = new Date(2026, 6, 10, 12, 0, 0).getTime();
  const progress = {
    [b1[0]!.id]: { done: ['vocab', 'grammar', 'functions', 'reading', 'listening', 'quiz'] as const, bestQuiz: 90, stars: 2, completedAt: todayNoon },
  };
  // Already conquered B1-01 stays open for review
  assert.equal(unitLockState(b1, b1[0]!.id, progress as never, today), 'open');
  // Next B1 island locks until tomorrow
  assert.equal(unitLockState(b1, b1[1]!.id, progress as never, today), 'tomorrow');
  // Even switching to B2-01 on the same day respects 1 island/day
  assert.equal(unitLockState(b2, b2[0]!.id, progress as never, today), 'tomorrow');
  assert.equal(completedIslandToday(progress as never, today), b1[0]!.id);
  // Next day opens B1-02 cleanly
  assert.equal(unitLockState(b1, b1[1]!.id, progress as never, '2026-07-11'), 'open');
  assert.equal(completedIslandToday(progress as never, '2026-07-11'), null);
});

test('isDailyChestQuizDoneToday detects both dailyQuizDone and dailyCompleted keys', () => {
  assert.equal(isDailyChestQuizDoneToday('sl-01', '2026-07-10', { '2026-07-10': ['sl-01'] }, {}), true);
  assert.equal(isDailyChestQuizDoneToday('pv-01', '2026-07-10', {}, { '2026-07-10': ['daily:quiz:pv-01'] }), true);
  assert.equal(isDailyChestQuizDoneToday('pv-02', '2026-07-10', { '2026-07-09': ['pv-02'] }, {}), false);
});

test('buildDailyChestQuiz never uses the card term as an obvious multiple-choice answer and includes trap tile', () => {
  const levels: PracticeLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  for (const level of levels) {
    const pool = getItemsForLevel(level);
    const drop = getDailyDrop('2026-12-11', level);
    for (const item of drop.items) {
      const quiz = buildDailyChestQuiz(item, pool, '2026-12-11');
      assert.equal(quiz.meaning.options.length, 3);
      assert.ok(quiz.meaning.answerIndex >= 0 && quiz.meaning.answerIndex < 3);
      for (const opt of quiz.meaning.options) {
        assert.notEqual(opt.toLowerCase(), item.term.toLowerCase(), `Option should not trivially equal term "${item.term}"`);
      }
      assert.ok(quiz.builder.target.length >= 3);
      assert.ok(quiz.builder.shuffled.length >= quiz.builder.target.length);
    }
  }
});
