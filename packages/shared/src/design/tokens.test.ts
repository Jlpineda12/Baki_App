import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accent, contrastRatio, neutral, tokensToCss } from './tokens.js';

const AA = 4.5;
const AA_LARGE = 3;

test('el texto neutro se lee sobre todas las superficies', () => {
  for (const surface of [neutral.surface, neutral.bg, neutral.surfaceMuted, neutral.fill]) {
    for (const ink of [neutral.ink, neutral.ink2, neutral.ink3]) {
      assert.ok(contrastRatio(ink, surface) >= AA, `${ink} sobre ${surface}: ${contrastRatio(ink, surface).toFixed(2)}`);
    }
  }
});

test('cada acento "solid" sirve para texto y para texto blanco encima', () => {
  for (const [name, a] of Object.entries(accent)) {
    for (const surface of [neutral.surface, neutral.bg, a.soft]) {
      const r = contrastRatio(a.solid, surface);
      assert.ok(r >= AA, `${name}.solid sobre ${surface}: ${r.toFixed(2)}`);
    }
    const onWhite = contrastRatio(neutral.white, a.solid);
    assert.ok(onWhite >= AA, `blanco sobre ${name}.solid: ${onWhite.toFixed(2)}`);
  }
});

test('el texto indicado para cada acento vivo se lee encima', () => {
  for (const [name, a] of Object.entries(accent)) {
    const r = contrastRatio(a.onBase, a.base);
    assert.ok(r >= AA_LARGE, `${name}.onBase sobre ${name}.base: ${r.toFixed(2)}`);
  }
});

test('el CSS de la web incluye las variables principales', () => {
  const css = tokensToCss();
  for (const v of ['--lp-bg', '--lp-ink3', '--lp-blue-solid', '--lp-speaking', '--lp-radius-card', '--lp-font-display']) {
    assert.ok(css.includes(v), v);
  }
});
