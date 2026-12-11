/**
 * Síntesis del balbuceo tierno de Baki (estilo Animal Crossing / marimba vocal cálida,
 * sin dependencias de React Native). Ver babble.ts para la reproducción.
 */

export const BABBLE_SAMPLE_RATE = 22050;
const SR = BABBLE_SAMPLE_RATE;

/** Escala pentatónica mayor cálida (C5, D5, E5, G5, A5, C6) para un timbre dulce y musical. */
const PENTATONIC = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];

/** Resonancia vocal suave por letra (solo 3 armónicos redondeados, sin zumbido metálico). */
const VOWEL_INDEX: Record<string, number> = {
  a: 0, e: 2, i: 4, o: 1, u: 3,
  b: 0, c: 2, d: 3, f: 1, g: 3, h: 0, j: 4, k: 2, l: 1, m: 0, n: 2, p: 4,
  q: 3, r: 1, s: 2, t: 3, v: 4, w: 0, x: 2, y: 4, z: 3,
};

export interface BabbleOptions {
  /** Tono de la voz de la mascota (1 = normal). */
  pitch?: number;
  /** Velocidad (1 = normal). */
  rate?: number;
}

/** Hash determinista para que cada saludo tenga la misma melodía simpática. */
function seeded(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h >>> 0) % 1000) / 1000;
  };
}

/** Genera muestras suaves y musicales (mono, 22 050 Hz) para el balbuceo de la mascota. */
export function synthesizeBabble(text: string, opts: BabbleOptions = {}): Float32Array {
  // Acotamos el pitch suavemente para que suene siempre tierno, nunca estridente.
  const pitch = Math.max(0.82, Math.min(1.22, opts.pitch ?? 1));
  const rate = Math.max(0.75, Math.min(1.5, opts.rate ?? 1));
  const rand = seeded(text);
  // Agrupamos por sílabas cortas (máximo ~10 blips suaves para no cansar el oído).
  const clean = text.toLowerCase().replace(/[^a-z.,!?¡¿ ]/g, '').slice(0, 36);
  const question = /\?\s*$/.test(text);
  const excited = /!/.test(text);
  const blipSec = 0.068 / rate;

  const segments: Array<{ freq: number; dur: number }> = [];
  let count = 0;
  let lastWasVowel = false;

  for (const ch of clean) {
    if (ch === ' ') {
      segments.push({ freq: 0, dur: 0.032 / rate });
      lastWasVowel = false;
      continue;
    }
    if (/[.,!?¡¿]/.test(ch)) {
      segments.push({ freq: 0, dur: (ch === ',' ? 0.065 : 0.11) / rate });
      lastWasVowel = false;
      continue;
    }
    const isVowel = 'aeiou'.includes(ch);
    // Salta consonantes seguidas para producir sílabas dulces en lugar de ráfagas rápidas.
    if (!isVowel && lastWasVowel && count > 0) {
      lastWasVowel = false;
      continue;
    }
    if (count >= 10) break;
    count += 1;
    lastWasVowel = isVowel;

    const noteIdx = (VOWEL_INDEX[ch] ?? 0) % PENTATONIC.length;
    const baseNote = PENTATONIC[noteIdx]! * 0.72 * pitch;
    const progress = count / 10;
    const melodyLift = question ? 1 + Math.max(0, progress - 0.5) * 0.22 : excited ? 1.04 : 1 - progress * 0.04;
    const freq = baseNote * melodyLift * (0.97 + rand() * 0.06);
    segments.push({ freq, dur: blipSec * (0.9 + rand() * 0.2) });
  }

  const total = Math.ceil(segments.reduce((s, g) => s + g.dur, 0) * SR) + 256;
  const out = new Float32Array(total);
  let pos = 0;

  for (const g of segments) {
    const n = Math.floor(g.dur * SR);
    if (g.freq > 0 && n > 8) {
      let phase1 = 0;
      let phase2 = 0;
      let phase3 = 0;
      for (let i = 0; i < n; i++) {
        const u = i / n;
        // Envolvente de campana vocal sedosa (cero clics al inicio o final).
        const env = Math.pow(Math.sin(Math.PI * u), 1.35) * Math.exp(-u * 1.4);
        // Pequeño deslizamiento ascendente ("píp") característico y tierno.
        const glide = 1 + 0.07 * Math.sin(Math.PI * Math.min(1, u * 1.4));
        const f = g.freq * glide;
        phase1 += (2 * Math.PI * f) / SR;
        phase2 += (2 * Math.PI * f * 2) / SR;
        phase3 += (2 * Math.PI * f * 3) / SR;
        // Solo 3 armónicos cálidos con atenuación rápida (timbre de madera/voz dulce).
        const wave = Math.sin(phase1) * 0.72 + Math.sin(phase2) * 0.22 + Math.sin(phase3) * 0.06;
        out[pos + i] = wave * env * 0.44;
      }
    }
    pos += n;
  }
  return out;
}

/** Empaqueta muestras en un WAV PCM de 16 bits. */
export function toWavBytes(samples: Float32Array): Uint8Array {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const str = (o: number, s: string) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SR, true);
  view.setUint32(28, SR * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  str(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, samples[i]!)) * 0x7fff, true);
  }
  return new Uint8Array(buffer);
}
