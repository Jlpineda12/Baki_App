import { createHash } from 'node:crypto';

/**
 * Voz neuronal expresiva HD de Azure (Text to Speech con SSML).
 * Usa la misma clave que la evaluación de pronunciación: AZURE_SPEECH_KEY + AZURE_SPEECH_REGION.
 * Cada personalidad de Baki recibe una voz neuronal natural (Multilingual / Expressive) a 96 kbps
 * sin distorsión metálica, con caché en memoria para respuestas instantáneas.
 */

export function isAzureTtsEnabled(): boolean {
  return !!process.env.AZURE_SPEECH_KEY && !!process.env.AZURE_SPEECH_REGION;
}

const DEFAULT_US = process.env.AZURE_TTS_VOICE_US ?? 'en-US-AvaMultilingualNeural';
const DEFAULT_GB = process.env.AZURE_TTS_VOICE_GB ?? 'en-GB-AdaMultilingualNeural';

/** Mapa de voces naturales por personaje Baki (todas probadas en Azure eastus a 96 kbps). */
const CHARACTER_VOICES: Record<string, { 'en-US': string; 'en-GB': string }> = {
  chocoramo: { 'en-US': 'en-US-AvaMultilingualNeural', 'en-GB': 'en-GB-AdaMultilingualNeural' },
  cupcake: { 'en-US': 'en-US-AvaMultilingualNeural', 'en-GB': 'en-GB-AdaMultilingualNeural' },
  dona: { 'en-US': 'en-US-AvaMultilingualNeural', 'en-GB': 'en-GB-AdaMultilingualNeural' },
  arepa: { 'en-US': 'en-US-EmmaMultilingualNeural', 'en-GB': 'en-GB-SoniaNeural' },
  galleta: { 'en-US': 'en-US-EmmaMultilingualNeural', 'en-GB': 'en-GB-SoniaNeural' },
  torta: { 'en-US': 'en-US-EmmaMultilingualNeural', 'en-GB': 'en-GB-SoniaNeural' },
  empanada: { 'en-US': 'en-US-AndrewMultilingualNeural', 'en-GB': 'en-GB-OllieMultilingualNeural' },
  pandebono: { 'en-US': 'en-US-AndrewMultilingualNeural', 'en-GB': 'en-GB-OllieMultilingualNeural' },
  tinto: { 'en-US': 'en-US-BrianMultilingualNeural', 'en-GB': 'en-GB-RyanNeural' },
  croissant: { 'en-US': 'en-US-BrianMultilingualNeural', 'en-GB': 'en-GB-RyanNeural' },
};

const EXPRESSIVE_VOICES = new Set([
  'en-US-AriaNeural',
  'en-US-JennyNeural',
  'en-US-GuyNeural',
  'en-GB-SoniaNeural',
  'en-GB-RyanNeural',
]);

export type TtsStyle = 'cheerful' | 'friendly' | 'excited' | 'hopeful' | 'calm';
const STYLES = new Set<TtsStyle>(['cheerful', 'friendly', 'excited', 'hopeful', 'calm']);

export interface TtsOptions {
  locale?: string;
  style?: string;
  /** Identificador del personaje Baki (p. ej. chocoramo, arepa, tinto) para elegir su voz natural. */
  character?: string;
  /** Tono relativo (1 = normal). Se acota suavemente para evitar distorsión robótica. */
  pitch?: number;
  /** Velocidad relativa (1 = normal). */
  rate?: number;
}

const escapeXml = (s: string) =>
  s.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!);

const percent = (k: number, min: number, max: number) => {
  const v = Math.round((Math.max(min, Math.min(max, k)) - 1) * 100);
  return `${v >= 0 ? '+' : ''}${v}%`;
};

export function resolveAzureVoice(locale: 'en-US' | 'en-GB', character?: string): string {
  const override = locale === 'en-GB' ? process.env.AZURE_TTS_VOICE_GB : process.env.AZURE_TTS_VOICE_US;
  if (override) return override;
  const key = (character ?? '').trim().toLowerCase();
  if (key && CHARACTER_VOICES[key]) {
    return CHARACTER_VOICES[key]![locale];
  }
  return locale === 'en-GB' ? DEFAULT_GB : DEFAULT_US;
}

/** SSML con voz HD natural por personaje, prosodia limpia y estilo expresivo cuando aplica. */
export function buildSsml(text: string, opts: TtsOptions = {}, forcedVoice?: string): string {
  const locale: 'en-US' | 'en-GB' = opts.locale === 'en-GB' ? 'en-GB' : 'en-US';
  const voice = forcedVoice ?? resolveAzureVoice(locale, opts.character);
  const style: TtsStyle = STYLES.has(opts.style as TtsStyle) ? (opts.style as TtsStyle) : 'cheerful';
  const rate = percent(opts.rate ?? 1, 0.6, 1.5);
  const escaped = escapeXml(text.slice(0, 500));

  if (EXPRESSIVE_VOICES.has(voice)) {
    // Voces clásicas expresivas aceptan mstts:express-as y ajuste suave de tono (±10%).
    const pitch = percent(opts.pitch ?? 1, 0.9, 1.1);
    return (
      `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${locale}">` +
      `<voice name="${voice}"><mstts:express-as style="${style}" styledegree="1.2">` +
      `<prosody pitch="${pitch}" rate="${rate}">${escaped}</prosody>` +
      `</mstts:express-as></voice></speak>`
    );
  }

  // Voces Multilingual HD ya tienen entonación humana natural; pitch máximo ±4% para no sonar metálicas.
  const hasCustomPitch = typeof opts.pitch === 'number' && Math.abs(opts.pitch - 1) > 0.02;
  const pitchAttr = hasCustomPitch ? ` pitch="${percent(opts.pitch!, 0.96, 1.04)}"` : '';
  return (
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${locale}">` +
    `<voice name="${voice}"><prosody${pitchAttr} rate="${rate}">${escaped}</prosody></voice></speak>`
  );
}

const cache = new Map<string, Buffer>();
// Caché ampliada (2000 frases ≈ 24 MB): en un colegio casi todos repiten las mismas 72 islas,
// reduciendo hasta ~85% el consumo real de la API de voz.
const CACHE_MAX = 2000;

async function requestAzureMp3(ssml: string): Promise<Response> {
  return fetch(`https://${process.env.AZURE_SPEECH_REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': process.env.AZURE_SPEECH_KEY!,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-96kbitrate-mono-mp3',
      'User-Agent': 'Baki',
    },
    body: ssml,
  });
}

/** Sintetiza a MP3 nítido (24 kHz, 96 kbps) con respaldo automático a voz expresiva clásica. */
export async function synthesizeSpeech(text: string, opts: TtsOptions = {}): Promise<Buffer> {
  const ssml = buildSsml(text, opts);
  const key = createHash('sha1').update(ssml).digest('hex');
  const hit = cache.get(key);
  if (hit) return hit;

  let res = await requestAzureMp3(ssml);
  if (!res.ok) {
    const fallbackVoice = opts.locale === 'en-GB' ? 'en-GB-SoniaNeural' : 'en-US-AriaNeural';
    res = await requestAzureMp3(buildSsml(text, opts, fallbackVoice));
  }
  if (!res.ok) throw new Error(`Azure TTS HTTP ${res.status}`);
  const audio = Buffer.from(await res.arrayBuffer());
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, audio);
  return audio;
}
