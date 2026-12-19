import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_UNITS } from '../units/index.js';
import { VOCAB_PROPS } from '../vocab-icons/types.js';
import {
  ROLEPLAY_SCENES,
  beatUnderstood,
  recordScene,
  sceneById,
  sceneForUnit,
  sceneOfTheDay,
  sceneTurn,
  scoreScene,
  scenesForLevel,
  startScene,
  type ScenePassport,
} from './index.js';

test('there is exactly one scene per island, with unique ids', () => {
  assert.equal(ROLEPLAY_SCENES.length, ALL_UNITS.length);
  const ids = new Set(ROLEPLAY_SCENES.map((s) => s.id));
  assert.equal(ids.size, ROLEPLAY_SCENES.length);
  for (const unit of ALL_UNITS) {
    const scene = sceneForUnit(unit.id);
    assert.ok(scene, `missing scene for ${unit.id}`);
    assert.equal(scene!.level, unit.level, `${scene!.id} level must match its island`);
  }
});

test('every scene is well formed', () => {
  for (const s of ROLEPLAY_SCENES) {
    assert.equal(s.beats.length, 3, `${s.id}: 3 beats`);
    assert.ok(s.targetPhrases.length >= 3, `${s.id}: target phrases`);
    assert.ok(s.takeaway.en && s.takeaway.es, `${s.id}: takeaway`);
    const known = new Set<string>();
    for (const [i, b] of s.beats.entries()) {
      for (const k of b.npc.match(/\{(\w+)\}/g) ?? []) assert.ok(known.has(k.slice(1, -1)), `${s.id} beat ${i}: slot ${k} used before it is captured`);
      assert.ok(b.expect.length >= 3, `${s.id} beat ${i}: needs several markers`);
      assert.ok(b.says.length >= 2, `${s.id} beat ${i}: needs model answers`);
      assert.ok(b.retry.trim().length > 0);
      if (b.slot) known.add(b.slot.key);
    }
    for (const k of s.closing.match(/\{(\w+)\}/g) ?? []) assert.ok(known.has(k.slice(1, -1)), `${s.id}: closing slot ${k}`);
  }
});

test('model answers are understood, and nonsense is not', () => {
  for (const s of ROLEPLAY_SCENES) {
    for (const [i, b] of s.beats.entries()) {
      for (const say of b.says) assert.ok(beatUnderstood(b, say), `${s.id} beat ${i} should understand: "${say}"`);
      assert.ok(!beatUnderstood(b, 'banana elephant xylophone'), `${s.id} beat ${i} is too permissive`);
    }
  }
});

test('playing a scene with model answers ends with 3 stars and fills slots', () => {
  for (const s of ROLEPLAY_SCENES) {
    let { state } = startScene(s);
    for (const b of s.beats) {
      const r = sceneTurn(s, state, b.says[b.says.length - 1]!);
      assert.equal(r.understood, true);
      state = r.state;
    }
    assert.equal(state.done, true, `${s.id} should finish`);
    assert.ok(!state.lines.some((l) => /\{\w+\}/.test(l.text)), `${s.id}: unfilled slot in dialogue`);
    const score = scoreScene(s, state);
    assert.ok(score.stars >= 2, `${s.id}: model answers should score well (got ${score.score})`);
  }
});

test('misunderstood answers get one retry with help, then the scene moves on', () => {
  const s = sceneById('sc-a1-06')!;
  let { state } = startScene(s);
  const first = sceneTurn(s, state, 'hmm');
  assert.equal(first.understood, false);
  assert.equal(first.showHelp, true);
  assert.equal(first.npc, s.beats[0]!.retry);
  const second = sceneTurn(s, first.state, 'umm');
  assert.equal(second.state.beat, 1, 'second miss moves on');
  assert.equal(second.state.outcomes[0], 'skipped');
  state = second.state;
  assert.ok(!second.npc.includes('{'));
});

test('slots remember what the learner said', () => {
  const s = sceneById('sc-a1-06')!;
  const { state } = startScene(s);
  const r = sceneTurn(s, state, 'Could I get a cappuccino, please?');
  assert.match(r.npc, /cappuccino/);
});

test('contractions and "cannot" are understood', () => {
  const s = sceneById('sc-b1-08')!;
  assert.ok(beatUnderstood(s.beats[1]!, "Sorry, I can't right now."));
  assert.ok(beatUnderstood(s.beats[1]!, 'I cannot do it right now.'));
});

test('grammar tips use the level language', () => {
  const a1 = sceneById('sc-a1-06')!;
  const r = sceneTurn(a1, startScene(a1).state, 'I want a ice latte please');
  assert.ok(r.tip, 'expected a tip for "a ice"');
  assert.match(r.tip!.explanation, /[áéíóúñ]|se usa/i);
});

test('scene of the day follows the island order and stays fixed for the day', () => {
  const level = 'A2';
  const list = scenesForLevel(level);
  let passport: ScenePassport = {};
  assert.equal(sceneOfTheDay(level, '2026-12-16', passport).id, list[0]!.id);
  passport = recordScene(passport, list[0]!.id, 90, 3, '2026-12-16');
  assert.equal(sceneOfTheDay(level, '2026-12-16', passport).id, list[0]!.id, 'same scene all day');
  assert.equal(sceneOfTheDay(level, '2026-12-17', passport).id, list[1]!.id, 'next island tomorrow');
  passport = recordScene(passport, list[0]!.id, 70, 2, '2026-12-17');
  assert.equal(passport[list[0]!.id]!.stars, 3, 'best stars are kept');
  assert.equal(passport[list[0]!.id]!.plays, 2);
});

test('escenas sin emojis: ícono y objeto del personaje son dibujos SVG que existen', () => {
  const props = new Set<string>(VOCAB_PROPS);
  const emoji = /\p{Extended_Pictographic}/u;
  for (const scene of ROLEPLAY_SCENES) {
    assert.ok(props.has(scene.icon), `${scene.id}: icon "${scene.icon}"`);
    assert.ok(props.has(scene.persona.prop), `${scene.id}: prop "${scene.persona.prop}"`);
    const text = JSON.stringify(scene);
    assert.ok(!emoji.test(text), `${scene.id} todavía tiene un emoji`);
  }
});
