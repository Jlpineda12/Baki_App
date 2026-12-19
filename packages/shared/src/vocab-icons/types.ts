/**
 * Íconos de vocabulario: tu Baki actúa cada palabra (pose) junto a un objeto dibujado en SVG.
 * Todo es SVG propio: cero emojis.
 */

/** Lo que hace Baki: acción o emoción (ojos, boca, brazos y efectos). */
export const VOCAB_POSES = [
  'idle',
  'happy',
  'wave',
  'hold',
  'point',
  'think',
  'talk',
  'listen',
  'look',
  'eat',
  'sleep',
  'run',
  'dance',
  'sad',
  'surprised',
  'scared',
  'angry',
  'love',
  'cool',
  'celebrate',
  'cold',
  'hot',
  'sick',
  'tired',
  'strong',
  'shrug',
  'nervous',
  'calm',
  'proud',
  'shy',
  'confused',
  'no',
  'yes',
  'sit',
] as const;
export type VocabPose = (typeof VOCAB_POSES)[number];

/** Objetos que acompañan a Baki (algunos se reutilizan de los íconos de la tienda). */
export const VOCAB_PROPS = [
  // Personas y relaciones
  'id-card', 'family', 'baby', 'people', 'handshake', 'ring', 'speech', 'chat', 'letter', 'heart', 'heart-broken',
  'woman', 'man', 'boy', 'girl', 'kid', 'grandma', 'couple', 'teddy', 'thumbs-up', 'thumbs-down', 'whistle',
  // Casa
  'house', 'door', 'window', 'key', 'bath', 'chair', 'sofa', 'bed', 'desk', 'lamp', 'bookshelf',
  // Comida
  'pot', 'pan', 'oven', 'knife', 'bowl', 'bread', 'egg', 'bottle', 'carrot', 'coffee', 'burger', 'cake', 'taco',
  'meat', 'apple', 'tea',
  // Salud
  'pill', 'thermometer', 'first-aid', 'bandage', 'battery-low',
  // Tiempo
  'clock', 'alarm', 'hourglass', 'calendar',
  // Ropa
  'shoe', 'jacket', 'shirt', 'umbrella', 'cap', 'glasses', 'crown', 'mask',
  // Clima y naturaleza
  'sun', 'sunset', 'moon', 'cloud', 'rain', 'snow', 'snowflake', 'wave', 'drop', 'tree', 'leaf', 'plant', 'flower',
  'mountain', 'clover', 'recycle', 'trash', 'factory', 'earth-hot', 'campfire', 'tent', 'elephant',
  // Ocio
  'ball', 'guitar', 'music', 'paint', 'camera', 'tv', 'play', 'game', 'confetti', 'firework', 'balloon', 'gift',
  'dumbbell', 'trophy', 'medal-gold', 'star', 'sparkle', 'dice', 'lantern', 'ghost',
  // Estudio y trabajo
  'book', 'pencil', 'notebook', 'newspaper', 'document', 'briefcase', 'ladder', 'target', 'puzzle', 'bulb', 'brain',
  'megaphone', 'mic', 'headphones', 'telescope', 'flag', 'rocket',
  // Tecnología
  'phone', 'laptop', 'robot', 'chip', 'plug', 'download', 'upload',
  // Dinero y compras
  'coin', 'cash', 'card', 'wallet', 'piggy', 'tag', 'receipt', 'bank', 'chart-up', 'chart-down', 'cart', 'bag', 'gem',
  // Lugares y viajes
  'plane', 'car', 'bus', 'train', 'bike', 'road', 'signpost', 'map', 'pin', 'ticket', 'passport', 'suitcase', 'globe',
  'building', 'castle', 'bridge', 'ship', 'anchor', 'fuel', 'bell', 'towel', 'truck', 'box',
  // Ideas y justicia
  'eye', 'magnifier', 'fingerprint', 'scale', 'gavel', 'badge', 'shield', 'lock', 'chain', 'scissors', 'gear',
  'magnet', 'hook', 'mirror', 'filter', 'bubble', 'sword', 'flask', 'microscope', 'dna',
  // Señales
  'question', 'exclamation', 'check', 'cross', 'stop', 'arrow-up', 'arrow-left', 'arrow-right', 'bolt', 'flame',
  'hammer',
] as const;
export type VocabProp = (typeof VOCAB_PROPS)[number];

/** Color de fondo de la baldosa (pasteles del tema). */
export type VocabTone = 'violet' | 'peach' | 'butter' | 'mint' | 'sky' | 'blush';

export interface VocabIconSpec {
  pose: VocabPose;
  prop: VocabProp | null;
  tone: VocabTone;
  /** true si la palabra tiene un ícono pensado a mano (no uno por categoría). */
  exact: boolean;
}
