import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_UNITS } from '../units/index.js';
import { DAILY_ITEMS } from '../practice/daily-drops.js';
import { VOCAB_COMMON_WORDS, VOCAB_ICON_MAP, VOCAB_PROPS, parseVocabIcon, vocabIconFor, vocabIconKey } from './index.js';

test('every entry in the icon map uses a real pose and a real prop', () => {
  for (const [term, raw] of Object.entries(VOCAB_ICON_MAP)) {
    assert.ok(parseVocabIcon(raw), `"${term}" → "${raw}" is not valid`);
    assert.equal(term, vocabIconKey(term), `key "${term}" must already be normalised`);
  }
});

test('every island word and every chest word has a hand-made icon', () => {
  const missing: string[] = [];
  for (const u of ALL_UNITS) for (const v of u.vocab) if (!vocabIconFor(v.term, v.pos).exact) missing.push(`${u.id}: ${v.term}`);
  for (const d of DAILY_ITEMS) if (!vocabIconFor(d.term, d.category).exact) missing.push(`daily: ${d.term}`);
  assert.deepEqual(missing, []);
});

test('the words of one island never share the same icon', () => {
  for (const u of ALL_UNITS) {
    const seen = new Map<string, string>();
    for (const v of u.vocab) {
      const i = vocabIconFor(v.term, v.pos);
      const sig = `${i.pose} ${i.prop ?? ''}`;
      const other = seen.get(sig);
      // La misma palabra repetida en una isla sí puede repetir ícono.
      assert.ok(!other || other === vocabIconKey(v.term), `${u.id}: "${v.term}" and "${other}" share "${sig}"`);
      seen.set(sig, vocabIconKey(v.term));
    }
  }
});

test('icons use a wide range of props, not just a few', () => {
  const used = new Set(Object.values(VOCAB_ICON_MAP).map((r) => r.split(' ')[1]).filter(Boolean));
  assert.ok(used.size >= 150, `only ${used.size} props used`);
  const unused = VOCAB_PROPS.filter((p) => !used.has(p));
  assert.ok(unused.length <= 25, `too many props never used: ${unused.join(', ')}`);
});

test('keys ignore case, curly quotes and notes in brackets', () => {
  assert.equal(vocabIconKey('Attend (vs. assist)'), 'attend');
  assert.equal(vocabIconKey('Pandora’s box'), "pandora's box");
  assert.equal(vocabIconFor('Catch up (with/on)').exact, true);
});

test('unknown words get a sensible icon by type', () => {
  const i = vocabIconFor('zorblax', 'phrasal verb');
  assert.equal(i.exact, false);
  assert.equal(i.pose, 'point');
  assert.ok(i.tone);
});

test('palabras comunes: todas apuntan a una pose y un objeto que existen', () => {
  for (const [word, raw] of Object.entries(VOCAB_COMMON_WORDS)) {
    assert.ok(parseVocabIcon(raw), `${word} → "${raw}" no es válido`);
  }
});

test('palabras fuera del mapa se adivinan por sus partes', () => {
  assert.deepEqual(pick(vocabIconFor('tired')), { pose: 'tired', prop: null });
  assert.deepEqual(pick(vocabIconFor('money')), { pose: 'hold', prop: 'cash' });
  assert.deepEqual(pick(vocabIconFor('to call my friends')), { pose: 'talk', prop: 'phone' });
  assert.deepEqual(pick(vocabIconFor('umbrellas')), pick(vocabIconFor('umbrella')));
  assert.equal(vocabIconFor('money').exact, false);
});

function pick(spec: { pose: string; prop: string | null }) {
  return { pose: spec.pose, prop: spec.prop };
}
