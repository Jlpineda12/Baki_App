import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import WebSocket from 'ws';
import { appKeyMatches } from '../http.js';
import { pcmToWav, wavDurationSec } from '../services/audio.js';
import { alignToReference } from '../services/azurePronunciation.js';
import { resampleTo16k } from '../services/azureStream.js';

process.env.NODE_ENV = 'test';
const KEY = 'test-key-1234567890';

let server: Server;
let wsBase = '';

before(async () => {
  process.env.APP_ACCESS_KEY = KEY;
  process.env.LLM_PROVIDER = 'mock';
  delete process.env.GEMINI_API_KEY;
  delete process.env.AZURE_SPEECH_KEY;
  ({ server } = await import('../index.js'));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  wsBase = `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

/** Abre el WebSocket y devuelve el primer mensaje, o el error/cierre del handshake. */
function firstEvent(path: string, onOpen?: (ws: WebSocket) => void): Promise<{ kind: string; detail: string }> {
  return new Promise((resolve) => {
    const ws = new WebSocket(`${wsBase}${path}`);
    ws.on('open', () => onOpen?.(ws));
    ws.on('message', (d) => {
      resolve({ kind: 'message', detail: d.toString() });
      ws.close();
    });
    ws.on('unexpected-response', (_req, res) => resolve({ kind: 'http', detail: String(res.statusCode) }));
    ws.on('error', (e) => resolve({ kind: 'error', detail: e.message }));
  });
}

describe('Azure en vivo: utilidades', () => {
  it('remuestrea PCM a 16 kHz y deja igual el que ya viene a 16 kHz', () => {
    const one = Buffer.alloc(4800 * 2); // 100 ms a 48 kHz
    for (let i = 0; i < 4800; i++) one.writeInt16LE(Math.round(Math.sin(i / 10) * 10000), i * 2);
    assert.equal(resampleTo16k(one, 48_000).length, 1600 * 2);
    assert.equal(resampleTo16k(Buffer.alloc(4410 * 2), 44_100).length, 1600 * 2);
    const same = Buffer.alloc(3200);
    assert.equal(resampleTo16k(same, 16_000).length, 3200);
    // Un byte suelto (trozo impar) no rompe nada: se descarta.
    assert.equal(resampleTo16k(Buffer.alloc(3201), 16_000).length, 3200);
  });

  it('envuelve PCM en un WAV válido', () => {
    const wav = pcmToWav(Buffer.alloc(32_000));
    assert.equal(wav.toString('ascii', 0, 4), 'RIFF');
    assert.equal(wavDurationSec(wav), 1);
  });

  it('alinea las frases dichas con la referencia completa (omisiones e inserciones)', () => {
    const w = (word: string, errorType = 'None') => ({ word, accuracy: 90, errorType, phonemes: [] });
    // Azure evalúa cada frase contra todo el texto: la 1.ª marca como omitida la 2.ª frase y viceversa.
    // El alumno nunca dijo "are" y agregó "really".
    const recognized = [
      w('I'), w('like'), w('cats'), w('dogs', 'Omission'), w('are', 'Omission'), w('fun', 'Omission'),
      w('I', 'Omission'), w('like', 'Omission'), w('cats', 'Omission'), w('dogs'), w('really', 'Insertion'), w('fun'),
    ];
    const { words, said, total } = alignToReference(recognized, 'I like cats. Dogs are fun.');
    assert.equal(total, 6);
    assert.equal(said, 5);
    assert.deepEqual(
      words.map((x) => `${x.word}:${x.errorType}`),
      ['I:None', 'like:None', 'cats:None', 'dogs:None', 'are:Omission', 'really:Insertion', 'fun:None']
    );
    assert.equal(words.filter((x) => x.errorType === 'Omission').length, 1);
    assert.equal(words.filter((x) => x.errorType === 'Insertion').length, 1);
  });

  it('compara la clave en tiempo constante y acepta todo si no hay clave', () => {
    assert.equal(appKeyMatches('abc', 'abc'), true);
    assert.equal(appKeyMatches('abd', 'abc'), false);
    assert.equal(appKeyMatches(undefined, 'abc'), false);
    assert.equal(appKeyMatches(42, 'abc'), false);
    assert.equal(appKeyMatches(undefined, ''), true);
  });
});

describe('Azure en vivo: WebSocket', () => {
  it('rechaza rutas desconocidas', async () => {
    const ev = await firstEvent('/api/otra-cosa');
    assert.notEqual(ev.kind, 'message');
  });

  it('responde 503 si Azure no está configurado', async () => {
    delete process.env.AZURE_SPEECH_KEY;
    const ev = await firstEvent('/api/speech/stream');
    assert.deepEqual(ev, { kind: 'http', detail: '503' });
  });

  it('pide la clave de la app en el primer mensaje', async () => {
    process.env.AZURE_SPEECH_KEY = 'clave-falsa';
    process.env.AZURE_SPEECH_REGION = 'eastus';
    try {
      const ev = await firstEvent('/api/speech/stream', (ws) =>
        ws.send(JSON.stringify({ type: 'start', appKey: 'mala', language: 'en-US', sampleRate: 16000 }))
      );
      assert.equal(ev.kind, 'message');
      assert.deepEqual(JSON.parse(ev.detail), { type: 'error', error: 'unauthorized' });
    } finally {
      delete process.env.AZURE_SPEECH_KEY;
      delete process.env.AZURE_SPEECH_REGION;
    }
  });

  it('AZURE_STREAMING=off lo desactiva aunque Azure esté configurado', async () => {
    process.env.AZURE_SPEECH_KEY = 'clave-falsa';
    process.env.AZURE_SPEECH_REGION = 'eastus';
    process.env.AZURE_STREAMING = 'off';
    try {
      const ev = await firstEvent('/api/speech/stream');
      assert.deepEqual(ev, { kind: 'http', detail: '503' });
    } finally {
      delete process.env.AZURE_SPEECH_KEY;
      delete process.env.AZURE_SPEECH_REGION;
      delete process.env.AZURE_STREAMING;
    }
  });
});
