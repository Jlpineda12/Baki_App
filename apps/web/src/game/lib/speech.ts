/** Voz en inglés con la síntesis del navegador (funciona sin servidor y sin conexión). */
let voices: SpeechSynthesisVoice[] = [];

function loadVoices() {
  if (typeof speechSynthesis === 'undefined') return;
  voices = speechSynthesis.getVoices();
}
if (typeof speechSynthesis !== 'undefined') {
  loadVoices();
  speechSynthesis.addEventListener('voiceschanged', loadVoices);
}

const PREFERRED = ['Samantha', 'Ava', 'Google US English', 'Microsoft Aria', 'Daniel', 'Google UK English Female'];

function pickVoice(lang: 'en-US' | 'en-GB') {
  const english = voices.filter((v) => v.lang.replace('_', '-').startsWith(lang));
  for (const name of PREFERRED) {
    const hit = english.find((v) => v.name.includes(name));
    if (hit) return hit;
  }
  return english[0] ?? voices.find((v) => v.lang.startsWith('en'));
}

export function canSpeak() {
  return typeof speechSynthesis !== 'undefined';
}

export function speak(text: string, opts: { lang?: 'en-US' | 'en-GB'; slow?: boolean; onEnd?: () => void } = {}) {
  if (!canSpeak()) return null;
  const lang = opts.lang ?? 'en-US';
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  const voice = pickVoice(lang);
  if (voice) u.voice = voice;
  u.rate = opts.slow ? 0.7 : 0.95;
  if (opts.onEnd) {
    u.onend = () => opts.onEnd?.();
    u.onerror = () => opts.onEnd?.();
  }
  speechSynthesis.speak(u);
  return u;
}
