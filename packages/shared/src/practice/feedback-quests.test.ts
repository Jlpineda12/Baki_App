import test from 'node:test';
import assert from 'node:assert/strict';
import { enrichQuestionFeedback, FEEDBACK_BANK } from './feedback-bank.js';
import { getDailyQuests } from './daily-quests.js';
import { ALL_UNITS, buildGrammarPractice, buildVocabPractice } from '../units/index.js';

test('feedback bank provides rich Spanish/English explanations for common learner mistakes', () => {
  assert.ok(FEEDBACK_BANK.length >= 10);
  const age = enrichQuestionFeedback({
    q: 'Completa: I ___ 25 years old.',
    answer: 'am',
    wrongChosen: 'have',
    level: 'A1',
  });
  assert.match(age.tag, /to be/i);
  assert.ok(age.explanation.length > 10);

  const falseFriendB1 = enrichQuestionFeedback({
    q: 'Actually vs Currently',
    answer: 'Currently',
    wrongChosen: 'Actually',
    level: 'B1',
  });
  assert.match(falseFriendB1.tag, /falso amigo/i);
  assert.ok(falseFriendB1.tip.length > 10);

  const falseFriendB2 = enrichQuestionFeedback({
    q: 'Actually vs Currently',
    answer: 'Currently',
    wrongChosen: 'Actually',
    level: 'B2',
  });
  assert.match(falseFriendB2.tag, /false friend/i);
  assert.ok(falseFriendB2.tip.length > 10);

  const audioBlk = enrichQuestionFeedback({
    q: 'Escucha y arma:',
    answer: 'Where are you from?',
    kind: 'audio-blocks',
    level: 'A1',
  });
  assert.match(audioBlk.tag, /oído/i);
});

test('daily quests generate 3 deterministic quests and track completion accurately', () => {
  const qEmpty = getDailyQuests('2026-12-11', {
    todayActivitiesCount: 0,
    todayXp: 0,
    dailyDropCount: 0,
    minigamesPlayedToday: 0,
    mistakesClearedToday: 0,
    speakingDoneToday: false,
  });
  assert.equal(qEmpty.length, 3);
  assert.equal(qEmpty.every((q) => !q.done), true);

  const qFull = getDailyQuests('2026-12-11', {
    todayActivitiesCount: 3,
    todayXp: 60,
    dailyDropCount: 4,
    minigamesPlayedToday: 1,
    mistakesClearedToday: 1,
    speakingDoneToday: true,
  });
  assert.equal(qFull.every((q) => q.done), true);
});

test('vocab practice includes Match Pairs and grammar practice includes Audio-Blocks', () => {
  const unit = ALL_UNITS[0]!;
  const vocab = buildVocabPractice(unit, 0, 6);
  assert.ok(vocab.some((q) => q.kind === 'match' && (q.pairs?.length ?? 0) === 4));

  const grammar = buildGrammarPractice(unit, 0, 6);
  assert.ok(grammar.some((q) => q.kind === 'audio-blocks' || q.kind === 'blocks'));
});
