import { VOCAB_ICON_MAP } from './icon-map.js';
import { VOCAB_POSES, VOCAB_PROPS, type VocabIconSpec, type VocabPose, type VocabProp, type VocabTone } from './types.js';

export * from './types.js';
export { VOCAB_ICON_MAP } from './icon-map.js';

const POSES = new Set<string>(VOCAB_POSES);
const PROPS = new Set<string>(VOCAB_PROPS);

/** Clave del mapa: minúsculas, apóstrofo recto y sin notas entre paréntesis ("attend (vs. assist)"). */
export function vocabIconKey(term: string): string {
  return term
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Lee `'pose objeto'`. Devuelve null si alguno no existe (lo detectan las pruebas). */
export function parseVocabIcon(raw: string): { pose: VocabPose; prop: VocabProp | null } | null {
  const [pose, prop, ...rest] = raw.trim().split(/\s+/);
  if (!pose || !POSES.has(pose) || rest.length) return null;
  if (prop && !PROPS.has(prop)) return null;
  return { pose: pose as VocabPose, prop: (prop as VocabProp) ?? null };
}

const PROP_TONE: Array<[VocabTone, readonly VocabProp[]]> = [
  ['peach', ['pot', 'pan', 'oven', 'knife', 'bowl', 'bread', 'egg', 'bottle', 'carrot', 'coffee', 'burger', 'cake', 'taco', 'meat', 'apple', 'tea', 'ball', 'guitar', 'music', 'paint', 'confetti', 'firework', 'balloon', 'gift', 'dumbbell', 'game', 'dice']],
  ['butter', ['coin', 'cash', 'card', 'wallet', 'piggy', 'tag', 'receipt', 'bank', 'chart-up', 'chart-down', 'cart', 'bag', 'gem', 'trophy', 'medal-gold', 'star', 'crown', 'sun', 'sunset', 'bulb', 'lantern']],
  ['mint', ['cloud', 'rain', 'snow', 'snowflake', 'wave', 'drop', 'tree', 'leaf', 'plant', 'flower', 'mountain', 'clover', 'recycle', 'trash', 'factory', 'earth-hot', 'campfire', 'tent', 'elephant', 'pill', 'thermometer', 'first-aid', 'bandage', 'bath', 'towel']],
  ['sky', ['plane', 'car', 'bus', 'train', 'bike', 'road', 'signpost', 'map', 'pin', 'ticket', 'passport', 'suitcase', 'globe', 'building', 'castle', 'bridge', 'ship', 'anchor', 'fuel', 'bell', 'truck', 'box', 'house', 'door', 'window', 'key', 'chair', 'sofa', 'bed', 'desk', 'lamp', 'bookshelf', 'phone', 'laptop', 'robot', 'chip', 'plug', 'download', 'upload', 'tv', 'camera', 'play']],
  ['blush', ['heart', 'heart-broken', 'ring', 'handshake', 'people', 'family', 'woman', 'man', 'boy', 'girl', 'kid', 'grandma', 'baby', 'couple', 'teddy', 'thumbs-up', 'thumbs-down', 'mask', 'ghost', 'flame']],
];
const TONE_BY_PROP = new Map<VocabProp, VocabTone>();
for (const [tone, props] of PROP_TONE) for (const p of props) TONE_BY_PROP.set(p, tone);

const POSE_TONE: Partial<Record<VocabPose, VocabTone>> = {
  love: 'blush', shy: 'blush', sad: 'blush', angry: 'blush', scared: 'blush', nervous: 'blush',
  happy: 'butter', celebrate: 'butter', proud: 'butter', cool: 'butter', dance: 'peach',
  calm: 'mint', sleep: 'mint', tired: 'mint', sick: 'mint', cold: 'sky', hot: 'peach', run: 'sky', strong: 'peach',
};

export function vocabTone(pose: VocabPose, prop: VocabProp | null): VocabTone {
  return (prop && TONE_BY_PROP.get(prop)) || POSE_TONE[pose] || 'violet';
}

/** Ícono por tipo de palabra, para palabras que aún no tienen uno pensado a mano. */
function fallbackFor(kind: string): { pose: VocabPose; prop: VocabProp | null } {
  const k = kind.toLowerCase();
  if (k.includes('phrasal')) return { pose: 'point', prop: 'arrow-right' };
  if (k.includes('idiom')) return { pose: 'think', prop: 'speech' };
  if (k.includes('slang')) return { pose: 'cool', prop: 'chat' };
  if (k.includes('adj')) return { pose: 'happy', prop: 'sparkle' };
  if (k.includes('adv')) return { pose: 'point', prop: 'clock' };
  if (k.includes('verb')) return { pose: 'run', prop: 'bolt' };
  return { pose: 'think', prop: 'bulb' };
}

/** Palabras comunes que no son nombre de pose ni de objeto, pero se dibujan con uno. */
export const VOCAB_COMMON_WORDS: Record<string, string> = {
  hi: 'wave', hey: 'wave', bye: 'wave', goodbye: 'wave', welcome: 'wave',
  glad: 'happy', joy: 'happy', smile: 'happy', laugh: 'happy', fun: 'happy', excited: 'celebrate', party: 'celebrate',
  cry: 'sad', unhappy: 'sad', upset: 'sad', lonely: 'sad', sorry: 'sad',
  afraid: 'scared', fear: 'scared', mad: 'angry', furious: 'angry', annoyed: 'angry',
  sleepy: 'sleep', bed: 'sleep', nap: 'sleep', exhausted: 'tired', walk: 'run', jog: 'run', hurry: 'run', fast: 'run',
  hungry: 'eat burger', food: 'eat burger', lunch: 'eat bowl', dinner: 'eat pot', breakfast: 'eat egg', drink: 'hold bottle', water: 'hold drop',
  money: 'hold cash', buy: 'hold cart', shop: 'hold bag', pay: 'hold card', price: 'point tag', cheap: 'happy tag', expensive: 'surprised tag', save: 'hold piggy',
  travel: 'happy suitcase', trip: 'happy suitcase', holiday: 'happy plane', vacation: 'happy plane', home: 'happy house', city: 'look building',
  work: 'hold briefcase', job: 'hold briefcase', office: 'sit desk', school: 'hold book', study: 'think book', read: 'look book', write: 'hold pencil', learn: 'think brain', idea: 'think bulb', know: 'think brain', remember: 'think brain', forget: 'confused brain',
  say: 'talk speech', speak: 'talk speech', tell: 'talk speech', ask: 'confused question', answer: 'talk check', hear: 'listen headphones', song: 'dance music', sing: 'talk mic', play: 'happy game', watch: 'look tv', see: 'look eye', photo: 'hold camera',
  friend: 'happy people', mother: 'love woman', mom: 'love woman', father: 'happy man', dad: 'happy man', son: 'happy boy', daughter: 'happy girl', child: 'happy kid', children: 'happy kid', parents: 'love family', wife: 'love couple', husband: 'love couple',
  doctor: 'hold first-aid', ill: 'sick thermometer', hurt: 'sad bandage', medicine: 'hold pill', healthy: 'strong dumbbell', exercise: 'strong dumbbell', gym: 'strong dumbbell', sport: 'run ball',
  time: 'point clock', late: 'nervous clock', early: 'happy alarm', today: 'point calendar', tomorrow: 'point calendar', week: 'point calendar', weather: 'look cloud', sunny: 'cool sun', rainy: 'sad rain', windy: 'cold cloud', hot: 'hot sun', warm: 'calm sun', night: 'sleep moon',
  yes: 'yes check', no: 'no cross', ok: 'yes thumbs-up', good: 'yes thumbs-up', bad: 'no thumbs-down', right: 'yes check', wrong: 'no cross', help: 'hold first-aid', win: 'celebrate trophy', lose: 'sad chart-down', grow: 'proud chart-up',
  car: 'happy car', drive: 'happy car', fly: 'happy plane', computer: 'look laptop', internet: 'look laptop', email: 'hold letter', message: 'hold chat', call: 'talk phone', text: 'hold phone',
  clothes: 'proud shirt', wear: 'proud jacket', shoes: 'proud shoe', dress: 'proud shirt', key: 'hold key', open: 'point door', close: 'point door', door: 'point door',
  love: 'love heart', like: 'love thumbs-up', hate: 'angry heart-broken', want: 'think gift', need: 'think question', think: 'think bulb', believe: 'think heart', hope: 'calm star', dream: 'sleep star', wish: 'calm star',
};
const STOP = new Set(['to', 'a', 'an', 'the', 'be', 'get', 'go', 'do', 'make', 'have', 'take', 'up', 'out', 'on', 'off', 'in', 'of', 'for', 'with', 'my', 'your', 'some', 'it', 'is', 'are']);

function stems(word: string): string[] {
  const out = [word];
  if (word.endsWith('ies')) out.push(word.slice(0, -3) + 'y');
  if (word.endsWith('es')) out.push(word.slice(0, -2));
  if (word.endsWith('s')) out.push(word.slice(0, -1));
  if (word.endsWith('ing')) out.push(word.slice(0, -3), word.slice(0, -3) + 'e');
  if (word.endsWith('ed')) out.push(word.slice(0, -2), word.slice(0, -1));
  return out;
}

/** Busca un dibujo por las palabras sueltas del término: mapa, palabras comunes, poses y objetos. */
function guessFor(key: string): { pose: VocabPose; prop: VocabProp | null } | null {
  const words = key.split(/[\s/-]+/).map((w) => w.replace(/[^a-z']/g, '')).filter((w) => w && !STOP.has(w));
  for (const w of words) {
    for (const form of stems(w)) {
      const raw = VOCAB_ICON_MAP[form] ?? VOCAB_COMMON_WORDS[form];
      const parsed = raw ? parseVocabIcon(raw) : null;
      if (parsed) return parsed;
      if (POSES.has(form)) return { pose: form as VocabPose, prop: null };
      if (PROPS.has(form)) return { pose: 'hold', prop: form as VocabProp };
    }
  }
  return null;
}

/**
 * Ícono de una palabra: pose de Baki + objeto + color de fondo.
 * `kind` es la categoría gramatical (noun, verb, idiom…) para el respaldo.
 */
export function vocabIconFor(term: string, kind = ''): VocabIconSpec {
  const raw = VOCAB_ICON_MAP[vocabIconKey(term)];
  const parsed = raw ? parseVocabIcon(raw) : null;
  const base = parsed ?? guessFor(vocabIconKey(term)) ?? fallbackFor(kind);
  return { ...base, tone: vocabTone(base.pose, base.prop), exact: Boolean(parsed) };
}
