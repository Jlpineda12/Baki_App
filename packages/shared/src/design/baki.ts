/**
 * Familia Baki — 10 siluetas flat monocromáticas 100% originales (cero sombras, cero degradados)
 * inspiradas en pastelería, panadería y café:
 * Ponqué (Chocoramo), Empanada, Arepa, Cupcake, Pandebono, Croissant, Torta, Dona, Tinto y Galleta.
 *
 * Cada silueta se distingue en 0.2s por su forma + detalles planos cuidadosamente auditados
 * (repulgue de empanada, mantequilla de arepa, hueco real de dona + chispas, vapor vivo en tinto,
 * mordida en galleta, pliegues de croissant y capacillo de cupcake).
 */

export type BakiShapeId =
  | 'chocoramo'
  | 'empanada'
  | 'arepa'
  | 'cupcake'
  | 'pandebono'
  | 'croissant'
  | 'torta'
  | 'dona'
  | 'tinto'
  | 'galleta'
  | 'pandeyuca'
  | 'corazon'
  | 'liberal'
  | 'aguacate'
  | 'mazorca'
  | 'platano'
  | 'tamalito';

export type BakiEyeId = 'pill' | 'round' | 'happy' | 'wink' | 'visor' | 'zen';

export interface BakiEyeColorDef {
  id: string;
  label: string;
  hex: string;
  light?: boolean;
}

export const BAKI_EYE_COLORS: readonly BakiEyeColorDef[] = [
  { id: 'auto', label: 'Auto', hex: 'auto' },
  { id: 'white', label: 'Blanco', hex: '#FFFFFF', light: true },
  { id: 'obsidian', label: 'Obsidian', hex: '#181920' },
  { id: 'cyan', label: 'Cian Neón', hex: '#00F0FF' },
  { id: 'gold', label: 'Dorado', hex: '#FACC15' },
  { id: 'pink', label: 'Rosa', hex: '#FF66B3' },
  { id: 'emerald', label: 'Esmeralda', hex: '#22C55E' },
  { id: 'violet', label: 'Violeta', hex: '#A78BFA' },
  { id: 'ruby', label: 'Rubí', hex: '#FF4B4B' },
  { id: 'amber', label: 'Ámbar', hex: '#FB923C' },
] as const;

const VALID_EYE_COLOR_HEXES = new Set(
  BAKI_EYE_COLORS.filter((c) => c.hex !== 'auto').map((c) => c.hex.toLowerCase()),
);

/** Devuelve el color de ojos personalizado solo si el usuario eligió explícitamente uno de la paleta curada; si no, usa el contraste automático de la skin. */
export function resolveBakiEyeColor(eyeColor: string | undefined, fallbackEye: string): string {
  if (!eyeColor || eyeColor === 'auto') return fallbackEye;
  const clean = eyeColor.trim().toLowerCase();
  if (VALID_EYE_COLOR_HEXES.has(clean)) return eyeColor;
  return fallbackEye;
}

export type BakiAccessoryId =
  | 'none'
  | 'candle'
  | 'cherry'
  | 'sprout'
  | 'glasses'
  | 'headphones'
  | 'halo'
  | 'crown'
  // Geek & Gamer
  | 'vr'
  | 'pixel_shades'
  | 'cat_headphones'
  | 'wizard'
  | 'antenna'
  | 'lightning'
  // Anime & Manga
  | 'poke_cap'
  | 'pikachu_ears'
  | 'shinobi_band'
  | 'straw_hat'
  | 'scouter'
  | 'kitsune_mask'
  | 'saiyan_aura'
  // Cómics & Superhéroes
  | 'spidey_lenses'
  | 'hero_star'
  | 'viking_helm'
  | 'bat_cowl'
  | 'iron_mask'
  // Series & Cine
  | 'hp_glasses'
  | 'heisenberg'
  | 'squid_mask'
  | 'grogu_ears'
  | 'trooper_helm'
  // Estilo & Cute
  | 'cap'
  | 'beanie'
  | 'beret'
  | 'bow'
  | 'flower'
  | 'tiara'
  | 'shades'
  | 'vueltiao'
  | 'grad'
  | 'chef';

export type BakiSkinPattern =
  | 'none'
  | 'cyber'
  | 'sakura'
  | 'galaxy'
  | 'rainbow'
  | 'pixel'
  | 'gold'
  | 'ice'
  | 'tokyo'
  | 'tech_hero'
  | 'knight'
  | 'force';

export type BakiStyleCategory = 'anime' | 'comics' | 'series' | 'geek' | 'style' | 'cute' | 'classic';

export interface BakiAccessoryDef {
  id: BakiAccessoryId;
  label: string;
  labelEn: string;
  category: BakiStyleCategory;
  cost: number;
  swatch: string;
}

export const BAKI_ACCESSORIES: readonly BakiAccessoryDef[] = [
  // Starters gratuitos
  { id: 'none', label: 'Libre', labelEn: 'None', category: 'classic', cost: 0, swatch: '#94A3B8' },
  { id: 'candle', label: 'Velita', labelEn: 'Candle', category: 'classic', cost: 0, swatch: '#FFCA3A' },
  { id: 'cherry', label: 'Cereza', labelEn: 'Cherry', category: 'cute', cost: 0, swatch: '#E0434E' },
  { id: 'sprout', label: 'Brote Eco', labelEn: 'Eco Sprout', category: 'cute', cost: 0, swatch: '#22C55E' },
  { id: 'glasses', label: 'Gafas', labelEn: 'Glasses', category: 'classic', cost: 0, swatch: '#181920' },
  // Anime & Manga
  { id: 'poke_cap', label: 'Entrenador', labelEn: 'Trainer Cap', category: 'anime', cost: 380, swatch: '#EF4444' },
  { id: 'pikachu_ears', label: 'Orejitas Voltio', labelEn: 'Volt Ears', category: 'anime', cost: 420, swatch: '#FACC15' },
  { id: 'shinobi_band', label: 'Banda Ninja', labelEn: 'Ninja Band', category: 'anime', cost: 480, swatch: '#1E3A8A' },
  { id: 'straw_hat', label: 'Sombrero Pirata', labelEn: 'Pirate Straw Hat', category: 'anime', cost: 560, swatch: '#EAB308' },
  { id: 'scouter', label: 'Scouter Power', labelEn: 'Power Scouter', category: 'anime', cost: 620, swatch: '#22C55E' },
  { id: 'kitsune_mask', label: 'Máscara Kitsune', labelEn: 'Kitsune Mask', category: 'anime', cost: 680, swatch: '#DC2626' },
  { id: 'saiyan_aura', label: 'Aura Dorada', labelEn: 'Golden Aura', category: 'anime', cost: 880, swatch: '#F59E0B' },
  // Cómics & Superhéroes
  { id: 'spidey_lenses', label: 'Lentes Arácnido', labelEn: 'Web Lenses', category: 'comics', cost: 540, swatch: '#DC2626' },
  { id: 'hero_star', label: 'Casco Estrella', labelEn: 'Star Helm', category: 'comics', cost: 580, swatch: '#1D4ED8' },
  { id: 'viking_helm', label: 'Casco Trueno', labelEn: 'Thunder Helm', category: 'comics', cost: 640, swatch: '#64748B' },
  { id: 'bat_cowl', label: 'Murciélago', labelEn: 'Night Cowl', category: 'comics', cost: 720, swatch: '#111827' },
  { id: 'iron_mask', label: 'Casco Tech', labelEn: 'Tech Helmet', category: 'comics', cost: 850, swatch: '#B91C1C' },
  // Series & Cine
  { id: 'hp_glasses', label: 'Gafas Rayo', labelEn: 'Magic Glasses', category: 'series', cost: 420, swatch: '#F59E0B' },
  { id: 'heisenberg', label: 'Sombrero Oscuro', labelEn: 'Dark Porkpie', category: 'series', cost: 460, swatch: '#1F2937' },
  { id: 'squid_mask', label: 'Máscara △', labelEn: 'Triangle Mask', category: 'series', cost: 500, swatch: '#EC4899' },
  { id: 'grogu_ears', label: 'Orejitas Galaxia', labelEn: 'Galaxy Ears', category: 'series', cost: 580, swatch: '#34D399' },
  { id: 'trooper_helm', label: 'Casco Galáctico', labelEn: 'Space Helm', category: 'series', cost: 740, swatch: '#E2E8F0' },
  // Geek & Gamer
  { id: 'antenna', label: 'Astro Bot', labelEn: 'Astro Bot', category: 'geek', cost: 340, swatch: '#38BDF8' },
  { id: 'lightning', label: 'Rayo Geek', labelEn: 'Geek Bolt', category: 'geek', cost: 360, swatch: '#FACC15' },
  { id: 'pixel_shades', label: 'Gafas 8-Bit', labelEn: '8-Bit Shades', category: 'geek', cost: 420, swatch: '#0F172A' },
  { id: 'wizard', label: 'Mago', labelEn: 'Wizard Hat', category: 'geek', cost: 520, swatch: '#5B21B6' },
  { id: 'cat_headphones', label: 'Gamer Cat', labelEn: 'Cat Headset', category: 'geek', cost: 580, swatch: '#EC4899' },
  { id: 'vr', label: 'Visor VR', labelEn: 'VR Visor', category: 'geek', cost: 680, swatch: '#00D9FF' },
  // Estilo, Jóvenes, Adultos & Cultura
  { id: 'cap', label: 'Gorra Street', labelEn: 'Street Cap', category: 'style', cost: 180, swatch: '#2563EB' },
  { id: 'beanie', label: 'Gorro Lo-Fi', labelEn: 'Lo-Fi Beanie', category: 'style', cost: 180, swatch: '#C85A32' },
  { id: 'shades', label: 'Gafas Sol', labelEn: 'Shades', category: 'style', cost: 240, swatch: '#111827' },
  { id: 'beret', label: 'Boina Arte', labelEn: 'Artist Beret', category: 'style', cost: 260, swatch: '#BE123C' },
  { id: 'headphones', label: 'Audífonos', labelEn: 'Headset', category: 'style', cost: 280, swatch: '#6D4AFF' },
  { id: 'chef', label: 'Gorro Chef', labelEn: 'Chef Hat', category: 'style', cost: 300, swatch: '#F8FAFC' },
  { id: 'vueltiao', label: 'Vueltiao', labelEn: 'Vueltiao Hat', category: 'style', cost: 340, swatch: '#D9B98B' },
  { id: 'grad', label: 'Birrete', labelEn: 'Grad Cap', category: 'style', cost: 360, swatch: '#1E293B' },
  // Cute & Clásico Épico
  { id: 'bow', label: 'Moño', labelEn: 'Ribbon Bow', category: 'cute', cost: 180, swatch: '#F472B6' },
  { id: 'flower', label: 'Flor Sakura', labelEn: 'Sakura', category: 'cute', cost: 220, swatch: '#FB7185' },
  { id: 'halo', label: 'Halo', labelEn: 'Halo', category: 'classic', cost: 520, swatch: '#A78BFA' },
  { id: 'tiara', label: 'Tiara', labelEn: 'Tiara', category: 'cute', cost: 640, swatch: '#FBBF24' },
  { id: 'crown', label: 'Corona', labelEn: 'Crown', category: 'classic', cost: 950, swatch: '#F59E0B' },
] as const;

export interface BakiAccentPiece {
  /** Path SVG en viewBox 0 0 120 120. */
  d: string;
  /** Color plano del detalle ('tone' | 'eye' | 'highlight' o hex explícito como mantequilla/chispas). */
  color: 'tone' | 'eye' | 'fill' | string;
  /** Si true, se dibuja dentro del clip del cuerpo. */
  clipped?: boolean;
  /** Opacidad opcional (por defecto 1). */
  opacity?: number;
}

export interface BakiShapeDef {
  id: BakiShapeId;
  /** Nombre amigable del estilo. */
  label: string;
  /** Nombre sugerido para el compañero. */
  defaultName: string;
  /** Color flat inicial. */
  defaultColor: string;
  /** Accesorio inicial sugerido. */
  defaultAccessory: BakiAccessoryId;
  /** Path SVG principal del cuerpo en viewBox 0 0 120 120 (admite huecos reales con fillRule="evenodd"). */
  path: string;
  /** Usa evenodd cuando la silueta tiene hueco real (ej. Dona). */
  evenOdd?: boolean;
  /** Trazo principal recortado dentro del cuerpo en `palette.tone` (glaseado, pliegues, repulgue, capacillo…). */
  glazePath?: string;
  /** Detalles planos adicionales que hacen inconfundible cada silueta (chispas, mantequilla, chispitas de galleta…). */
  details?: readonly BakiAccentPiece[];
  /** Trazo opcional fuera del clip en `palette.fill` o `palette.tone` (ej. asa de taza de Tinto). */
  extraPath?: string;
  /** Si true, `extraPath` se dibuja como trazo (`stroke`) en vez de relleno (`fill`). */
  extraStroke?: boolean;
  /** Si true, renderiza vapor vivo animado flotando encima (Tinto). */
  hasSteam?: boolean;
  /** Posición óptica del centro de los ojos. */
  eyeX: number;
  eyeY: number;
  /** Escala opcional de ojos (por defecto 1). */
  eyeScale?: number;
  /** Inclinación sutil de personalidad en grados. */
  tilt: number;
  /** Altura Y superior donde descansan accesorios (velita, cereza, corona, halo). */
  topY: number;
  /** Precio opcional en monedas para personajes coleccionables (0 / undefined = inicial). */
  unlockCost?: number;
  /** Días de racha que también desbloquean gratis este personaje coleccionable. */
  unlockStreak?: number;
}

export interface BakiColorDef {
  id: string;
  label: string;
  labelEn?: string;
  /** Color flat puro del cuerpo. */
  fill: string;
  /** Variación tonal monocromática limpia para cobertura y detalles de pastelería. */
  tone: string;
  /** Color de ojos de alto contraste. */
  eye: string;
  /** Acento luminoso del visor bot. */
  visorGlow: string;
  /** true si el color es muy claro (como Tiza). */
  light?: boolean;
  /** Acabado vectorial sutil opcional para skins especiales. */
  pattern?: BakiSkinPattern;
  /** Categoría para filtrar en la tienda de estilo. */
  category?: BakiStyleCategory;
  /** Precio en monedas de estudio (0 = gratis desde el inicio). */
  cost?: number;
}

export const BAKI_COLORS: readonly BakiColorDef[] = [
  // Colores clásicos (6 gratis desde el inicio + 4 desbloqueables)
  { id: 'obsidian', label: 'Obsidian', labelEn: 'Obsidian', fill: '#181920', tone: '#2E3142', eye: '#FFFFFF', visorGlow: '#7CEBFF', category: 'classic', cost: 0 },
  { id: 'cocoa', label: 'Cocoa', labelEn: 'Cocoa', fill: '#523222', tone: '#3B2216', eye: '#FFF8EE', visorGlow: '#FFD479', category: 'classic', cost: 0 },
  { id: 'orange', label: 'Mandarina', labelEn: 'Tangerine', fill: '#F25C19', tone: '#CF460A', eye: '#FFFFFF', visorGlow: '#FFF1B8', category: 'classic', cost: 0 },
  { id: 'amber', label: 'Ámbar', labelEn: 'Amber', fill: '#F2A318', tone: '#D18106', eye: '#FFFFFF', visorGlow: '#FFF7CC', category: 'classic', cost: 0 },
  { id: 'mint', label: 'Menta', labelEn: 'Mint', fill: '#0DB39E', tone: '#088F7D', eye: '#FFFFFF', visorGlow: '#C2FFF5', category: 'classic', cost: 0 },
  { id: 'violet', label: 'Violeta', labelEn: 'Violet', fill: '#6D4AFF', tone: '#5232DB', eye: '#FFFFFF', visorGlow: '#E2DAFF', category: 'classic', cost: 0 },
  { id: 'pink', label: 'Rosa', labelEn: 'Rose', fill: '#EE428A', tone: '#C9276C', eye: '#FFFFFF', visorGlow: '#FFD6EA', category: 'classic', cost: 120 },
  { id: 'cobalt', label: 'Cobalto', labelEn: 'Cobalt', fill: '#1B6EF3', tone: '#1051C2', eye: '#FFFFFF', visorGlow: '#C7E8FF', category: 'classic', cost: 120 },
  { id: 'sage', label: 'Salvia', labelEn: 'Sage', fill: '#22A366', tone: '#17804D', eye: '#FFFFFF', visorGlow: '#C8FFE5', category: 'classic', cost: 120 },
  { id: 'chalk', label: 'Tiza', labelEn: 'Chalk', fill: '#ECE8DF', tone: '#D4CEC0', eye: '#181920', visorGlow: '#6D4AFF', light: true, category: 'classic', cost: 120 },
  // Ediciones especiales: Cute, Estilo, Geek, Anime, Cómics & Series (economía balanceada)
  { id: 'lavender', label: 'Lavanda', labelEn: 'Lavender', fill: '#9B87F5', tone: '#7C65E6', eye: '#FFFFFF', visorGlow: '#F5E8FF', category: 'cute', cost: 220 },
  { id: 'sakura', label: 'Sakura', labelEn: 'Sakura', fill: '#F9A8D4', tone: '#EC6EA8', eye: '#3B1932', visorGlow: '#FFF0F7', light: true, pattern: 'sakura', category: 'cute', cost: 260 },
  { id: 'matcha', label: 'Matcha', labelEn: 'Matcha', fill: '#6DB378', tone: '#4C8E57', eye: '#FFFFFF', visorGlow: '#E9FFE8', category: 'style', cost: 260 },
  { id: 'terracotta', label: 'Terracota', labelEn: 'Terracotta', fill: '#C85A32', tone: '#9C3E1C', eye: '#FFF8F1', visorGlow: '#FFE3B8', category: 'style', cost: 260 },
  { id: 'ice', label: 'Hielo Polar', labelEn: 'Polar Ice', fill: '#38BDF8', tone: '#0EA5E9', eye: '#FFFFFF', visorGlow: '#E0F7FF', pattern: 'ice', category: 'cute', cost: 280 },
  { id: 'pride', label: 'Arcoíris', labelEn: 'Pride Glow', fill: '#FFF4E6', tone: '#F4DFC8', eye: '#181920', visorGlow: '#FF66A6', light: true, pattern: 'rainbow', category: 'style', cost: 340 },
  { id: 'retro8bit', label: 'Retro 8-Bit', labelEn: 'Retro 8-Bit', fill: '#5B21B6', tone: '#3B0F87', eye: '#5EFCE8', visorGlow: '#FFE66D', pattern: 'pixel', category: 'geek', cost: 480 },
  { id: 'mint_force', label: 'Fuerza Zen', labelEn: 'Zen Force', fill: '#1F9D78', tone: '#147558', eye: '#E6FFF8', visorGlow: '#7CEBFF', pattern: 'force', category: 'series', cost: 520 },
  { id: 'cyber', label: 'Cyber Neon', labelEn: 'Cyber Neon', fill: '#12172E', tone: '#1E2749', eye: '#00F0FF', visorGlow: '#FF3DF0', pattern: 'cyber', category: 'geek', cost: 560 },
  { id: 'neon_tokyo', label: 'Tokio Neón', labelEn: 'Neon Tokyo', fill: '#1B1035', tone: '#2E1A5C', eye: '#FF66C4', visorGlow: '#00F0FF', pattern: 'tokyo', category: 'anime', cost: 600 },
  { id: 'crimson_hero', label: 'Rojo Tech', labelEn: 'Tech Crimson', fill: '#DC2626', tone: '#991B1B', eye: '#7CEBFF', visorGlow: '#FACC15', pattern: 'tech_hero', category: 'comics', cost: 620 },
  { id: 'midnight_knight', label: 'Caballero', labelEn: 'Dark Knight', fill: '#11131C', tone: '#222638', eye: '#FACC15', visorGlow: '#FDE047', pattern: 'knight', category: 'comics', cost: 640 },
  { id: 'galaxy', label: 'Galaxia', labelEn: 'Galaxy', fill: '#231454', tone: '#3A1E85', eye: '#FFF6D6', visorGlow: '#9EF0FF', pattern: 'galaxy', category: 'geek', cost: 750 },
  { id: 'gold', label: 'Oro Leyenda', labelEn: 'Legend Gold', fill: '#EAB308', tone: '#CA8A04', eye: '#291B00', visorGlow: '#FFFDF0', pattern: 'gold', category: 'style', cost: 1200 },
] as const;

export const BAKI_SHAPES: readonly BakiShapeDef[] = [
  {
    id: 'chocoramo',
    label: 'Ponqué',
    defaultName: 'Baki',
    defaultColor: '#181920',
    defaultAccessory: 'candle',
    // Cuadrado gordito acolchado de ponqué con cobertura ondulada limpia y suave
    path: 'M 24 44 C 24 27 33 23 60 23 C 87 23 96 27 96 44 L 97 76 C 97 93 88 99 60 99 C 32 99 23 93 23 76 Z',
    glazePath:
      'M 20 20 H 100 V 44 C 95 51 89 51 85 45 C 81 39 76 40 73 48 C 70 55 63 55 60 47 C 57 40 51 40 47 47 C 43 53 35 53 31 46 C 28 40 24 42 20 46 Z',
    eyeX: 60,
    eyeY: 68,
    tilt: -3,
    topY: 23,
  },
  {
    id: 'empanada',
    label: 'Empanada',
    defaultName: 'Empi',
    defaultColor: '#F2A318',
    defaultAccessory: 'none',
    // Media luna gordita con repulgue festoneado ancho y limpio: el tono solo marca el borde trenzado exterior
    path: 'M 12 79 C 12 67 17 57 22 51 C 23 41 31 33 39 34 C 44 26 53 23 60 25 C 67 23 76 26 81 34 C 89 33 97 41 98 51 C 103 57 108 67 108 79 C 108 92 89 98 60 98 C 31 98 12 92 12 79 Z',
    glazePath:
      // Solo la orilla del repulgue en el borde superior (delgada y limpia, dejando la cara amplia y despejada)
      'M 12 66 C 17 42 35 23 60 23 C 85 23 103 42 108 66 C 102 51 85 37 60 37 C 35 37 18 51 12 66 Z',
    details: [
      // Bolitas/muescas suaves siguiendo cada onda del repulgue
      { d: 'M 30 43 A 2.6 2.6 0 1 0 35.2 43 A 2.6 2.6 0 1 0 30 43 Z', color: 'fill', clipped: true, opacity: 0.65 },
      { d: 'M 43 34 A 2.6 2.6 0 1 0 48.2 34 A 2.6 2.6 0 1 0 43 34 Z', color: 'fill', clipped: true, opacity: 0.65 },
      { d: 'M 57.4 30 A 2.6 2.6 0 1 0 62.6 30 A 2.6 2.6 0 1 0 57.4 30 Z', color: 'fill', clipped: true, opacity: 0.65 },
      { d: 'M 71.8 34 A 2.6 2.6 0 1 0 77 34 A 2.6 2.6 0 1 0 71.8 34 Z', color: 'fill', clipped: true, opacity: 0.65 },
      { d: 'M 84.8 43 A 2.6 2.6 0 1 0 90 43 A 2.6 2.6 0 1 0 84.8 43 Z', color: 'fill', clipped: true, opacity: 0.65 },
    ],
    eyeX: 60,
    eyeY: 72,
    tilt: -3,
    topY: 24,
  },
  {
    id: 'arepa',
    label: 'Arepa',
    defaultName: 'Arepi',
    defaultColor: '#F25C19',
    defaultAccessory: 'none',
    // Disco gordito artesanal de maíz asado con tostaditas redondas suaves y cuadrito icónico de mantequilla arriba
    path: 'M 60 32 C 89 32 106 45 106 66 C 106 87 89 99 60 99 C 31 99 14 87 14 66 C 14 45 31 32 60 32 Z',
    details: [
      // Tostaditas suaves y orgánicas de plancha (ubicadas con equilibrio en los bordes, nunca como cejas)
      { d: 'M 25 54 A 5 3.6 -22 1 0 34 50 A 5 3.6 -22 1 0 25 54 Z', color: 'tone', clipped: true, opacity: 0.72 },
      { d: 'M 84 48 A 5.5 3.8 24 1 0 94 53 A 5.5 3.8 24 1 0 84 48 Z', color: 'tone', clipped: true, opacity: 0.72 },
      { d: 'M 80 82 A 6 3.6 -14 1 0 91 80 A 6 3.6 -14 1 0 80 82 Z', color: 'tone', clipped: true, opacity: 0.65 },
      { d: 'M 29 81 A 4.5 3 16 1 0 37 83 A 4.5 3 16 1 0 29 81 Z', color: 'tone', clipped: true, opacity: 0.6 },
      // Cuadrito icónico de mantequilla dorada derritiéndose suavemente en la corona (inconfundible!)
      {
        d: 'M 46 31 C 46 27 49 25 53 25 L 68 25 C 72 25 74 27 74 31 L 73 38 C 72 41 68 42 63 40 C 59 38.5 55 41 50 40 C 47 39.5 46 36 46 31 Z',
        color: '#FFE066',
        clipped: false,
      },
    ],
    eyeX: 60,
    eyeY: 67,
    tilt: 2,
    topY: 25,
  },
  {
    id: 'cupcake',
    label: 'Cupcake',
    defaultName: 'Cupi',
    defaultColor: '#EE428A',
    defaultAccessory: 'cherry',
    // Domo de crema con copetico suave arriba + capacillo trapecio con 3 pliegues limpios
    path: 'M 31 61 C 21 61 18 51 25 44 C 28 33 41 26 57 25 C 62 21 68 21 69 26 C 83 28 93 35 95 44 C 102 51 99 61 89 61 L 84 92 C 83 97 77 99 60 99 C 43 99 37 97 36 92 Z',
    glazePath: 'M 29 61 H 91 L 86 100 H 34 Z',
    details: [
      // 3 pliegues limpios en el capacillo (color cuerpo más claro sobre la base tonal)
      { d: 'M 44 67 C 44 65.5 47 65.5 47 67 L 48.5 92 C 48.5 93.5 45.5 93.5 45.5 92 Z', color: 'fill', clipped: true, opacity: 0.42 },
      { d: 'M 58.5 67 C 58.5 65.5 61.5 65.5 61.5 67 L 61.5 92 C 61.5 93.5 58.5 93.5 58.5 92 Z', color: 'fill', clipped: true, opacity: 0.42 },
      { d: 'M 73 67 C 73 65.5 76 65.5 76 67 L 74.5 92 C 74.5 93.5 71.5 93.5 71.5 92 Z', color: 'fill', clipped: true, opacity: 0.42 },
    ],
    eyeX: 60,
    eyeY: 47,
    tilt: -2,
    topY: 22,
  },
  {
    id: 'pandebono',
    label: 'Pandebono',
    defaultName: 'Bono',
    defaultColor: '#0DB39E',
    defaultAccessory: 'none',
    // Panecillo artesanal de queso horneado: base ancha y mullida de panadería + 3 cortes diagonales clásicos en el lomo
    path: 'M 16 74 C 16 48 33 32 60 32 C 87 32 104 48 104 74 C 104 90 89 98 60 98 C 31 98 16 90 16 74 Z',
    glazePath:
      // Base dorada inferior tipo pan recién horneado
      'M 14 82 C 30 87 90 87 106 82 V 100 H 14 Z',
    details: [
      // 3 cortes diagonales icónicos de panadería artesanal en la corona (inconfundible!)
      {
        d: 'M 36 40 C 39 36 45 35 48 38 C 46 42 40 44 36 44 C 34.5 43.5 34.5 41.5 36 40 Z',
        color: 'tone',
        clipped: true,
      },
      {
        d: 'M 54 36 C 58 33 64 33 67 36 C 65 40 59 42 54 41 C 52.5 40 52.5 37.5 54 36 Z',
        color: 'tone',
        clipped: true,
      },
      {
        d: 'M 73 39 C 77 37 83 39 85 43 C 82 46 76 46 73 44 C 71.5 43 71.5 40.5 73 39 Z',
        color: 'tone',
        clipped: true,
      },
    ],
    eyeX: 60,
    eyeY: 67,
    tilt: 2,
    topY: 32,
  },
  {
    id: 'croissant',
    label: 'Croissant',
    defaultName: 'Croi',
    defaultColor: '#6D4AFF',
    defaultAccessory: 'none',
    // Media luna icónica de croissant con panza central gordita, puntas curvas y 2 pliegues curvos orgánicos
    path: 'M 14 82 C 11 67 20 43 37 32 C 45 26 53 24 60 24 C 67 24 75 26 83 32 C 100 43 109 67 106 82 C 104 92 94 94 86 87 C 81 82 74 79 60 79 C 46 79 39 82 34 87 C 26 94 16 92 14 82 Z',
    glazePath:
      // Pliegues curvos que abrazan la pancita central del croissant (orgánicos, no rectos!)
      'M 38 27 C 44 43 45 64 41 85 L 33 87 C 37 66 36 46 31 31 Z M 82 27 L 89 31 C 84 46 83 66 87 87 L 79 85 C 75 64 76 43 82 27 Z',
    details: [
      // Segundo pliegue sutil hacia las puntas para silueta 100% hojaldrada
      { d: 'M 22 50 C 26 59 27 72 24 85 L 18 83 C 21 71 20 60 17 53 Z', color: 'tone', clipped: true, opacity: 0.55 },
      { d: 'M 98 50 L 103 53 C 100 60 99 71 102 83 L 96 85 C 93 72 94 59 98 50 Z', color: 'tone', clipped: true, opacity: 0.55 },
    ],
    eyeX: 60,
    eyeY: 54,
    tilt: 0,
    topY: 24,
  },
  {
    id: 'torta',
    label: 'Torta',
    defaultName: 'Tori',
    defaultColor: '#1B6EF3',
    defaultAccessory: 'candle',
    // Tajada icónica de pastel con crema ondulada arriba y 1 capa limpia de relleno abajo
    path: 'M 22 54 C 22 46 31 39 65 25 C 82 18 97 26 97 41 L 97 82 C 97 93 89 98 75 98 L 35 98 C 25 98 22 92 22 83 Z',
    glazePath:
      'M 20 43 C 34 37 56 27 75 20 H 99 V 40 C 90 45 78 46 70 43 C 62 40 53 47 44 49 C 35 51 27 52 20 53 Z M 20 79 H 99 V 87 H 20 Z',
    eyeX: 62,
    eyeY: 62,
    tilt: -2,
    topY: 23,
  },
  {
    id: 'dona',
    label: 'Dona',
    defaultName: 'Doni',
    defaultColor: '#523222',
    defaultAccessory: 'none',
    // DONA 3/4 PLANA ICÓNICA: dona gordita ligeramente reclinada con el hueco REAL en el arco superior
    // (así los ojos viven abajo sobre el glaseado con chispas — CERO ilusión de boca sorprendida!)
    evenOdd: true,
    path:
      'M 60 24 C 91 24 108 42 108 65 C 108 87 90 100 60 100 C 30 100 12 87 12 65 C 12 42 29 24 60 24 Z ' +
      'M 60 36 C 48 36 42 40.5 42 45 C 42 49.5 48 53 60 53 C 72 53 78 49.5 78 45 C 78 40.5 72 36 60 36 Z',
    glazePath:
      // Cobertura ondulada gruesa cubriendo la dona hasta la barriguita inferior (deja ver masa abajo)
      'M 10 22 H 110 V 74 C 104 82 95 81 90 74 C 85 68 78 69 74 77 C 70 84 63 84 59 76 C 55 69 47 69 43 77 C 38 84 29 83 25 75 C 21 69 15 71 10 75 Z',
    details: [
      // Chispas planas coloridas repartidas con ritmo sobre el glaseado (inconfundible dona!)
      { d: 'M 25 46 L 31 41 C 32.3 39.9 34.4 42.1 33.1 43.2 L 27.1 48.2 C 25.8 49.3 23.7 47.1 25 46 Z', color: '#FFCA3A', clipped: true },
      { d: 'M 87 40 L 94 44 C 95.4 44.8 93.9 47.5 92.5 46.7 L 85.5 42.7 C 84.1 41.9 85.6 39.2 87 40 Z', color: '#FF7AA8', clipped: true },
      { d: 'M 23 62 L 30 64 C 31.6 64.5 30.7 67.4 29.1 66.9 L 22.1 64.9 C 20.5 64.4 21.4 61.5 23 62 Z', color: '#7CEBFF', clipped: true },
      { d: 'M 89 60 L 96 58 C 97.6 57.5 98.5 60.4 96.9 60.9 L 89.9 62.9 C 88.3 63.4 87.4 60.5 89 60 Z', color: '#8BF0B6', clipped: true },
      { d: 'M 57 27 L 64 27 C 65.6 27 65.6 30 64 30 L 57 30 C 55.4 30 55.4 27 57 27 Z', color: '#FF7A3D', clipped: true },
    ],
    eyeX: 60,
    eyeY: 67,
    eyeScale: 0.88,
    tilt: -3,
    topY: 24,
  },
  {
    id: 'tinto',
    label: 'Tinto',
    defaultName: 'Tinto',
    defaultColor: '#181920',
    defaultAccessory: 'none',
    // Pocillo gordito minimalista con borde suave de espuma/crema de café, asa curva y VAPOR VIVO ANIMADO
    path: 'M 21 43 C 21 36 27 33 54 33 C 81 33 87 36 87 43 L 85 78 C 84 92 73 99 54 99 C 35 99 24 92 23 78 Z',
    glazePath: 'M 19 33 H 89 V 45 C 76 48 32 48 19 45 Z',
    extraPath: 'M 85 49 C 102 49 106 59 103 71 C 100.5 80 92 84 82 82',
    extraStroke: true,
    hasSteam: true,
    details: [
      // Pequeño platillo base minimalista que ancla el pocillo con encanto
      { d: 'M 29 97 H 79 C 82 97 82 101 79 101 H 29 C 26 101 26 97 29 97 Z', color: 'tone', clipped: false, opacity: 0.55 },
    ],
    eyeX: 54,
    eyeY: 68,
    tilt: -2,
    topY: 33,
  },
  {
    id: 'galleta',
    label: 'Galleta',
    defaultName: 'Gali',
    defaultColor: '#22A366',
    defaultAccessory: 'none',
    // GALLETA REDISEÑADA: galleta gordita icónica con MORDIDA divertida arriba a la derecha + chispas planas!
    path:
      'M 60 22 C 67 22 73 23.5 78 26.5 C 75.5 31 77.5 36.5 82.5 38 C 86.5 39.2 90 38 92.5 36 C 98 43 101 51.5 101 61 C 101 84 84 99 60 99 C 36 99 19 84 19 61 C 19 38 36 22 60 22 Z',
    details: [
      // Chispas planas gorditas colocadas con equilibrio lejos de los ojos
      { d: 'M 33 41 A 5.5 5.5 0 1 0 44 41 A 5.5 5.5 0 1 0 33 41 Z', color: 'tone', clipped: true },
      { d: 'M 56 32 A 4 4 0 1 0 64 32 A 4 4 0 1 0 56 32 Z', color: 'tone', clipped: true },
      { d: 'M 28 73 A 5 5 0 1 0 38 73 A 5 5 0 1 0 28 73 Z', color: 'tone', clipped: true },
      { d: 'M 79 75 A 5.5 5.5 0 1 0 90 75 A 5.5 5.5 0 1 0 79 75 Z', color: 'tone', clipped: true },
      { d: 'M 55 84 A 4.2 4.2 0 1 0 63.4 84 A 4.2 4.2 0 1 0 55 84 Z', color: 'tone', clipped: true },
      // Pequeña migaja flotando cerca de la mordida (detalle memorable!)
      { d: 'M 94 25 A 2.6 2.6 0 1 0 99.2 25 A 2.6 2.6 0 1 0 94 25 Z', color: 'fill', clipped: false },
      { d: 'M 101 31 A 1.7 1.7 0 1 0 104.4 31 A 1.7 1.7 0 1 0 101 31 Z', color: 'fill', clipped: false, opacity: 0.7 },
    ],
    eyeX: 58,
    eyeY: 60,
    tilt: 3,
    topY: 22,
  },
  // --- 7 PERSONAJES COLOMBIANOS COLECCIONABLES (100% monocromáticos, por racha o monedas) ---
  {
    id: 'pandeyuca',
    label: 'Pan de Yuca',
    defaultName: 'Yuqui',
    defaultColor: '#F2A318',
    defaultAccessory: 'none',
    // Pan de yuca colombiano auténtico: herradura abombada y esponjosa arriba, punticas curvas hacia adentro abajo y grietas de queso horneado
    path: 'M 20 84 C 13 69 17 42 34 31 C 43 25 51 24 60 24 C 69 24 77 25 86 31 C 103 42 107 69 100 84 C 96 93 85 95 79 87 C 75 81 71 75 60 75 C 49 75 45 81 41 87 C 35 95 24 93 20 84 Z',
    glazePath:
      // Sombra inferior horneada a lo largo del arco interno y base de las puntas (100% tono monocromático)
      'M 18 74 C 28 84 40 72 60 72 C 80 72 92 84 102 74 L 104 97 H 16 Z',
    details: [
      // Grietas crujientes características del almidón de yuca y queso horneado en la corona superior
      { d: 'M 34 37 C 39 33 45 34 48 38', color: 'tone', clipped: true, opacity: 0.85 },
      { d: 'M 54 30 C 58 28 63 29 66 33', color: 'tone', clipped: true, opacity: 0.8 },
      { d: 'M 73 36 C 78 34 83 36 86 41', color: 'tone', clipped: true, opacity: 0.85 },
      // Puntos suaves de queso dorado tostado en el horneado
      { d: 'M 27 56 A 3.4 2.3 -25 1 0 33 53 A 3.4 2.3 -25 1 0 27 56 Z', color: 'tone', clipped: true, opacity: 0.65 },
      { d: 'M 86 53 A 3.4 2.3 25 1 0 92 56 A 3.4 2.3 25 1 0 86 53 Z', color: 'tone', clipped: true, opacity: 0.65 },
      // Brillo sutil monocromático en el lomo esponjoso
      { d: 'M 31 44 C 36 39 42 37 47 37', color: 'eye', clipped: true, opacity: 0.22 },
    ],
    eyeX: 60,
    eyeY: 56,
    eyeScale: 0.95,
    tilt: -2,
    topY: 25,
    unlockCost: 300,
    unlockStreak: 3,
  },
  {
    id: 'corazon',
    label: 'Corazón',
    defaultName: 'Palmi',
    defaultColor: '#C85A32',
    defaultAccessory: 'none',
    // Corazón de hojaldre / palmerita colombiana auténtica: doble espiral enrollado con escote central marcado, borde hojaldrado y punta caramelizada
    path: 'M 60 98 C 37 88 13 70 12 47 C 11 30 24 20 39 21 C 49 22 56 29 60 40 C 64 29 71 22 81 21 C 96 20 109 30 108 47 C 107 70 83 88 60 98 Z',
    glazePath:
      // Pliegue central profundo donde se unen los dos rollos de hojaldre + borde exterior caramelizado inferior
      'M 57.5 38 C 58.6 56 58.8 78 60 98 C 61.2 78 61.4 56 62.5 38 Z M 13 71 C 29 85 46 92 60 98 C 74 92 91 85 107 71 L 106 102 H 14 Z',
    details: [
      // Espirales audaces de hojaldre enrollado (palmerita clásica de panadería colombiana, bien arriba de los ojos!)
      { d: 'M 21 47 C 19 32 32 25 44 29 C 51 32 52 41 46 45 C 40 48 33 44 35 38 C 36 35 41 35 42 38', color: 'tone', clipped: true, opacity: 0.95 },
      { d: 'M 99 47 C 101 32 88 25 76 29 C 69 32 68 41 74 45 C 80 48 87 44 85 38 C 84 35 79 35 78 38', color: 'tone', clipped: true, opacity: 0.95 },
      // Segundo pliegue externo de hojaldre laminado siguiendo el costado del corazón
      { d: 'M 17 57 C 22 69 33 78 46 86', color: 'tone', clipped: true, opacity: 0.72 },
      { d: 'M 103 57 C 98 69 87 78 74 86', color: 'tone', clipped: true, opacity: 0.72 },
      // Destellos monocromáticos de azúcar granulada sobre el hojaldre
      { d: 'M 32 76 A 2.3 2.3 0 1 0 36.6 76 A 2.3 2.3 0 1 0 32 76 Z', color: 'eye', clipped: true, opacity: 0.5 },
      { d: 'M 83 76 A 2.3 2.3 0 1 0 87.6 76 A 2.3 2.3 0 1 0 83 76 Z', color: 'eye', clipped: true, opacity: 0.5 },
      { d: 'M 58 88 A 2 2 0 1 0 62 88 A 2 2 0 1 0 58 88 Z', color: 'eye', clipped: true, opacity: 0.42 },
    ],
    eyeX: 60,
    eyeY: 64,
    eyeScale: 0.93,
    tilt: 2,
    topY: 22,
    unlockCost: 380,
    unlockStreak: 5,
  },
  {
    id: 'liberal',
    label: 'Liberal',
    defaultName: 'Libi',
    defaultColor: '#E11D48',
    defaultAccessory: 'none',
    // Clásico liberal colombiano 100% monocromático: 2 bizcochos abombados unidos tipo sándwich con relleno grueso ondulado en el medio y azúcar escarchada
    path: 'M 21 54 C 21 33 36 24 60 24 C 84 24 99 33 99 54 C 102 58 102 65 98 68 C 101 72 100 78 98 81 C 95 93 81 98 60 98 C 39 98 25 93 22 81 C 20 78 19 72 22 68 C 18 65 18 58 21 54 Z',
    glazePath: 'M 17 72 C 32 77 88 77 103 72 V 100 H 17 Z',
    details: [
      // Capa generosa de relleno (arequipe/crema) 100% monocromática asomando entre los dos bizcochos
      { d: 'M 18 64 C 31 69 47 67 60 69 C 73 71 89 69 102 64 V 73 C 89 78 73 76 60 75 C 47 74 31 78 18 73 Z', color: 'eye', clipped: true, opacity: 0.86 },
      { d: 'M 20 64 C 34 69 86 69 100 64', color: 'tone', clipped: true, opacity: 0.72 },
      { d: 'M 20 73 C 34 78 86 78 100 73', color: 'tone', clipped: true, opacity: 0.72 },
      // Azúcar escarchada en el domo superior (monocromática)
      { d: 'M 36 34 A 2.1 2.1 0 1 0 40.2 34 A 2.1 2.1 0 1 0 36 34 Z', color: 'eye', clipped: true, opacity: 0.48 },
      { d: 'M 79 34 A 2.2 2.2 0 1 0 83.4 34 A 2.2 2.2 0 1 0 79 34 Z', color: 'eye', clipped: true, opacity: 0.48 },
      { d: 'M 58 29 A 1.9 1.9 0 1 0 61.8 29 A 1.9 1.9 0 1 0 58 29 Z', color: 'eye', clipped: true, opacity: 0.42 },
    ],
    eyeX: 60,
    eyeY: 48,
    eyeScale: 0.94,
    tilt: -2,
    topY: 24,
    unlockCost: 450,
    unlockStreak: 7,
  },
  {
    id: 'aguacate',
    label: 'Aguacate',
    defaultName: 'Agui',
    defaultColor: '#22A366',
    defaultAccessory: 'none',
    // Aguacate Hass 100% monocromático: silueta de pera gordita, cáscara exterior tonal, pulpa suave y pepita redonda con brillo
    path: 'M 60 22 C 75 22 83 34 89 49 C 96 66 96 99 60 99 C 24 99 24 66 31 49 C 37 34 45 22 60 22 Z',
    glazePath: 'M 20 82 C 36 93 84 93 100 82 V 102 H 20 Z',
    details: [
      // Borde sutil de pulpa interior (monocromático con opacidad limpia)
      { d: 'M 60 28 C 72 28 78 38 83 51 C 89 65 89 92 60 92 C 31 92 31 65 37 51 C 42 38 48 28 60 28 Z', color: 'eye', clipped: true, opacity: 0.16 },
      // Pepita redonda icónica en la pancita (100% tono monocromático + brillo suave)
      { d: 'M 60 70 C 70 70 76 76 76 83 C 76 90 70 95 60 95 C 50 95 44 90 44 83 C 44 76 50 70 60 70 Z', color: 'tone', clipped: true },
      { d: 'M 52 78 C 54 75 58 74 61 75', color: 'eye', clipped: true, opacity: 0.36 },
      // Cabito tierno en la punta superior
      { d: 'M 57 22 L 58 17 C 59 15.5 61 15.5 62 17 L 63 22 Z', color: 'tone', clipped: false },
    ],
    eyeX: 60,
    eyeY: 51,
    eyeScale: 0.95,
    tilt: 2,
    topY: 22,
    unlockCost: 520,
    unlockStreak: 10,
  },
  {
    id: 'mazorca',
    label: 'Mazorca',
    defaultName: 'Mazo',
    defaultColor: '#F2A318',
    defaultAccessory: 'none',
    // Mazorca colombiana 100% monocromática: mazorca gordita con hileras de granitos planos y dos hojas curvas abrazando la base
    path: 'M 60 22 C 77 22 86 35 87 56 C 88 78 79 98 60 98 C 41 98 32 78 33 56 C 34 35 43 22 60 22 Z',
    details: [
      // Hileras limpias de granitos de maíz en la corona
      { d: 'M 46 31 A 3.6 3.6 0 1 0 53.2 31 A 3.6 3.6 0 1 0 46 31 Z', color: 'tone', clipped: true, opacity: 0.52 },
      { d: 'M 56.4 29 A 3.6 3.6 0 1 0 63.6 29 A 3.6 3.6 0 1 0 56.4 29 Z', color: 'tone', clipped: true, opacity: 0.52 },
      { d: 'M 66.8 31 A 3.6 3.6 0 1 0 74 31 A 3.6 3.6 0 1 0 66.8 31 Z', color: 'tone', clipped: true, opacity: 0.52 },
      { d: 'M 41 41 A 3.4 3.4 0 1 0 47.8 41 A 3.4 3.4 0 1 0 41 41 Z', color: 'tone', clipped: true, opacity: 0.42 },
      { d: 'M 72.2 41 A 3.4 3.4 0 1 0 79 41 A 3.4 3.4 0 1 0 72.2 41 Z', color: 'tone', clipped: true, opacity: 0.42 },
      // Dos hojas envolventes 100% monocromáticas en tono + brillo de borde
      { d: 'M 21 60 C 24 78 38 95 60 99 C 46 89 39 76 34 61 C 30 55 20 54 21 60 Z', color: 'tone', clipped: false },
      { d: 'M 99 60 C 96 78 82 95 60 99 C 74 89 81 76 86 61 C 90 55 100 54 99 60 Z', color: 'tone', clipped: false },
      { d: 'M 35 84 C 48 92 72 92 85 84 C 78 96 70 100 60 100 C 50 100 42 96 35 84 Z', color: 'tone', clipped: false, opacity: 0.85 },
      { d: 'M 39 87 C 49 92 71 92 81 87', color: 'eye', clipped: false, opacity: 0.28 },
    ],
    eyeX: 60,
    eyeY: 57,
    eyeScale: 0.94,
    tilt: -3,
    topY: 22,
    unlockCost: 600,
    unlockStreak: 14,
  },
  {
    id: 'platano',
    label: 'Plátano',
    defaultName: 'Plati',
    defaultColor: '#F2A318',
    defaultAccessory: 'none',
    // Plátano peladito vertical 100% monocromático: cuerpo gordito de plátano arriba + 3 cáscaras curvas cayendo en arco hacia abajo (inconfundible y perfecto para ojos y accesorios!)
    path: 'M 60 22 C 74 22 83 33 85 52 C 86 73 79 97 60 97 C 41 97 34 73 35 52 C 37 33 46 22 60 22 Z',
    glazePath:
      // Base de la cáscara donde se abre el plátano
      'M 33 67 C 45 73 75 73 87 67 L 85 100 H 35 Z',
    details: [
      // Cabito clásico del plátano arriba (compacto para que gorros y sombreros lo cubran natural)
      { d: 'M 55.5 23 C 56.5 17.5 63.5 17.5 64.5 23 Z', color: 'tone', clipped: false },
      // Brillo longitudinal suave y arista del plátano pelado
      { d: 'M 47 31 C 43 43 43 56 45 66', color: 'eye', clipped: true, opacity: 0.25 },
      { d: 'M 73 31 C 77 43 77 56 75 66', color: 'tone', clipped: true, opacity: 0.4 },
      // Cáscara izquierda cayendo en arco elegante hacia abajo (forma clásica de banana/plátano pelado)
      { d: 'M 37 64 C 24 63 17 72 17 85 C 17 91 21 94 25 91 C 28 88 28 80 35 76 C 39 84 46 93 58 97 C 43 96 35 84 37 64 Z', color: 'tone', clipped: false },
      // Cáscara derecha cayendo en arco simétrico hacia abajo
      { d: 'M 83 64 C 96 63 103 72 103 85 C 103 91 99 94 95 91 C 92 88 92 80 85 76 C 81 84 74 93 62 97 C 77 96 85 84 83 64 Z', color: 'tone', clipped: false },
      // Pétalo frontal central de cáscara doblado suavemente hacia abajo
      { d: 'M 38 69 C 48 76 72 76 82 69 C 81 86 73 99 60 99 C 47 99 39 86 38 69 Z', color: 'tone', clipped: false },
      // Ribete claro monocromático en el doblez de las 3 cáscaras para dar volumen limpio
      { d: 'M 43 74 C 52 79 68 79 77 74', color: 'eye', clipped: false, opacity: 0.34 },
      { d: 'M 22 86 C 21 76 26 70 34 68', color: 'eye', clipped: false, opacity: 0.28 },
      { d: 'M 98 86 C 99 76 94 70 86 68', color: 'eye', clipped: false, opacity: 0.28 },
    ],
    eyeX: 60,
    eyeY: 51,
    eyeScale: 0.95,
    tilt: -3,
    topY: 22,
    unlockCost: 680,
    unlockStreak: 21,
  },
  {
    id: 'tamalito',
    label: 'Tamalito',
    defaultName: 'Tami',
    defaultColor: '#22A366',
    defaultAccessory: 'none',
    // Tamal tolimense 100% monocromático: moñito de hojas recogidas arriba + paquetico gordito amarrado con cabuya y nervaduras
    path: 'M 45 21 C 52 19 56 26 60 32 C 64 26 68 19 75 21 C 80 23 76 32 71 36 C 88 41 99 54 99 73 C 99 90 85 98 60 98 C 35 98 21 90 21 73 C 21 54 32 41 49 36 C 44 32 40 23 45 21 Z',
    glazePath: 'M 20 35 C 36 42 54 44 60 34 C 66 44 84 42 100 35 V 50 C 84 53 36 53 20 50 Z',
    details: [
      // Cabuya tradicional en monocromático (tono + hilo claro sutil) amarrando el cuello y la cintura
      { d: 'M 45 34 H 75 C 77 34 77 39 75 39 H 45 C 43 39 43 34 45 34 Z', color: 'tone', clipped: false },
      { d: 'M 48 36.5 H 72', color: 'eye', clipped: false, opacity: 0.65 },
      { d: 'M 21 82 C 36 86 84 86 99 82 V 87 C 84 91 36 91 21 87 Z', color: 'tone', clipped: true, opacity: 0.9 },
      { d: 'M 25 84.5 C 40 88 80 88 95 84.5', color: 'eye', clipped: true, opacity: 0.42 },
      { d: 'M 58 84 L 58 98 H 62 L 62 84 Z', color: 'tone', clipped: true, opacity: 0.85 },
      // Nervaduras limpias de la hoja de plátano
      { d: 'M 27 56 L 35 60', color: 'tone', clipped: true, opacity: 0.65 },
      { d: 'M 93 56 L 85 60', color: 'tone', clipped: true, opacity: 0.65 },
    ],
    eyeX: 60,
    eyeY: 64,
    eyeScale: 0.95,
    tilt: 2,
    topY: 22,
    unlockCost: 850,
    unlockStreak: 30,
  },
] as const;

export interface BakiOriginShapeDef {
  /** Nombre corto de la etapa 1 (origen/ingrediente). */
  stage1Label: string;
  /** Path SVG 100% flat del cuerpo pequeño en viewBox 0 0 120 120. */
  path: string;
  /** Detalle tonal principal recortado dentro del cuerpo (ej. hendidura de grano de café, brillo de crema…). */
  glazePath?: string;
  /** Detalles planos opcionales (chispitas de bolita de dona, hoyitos de quesito, puntico de maíz…). */
  details?: readonly BakiAccentPiece[];
  /** Posición óptica del centro de los ojos. */
  eyeX: number;
  eyeY: number;
  eyeScale?: number;
  tilt: number;
  topY: number;
}

/**
 * Etapa 1 (origen tierno) de cada uno de los 10 Baki — 100% flat, sin trazos, misma identidad y ojos Baki:
 * Tinto nace como un Grano de café, Arepa como un granito de Maíz, Dona como una Bolita de dona,
 * Pandebono como un Quesito, Ponqué como un Cacao, Cupcake como un Merenguito de crema,
 * Galleta como una Chispita de masa, Croissant como un grano de Trigo, Torta como un Bizcochito
 * y Empanada como una Bolita de masa.
 */
export const BAKI_ORIGIN_SHAPES: Record<BakiShapeId, BakiOriginShapeDef> = {
  tinto: {
    stage1Label: 'Grano',
    // Grano de café gordito y tierno con su hendidura curva icónica en tono (se transforma luego en pocillo de Tinto!)
    path: 'M 60 22 C 84 22 96 40 96 62 C 96 84 84 100 60 100 C 36 100 24 84 24 62 C 24 40 36 22 60 22 Z',
    details: [
      // Hendidura orgánica en S suave arriba y abajo, dejando el centro despejado para los ojos icónicos
      { d: 'M 57 22 C 61 30 62 37 59 44 C 57 46 54 45 55 41 C 57 36 56 30 53 23 Z', color: 'tone', clipped: true },
      { d: 'M 61 78 C 63 85 62 92 58 100 L 53 99 C 57 92 58 86 56 80 C 56 77 60 76 61 78 Z', color: 'tone', clipped: true },
    ],
    eyeX: 60,
    eyeY: 61,
    eyeScale: 1.05,
    tilt: -8,
    topY: 22,
  },
  chocoramo: {
    stage1Label: 'Cacao',
    // Fruto/bombón gordito de cacao con franja superior tonal (se transforma luego en Ponqué!)
    path: 'M 60 24 C 82 24 95 39 95 62 C 95 84 82 98 60 98 C 38 98 25 84 25 62 C 25 39 38 24 60 24 Z',
    glazePath: 'M 22 22 H 98 V 42 C 82 47 38 47 22 42 Z',
    details: [
      { d: 'M 57.5 24 H 62.5 V 38 C 62.5 40 57.5 40 57.5 38 Z', color: 'fill', clipped: true, opacity: 0.35 },
    ],
    eyeX: 60,
    eyeY: 65,
    eyeScale: 1.05,
    tilt: -4,
    topY: 24,
  },
  empanada: {
    stage1Label: 'Masa',
    // Bolita gordita de masa de maíz lista para doblarse (se transforma luego en Empanada!)
    path: 'M 60 28 C 85 28 99 42 99 64 C 99 86 85 98 60 98 C 35 98 21 86 21 64 C 21 42 35 28 60 28 Z',
    glazePath: 'M 20 81 C 38 87 82 87 100 81 V 100 H 20 Z',
    details: [
      { d: 'M 33 41 A 4.2 4.2 0 1 0 41.4 41 A 4.2 4.2 0 1 0 33 41 Z', color: 'tone', clipped: true, opacity: 0.7 },
      { d: 'M 79 42 A 3.6 3.6 0 1 0 86.2 42 A 3.6 3.6 0 1 0 79 42 Z', color: 'tone', clipped: true, opacity: 0.6 },
    ],
    eyeX: 60,
    eyeY: 63,
    eyeScale: 1.06,
    tilt: -3,
    topY: 28,
  },
  arepa: {
    stage1Label: 'Maíz',
    // Granito gordito y tierno de maíz con su base estrecha icónica (se transforma luego en Arepa!)
    path: 'M 60 24 C 84 24 96 36 94 58 C 92 78 78 98 60 98 C 42 98 28 78 26 58 C 24 36 36 24 60 24 Z',
    glazePath: 'M 34 80 C 44 76 76 76 86 80 L 74 100 H 46 Z',
    details: [
      { d: 'M 52 86 C 55 83 65 83 68 86 C 67 93 64 97 60 97 C 56 97 53 93 52 86 Z', color: '#FFE066', clipped: true, opacity: 0.85 },
    ],
    eyeX: 60,
    eyeY: 56,
    eyeScale: 1.06,
    tilt: 4,
    topY: 24,
  },
  cupcake: {
    stage1Label: 'Crema',
    // Copito tierno de crema/merengue con puntica rizada arriba (se transforma luego en Cupcake!)
    path: 'M 60 20 C 66 20 69 26 67 31 C 83 35 96 51 96 71 C 96 89 83 98 60 98 C 37 98 24 89 24 71 C 24 51 37 35 53 31 C 54 24 56 20 60 20 Z',
    glazePath: 'M 22 76 C 36 83 84 83 98 76 V 100 H 22 Z',
    eyeX: 60,
    eyeY: 63,
    eyeScale: 1.06,
    tilt: -3,
    topY: 20,
  },
  pandebono: {
    stage1Label: 'Quesito',
    // Cubito gordito y suave de queso fresco (se transforma luego en Pandebono!)
    path: 'M 34 28 H 86 C 94 28 96 32 96 42 V 82 C 96 92 92 96 84 96 H 36 C 28 96 24 92 24 82 V 42 C 24 32 26 28 34 28 Z',
    details: [
      { d: 'M 34 40 A 4.8 4.8 0 1 0 43.6 40 A 4.8 4.8 0 1 0 34 40 Z', color: 'tone', clipped: true, opacity: 0.75 },
      { d: 'M 77 42 A 3.8 3.8 0 1 0 84.6 42 A 3.8 3.8 0 1 0 77 42 Z', color: 'tone', clipped: true, opacity: 0.7 },
      { d: 'M 76 82 A 4.5 4.5 0 1 0 85 82 A 4.5 4.5 0 1 0 76 82 Z', color: 'tone', clipped: true, opacity: 0.65 },
    ],
    eyeX: 60,
    eyeY: 63,
    eyeScale: 1.05,
    tilt: 3,
    topY: 28,
  },
  croissant: {
    stage1Label: 'Trigo',
    // Granito tierno de trigo/hojaldre con pliegue suave arriba (se transforma luego en Croissant!)
    path: 'M 60 22 C 80 24 93 42 93 64 C 93 84 79 98 60 98 C 41 98 27 84 27 64 C 27 42 40 24 60 22 Z',
    glazePath: 'M 25 46 C 40 38 80 38 95 46 L 92 34 C 76 26 44 26 28 34 Z',
    eyeX: 60,
    eyeY: 64,
    eyeScale: 1.05,
    tilt: -7,
    topY: 22,
  },
  torta: {
    stage1Label: 'Bizcocho',
    // Petit-four / bizcochito cúbico tierno con capa de crema arriba (se transforma luego en Torta!)
    path: 'M 30 34 C 30 27 36 25 60 25 C 84 25 90 27 90 34 L 91 84 C 91 93 85 97 60 97 C 35 97 29 93 29 84 Z',
    glazePath: 'M 26 23 H 94 V 42 C 82 47 72 41 60 45 C 48 49 38 42 26 45 Z M 26 80 H 94 V 87 H 26 Z',
    eyeX: 60,
    eyeY: 63,
    eyeScale: 1.04,
    tilt: -2,
    topY: 25,
  },
  dona: {
    stage1Label: 'Bolita',
    // Bolita de dona gordita (donut hole) sin hueco todavía, con 3 chispitas alegres (se transforma luego en Dona!)
    path: 'M 60 25 C 84 25 97 40 97 62 C 97 84 84 98 60 98 C 36 98 23 84 23 62 C 23 40 36 25 60 25 Z',
    glazePath: 'M 21 23 H 99 V 50 C 88 55 77 48 66 53 C 54 58 43 49 33 54 C 27 56 23 54 21 52 Z',
    details: [
      { d: 'M 36 37 L 43 34 C 44.5 33.4 45.6 36.1 44.1 36.7 L 37.1 39.7 C 35.6 40.3 34.5 37.6 36 37 Z', color: '#FFCA3A', clipped: true },
      { d: 'M 75 35 L 82 39 C 83.4 39.8 81.9 42.4 80.5 41.6 L 73.5 37.6 C 72.1 36.8 73.6 34.2 75 35 Z', color: '#FF7AA8', clipped: true },
      { d: 'M 56 31 L 63 31 C 64.6 31 64.6 34 63 34 L 56 34 C 54.4 34 54.4 31 56 31 Z', color: '#7CEBFF', clipped: true },
    ],
    eyeX: 60,
    eyeY: 68,
    eyeScale: 1.04,
    tilt: -3,
    topY: 25,
  },
  galleta: {
    stage1Label: 'Chispita',
    // Gota/chispita tierna de masa de galleta con 2 chispas (se transforma luego en Galleta con mordida!)
    path: 'M 60 21 C 66 28 94 48 94 69 C 94 87 80 98 60 98 C 40 98 26 87 26 69 C 26 48 54 28 60 21 Z',
    details: [
      { d: 'M 37 76 A 4.4 4.4 0 1 0 45.8 76 A 4.4 4.4 0 1 0 37 76 Z', color: 'tone', clipped: true },
      { d: 'M 76 74 A 4.8 4.8 0 1 0 85.6 74 A 4.8 4.8 0 1 0 76 74 Z', color: 'tone', clipped: true },
    ],
    eyeX: 60,
    eyeY: 64,
    eyeScale: 1.04,
    tilt: 3,
    topY: 21,
  },
  pandeyuca: {
    stage1Label: 'Yuca',
    path: 'M 60 26 C 83 26 95 42 95 62 C 95 83 82 97 60 97 C 38 97 25 83 25 62 C 25 42 37 26 60 26 Z',
    details: [
      { d: 'M 36 42 A 4 2.6 -18 1 0 44 39 A 4 2.6 -18 1 0 36 42 Z', color: 'tone', clipped: true },
      { d: 'M 76 80 A 4.2 2.6 14 1 0 84 82 A 4.2 2.6 14 1 0 76 80 Z', color: 'tone', clipped: true },
    ],
    eyeX: 60,
    eyeY: 62,
    eyeScale: 1.04,
    tilt: -4,
    topY: 26,
  },
  corazon: {
    stage1Label: 'Rollito',
    path: 'M 60 26 C 85 26 98 41 98 62 C 98 84 85 97 60 97 C 35 97 22 84 22 62 C 22 41 35 26 60 26 Z',
    details: [
      { d: 'M 44 38 C 52 32 68 32 76 38', color: 'tone', clipped: true, opacity: 0.7 },
    ],
    eyeX: 60,
    eyeY: 64,
    eyeScale: 1.04,
    tilt: 3,
    topY: 26,
  },
  liberal: {
    stage1Label: 'Arequipe',
    path: 'M 60 22 C 69 32 94 50 94 70 C 94 87 80 98 60 98 C 40 98 26 87 26 70 C 26 50 51 32 60 22 Z',
    glazePath: 'M 24 76 C 40 82 80 82 96 76 V 100 H 24 Z',
    eyeX: 60,
    eyeY: 64,
    eyeScale: 1.04,
    tilt: -3,
    topY: 22,
  },
  aguacate: {
    stage1Label: 'Pepita',
    path: 'M 60 24 C 81 24 93 41 93 63 C 93 84 80 98 60 98 C 40 98 27 84 27 63 C 27 41 39 24 60 24 Z',
    details: [
      { d: 'M 42 40 A 5 3 -24 1 0 51 36 A 5 3 -24 1 0 42 40 Z', color: 'tone', clipped: true, opacity: 0.55 },
    ],
    eyeX: 60,
    eyeY: 62,
    eyeScale: 1.04,
    tilt: 4,
    topY: 24,
  },
  mazorca: {
    stage1Label: 'Granito',
    path: 'M 44 26 C 54 22 66 22 76 26 C 90 32 94 49 91 71 C 88 89 77 98 60 98 C 43 98 32 89 29 71 C 26 49 30 32 44 26 Z',
    glazePath: 'M 28 78 C 44 84 76 84 92 78 V 100 H 28 Z',
    eyeX: 60,
    eyeY: 60,
    eyeScale: 1.04,
    tilt: -4,
    topY: 23,
  },
  platano: {
    stage1Label: 'Tajadita',
    path: 'M 60 26 C 85 26 98 41 98 62 C 98 83 85 98 60 98 C 35 98 22 83 22 62 C 22 41 35 26 60 26 Z',
    details: [
      { d: 'M 46 36 A 3.4 3.4 0 1 0 52.8 36 A 3.4 3.4 0 1 0 46 36 Z', color: 'tone', clipped: true, opacity: 0.65 },
      { d: 'M 67 84 A 3.4 3.4 0 1 0 73.8 84 A 3.4 3.4 0 1 0 67 84 Z', color: 'tone', clipped: true, opacity: 0.65 },
    ],
    eyeX: 60,
    eyeY: 62,
    eyeScale: 1.04,
    tilt: 3,
    topY: 26,
  },
  tamalito: {
    stage1Label: 'Hojita',
    path: 'M 60 22 C 80 28 94 48 92 70 C 90 88 77 98 60 98 C 43 98 30 88 28 70 C 26 48 40 28 60 22 Z',
    details: [
      { d: 'M 26 78 C 42 82 78 82 94 78 V 83 C 78 87 42 87 26 83 Z', color: 'tone', clipped: true },
    ],
    eyeX: 60,
    eyeY: 62,
    eyeScale: 1.04,
    tilt: 2,
    topY: 22,
  },
};

export function resolveBakiOriginShape(id?: string): BakiOriginShapeDef {
  const shape = resolveBakiShape(id);
  return BAKI_ORIGIN_SHAPES[shape.id];
}

export function resolveBakiShape(id?: string): BakiShapeDef {
  if (!id) return BAKI_SHAPES[0]!;
  if (id === 'bunuelo') return BAKI_SHAPES.find((s) => s.id === 'dona')!;
  if (id === 'almojabana') return BAKI_SHAPES.find((s) => s.id === 'cupcake')!;
  if (id === 'oblea') return BAKI_SHAPES.find((s) => s.id === 'galleta')!;
  if (id === 'palito') return BAKI_SHAPES.find((s) => s.id === 'torta')!;
  return BAKI_SHAPES.find((s) => s.id === id) ?? BAKI_SHAPES[0]!;
}

export function resolveBakiColor(hexOrId?: string): BakiColorDef {
  if (!hexOrId) return BAKI_COLORS[0]!;
  const q = hexOrId.trim().toLowerCase();
  const byId = BAKI_COLORS.find((c) => c.id === q);
  if (byId) return byId;
  const byHex = BAKI_COLORS.find((c) => c.fill.toLowerCase() === q || c.tone.toLowerCase() === q);
  if (byHex) return byHex;
  if (q === '#20222d' || q === '#232536') return BAKI_COLORS[0]!;
  if (q === '#4a3429' || q === '#563221' || q === '#5b3624' || q === '#4e3122') return BAKI_COLORS[1]!;
  if (q === '#f09a14') return BAKI_COLORS[3]!;
  if (q === '#7559ff') return BAKI_COLORS[5]!;
  if (q === '#f2efe9' || q === '#eae6dd') return BAKI_COLORS[9]!;
  // Para cualquier color personalizado fuera de la paleta fija, oscurecemos un 22% para que `tone` siempre dé relieve monocromático real.
  let autoTone = hexOrId;
  const m = q.match(/^#([0-9a-f]{6})$/);
  if (m) {
    const r = Math.max(0, Math.round(parseInt(m[1]!.slice(0, 2), 16) * 0.76));
    const g = Math.max(0, Math.round(parseInt(m[1]!.slice(2, 4), 16) * 0.76));
    const b = Math.max(0, Math.round(parseInt(m[1]!.slice(4, 6), 16) * 0.76));
    autoTone = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
  }
  return {
    id: 'custom',
    label: 'Tuyo',
    fill: hexOrId,
    tone: autoTone,
    eye: '#FFFFFF',
    visorGlow: '#7CEBFF',
  };
}
