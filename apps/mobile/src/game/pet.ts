/**
 * Modelo del compañero 3D (Tamagotchi de Aprendizaje con personalización y emociones estilo Tomodachi Life).
 * - Incluye creador físico 3D completo (especie, complexión Chibi/Redondito/Alto, cejas, boca, mejillas/pecas, ojos y gorros).
 * - Incluye personalidad Tomodachi, sintetizador de voz (tono + velocidad) y muletilla personal (catchphrase).
 * - Incluye espectro de emociones reactivas en vivo: happy, ok, hungry, sleepy (dormid@), sad,
 *   angry (enojo al fallar), rage (ira cómica con vapor y marca de enojo al fallar seguido), love (al acariciar),
 *   eating (al alimentar) y celebrate (al acertar).
 */

import type { BakiAccessoryId, BakiShapeId, BakiStyleCategory } from '@lingopulse/shared';

export type PetSpecies =
  | 'puff'
  | 'cat'
  | 'dragon'
  | 'bear'
  | 'bunny'
  | 'fox'
  | 'shark'
  | 'penguin'
  | 'frog'
  | 'panda'
  | 'chick'
  | 'hamster'
  | 'axolotl';

/** Especies disponibles (las guardadas que ya no existen se convierten en chibi). */
export const PET_SPECIES_IDS: PetSpecies[] = [
  'puff', 'cat', 'dragon', 'bear', 'bunny', 'fox', 'shark', 'penguin', 'frog', 'panda', 'chick', 'hamster', 'axolotl',
];

export type HairStyleId =
  | 'spiky'
  | 'bob'
  | 'afro'
  | 'ponytail'
  | 'twintails'
  | 'pompadour'
  | 'curly'
  | 'mohawk'
  | 'bun'
  | 'long'
  | 'short'
  | 'braids'
  | 'buzz'
  | 'sidepart'
  | 'wavy'
  | 'none';

export type EyeStyle =
  | 'round'
  | 'sparkle'
  | 'happy'
  | 'wink'
  | 'fierce'
  | 'anime'
  | 'sleepy'
  | 'heart'
  | 'cool'
  | 'starry'
  | 'almond'
  | 'lashes'
  | 'narrow'
  | 'droopy'
  | 'bright'
  | 'calm';

export type BrowStyle =
  | 'soft'
  | 'bold'
  | 'hero'
  | 'worried'
  | 'raised'
  | 'dot'
  | 'unibrow'
  | 'slit'
  | 'short'
  | 'none';

export type MouthStyle =
  | 'smile'
  | 'cat'
  | 'grin'
  | 'smirk'
  | 'o'
  | 'tongue'
  | 'fangs'
  | 'pout'
  | 'wavy'
  | 'kiss'
  | 'line'
  | 'small'
  | 'lips'
  | 'teeth'
  | 'laugh';

export type BlushStyle =
  | 'pink'
  | 'peach'
  | 'freckles'
  | 'star'
  | 'hearts'
  | 'bandaid'
  | 'whiskers'
  | 'stripes'
  | 'dimples'
  | 'none';

export type BodyScale = 'normal' | 'chibi' | 'chubby' | 'tall';
export type PetPersonality = 'energetic' | 'sassy' | 'sweet' | 'chill' | 'genius';

export type AccessoryId =
  | BakiAccessoryId
  | 'strawhat'
  | 'captain'
  | 'bandana'
  | 'eyepatch'
  | 'tophat'
  | 'cowboy'
  | 'jester'
  | 'chefhat'
  | 'propeller'
  | 'party'
  | 'santa'
  | 'mushroom';

export type BakiRoomId =
  | 'bakery'
  | 'terrace'
  | 'cafe'
  | 'sakura'
  | 'library'
  | 'gamer'
  | 'arcade'
  | 'space';

export interface BakiRoomDef {
  id: BakiRoomId;
  label: string;
  labelEn: string;
  category: BakiStyleCategory;
  cost: number;
  bg: string;
  wall: string;
  floor: string;
  accent: string;
  dark?: boolean;
}

export const BAKI_ROOMS: readonly BakiRoomDef[] = [
  { id: 'bakery', label: 'Panadería', labelEn: 'Warm Bakery', category: 'classic', cost: 0, bg: '#EFE9FF', wall: '#E5DCFF', floor: '#F9F5FF', accent: '#6D4AFF' },
  { id: 'terrace', label: 'Terraza Sol', labelEn: 'Sunny Terrace', category: 'style', cost: 300, bg: '#E6F5FF', wall: '#D4EEFF', floor: '#FFF6E8', accent: '#F59E0B' },
  { id: 'cafe', label: 'Café Londres', labelEn: 'London Café', category: 'style', cost: 450, bg: '#F7EFE6', wall: '#EDE0D1', floor: '#DFCCB7', accent: '#9A5B2C' },
  { id: 'sakura', label: 'Jardín Sakura', labelEn: 'Sakura Garden', category: 'anime', cost: 550, bg: '#FFEAF3', wall: '#FFD9E9', floor: '#FFF5F9', accent: '#EC4899' },
  { id: 'library', label: 'Estudio Lo-Fi', labelEn: 'Lo-Fi Study', category: 'style', cost: 650, bg: '#E7F4EE', wall: '#D6EBE1', floor: '#F2EFE9', accent: '#128374' },
  { id: 'gamer', label: 'Setup Gamer', labelEn: 'Gamer Setup', category: 'geek', cost: 850, bg: '#16192E', wall: '#1F2442', floor: '#101324', accent: '#00F0FF', dark: true },
  { id: 'arcade', label: 'Arcade 8-Bit', labelEn: '8-Bit Arcade', category: 'geek', cost: 980, bg: '#211240', wall: '#2E1A5C', floor: '#160B2B', accent: '#FF4FD8', dark: true },
  { id: 'space', label: 'Estación Cosmos', labelEn: 'Cosmos Station', category: 'series', cost: 1200, bg: '#0F172A', wall: '#1B2542', floor: '#0B1120', accent: '#A78BFA', dark: true },
] as const;

export function resolveBakiRoom(id?: string): BakiRoomDef {
  return BAKI_ROOMS.find((r) => r.id === id) ?? BAKI_ROOMS[0]!;
}

/** Lo que lleva al cuello (se ajusta a la silueta de cada especie). */
export type NeckItemId = 'none' | 'bow' | 'bell' | 'bandana' | 'bowtie' | 'medal' | 'lei' | 'pearls';
/** Lo que sujeta en la mano. */
export type HeldItemId = 'none' | 'balloon' | 'lollipop' | 'wand' | 'flower' | 'icecream' | 'microphone' | 'flag' | 'teddy' | 'umbrella';
/** Lo que lleva a la espalda (alas que aletean, mochila, capa…). */
export type BackItemId = 'none' | 'angel' | 'bat' | 'butterfly' | 'fairy' | 'backpack' | 'cape' | 'jetpack' | 'shell';
/** Dibujo sobre el cuerpo. */
export type PatternId = 'none' | 'spots' | 'hearts' | 'stars' | 'stripes' | 'patch';

export type OutfitId =
  | 'none'
  | 'tshirt'
  | 'shirttie'
  | 'dress'
  | 'overalls'
  | 'sweater'
  | 'jacket'
  | 'polo'
  | 'stripes'
  | 'blazer'
  | 'jersey'
  | 'labcoat'
  | 'raincoat'
  | 'tank'
  | 'jester'
  | 'chef'
  | 'hero'
  | 'vest'
  | 'sailor'
  | 'coat'
  | 'hoodie'
  | 'scarf';

/** Gafas: van en la cara, así que se combinan con cualquier gorro. */
export type GlassesId = 'none' | 'round' | 'square' | 'sun' | 'star' | 'heart' | 'goggles';

export type NoseStyle = 'none' | 'button' | 'round' | 'pointy' | 'wide' | 'snub';

export type EarStyle = 'normal' | 'small' | 'big' | 'round' | 'pointy' | 'none';

export type PantsStyle = 'jeans' | 'shorts' | 'skirt';

export type FaceShape = 'round' | 'oval' | 'square' | 'long' | 'heart' | 'wide';
export type FacialHair = 'none' | 'stubble' | 'mustache' | 'curly' | 'goatee' | 'beard';

/**
 * Ajustes finos estilo Mii Maker: cada valor es un paso entero de -3 a +3
 * (tamaño, altura en la cara y separación de cada rasgo).
 */
export interface FaceTuning {
  eyeSize?: number;
  eyeHeight?: number;
  eyeSpacing?: number;
  browSize?: number;
  browHeight?: number;
  noseSize?: number;
  noseHeight?: number;
  mouthSize?: number;
  mouthHeight?: number;
  /** Alargado vertical de los ojos (+ alargados, − rasgados). */
  eyeStretch?: number;
  /** Inclinación de los ojos. */
  eyeRotation?: number;
  browStretch?: number;
  browRotation?: number;
  browSpacing?: number;
  /** Ancho de la boca. */
  mouthStretch?: number;
  mustacheSize?: number;
  /** Ancho del bigote. */
  mustacheStretch?: number;
  mustacheHeight?: number;
  glassesSize?: number;
  glassesHeight?: number;
  moleX?: number;
  moleY?: number;
}

export const TUNING_MIN = -3;
export const TUNING_MAX = 3;

/** Etapas de crecimiento: nace de un huevo y crece mientras el jugador aprende. */
export type PetStage = 'egg' | 'baby' | 'kid' | 'teen' | 'adult';

export type HabitatPropId =
  | 'none'
  | 'campfire'
  | 'boombox'
  | 'bonsai'
  | 'treasure'
  | 'telescope';

export interface PetConfig {
  name: string;
  species: PetSpecies;
  bodyColor: string;
  bellyColor: string;
  eyeStyle: EyeStyle;
  accessory: AccessoryId;
  // Rasgos 3D estilo Tomodachi Life
  hairStyle?: HairStyleId;
  hairColor?: string;
  browStyle?: BrowStyle;
  mouthStyle?: MouthStyle;
  blushStyle?: BlushStyle;
  bodyScale?: BodyScale;
  personality?: PetPersonality;
  voicePitch?: number;
  voiceRate?: number;
  catchphrase?: string;
  habitatProp?: HabitatPropId;
  customNamed?: boolean;
  /** Ropa del torso (camiseta, vestido, chaleco pirata, marinero, abrigo de capitán…). */
  outfit?: OutfitId;
  glasses?: GlassesId;
  noseStyle?: NoseStyle;
  /** Color del iris. */
  eyeColor?: string;
  /** Color del pantalón / parte baja (humanos). */
  pantsColor?: string;
  faceShape?: FaceShape;
  /**
   * Pintura facial libre (como en Tomodachi Life): trazos sobre la cara.
   * `p` son pares x,y normalizados (0–1) dentro de la textura de la cara; `w` en píxeles de textura.
   */
  facePaint?: Array<{ c: string; w: number; p: number[] }>;
  /** Mechas del pelo (color) — null/undefined = sin mechas. */
  hairHighlight?: string;
  /** Pantalón, short o falda (personas). */
  pantsStyle?: PantsStyle;
  /** Forma de las orejas (personas). */
  earStyle?: EarStyle;
  facialHair?: FacialHair;
  /** Lunar en la mejilla. */
  mole?: boolean;
  lipColor?: string;
  /** Color de barba y bigote (por defecto, el del pelo). */
  beardColor?: string;
  /** Color de la montura de las gafas. */
  glassesColor?: string;
  /** Altura y peso como en el Mii Maker: 0 = mínimo, 1 = máximo. */
  height?: number;
  weight?: number;
  tuning?: FaceTuning;
  neckItem?: NeckItemId;
  heldItem?: HeldItemId;
  backItem?: BackItemId;
  pattern?: PatternId;
  patternColor?: string;
  /** Tema de fondo flat texturizado elegido por el usuario para Baki. */
  paperTheme?: string;
  /** Silueta flat elegida de las 10 formas de la familia Baki (ponqué, empanada, arepa…). */
  bakiShape?: BakiShapeId;
  /** Cuarto minimalista estilo Pou donde vive Baki. */
  room?: BakiRoomId;
}

export interface PetStats {
  fullness: number;
  energy: number;
  happiness: number;
  /** Limpieza estilo Pou (0–100); si baja aparecen miguitas suaves para lavar con espuma. */
  cleanliness?: number;
  /** true cuando la lámpara nocturna está apagada y Baki descansa recargando energía. */
  sleeping?: boolean;
  lastUpdated: number;
}

export type PetMood =
  | 'happy'
  | 'ok'
  | 'hungry'
  | 'sleepy'
  | 'sad'
  | 'angry'
  | 'rage'
  | 'love'
  | 'eating'
  | 'celebrate'
  | 'oops';

export const DEFAULT_PET: PetConfig = {
  name: 'Baki',
  species: 'puff',
  bodyColor: '#20222D',
  bellyColor: '#2E3140',
  hairStyle: 'none',
  hairColor: '#5C3A21',
  eyeStyle: 'round',
  accessory: 'candle',
  browStyle: 'none',
  mouthStyle: 'smile',
  blushStyle: 'peach',
  bodyScale: 'normal',
  personality: 'energetic',
  voicePitch: 1.12,
  voiceRate: 1.0,
  catchphrase: 'Let’s go!',
  habitatProp: 'campfire',
  customNamed: false,
  outfit: 'none',
  glasses: 'none',
  noseStyle: 'none',
  eyeColor: '#232544',
  pantsColor: '#3B4A6B',
  faceShape: 'round',
  facialHair: 'none',
  mole: false,
  tuning: {},
  paperTheme: 'warm-paper',
  bakiShape: 'chocoramo',
};

const LEGACY_PRESET_NAMES = new Set([
  '',
  'kirby',
  'meeseeks',
  'mr. meeseeks',
  'pip',
]);

/** Verifica si el usuario aún no le ha puesto su propio nombre personalizado al muñeco. */
export function isPetUnnamed(pet: Pick<PetConfig, 'name' | 'customNamed'>): boolean {
  const trimmed = (pet.name ?? '').trim();
  if (!trimmed) return true;
  if (pet.customNamed) return false;
  return LEGACY_PRESET_NAMES.has(trimmed.toLowerCase());
}

/** Nombre visible en la UI mientras el usuario termina de bautizar a su compañero. */
export function displayPetName(name?: string): string {
  const trimmed = (name ?? '').trim();
  if (!trimmed || LEGACY_PRESET_NAMES.has(trimmed.toLowerCase())) {
    return 'Baki';
  }
  return trimmed;
}

export const DEFAULT_STATS: PetStats = {
  fullness: 78,
  energy: 75,
  happiness: 84,
  cleanliness: 92,
  sleeping: false,
  lastUpdated: Date.now(),
};

/** 12 Colores de Cuerpo / Piel estilo Toon Luminoso (sin negros). */
export const BODY_COLORS = [
  '#FFB7CE', // Rosa Pastel
  '#FFE0C8', // Piel Durazno Claro
  '#F5C396', // Piel Miel Cálida
  '#C68B59', // Piel Canela
  '#8D5524', // Piel Cacao
  '#48CAE4', // Azul Cielo
  '#FFD59A', // Ámbar Sol
  '#9EE6C4', // Menta Glaciar
  '#A9B9FF', // Azul Lavanda
  '#C9B5FF', // Lila Mágico
  '#FFF1A8', // Crema Limón
  '#FF9E80', // Coral Suave
];

/** 12 Colores de Zapatos, Ropa y Detalles. */
export const BELLY_COLORS = [
  '#FF4F79', // Coral Intenso
  '#FF7A1A', // Naranja Cumbre
  '#5B5BD6', // Índigo Real
  '#2EC4B6', // Turquesa Isla
  '#F2A900', // Oro Sol
  '#9B5DE5', // Púrpura Cristal
  '#2563EB', // Azul Cobalto
  '#16A34A', // Verde Bosque
  '#E11D48', // Rubí
  '#0D9488', // Esmeralda
  '#D97706', // Bronce
  '#7C3AED', // Violeta
];

/** 12 Colores para el Cabello 3D. */

/** 10 tonos de piel realistas para humanos (de muy claro a muy oscuro). */

/** 10 colores de iris. */
export const EYE_COLORS = [
  '#3B7BFF', // Azul
  '#5B3A1E', // Café
  '#8B5A2B', // Avellana
  '#2E9E5B', // Verde
  '#6B7A8F', // Gris
  '#1E2A4A', // Casi negro (azul noche)
  '#9B5DE5', // Violeta
  '#F2A900', // Ámbar
  '#E11D48', // Rubí
  '#14B8A6', // Turquesa
];

/** 10 colores de pantalón. */

export const GLASSES: Array<{ id: GlassesId; label: string; glyph: string }> = [
  { id: 'none', label: 'Sin gafas', glyph: 'clear' },
  { id: 'round', label: 'Redondas', glyph: 'glasses' },
  { id: 'square', label: 'Cuadradas', glyph: 'glasses' },
  { id: 'sun', label: 'De sol', glyph: 'glasses' },
  { id: 'star', label: 'Estrella', glyph: 'glasses' },
  { id: 'heart', label: 'Corazón', glyph: 'glasses' },
  { id: 'goggles', label: 'Gafas de nieve', glyph: 'glasses' },
];

export const GLASSES_COLORS = ['#1E2436', '#7C4A27', '#B91C1C', '#2563EB', '#16A34A', '#F4B942', '#9B5DE5', '#E2E8F0'];

/** Color favorito (como en el Mii Maker): tiñe la ropa base. */
export const FAVORITE_COLORS = [
  '#E11D48', // Rojo
  '#FF7A1A', // Naranja
  '#FACC15', // Amarillo
  '#84CC16', // Verde lima
  '#16A34A', // Verde
  '#2563EB', // Azul
  '#38BDF8', // Celeste
  '#FB7185', // Rosa
  '#9B5DE5', // Morado
  '#8B5A2B', // Café
  '#F8FAFC', // Blanco
  '#334155', // Gris oscuro
];

/* ------------------------------------------------------------------ */
/* Crecimiento de panadería: masa → bocado → peque → joven → maestro   */
/* ------------------------------------------------------------------ */

export const PET_STAGES: Array<{ id: PetStage; minXp: number; label: string; descEs: string }> = [
  { id: 'egg', minXp: 0, label: 'Origen', descEs: 'Recién llegado en su forma de origen. Practica inglés cada día para verlo crecer.' },
  { id: 'baby', minXp: 150, label: 'Bebé', descEs: '¡Ya tomó forma pequeñita! Cada lección y conversación lo hace más fuerte.' },
  { id: 'kid', minXp: 900, label: 'Peque', descEs: 'Crece con energía y destellos propios. ¡Sigue tu racha hacia la etapa Joven!' },
  { id: 'teen', minXp: 2800, label: 'Joven', descEs: '¡Nivel Joven! Dominas el ritmo diario y tu Baki ya se ve imparable.' },
  { id: 'adult', minXp: 7500, label: 'Maestro', descEs: 'Forma maestra con aura dorada. ¡Una leyenda del inglés!' },
];

const SHAPE_STAGE_COPY: Record<BakiShapeId, Record<PetStage, { label: string; descEs: string }>> = {
  chocoramo: {
    egg: { label: 'Cacao', descEs: 'Nace como un pequeño cacao. ¡Reúne 150 XP practicando para transformarlo en Ponqué!' },
    baby: { label: 'Ponquecito', descEs: '¡Ya es un ponqué pequeñito! Sigue sumando XP diarios para hacerlo crecer.' },
    kid: { label: 'Peque', descEs: 'Cada vez más esponjoso y brillante. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestro', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  empanada: {
    egg: { label: 'Masa', descEs: 'Nace como una bolita de masa. ¡Reúne 150 XP para transformarla en Empanada!' },
    baby: { label: 'Mini', descEs: '¡Ya tomó forma de empanadita! Sigue practicando para hacerla crecer.' },
    kid: { label: 'Peque', descEs: 'Crujiente y cada vez más grande. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestra', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  arepa: {
    egg: { label: 'Maíz', descEs: 'Nace como un granito de maíz. ¡Reúne 150 XP para transformarlo en Arepa!' },
    baby: { label: 'Arepita', descEs: '¡Ya tomó forma de arepita! Sigue practicando para hacerla crecer.' },
    kid: { label: 'Peque', descEs: 'Calientita y cada vez más grande. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestra', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  cupcake: {
    egg: { label: 'Crema', descEs: 'Nace como un copito de crema. ¡Reúne 150 XP para transformarlo en Cupcake!' },
    baby: { label: 'Mini', descEs: '¡Ya tomó forma de mini cupcake! Sigue practicando para hacerlo crecer.' },
    kid: { label: 'Peque', descEs: 'Esponjoso y cada vez más grande. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestro', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  pandebono: {
    egg: { label: 'Quesito', descEs: 'Nace como un cubito de queso. ¡Reúne 150 XP para transformarlo en Pandebono!' },
    baby: { label: 'Bolita', descEs: '¡Ya tomó forma de pandebono pequeñito! Sigue practicando para hacerlo crecer.' },
    kid: { label: 'Peque', descEs: 'Tibio y cada vez más grande. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestro', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  croissant: {
    egg: { label: 'Trigo', descEs: 'Nace como un granito de trigo. ¡Reúne 150 XP para transformarlo en Croissant!' },
    baby: { label: 'Hojaldre', descEs: '¡Ya tomó forma de mini croissant! Sigue practicando para hacerlo crecer.' },
    kid: { label: 'Peque', descEs: 'Doradito y cada vez más grande. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestro', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  torta: {
    egg: { label: 'Bizcocho', descEs: 'Nace como un bizcochito tierno. ¡Reúne 150 XP para transformarlo en Torta!' },
    baby: { label: 'Porción', descEs: '¡Ya tomó forma de tortica! Sigue practicando para hacerla crecer.' },
    kid: { label: 'Peque', descEs: 'Cada vez más grande y festiva. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestra', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  dona: {
    egg: { label: 'Bolita', descEs: 'Nace como una bolita de dona. ¡Reúne 150 XP para transformarla en Dona!' },
    baby: { label: 'Rosquilla', descEs: '¡Ya tiene su forma de donita! Sigue practicando para hacerla crecer.' },
    kid: { label: 'Peque', descEs: 'Dulce y cada vez más grande. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestra', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  tinto: {
    egg: { label: 'Grano', descEs: 'Nace como un grano de café. ¡Reúne 150 XP para transformarlo en Tinto!' },
    baby: { label: 'Pocillito', descEs: '¡Ya es un tinto pequeñito! Sigue practicando para que tome cuerpo.' },
    kid: { label: 'Pocillo', descEs: 'Cada vez más aromático y grande. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Barista', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  galleta: {
    egg: { label: 'Chispita', descEs: 'Nace como una chispita dulce. ¡Reúne 150 XP para transformarla en Galleta!' },
    baby: { label: 'Migaja', descEs: '¡Ya es una galletica! Sigue practicando para hacerla crecer.' },
    kid: { label: 'Peque', descEs: 'Crujiente y cada vez más grande. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Tu constancia en inglés se nota en su estilo.' },
    adult: { label: 'Maestra', descEs: 'Forma maestra con aura dorada. ¡Eres imparable!' },
  },
  pandeyuca: {
    egg: { label: 'Yuca', descEs: 'Nace como una bolita de yuca. ¡Reúne 150 XP para hornear tu Pan de Yuca!' },
    baby: { label: 'Yucacito', descEs: '¡Recién salido del horno con queso! Sigue sumando XP diarios.' },
    kid: { label: 'Peque', descEs: 'Crujiente por fuera y suave por dentro. ¡Camino a Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Orgullo de panadería colombiana.' },
    adult: { label: 'Maestro', descEs: 'Pan de Yuca leyenda con aura dorada. ¡Imparable!' },
  },
  corazon: {
    egg: { label: 'Rollito', descEs: 'Nace como un rollito de hojaldre. ¡Reúne 150 XP para abrir el Corazón!' },
    baby: { label: 'Palmerita', descEs: '¡Ya caramelizó su hojaldre! Sigue practicando cada día.' },
    kid: { label: 'Peque', descEs: 'Dulce y crujiente con destellos propios. ¡Camino a Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Un clásico irresistible de las onces.' },
    adult: { label: 'Maestro', descEs: 'Corazón maestro con aura dorada. ¡Eres imparable!' },
  },
  liberal: {
    egg: { label: 'Arequipe', descEs: 'Nace como una gotita de arequipe. ¡Reúne 150 XP para formar tu Liberal!' },
    baby: { label: 'Mini', descEs: '¡Ya luce su glaseado rojo escarchado! Sigue practicando.' },
    kid: { label: 'Peque', descEs: 'Relleno de arequipe y lleno de energía. ¡Camino a Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! El rey rojo de la vitrina.' },
    adult: { label: 'Maestro', descEs: 'Liberal leyenda con aura dorada. ¡Imparable!' },
  },
  aguacate: {
    egg: { label: 'Pepita', descEs: 'Nace como una pepita de aguacate. ¡Reúne 150 XP para verlo brotar!' },
    baby: { label: 'Mini Hass', descEs: '¡Ya tomó forma cremosa de aguacate! Sigue sumando XP.' },
    kid: { label: 'Peque', descEs: 'Verde brillante y lleno de energía. ¡Camino a Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! El favorito de todos los desayunos.' },
    adult: { label: 'Maestro', descEs: 'Aguacate maestro con aura dorada. ¡Imparable!' },
  },
  mazorca: {
    egg: { label: 'Granito', descEs: 'Nace como un granito dorado. ¡Reúne 150 XP para que crezca la Mazorca!' },
    baby: { label: 'Mazorquita', descEs: '¡Ya asomaron sus hojitas verdes! Sigue practicando.' },
    kid: { label: 'Peque', descEs: 'Doradita y alegre. ¡Camino a etapa Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Lista para conquistar cada isla.' },
    adult: { label: 'Maestra', descEs: 'Mazorca maestra con aura dorada. ¡Imparable!' },
  },
  platano: {
    egg: { label: 'Tajadita', descEs: 'Nace como una tajadita dulce. ¡Reúne 150 XP para ver el Plátano!' },
    baby: { label: 'Platanito', descEs: '¡Doradito y lleno de ritmo! Sigue practicando cada día.' },
    kid: { label: 'Peque', descEs: 'Cada vez más dulce y brillante. ¡Camino a Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Sabor colombiano al 100%.' },
    adult: { label: 'Maestro', descEs: 'Plátano leyenda con aura dorada. ¡Imparable!' },
  },
  tamalito: {
    egg: { label: 'Hojita', descEs: 'Nace envuelto en su hojita de plátano. ¡Reúne 150 XP para abrir el Tamalito!' },
    baby: { label: 'Tamalito', descEs: '¡Ya tiene su cabuya tradicional! Sigue practicando inglés.' },
    kid: { label: 'Peque', descEs: 'Calientito y con energía de domingo. ¡Camino a Joven!' },
    teen: { label: 'Joven', descEs: '¡Ya es joven! Orgullo tolimense imparable.' },
    adult: { label: 'Maestro', descEs: 'Tamalito leyenda con aura dorada. ¡Eres imparable!' },
  },
};

/** Etiqueta y descripción evolutiva adaptada al origen gastronómico de cada uno de los 10 Baki. */
export function stageCopyForShape(stage: PetStage, bakiShape?: BakiShapeId): { label: string; descEs: string } {
  if (bakiShape && SHAPE_STAGE_COPY[bakiShape]) return SHAPE_STAGE_COPY[bakiShape][stage];
  const found = PET_STAGES.find((s) => s.id === stage) ?? PET_STAGES[0]!;
  return { label: found.label, descEs: found.descEs };
}

/** Etapa de la mascota según la XP total del jugador, con el progreso hacia la siguiente. */
export function petStageForXp(xp: number) {
  let i = 0;
  while (i < PET_STAGES.length - 1 && xp >= PET_STAGES[i + 1]!.minXp) i++;
  const current = PET_STAGES[i]!;
  const next = PET_STAGES[i + 1];
  const progress = next ? Math.max(0, Math.min(1, (xp - current.minXp) / (next.minXp - current.minXp))) : 1;
  return { stage: current.id, index: i, current, next, progress, xpToNext: next ? Math.max(0, next.minXp - xp) : 0 };
}

/** Colores base sugeridos al cambiar la silueta del muñeco (sin nombres predefinidos). */
export const SPECIES_PRESET_COLORS: Record<
  PetSpecies,
  {
    bodyColor: string;
    bellyColor: string;
    taglineEs: string;
    defaultPersonality: PetPersonality;
    defaultCatchphrase: string;
    defaultPitch: number;
  }
> = {
  puff: {
    bodyColor: '#FFE0C8',
    bellyColor: '#FF4F79',
    taglineEs: 'Silueta Chibi Redondita con zapatitos y cristal de voz',
    defaultPersonality: 'energetic',
    defaultCatchphrase: 'Let’s go!',
    defaultPitch: 1.2,
  },
  cat: {
    bodyColor: '#FFD59A',
    bellyColor: '#FF4F79',
    taglineEs: 'Silueta Felina 3D con orejas puntiagudas y cola animada',
    defaultPersonality: 'sassy',
    defaultCatchphrase: 'Purr-fect English!',
    defaultPitch: 1.18,
  },
  dragon: {
    bodyColor: '#9EE6C4',
    bellyColor: '#F2A900',
    taglineEs: 'Silueta Alada 3D con cuernitos dorados y alitas',
    defaultPersonality: 'genius',
    defaultCatchphrase: 'Fire up that fluency!',
    defaultPitch: 0.92,
  },
  bear: {
    bodyColor: '#A9B9FF',
    bellyColor: '#5B5BD6',
    taglineEs: 'Silueta Alpina 3D con orejas redondas y hocico esculpido',
    defaultPersonality: 'chill',
    defaultCatchphrase: 'Stay cool and speak on!',
    defaultPitch: 0.85,
  },
  fox: {
    bodyColor: '#FFB27A',
    bellyColor: '#E63946',
    taglineEs: 'Zorro explorador con orejas en punta y cola esponjosa',
    defaultPersonality: 'sassy',
    defaultCatchphrase: 'Too easy!',
    defaultPitch: 1.12,
  },
  shark: {
    bodyColor: '#8FB8FF',
    bellyColor: '#2B3B5C',
    taglineEs: 'Grumete de los mares con aleta, cola y colmillitos',
    defaultPersonality: 'energetic',
    defaultCatchphrase: 'Full speed ahead!',
    defaultPitch: 1.0,
  },
  bunny: {
    bodyColor: '#C9B5FF',
    bellyColor: '#9B5DE5',
    taglineEs: 'Silueta Lunar 3D con orejas largas que rebotan al hablar',
    defaultPersonality: 'sweet',
    defaultCatchphrase: 'Hop into action!',
    defaultPitch: 1.24,
  },
  penguin: {
    bodyColor: '#4B5D7A',
    bellyColor: '#38BDF8',
    taglineEs: 'Pingüino redondito con pico naranja y aletas que aplauden',
    defaultPersonality: 'chill',
    defaultCatchphrase: 'Cool as ice!',
    defaultPitch: 1.06,
  },
  frog: {
    bodyColor: '#8BD17C',
    bellyColor: '#F59E0B',
    taglineEs: 'Ranita saltarina con ojos saltones y sonrisa ancha',
    defaultPersonality: 'energetic',
    defaultCatchphrase: 'Ribbit, let’s go!',
    defaultPitch: 1.15,
  },
  panda: {
    bodyColor: '#F7F5EE',
    bellyColor: '#16A34A',
    taglineEs: 'Panda dormilón con antifaz negro y orejitas redondas',
    defaultPersonality: 'chill',
    defaultCatchphrase: 'Bamboo and English!',
    defaultPitch: 0.95,
  },
  chick: {
    bodyColor: '#FFE066',
    bellyColor: '#FB923C',
    taglineEs: 'Pollito con copete, piquito y alitas que aletean',
    defaultPersonality: 'sweet',
    defaultCatchphrase: 'Tweet tweet!',
    defaultPitch: 1.3,
  },
  hamster: {
    bodyColor: '#F2B880',
    bellyColor: '#E11D48',
    taglineEs: 'Hámster de mofletes gorditos y orejitas redondas',
    defaultPersonality: 'energetic',
    defaultCatchphrase: 'Snack time!',
    defaultPitch: 1.26,
  },
  axolotl: {
    bodyColor: '#FFB3D1',
    bellyColor: '#7C3AED',
    taglineEs: 'Ajolote sonriente con branquias de colores y colita',
    defaultPersonality: 'sweet',
    defaultCatchphrase: 'Splash into English!',
    defaultPitch: 1.18,
  },
};

export const SPECIES: Array<{
  id: PetSpecies;
  label: string;
  subtitleEs: string;
  glyph: string;
  unlockLevel: number;
}> = [
  { id: 'puff', label: 'Chibi Redondo', subtitleEs: 'Clásico compacto', glyph: 'species-puff', unlockLevel: 1 },
  { id: 'cat', label: 'Orejitas Felinas', subtitleEs: 'Con cola 3D', glyph: 'species-cat', unlockLevel: 1 },
  { id: 'dragon', label: 'Guardián Alado', subtitleEs: 'Con alas y cuernos', glyph: 'species-dragon', unlockLevel: 1 },
  { id: 'bear', label: 'Montañero', subtitleEs: 'Orejas redondas', glyph: 'species-bear', unlockLevel: 1 },
  { id: 'bunny', label: 'Viajero Lunar', subtitleEs: 'Orejas largas', glyph: 'species-bunny', unlockLevel: 1 },
  { id: 'fox', label: 'Zorro Explorador', subtitleEs: 'Cola esponjosa', glyph: 'species-fox', unlockLevel: 2 },
  { id: 'shark', label: 'Tiburón Grumete', subtitleEs: 'Aleta y colmillitos', glyph: 'species-shark', unlockLevel: 3 },
  { id: 'penguin', label: 'Pingüino', subtitleEs: 'Aletas y pico', glyph: 'species-penguin', unlockLevel: 1 },
  { id: 'frog', label: 'Ranita', subtitleEs: 'Ojos saltones', glyph: 'species-frog', unlockLevel: 1 },
  { id: 'panda', label: 'Panda', subtitleEs: 'Antifaz negro', glyph: 'species-panda', unlockLevel: 1 },
  { id: 'chick', label: 'Pollito', subtitleEs: 'Copete y alitas', glyph: 'species-chick', unlockLevel: 1 },
  { id: 'hamster', label: 'Hámster', subtitleEs: 'Mofletes gorditos', glyph: 'species-hamster', unlockLevel: 1 },
  { id: 'axolotl', label: 'Ajolote', subtitleEs: 'Branquias de colores', glyph: 'species-axolotl', unlockLevel: 2 },
];

/** 10 Modelos 3D de Cabello para el Creador Tomodachi Life. */

/** 10 Modelos 3D de Ojos para el Creador Tomodachi Life. */
export const EYE_STYLES: Array<{ id: EyeStyle; label: string }> = [
  { id: 'almond', label: 'Almendrados' },
  { id: 'lashes', label: 'Con pestañas' },
  { id: 'bright', label: 'Expresivos' },
  { id: 'narrow', label: 'Rasgados' },
  { id: 'droopy', label: 'Caídos' },
  { id: 'calm', label: 'Tranquilos' },
  { id: 'round', label: 'Clásicos' },
  { id: 'sparkle', label: 'Estrellados' },
  { id: 'happy', label: 'Arcos ^^' },
  { id: 'wink', label: 'Guiño ;)' },
  { id: 'fierce', label: 'Valientes' },
  { id: 'anime', label: 'Kawaii Grandes' },
  { id: 'sleepy', label: 'Soñolientos' },
  { id: 'heart', label: 'Corazones' },
  { id: 'cool', label: 'Mirada Cool' },
  { id: 'starry', label: 'Pupila Sol' },
];

/** 10 Modelos 3D de Cejas para el Creador Tomodachi Life. */
export const BROW_STYLES: Array<{ id: BrowStyle; label: string; glyph: string }> = [
  { id: 'soft', label: 'Suaves', glyph: 'brow-soft' },
  { id: 'bold', label: 'Cejotas Mii', glyph: 'brow-bold' },
  { id: 'hero', label: 'Valientes', glyph: 'brow-hero' },
  { id: 'worried', label: 'Tiernas', glyph: 'brow-worried' },
  { id: 'raised', label: 'Arqueadas', glyph: 'brow-raised' },
  { id: 'dot', label: 'Puntitos 3D', glyph: 'brow-dot' },
  { id: 'unibrow', label: 'Uniceja', glyph: 'brow-unibrow' },
  { id: 'slit', label: 'Corte Urbano', glyph: 'brow-slit' },
  { id: 'short', label: 'Finas Cortas', glyph: 'brow-short' },
  { id: 'none', label: 'Sin Cejas', glyph: 'brow-none' },
];

/** 10 Modelos 3D de Boca para el Creador Tomodachi Life. */
export const MOUTH_STYLES: Array<{ id: MouthStyle; label: string; glyph: string }> = [
  { id: 'smile', label: 'Sonrisa', glyph: 'mouth-smile' },
  { id: 'cat', label: 'Felina :3', glyph: 'mouth-cat' },
  { id: 'grin', label: 'Dientes :D', glyph: 'mouth-grin' },
  { id: 'smirk', label: 'Confiada', glyph: 'mouth-smirk' },
  { id: 'o', label: 'Asombro :O', glyph: 'mouth-o' },
  { id: 'tongue', label: 'Lengüita :P', glyph: 'mouth-tongue' },
  { id: 'fangs', label: 'Colmillitos', glyph: 'mouth-fangs' },
  { id: 'pout', label: 'Puchero', glyph: 'mouth-pout' },
  { id: 'wavy', label: 'Ondulada ~', glyph: 'mouth-wavy' },
  { id: 'kiss', label: 'Besito 3', glyph: 'mouth-kiss' },
  { id: 'line', label: 'Seria', glyph: 'mouth-smile' },
  { id: 'small', label: 'Pequeña', glyph: 'mouth-smile' },
  { id: 'lips', label: 'Labios', glyph: 'mouth-kiss' },
  { id: 'teeth', label: 'Sonrisa amplia', glyph: 'mouth-grin' },
  { id: 'laugh', label: 'Carcajada', glyph: 'mouth-grin' },
];

/** 10 Modelos 3D de Mejillas y Rasgos Faciales para el Creador Tomodachi Life. */
export const BLUSH_STYLES: Array<{ id: BlushStyle; label: string; glyph: string }> = [
  { id: 'pink', label: 'Rubor Rosa', glyph: 'blush-pink' },
  { id: 'peach', label: 'Durazno', glyph: 'blush-peach' },
  { id: 'freckles', label: 'Pequitas 3D', glyph: 'blush-freckles' },
  { id: 'star', label: 'Estrellitas', glyph: 'blush-star' },
  { id: 'hearts', label: 'Corazones', glyph: 'blush-hearts' },
  { id: 'bandaid', label: 'Curita Cairn', glyph: 'blush-bandaid' },
  { id: 'whiskers', label: 'Bigotitos', glyph: 'blush-whiskers' },
  { id: 'stripes', label: 'Pintura Cumbre', glyph: 'blush-stripes' },
  { id: 'dimples', label: 'Hoyuelos', glyph: 'blush-dimples' },
  { id: 'none', label: 'Rostro Limpio', glyph: 'blush-none' },
];

export const BODY_SCALES: Array<{ id: BodyScale; label: string; glyph: string }> = [
  { id: 'normal', label: 'Balanceado', glyph: 'scale-normal' },
  { id: 'chibi', label: 'Chibi Cabezón', glyph: 'scale-chibi' },
  { id: 'chubby', label: 'Redondito', glyph: 'scale-chubby' },
  { id: 'tall', label: 'Alto Esbelto', glyph: 'scale-tall' },
];

export const PERSONALITIES: Array<{
  id: PetPersonality;
  labelEs: string;
  glyph: string;
  descEs: string;
}> = [
  {
    id: 'energetic',
    labelEs: 'Hiperactivo',
    glyph: 'bolt',
    descEs: 'Salta el doble de alto cuando aciertas y te anima a romper récords.',
  },
  {
    id: 'sassy',
    labelEs: 'Temperamental',
    glyph: 'anger',
    descEs: 'Al estilo Tomodachi: si fallas se enoja y echa humo cómico para que te concentres.',
  },
  {
    id: 'sweet',
    labelEs: 'Amoroso',
    glyph: 'heart',
    descEs: 'Adora que lo acaricien, lanza corazones 3D y te consuela si te equivocas.',
  },
  {
    id: 'chill',
    labelEs: 'Dormilón Zen',
    glyph: 'moon',
    descEs: 'Súper relajado; cuando baja su energía bosteza y se echa una siestecita con Zzz.',
  },
  {
    id: 'genius',
    labelEs: 'Sabio Pro',
    glyph: 'bulb',
    descEs: 'Obsesionado con el inglés nativo; celebra cada acierto como un científico.',
  },
];

export const VOICE_PRESETS: Array<{
  id: string;
  labelEs: string;
  glyph: string;
  pitch: number;
  rate: number;
}> = [
  { id: 'cute', labelEs: 'Aguda Chibi', glyph: 'balloon', pitch: 1.35, rate: 1.05 },
  { id: 'normal', labelEs: 'Natural', glyph: 'mic', pitch: 1.05, rate: 0.98 },
  { id: 'hyper', labelEs: 'Veloz Entusiasta', glyph: 'bolt', pitch: 1.26, rate: 1.16 },
  { id: 'deep', labelEs: 'Grave Heroica', glyph: 'megaphone', pitch: 0.78, rate: 0.92 },
  { id: 'sleepy', labelEs: 'Suave Zen', glyph: 'moon', pitch: 0.92, rate: 0.84 },
];

export const SUGGESTED_CATCHPHRASES = [
  'Booyah!',
  'Piece of cake!',
  'Easy peasy!',
  'Slay that English!',
  'Let’s gooo!',
  'Spot on!',
];

/** 10 Modelos 3D de Gorros y Accesorios. */
export const ACCESSORIES: Array<{
  id: AccessoryId;
  label: string;
  glyph: string;
  unlockLevel: number;
  collection?: CollectionId;
}> = [
  { id: 'none', label: 'Sin Gorro', glyph: 'clear', unlockLevel: 1 },
  { id: 'crown', label: 'Corona Real', glyph: 'crown', unlockLevel: 1 },
  { id: 'beret', label: 'Boina Artista', glyph: 'beret', unlockLevel: 1 },
  { id: 'cap', label: 'Gorra Urbana', glyph: 'cap', unlockLevel: 1 },
  { id: 'bow', label: 'Moño Gigante', glyph: 'bow', unlockLevel: 1 },
  { id: 'glasses', label: 'Gafas Redondas', glyph: 'glasses', unlockLevel: 1 },
  { id: 'headphones', label: 'Audífonos', glyph: 'headphones', unlockLevel: 1 },
  { id: 'wizard', label: 'Sombrero Mago', glyph: 'wizard', unlockLevel: 1 },
  { id: 'halo', label: 'Aureola 3D', glyph: 'halo', unlockLevel: 1 },
  { id: 'flower', label: 'Flor Alpina', glyph: 'flower', unlockLevel: 1 },
  { id: 'strawhat', label: 'Sombrero de Paja', glyph: 'strawhat', unlockLevel: 2, collection: 'pirate' },
  { id: 'bandana', label: 'Pañuelo Pirata', glyph: 'bandana', unlockLevel: 2, collection: 'pirate' },
  { id: 'eyepatch', label: 'Parche Valiente', glyph: 'eyepatch', unlockLevel: 3, collection: 'pirate' },
  { id: 'captain', label: 'Gorro de Capitán', glyph: 'captain', unlockLevel: 4, collection: 'pirate' },
  { id: 'beanie', label: 'Gorro de Lana', glyph: 'cap', unlockLevel: 1 },
  { id: 'grad', label: 'Birrete', glyph: 'crown', unlockLevel: 1 },
  { id: 'tophat', label: 'Sombrero de Copa', glyph: 'wizard', unlockLevel: 2 },
  { id: 'cowboy', label: 'Sombrero Vaquero', glyph: 'strawhat', unlockLevel: 2 },
  { id: 'jester', label: 'Gorro de Bufón', glyph: 'wizard', unlockLevel: 1 },
  { id: 'chefhat', label: 'Gorro de Chef', glyph: 'cap', unlockLevel: 1 },
  { id: 'propeller', label: 'Gorra con Hélice', glyph: 'cap', unlockLevel: 1 },
  { id: 'party', label: 'Gorro de Fiesta', glyph: 'wizard', unlockLevel: 1 },
  { id: 'sprout', label: 'Brotecito', glyph: 'flower', unlockLevel: 1 },
  { id: 'tiara', label: 'Tiara Brillante', glyph: 'crown', unlockLevel: 2 },
  { id: 'santa', label: 'Gorro Navideño', glyph: 'wizard', unlockLevel: 2 },
  { id: 'mushroom', label: 'Sombrero Seta', glyph: 'strawhat', unlockLevel: 3 },
];

export const NECK_ITEMS: Array<{ id: NeckItemId; label: string; unlockLevel: number }> = [
  { id: 'none', label: 'Nada', unlockLevel: 1 },
  { id: 'bow', label: 'Lazo', unlockLevel: 1 },
  { id: 'bell', label: 'Cascabel', unlockLevel: 1 },
  { id: 'bandana', label: 'Pañoleta', unlockLevel: 1 },
  { id: 'bowtie', label: 'Pajarita', unlockLevel: 1 },
  { id: 'lei', label: 'Collar de flores', unlockLevel: 2 },
  { id: 'pearls', label: 'Perlas', unlockLevel: 2 },
  { id: 'medal', label: 'Medalla', unlockLevel: 3 },
];

export const HELD_ITEMS: Array<{ id: HeldItemId; label: string; unlockLevel: number }> = [
  { id: 'none', label: 'Nada', unlockLevel: 1 },
  { id: 'balloon', label: 'Globo', unlockLevel: 1 },
  { id: 'lollipop', label: 'Piruleta', unlockLevel: 1 },
  { id: 'flower', label: 'Flor', unlockLevel: 1 },
  { id: 'icecream', label: 'Helado', unlockLevel: 1 },
  { id: 'teddy', label: 'Osito', unlockLevel: 2 },
  { id: 'wand', label: 'Varita', unlockLevel: 2 },
  { id: 'microphone', label: 'Micrófono', unlockLevel: 2 },
  { id: 'flag', label: 'Banderín', unlockLevel: 3 },
  { id: 'umbrella', label: 'Paraguas', unlockLevel: 3 },
];

export const BACK_ITEMS: Array<{ id: BackItemId; label: string; unlockLevel: number }> = [
  { id: 'none', label: 'Nada', unlockLevel: 1 },
  { id: 'angel', label: 'Alas de ángel', unlockLevel: 1 },
  { id: 'butterfly', label: 'Alas de mariposa', unlockLevel: 1 },
  { id: 'backpack', label: 'Mochila', unlockLevel: 1 },
  { id: 'cape', label: 'Capa', unlockLevel: 1 },
  { id: 'bat', label: 'Alas de murciélago', unlockLevel: 2 },
  { id: 'fairy', label: 'Alas de hada', unlockLevel: 2 },
  { id: 'shell', label: 'Caparazón', unlockLevel: 3 },
  { id: 'jetpack', label: 'Mochila cohete', unlockLevel: 4 },
];

export const PATTERNS: Array<{ id: PatternId; label: string }> = [
  { id: 'none', label: 'Liso' },
  { id: 'spots', label: 'Manchas' },
  { id: 'hearts', label: 'Corazones' },
  { id: 'stars', label: 'Estrellas' },
  { id: 'stripes', label: 'Rayas' },
  { id: 'patch', label: 'Parche' },
];

export const PATTERN_COLORS = ['#FFFFFF', '#3B2A20', '#FF7AA8', '#FFD43B', '#7C5CFF', '#38BDF8', '#22C55E', '#F97316'];

export interface FoodItem {
  id: string;
  glyph: string;
  name: string;
  cost: number;
  fullness: number;
  energy: number;
  happiness: number;
}

export const FOODS: FoodItem[] = [
  { id: 'apple', glyph: 'apple', name: 'Apple', cost: 8, fullness: 16, energy: 2, happiness: 4 },
  { id: 'tea', glyph: 'tea', name: 'Royal Tea', cost: 12, fullness: 6, energy: 24, happiness: 5 },
  { id: 'onigiri', glyph: 'onigiri', name: 'Rice Ball', cost: 15, fullness: 26, energy: 6, happiness: 8 },
  { id: 'taco', glyph: 'taco', name: 'Crunchy Taco', cost: 18, fullness: 32, energy: 8, happiness: 9 },
  { id: 'meat', glyph: 'meat', name: 'Pirate Feast', cost: 26, fullness: 48, energy: 14, happiness: 14 },
  { id: 'cake', glyph: 'cake', name: 'Star Cake', cost: 30, fullness: 24, energy: 12, happiness: 26 },
];

const MIN_STAT = 8;

export function clampStat(n: number): number {
  return Math.max(MIN_STAT, Math.min(100, Math.round(n)));
}

/** Bajada suave por horas transcurridas (no baja de MIN_STAT; si duerme recarga energía). */
export function applyDecay(stats: PetStats, now = Date.now()): PetStats {
  const hours = Math.max(0, (now - stats.lastUpdated) / 3_600_000);
  const baseClean = typeof stats.cleanliness === 'number' ? stats.cleanliness : 92;
  const sleeping = Boolean(stats.sleeping);
  if (hours < 0.02) {
    return { ...stats, cleanliness: baseClean, sleeping };
  }
  return {
    fullness: clampStat(stats.fullness - hours * (sleeping ? 1.2 : 2.6)),
    energy: sleeping
      ? clampStat(stats.energy + hours * 14)
      : clampStat(stats.energy - hours * 1.4),
    happiness: clampStat(stats.happiness - hours * (sleeping ? 0.6 : 1.8)),
    cleanliness: clampStat(baseClean - hours * (sleeping ? 0.6 : 1.8)),
    sleeping,
    lastUpdated: now,
  };
}

export function getMood(stats: PetStats): PetMood {
  if (stats.sleeping) return 'sleepy';
  if (stats.fullness < 25) return 'hungry';
  if (stats.energy < 32) return 'sleepy';
  if (stats.happiness < 30) return 'sad';
  if (stats.happiness >= 70 && stats.fullness >= 45) return 'happy';
  return 'ok';
}

export const MOOD_META: Record<
  PetMood,
  { glyph: string; labelEs: string; badgeBg: string; badgeColor: string }
> = {
  happy: { glyph: 'face-happy', labelEs: '¡Súper feliz!', badgeBg: '#E8FAF0', badgeColor: '#15803D' },
  ok: { glyph: 'face-ok', labelEs: 'Listo para explorar', badgeBg: '#EBF4FF', badgeColor: '#007AFF' },
  hungry: { glyph: 'face-hungry', labelEs: 'Con apetito', badgeBg: '#FFF4E3', badgeColor: '#D97706' },
  sleepy: { glyph: 'face-sleepy', labelEs: 'Dormid@ (Zzz)', badgeBg: '#F1F5FB', badgeColor: '#475569' },
  sad: { glyph: 'face-sad', labelEs: 'Necesita mimos', badgeBg: '#F3E8FF', badgeColor: '#6D28D9' },
  angry: { glyph: 'face-angry', labelEs: '¡Enojad@ por el fallo!', badgeBg: '#FFE4E6', badgeColor: '#BE123C' },
  rage: { glyph: 'face-rage', labelEs: '¡Ira total!', badgeBg: '#FFD1D6', badgeColor: '#9F1239' },
  love: { glyph: 'face-love', labelEs: '¡Feliz con tus caricias!', badgeBg: '#FCE7F3', badgeColor: '#BE185D' },
  eating: { glyph: 'face-eating', labelEs: '¡Comiendo delicioso!', badgeBg: '#FEF3C7', badgeColor: '#B45309' },
  celebrate: { glyph: 'face-celebrate', labelEs: '¡Celebrando tu acierto!', badgeBg: '#DCFCE7', badgeColor: '#15803D' },
  oops: { glyph: 'face-sad', labelEs: '¡Ups! Casi…', badgeBg: '#E0F2FE', badgeColor: '#0369A1' },
};

export function moodMessage(
  rawName: string,
  mood: PetMood,
  catchphrase?: string
): { en: string; es: string } {
  const name = displayPetName(rawName);
  const tag = catchphrase?.trim() ? ` ${catchphrase.trim()}` : '';
  switch (mood) {
    case 'angry':
      return {
        en: `Hey! Watch out for that trap! Focus!${tag}`,
        es: `${name} se enojó por ese error. ¡Acarícialo en 3D o acierta la siguiente!`,
      };
    case 'rage':
      return {
        en: `GRRR! Come on, we know this one! Don't give up!${tag}`,
        es: `¡${name} echa humo cómico de coraje! Acarícialo en 3D para calmarlo.`,
      };
    case 'love':
      return {
        en: `Aww, that tickles! You're the best partner ever!${tag}`,
        es: `${name} está feliz con tus caricias.`,
      };
    case 'eating':
      return {
        en: `Nom nom nom! Delicious! I'm full of power now!${tag}`,
        es: `¡Qué rico! ${name} recuperó energías comiendo.`,
      };
    case 'celebrate':
      return {
        en: `YES! Nailed it! You're unstoppable today!${tag}`,
        es: `¡${name} celebra tu respuesta correcta!`,
      };
    case 'hungry':
      return {
        en: `I'm sooo hungry! Can you feed me a snack?${tag}`,
        es: `${name} tiene hambre. Dale algo de comer para animarlo.`,
      };
    case 'sleepy':
      return {
        en: `Zzz... Dreaming in English... tap my dream bubble!${tag}`,
        es: `${name} se quedó dormid@ porque su energía bajó. ¡Toca su burbuja de sueño para ver qué sueña!`,
      };
    case 'sad':
      return {
        en: `I missed you! Pet me or let's play a game!${tag}`,
        es: `${name} necesita que lo acaricies en 3D o juegues con él.`,
      };
    case 'happy':
      return {
        en: `I'm feeling great! Let's conquer the next island!${tag}`,
        es: `${name} está lleno de alegría para tu próxima misión.`,
      };
    default:
      return {
        en: `Hey! Which island are we exploring today?${tag}`,
        es: `Toca a ${name} para acariciarlo o elige una isla para practicar.`,
      };
  }
}

/**
 * Normaliza una mascota guardada: las siluetas humanas que existían antes se convierten en chibi
 * (conservando nombre, personalidad, voz y prendas).
 */
export function normalizePet(c: PetConfig): PetConfig {
  if (PET_SPECIES_IDS.includes(c.species)) return c;
  const preset = SPECIES_PRESET_COLORS.puff;
  return { ...c, species: 'puff', bodyColor: preset.bodyColor, bellyColor: c.bellyColor || preset.bellyColor };
}

/** Genera una combinación aleatoria súper expresiva al estilo Tomodachi Life (conserva el nombre del usuario). */
export function randomizeTomodachiPet(keepName?: string): PetConfig {
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]!;
  const sp = pick(SPECIES).id;
  const voice = pick(VOICE_PRESETS);
  return {
    name: keepName ?? '',
    customNamed: Boolean(keepName && keepName.trim().length > 0),
    species: sp,
    bodyColor: Math.random() < 0.5 ? SPECIES_PRESET_COLORS[sp].bodyColor : pick(BODY_COLORS),
    bellyColor: pick(BELLY_COLORS),
    eyeStyle: pick(EYE_STYLES).id,
    browStyle: pick(BROW_STYLES).id,
    mouthStyle: pick(MOUTH_STYLES).id,
    blushStyle: pick(BLUSH_STYLES).id,
    bodyScale: pick(BODY_SCALES).id,
    accessory: pick(ACCESSORIES.filter((a) => a.unlockLevel <= 1)).id,
    personality: pick(PERSONALITIES).id,
    voicePitch: voice.pitch,
    voiceRate: voice.rate,
    catchphrase: pick(SUGGESTED_CATCHPHRASES),
    habitatProp: 'campfire',
    outfit: pick(OUTFITS.filter((o) => o.cost === 0)).id,
    glasses: Math.random() < 0.3 ? pick(GLASSES).id : 'none',
    eyeColor: pick(EYE_COLORS),
  };
}

export interface HabitatPropItem {
  id: HabitatPropId;
  nameEs: string;
  descEs: string;
  cost: number;
  accentColor: string;
}

/** Objetos 3D para decorar la isla-santuario del compañero (estilo Cairn + Tomodachi Life). */
export const HABITAT_PROPS: HabitatPropItem[] = [
  {
    id: 'campfire',
    nameEs: 'Fogata Alpina Cairn',
    descEs: 'Piedras talladas y fuego cálido 3D que ilumina la roca.',
    cost: 0,
    accentColor: '#FF7A1A',
  },
  {
    id: 'boombox',
    nameEs: 'Radio Lo-Fi Retro',
    descEs: 'Parlantes 3D que vibran al ritmo cuando tu mascota habla.',
    cost: 15,
    accentColor: '#3B82F6',
  },
  {
    id: 'bonsai',
    nameEs: 'Pino Bonsai de Cumbre',
    descEs: 'Arbolito alpino cel-shaded en maceta de cerámica.',
    cost: 22,
    accentColor: '#16A34A',
  },
  {
    id: 'treasure',
    nameEs: 'Cofre de Gemas Reales',
    descEs: 'Cofre 3D abierto con cristales y lingotes brillantes.',
    cost: 28,
    accentColor: '#EAB308',
  },
  {
    id: 'telescope',
    nameEs: 'Telescopio Estelar',
    descEs: 'Telescopio de bronce sobre trípode para explorar nuevas islas.',
    cost: 35,
    accentColor: '#8B5CF6',
  },
  {
    id: 'none',
    nameEs: 'Isla Despejada',
    descEs: 'Solo la roca flotante minimalista sin objetos.',
    cost: 0,
    accentColor: '#64748B',
  },
];

export interface TomodachiDream {
  id: string;
  sceneType: 'coffee_cloud' | 'cairn_peak' | 'taco_rain' | 'vinyl_concert' | 'star_crown';
  titleEs: string;
  dreamBubbleEn: string;
  questionEs: string;
  options: [string, string, string];
  correctIndex: number;
  explanationEs: string;
  rewardCoins: number;
  rewardXp: number;
}

/**
 * Mini-retos de "Espiar la Burbuja de Sueño" inspirados en Tomodachi Life:
 * Cuando la mascota duerme, el jugador puede tocar su burbuja 3D y adivinar qué sueña en inglés.
 */
export const TOMODACHI_DREAMS: TomodachiDream[] = [
  {
    id: 'dream-cairn-peak',
    sceneType: 'cairn_peak',
    titleEs: 'Sueño #1 · La Cumbre de Cairn',
    dreamBubbleEn: '“I shouldn’t put off climbing this giant mountain until tomorrow... Pass me the rope!”',
    questionEs: '¿Qué está diciendo tu mascota dormida en su sueño alpino?',
    options: [
      'Que no debe posponer escalar la montaña para mañana',
      'Que quiere apagar la fogata de la montaña hoy',
      'Que perdió su cuerda bajando de la isla',
    ],
    correctIndex: 0,
    explanationEs: '¡Exacto! "Put off" significa posponer o aplazar algo.',
    rewardCoins: 18,
    rewardXp: 25,
  },
  {
    id: 'dream-coffee-cloud',
    sceneType: 'coffee_cloud',
    titleEs: 'Sueño #2 · Cafetería en las Nubes',
    dreamBubbleEn: '“Excuse me, barista! Could I grab a giant oat latte on the house? I’m totally broke in this dream!”',
    questionEs: 'En este sueño surrealista, ¿cómo quiere conseguir su café gigante?',
    options: [
      'Quiere llevarlo a su casa flotante',
      'Lo pide gratis ("on the house") porque no tiene dinero ("broke")',
      'Quiere prepararlo él mismo encima del tejado',
    ],
    correctIndex: 1,
    explanationEs: '¡Brillante! "On the house" = invita la casa (gratis), y "broke" = sin un centavo.',
    rewardCoins: 18,
    rewardXp: 25,
  },
  {
    id: 'dream-taco-rain',
    sceneType: 'taco_rain',
    titleEs: 'Sueño #3 · Tormenta de Tacos Dorados',
    dreamBubbleEn: '“Hold your horses! Don’t eat the clouds yet, wait for the golden tacos to land!”',
    questionEs: '¿Qué te pide tu mascota cuando dice "Hold your horses!" en el sueño?',
    options: [
      'Que sujetes unos caballos voladores',
      'Que tengas paciencia / esperes un momento antes de comer',
      'Que corras más rápido hacia los tacos',
    ],
    correctIndex: 1,
    explanationEs: '¡Genial! "Hold your horses" es el modismo clásico para decir "¡Espera un momento / calma!".',
    rewardCoins: 20,
    rewardXp: 25,
  },
  {
    id: 'dream-vinyl-concert',
    sceneType: 'vinyl_concert',
    titleEs: 'Sueño #4 · Concierto en la Isla Flotante',
    dreamBubbleEn: '“We didn’t rehearse at all, so let’s just play it by ear and rock this stadium!”',
    questionEs: 'Si tu mascota dice "let’s play it by ear" en el escenario, ¿qué harán?',
    options: [
      'Improvisar sobre la marcha sin plan previo',
      'Taparse los oídos por el volumen de la radio',
      'Tocar únicamente con audífonos puestos',
    ],
    correctIndex: 0,
    explanationEs: '¡Eso es! "Play it by ear" significa improvisar según vayan saliendo las cosas.',
    rewardCoins: 20,
    rewardXp: 25,
  },
];

export interface StreakSurpriseGift {
  id: string;
  minStreak: number;
  titleEs: string;
  subtitleEs: string;
  coinsBonus: number;
  unlockProp: HabitatPropId;
  unlockCatchphrase: string;
}

export const STREAK_SURPRISE_GIFTS: StreakSurpriseGift[] = [
  {
    id: 'gift-welcome',
    minStreak: 0,
    titleEs: 'Regalo de Bienvenida',
    subtitleEs: 'Un obsequio inicial de tu Baki para celebrar tu primer paso.',
    coinsBonus: 20,
    unlockProp: 'boombox',
    unlockCatchphrase: 'Rock and roll!',
  },
  {
    id: 'gift-streak-1',
    minStreak: 1,
    titleEs: 'Llama Encendida',
    subtitleEs: 'Mantén 1 día de racha para ganar monedas y frase nueva.',
    coinsBonus: 25,
    unlockProp: 'bonsai',
    unlockCatchphrase: 'Unstoppable!',
  },
  {
    id: 'gift-streak-3',
    minStreak: 3,
    titleEs: 'Racha Imparable',
    subtitleEs: '3 días seguidos practicando tus islas de inglés.',
    coinsBonus: 40,
    unlockProp: 'treasure',
    unlockCatchphrase: 'Legend in the making!',
  },
  {
    id: 'gift-streak-7',
    minStreak: 7,
    titleEs: 'Semana Perfecta',
    subtitleEs: 'Una semana entera con tu llama encendida junto a tu Baki.',
    coinsBonus: 65,
    unlockProp: 'telescope',
    unlockCatchphrase: 'To the stars and beyond!',
  },
];

/* ------------------------------------------------------------------ */
/* Ropa y colecciones                                                  */
/* ------------------------------------------------------------------ */

export type CollectionId = 'pirate' | 'mountain' | 'royal';

export const COLLECTIONS: Record<CollectionId, { labelEs: string; descEs: string; glyph: string; color: string }> = {
  pirate: {
    labelEs: 'Tripulación del Mar',
    descEs: 'Sombrero de paja, pañuelo, parche, abrigo de capitán y el barco como casa.',
    glyph: 'anchor',
    color: '#E63946',
  },
  mountain: {
    labelEs: 'Montañeros de Cairn',
    descEs: 'Bufanda, sudadera y cabaña para escalar cumbres de vocabulario.',
    glyph: 'flame',
    color: '#FF7A1A',
  },
  royal: {
    labelEs: 'Academia Real',
    descEs: 'Corona, aureola y castillo en las nubes para los más constantes.',
    glyph: 'crown',
    color: '#7B5CFF',
  },
};

export const OUTFITS: Array<{
  id: OutfitId;
  label: string;
  glyph: string;
  cost: number;
  color: string;
  collection?: CollectionId;
}> = [
  { id: 'none', label: 'Sin ropa', glyph: 'outfit-none', cost: 0, color: '#EDF1F9' },
  { id: 'tshirt', label: 'Camiseta', glyph: 'outfit-hoodie', cost: 0, color: '#2563EB' },
  { id: 'shirttie', label: 'Camisa y corbata', glyph: 'outfit-coat', cost: 0, color: '#1F2A44' },
  { id: 'dress', label: 'Vestido', glyph: 'outfit-sailor', cost: 0, color: '#E11D48' },
  { id: 'overalls', label: 'Overol', glyph: 'outfit-vest', cost: 0, color: '#3B4A6B' },
  { id: 'sweater', label: 'Suéter', glyph: 'outfit-hoodie', cost: 0, color: '#D97706' },
  { id: 'jacket', label: 'Chaqueta', glyph: 'outfit-coat', cost: 0, color: '#16A34A' },
  { id: 'polo', label: 'Polo', glyph: 'outfit-hoodie', cost: 0, color: '#0EA5A0' },
  { id: 'stripes', label: 'Rayas', glyph: 'outfit-sailor', cost: 0, color: '#2563EB' },
  { id: 'blazer', label: 'Blazer escolar', glyph: 'outfit-coat', cost: 0, color: '#1F2A44' },
  { id: 'jersey', label: 'Camiseta deportiva', glyph: 'outfit-hoodie', cost: 0, color: '#E11D48' },
  { id: 'labcoat', label: 'Bata de laboratorio', glyph: 'outfit-coat', cost: 0, color: '#F8FAFC' },
  { id: 'raincoat', label: 'Impermeable', glyph: 'outfit-hoodie', cost: 0, color: '#FACC15' },
  { id: 'tank', label: 'Tirantes y collar', glyph: 'outfit-vest', cost: 0, color: '#E11D48' },
  { id: 'chef', label: 'Chef', glyph: 'outfit-coat', cost: 0, color: '#FFFFFF' },
  { id: 'jester', label: 'Bufón', glyph: 'outfit-vest', cost: 0, color: '#7B3FE4' },
  { id: 'hero', label: 'Superhéroe', glyph: 'outfit-hoodie', cost: 0, color: '#2563EB' },
  { id: 'vest', label: 'Chaleco Pirata', glyph: 'outfit-vest', cost: 30, color: '#E63946', collection: 'pirate' },
  { id: 'sailor', label: 'Marinero', glyph: 'outfit-sailor', cost: 25, color: '#2563EB', collection: 'pirate' },
  { id: 'coat', label: 'Abrigo de Capitán', glyph: 'outfit-coat', cost: 60, color: '#2B3B5C', collection: 'pirate' },
  { id: 'hoodie', label: 'Sudadera Cumbre', glyph: 'outfit-hoodie', cost: 25, color: '#22B567', collection: 'mountain' },
  { id: 'scarf', label: 'Bufanda Alpina', glyph: 'outfit-scarf', cost: 15, color: '#FF7A1A', collection: 'mountain' },
];

/* ------------------------------------------------------------------ */
/* Casa de la mascota                                                  */
/* ------------------------------------------------------------------ */

export type FurnitureSlot = 'bed' | 'floor' | 'light' | 'wall' | 'corner' | 'special';

export interface HouseTier {
  tier: number;
  id: 'tent' | 'cabin' | 'cottage' | 'ship' | 'castle';
  nameEs: string;
  descEs: string;
  glyph: string;
  coinCost: number;
  starCost: number;
  /** Colores de la escena 3D */
  floor: string;
  wall: string;
  trim: string;
  slots: FurnitureSlot[];
}

export const HOUSE_TIERS: HouseTier[] = [
  {
    tier: 0,
    id: 'tent',
    nameEs: 'Campamento del Explorador',
    descEs: 'Una isla con fogata y una carpa. ¡Todo gran viaje empieza aquí!',
    glyph: 'tent',
    coinCost: 0,
    starCost: 0,
    floor: '#7DDB9B',
    wall: '#56D39A',
    trim: '#8F9BB3',
    slots: ['floor', 'corner'],
  },
  {
    tier: 1,
    id: 'cabin',
    nameEs: 'Cabaña de Madera',
    descEs: 'Paredes de troncos, ventana y espacio para una cama y una lámpara.',
    glyph: 'cabin',
    coinCost: 60,
    starCost: 3,
    floor: '#D9A066',
    wall: '#B7743A',
    trim: '#8B5A2B',
    slots: ['bed', 'floor', 'light', 'corner'],
  },
  {
    tier: 2,
    id: 'cottage',
    nameEs: 'Casita del Valle',
    descEs: 'Paredes pastel, cuadros y un rincón de estudio para practicar inglés.',
    glyph: 'cottage',
    coinCost: 150,
    starCost: 8,
    floor: '#F3D9B1',
    wall: '#BFE3FF',
    trim: '#FFFFFF',
    slots: ['bed', 'floor', 'light', 'wall', 'corner'],
  },
  {
    tier: 3,
    id: 'ship',
    nameEs: 'Barco Pirata',
    descEs: '¡Zarpa con tu tripulación! Cubierta de madera, timón y bandera propia.',
    glyph: 'ship',
    coinCost: 320,
    starCost: 15,
    floor: '#C68B59',
    wall: '#8B5A2B',
    trim: '#F4C44E',
    slots: ['bed', 'floor', 'light', 'wall', 'corner', 'special'],
  },
  {
    tier: 4,
    id: 'castle',
    nameEs: 'Castillo en las Nubes',
    descEs: 'Para leyendas del inglés: torres de cristal, alfombra real y vistas al cielo.',
    glyph: 'castle',
    coinCost: 650,
    starCost: 30,
    floor: '#E8E2FF',
    wall: '#F3F6FC',
    trim: '#C9B5FF',
    slots: ['bed', 'floor', 'light', 'wall', 'corner', 'special'],
  },
];

export interface FurnitureItem {
  id: string;
  slot: FurnitureSlot;
  nameEs: string;
  glyph: string;
  cost: number;
  minTier: number;
  color: string;
  collection?: CollectionId;
  /** Se gana con estrellas de minijuegos en vez de monedas. */
  starCost?: number;
  /** Premio exclusivo de un evento semanal (no se vende). */
  eventOnly?: boolean;
}

export const FURNITURE: FurnitureItem[] = [
  { id: 'rug-round', slot: 'floor', nameEs: 'Alfombra Arcoíris', glyph: 'rug', cost: 15, minTier: 0, color: '#FF7AA2' },
  { id: 'plant-pot', slot: 'corner', nameEs: 'Planta Monstera', glyph: 'plant', cost: 12, minTier: 0, color: '#22B567' },
  { id: 'barrel', slot: 'corner', nameEs: 'Barril de Ron… de Mango', glyph: 'barrel', cost: 18, minTier: 0, color: '#B7743A', collection: 'pirate' },
  { id: 'bed-cozy', slot: 'bed', nameEs: 'Cama Nube', glyph: 'bed', cost: 30, minTier: 1, color: '#4FACFE' },
  { id: 'hammock', slot: 'bed', nameEs: 'Hamaca Marinera', glyph: 'hammock', cost: 40, minTier: 1, color: '#FFC94D', collection: 'pirate' },
  { id: 'lamp-star', slot: 'light', nameEs: 'Lámpara Estrella', glyph: 'lamp', cost: 20, minTier: 1, color: '#FFE08A' },
  { id: 'bookshelf', slot: 'corner', nameEs: 'Librero de Idiomas', glyph: 'bookshelf', cost: 35, minTier: 1, color: '#B7743A' },
  { id: 'desk', slot: 'floor', nameEs: 'Escritorio de Estudio', glyph: 'desk', cost: 45, minTier: 2, color: '#B7743A' },
  { id: 'sofa', slot: 'floor', nameEs: 'Sofá Lavanda', glyph: 'sofa', cost: 50, minTier: 2, color: '#7B5CFF' },
  { id: 'poster', slot: 'wall', nameEs: 'Póster de Montaña', glyph: 'poster', cost: 15, minTier: 2, color: '#4FACFE', collection: 'mountain' },
  { id: 'world-map', slot: 'wall', nameEs: 'Mapa del Tesoro', glyph: 'map', cost: 25, minTier: 2, color: '#FFE9C7', collection: 'pirate' },
  { id: 'globe', slot: 'light', nameEs: 'Globo Terráqueo', glyph: 'globe', cost: 30, minTier: 2, color: '#4FACFE' },
  { id: 'aquarium', slot: 'corner', nameEs: 'Acuario Tropical', glyph: 'aquarium', cost: 0, starCost: 6, minTier: 2, color: '#9FE3FF' },
  { id: 'ship-wheel', slot: 'special', nameEs: 'Timón del Capitán', glyph: 'wheel', cost: 60, minTier: 3, color: '#B7743A', collection: 'pirate' },
  { id: 'jolly-flag', slot: 'special', nameEs: 'Bandera de la Tripulación', glyph: 'flag', cost: 0, starCost: 10, minTier: 3, color: '#2B3B5C', collection: 'pirate' },
  { id: 'treasure', slot: 'special', nameEs: 'Cofre del Tesoro', glyph: 'chest', cost: 90, minTier: 3, color: '#FFC94D', collection: 'pirate' },
  { id: 'trophy', slot: 'wall', nameEs: 'Vitrina de Trofeos', glyph: 'trophy', cost: 0, starCost: 14, minTier: 3, color: '#FFC94D' },
  { id: 'event-parrot', slot: 'corner', nameEs: 'Loro Parlanchín', glyph: 'parrot', cost: 0, minTier: 0, color: '#22B567', eventOnly: true, collection: 'pirate' },
  { id: 'event-arcade', slot: 'floor', nameEs: 'Máquina Arcade', glyph: 'arcade', cost: 0, minTier: 1, color: '#7B5CFF', eventOnly: true },
  { id: 'event-lantern', slot: 'light', nameEs: 'Farolillo de Festival', glyph: 'lantern', cost: 0, minTier: 1, color: '#FF4F81', eventOnly: true },
  { id: 'event-suitcase', slot: 'corner', nameEs: 'Maleta del Viajero', glyph: 'suitcase', cost: 0, minTier: 0, color: '#FF8A3D', eventOnly: true },
  { id: 'royal-crown', slot: 'special', nameEs: 'Trono de la Corona', glyph: 'crown', cost: 200, minTier: 4, color: '#FFC94D', collection: 'royal' },
];

export interface HouseState {
  tier: number;
  owned: string[];
  placed: Partial<Record<FurnitureSlot, string>>;
}

export const DEFAULT_HOUSE: HouseState = { tier: 0, owned: [], placed: {} };

export function findFurniture(id?: string): FurnitureItem | undefined {
  return id ? FURNITURE.find((f) => f.id === id) : undefined;
}

/** Nivel n requiere 50·n·(n−1) XP acumulada (100, 300, 600, 1000…). */
export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelFromXp(xp: number): number {
  let level = 1;
  while (xp >= xpForLevel(level + 1)) level++;
  return level;
}

export function levelProgress(xp: number) {
  const level = levelFromXp(xp);
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, current: xp - base, needed: next - base, ratio: (xp - base) / (next - base) };
}

