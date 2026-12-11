import { afterEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateGeminiJson, raceWithBackup, transcribeWithGemini, transcriptionTerms } from './gemini.js';

const realFetch = globalThis.fetch;
const ok = (obj: unknown) =>
  new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(obj) }] } }] }), { status: 200 });

describe('Gemini: cadena de modelos', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it('salta un modelo que no existe (404) y responde con el siguiente', async () => {
    process.env.GEMINI_API_KEY = 'test';
    const called: string[] = [];
    globalThis.fetch = (async (url: string | URL) => {
      const model = String(url).split('/models/')[1]!.split(':')[0]!;
      called.push(model);
      return model === 'test-missing' ? new Response('not found', { status: 404 }) : ok({ ok: true });
    }) as typeof fetch;
    const out = await generateGeminiJson('sys', [{ text: 'hi' }], null, { timeoutMs: 5000, model: 'test-missing' });
    assert.deepEqual(out, { ok: true });
    assert.equal(called[0], 'test-missing');
    assert.equal(called.length, 2);
  });

  it('si un modelo se queda colgado pasa al siguiente sin esperar todo el tiempo', async () => {
    process.env.GEMINI_API_KEY = 'test';
    globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
      const model = String(url).split('/models/')[1]!.split(':')[0]!;
      if (model !== 'test-hang') return ok({ fallback: true });
      return new Promise<Response>((_, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
    }) as typeof fetch;
    const started = Date.now();
    const out = await generateGeminiJson('sys', [{ text: 'hi' }], null, { timeoutMs: 8000, attemptTimeoutMs: 150, model: 'test-hang' });
    assert.deepEqual(out, { fallback: true });
    assert.ok(Date.now() - started < 3000);
  });

  it('no reintenta con otros modelos si la clave es inválida (401)', async () => {
    process.env.GEMINI_API_KEY = 'test';
    let calls = 0;
    globalThis.fetch = (async () => {
      calls++;
      return new Response('bad key', { status: 401 });
    }) as typeof fetch;
    await assert.rejects(generateGeminiJson('sys', [{ text: 'hi' }], null, { timeoutMs: 5000, model: 'test-auth' }), /HTTP 401/);
    assert.equal(calls, 1);
  });
});

describe('Gemini: respaldo en paralelo', () => {
  const later = <T,>(ms: number, value: T, fail = false) => (signal: AbortSignal) =>
    new Promise<T>((resolve, reject) => {
      const t = setTimeout(() => (fail ? reject(new Error(String(value))) : resolve(value)), ms);
      signal.addEventListener('abort', () => {
        clearTimeout(t);
        reject(new Error('aborted'));
      });
    });

  it('si el principal es rápido no lanza el respaldo', async () => {
    let backupCalls = 0;
    const out = await raceWithBackup(later(10, 'main'), (s) => (backupCalls++, later(5, 'lite')(s)), 100);
    assert.equal(out, 'main');
    assert.equal(backupCalls, 0);
  });

  it('si el principal tarda gana el respaldo y el principal se cancela', async () => {
    let mainAborted = false;
    const main = (signal: AbortSignal) => {
      signal.addEventListener('abort', () => (mainAborted = true));
      return later(1000, 'main')(signal);
    };
    const out = await raceWithBackup(main, later(10, 'lite'), 30);
    assert.equal(out, 'lite');
    assert.equal(mainAborted, true);
  });

  it('si el principal falla enseguida, lanza el respaldo sin esperar', async () => {
    const started = Date.now();
    const out = await raceWithBackup(later(5, 'x', true), later(5, 'lite'), 5000);
    assert.equal(out, 'lite');
    assert.ok(Date.now() - started < 1000);
  });

  it('si los dos fallan devuelve el primer error', async () => {
    await assert.rejects(raceWithBackup(later(5, 'main-err', true), later(5, 'lite-err', true), 10), /main-err/);
  });
});

describe('Gemini Transcribe 1', () => {
  afterEach(() => {
    globalThis.fetch = realFetch;
    delete process.env.GEMINI_TRANSCRIBE_MODEL;
  });

  it('envía el audio y las palabras clave, y une el texto de las partes', async () => {
    process.env.GEMINI_API_KEY = 'test';
    let sent: { url: string; body: any } | null = null;
    globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
      sent = { url: String(url), body: JSON.parse(String(init?.body)) };
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  { text: 'I go to the', audioTranscription: { text: 'I go to the', languageCode: 'en' } },
                  { audioTranscription: { text: 'supermarket yesterday.' } },
                ],
              },
            },
          ],
        }),
        { status: 200 }
      );
    }) as typeof fetch;
    const out = await transcribeWithGemini(Buffer.from('RIFF'), { fast: true, referenceText: 'I went to the supermarket yesterday.' });
    assert.equal(out, 'I go to the supermarket yesterday.');
    assert.match(sent!.url, /models\/gemini-transcribe-1:generateContent$/);
    assert.equal(sent!.body.contents[0].parts[0].inlineData.mimeType, 'audio/wav');
    assert.deepEqual(sent!.body.generationConfig.audioTranscriptionConfig.customVocabulary, ['supermarket', 'yesterday']);
    // Al modelo de transcripción no se le mandan opciones de modelos de texto.
    assert.equal(sent!.body.systemInstruction, undefined);
    assert.equal(sent!.body.generationConfig.responseMimeType, undefined);
  });

  it('si Transcribe 1 falla, transcribe con el modelo de texto de respaldo', async () => {
    process.env.GEMINI_API_KEY = 'test';
    process.env.GEMINI_TRANSCRIBE_MODEL = 'test-transcribe-down';
    const called: string[] = [];
    globalThis.fetch = (async (url: string | URL) => {
      const model = String(url).split('/models/')[1]!.split(':')[0]!;
      called.push(model);
      if (model === 'test-transcribe-down') return new Response('overloaded', { status: 503 });
      return ok({ transcript: ' hello there ' });
    }) as typeof fetch;
    const out = await transcribeWithGemini(Buffer.from('RIFF'), { fast: true });
    assert.equal(out, 'hello there');
    assert.equal(called[0], 'test-transcribe-down');
    assert.ok(called.length >= 2);
  });

  it('GEMINI_TRANSCRIBE_MODEL=off usa directamente el modelo de texto', async () => {
    process.env.GEMINI_API_KEY = 'test';
    process.env.GEMINI_TRANSCRIBE_MODEL = 'off';
    const called: string[] = [];
    globalThis.fetch = (async (url: string | URL) => {
      called.push(String(url).split('/models/')[1]!.split(':')[0]!);
      return ok({ transcript: 'hi' });
    }) as typeof fetch;
    assert.equal(await transcribeWithGemini(Buffer.from('RIFF'), { fast: true }), 'hi');
    assert.ok(!called.some((m) => m.includes('transcribe')));
  });

  it('las palabras clave son el término objetivo y las palabras poco comunes, sin repetir', () => {
    assert.deepEqual(transcriptionTerms('Could you recommend me a cheap restaurant? The restaurant is because nice.', ['make ends meet']), [
      'make ends meet',
      'recommend',
      'restaurant',
    ]);
    assert.deepEqual(transcriptionTerms(''), []);
    assert.equal(transcriptionTerms(Array.from({ length: 80 }, (_, i) => `longword${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}`).join(' ')).length, 50);
  });
});
