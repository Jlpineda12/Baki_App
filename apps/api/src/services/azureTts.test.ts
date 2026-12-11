import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSsml } from './azureTts.js';

test('SSML usa voz HD por acento y escapa el texto correctamente', () => {
  const ssml = buildSsml('Tom & "Jerry" <3', { locale: 'en-GB' });
  assert.match(ssml, /en-GB-AdaMultilingualNeural/);
  assert.match(ssml, /Tom &amp; &quot;Jerry&quot; &lt;3/);
  assert.doesNotMatch(ssml, /<3/);
});

test('SSML selecciona voces distintas por personaje Baki y acota tono y velocidad', () => {
  const ssmlTinto = buildSsml('Hi!', { character: 'tinto', pitch: 1.4, rate: 3 });
  assert.match(ssmlTinto, /en-US-BrianMultilingualNeural/);
  assert.match(ssmlTinto, /pitch="\+4%"/);
  assert.match(ssmlTinto, /rate="\+50%"/);

  const ssmlArepaGb = buildSsml('Hi!', { locale: 'en-GB', character: 'arepa', style: 'excited', pitch: 1.3 });
  assert.match(ssmlArepaGb, /en-GB-SoniaNeural/);
  assert.match(ssmlArepaGb, /style="excited"/);
  assert.match(ssmlArepaGb, /pitch="\+10%"/);
});

test('Un estilo desconocido vuelve a cheerful en voces expresivas', () => {
  assert.match(buildSsml('Hi', { locale: 'en-GB', character: 'arepa', style: 'evil' }), /style="cheerful"/);
});
