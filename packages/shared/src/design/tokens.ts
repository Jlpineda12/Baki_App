/**
 * Sistema de diseño de LingoPulse: una sola fuente de verdad para la app (Expo) y la web (Astro).
 *
 * Identidad (6–50 años): calidez geométrica + espacio para respirar + movimiento orgánico.
 * Inspirado en el lenguaje táctil y limpio de Headspace, Ahead, Paired y How We Feel:
 * lienzo papel cálido (#FAF9F6), tarjetas limpias sin bordes duros, pasteles por habilidad y acentos vivos.
 * Regla de contraste (WCAG AA, verificada en tokens.test.ts):
 *  - `base`   → color vivo para decoración, degradados, íconos grandes y fondos SIN texto encima.
 *  - `solid`  → para texto sobre blanco/fondo y para fondos con texto blanco encima (≥ 4.5:1).
 *  - `soft`   → fondo pastel tintado; sobre él el texto va en `solid` o en tinta.
 *  - `onBase` → color del texto si de verdad hay que escribir sobre `base`.
 */

export const neutral = {
  /** Fondo de la app (papel cálido sereno, sin fatiga visual). */
  bg: '#FAF9F6',
  surface: '#FFFFFF',
  surfaceMuted: '#F3F1EC',
  fill: '#F1EFE9',
  fill2: '#E7E4DC',
  /** Borde suave y sutil para divisores y controles. */
  border: '#E5E2D9',
  hairline: 'rgba(31, 29, 43, 0.08)',
  /** Tinta principal carbón cálido. */
  ink: '#1F1D2B',
  /** Texto secundario. */
  ink2: '#565368',
  /** Texto terciario / captions / pestañas inactivas (≥ 4.5:1 sobre fill y bg). */
  ink3: '#625F75',
  /** Solo para bordes, separadores y elementos deshabilitados (no para texto). */
  ink4: '#ABA8B8',
  white: '#FFFFFF',
} as const;

export interface Accent {
  base: string;
  solid: string;
  /** Tono profundo para estados presionados, sombras sutiles y contraste. */
  deep: string;
  soft: string;
  onBase: string;
  gradient: readonly [string, string];
}

export const accent = {
  blue: { base: '#2563EB', solid: '#1B52D1', deep: '#143FA3', soft: '#EEF4FF', onBase: '#FFFFFF', gradient: ['#5A8BFF', '#1B52D1'] },
  sky: { base: '#3BB8FF', solid: '#00669E', deep: '#004D78', soft: '#EAF7FF', onBase: '#1F1D2B', gradient: ['#80D4FF', '#1F9DE6'] },
  green: { base: '#28B872', solid: '#157D49', deep: '#0F5E37', soft: '#EAF8F0', onBase: '#1F1D2B', gradient: ['#49D692', '#157D49'] },
  coral: { base: '#F25C69', solid: '#C42340', deep: '#961830', soft: '#FFF0F2', onBase: '#1F1D2B', gradient: ['#FF858F', '#C42340'] },
  amber: { base: '#F59E0B', solid: '#9E5400', deep: '#784000', soft: '#FFF5E4', onBase: '#1F1D2B', gradient: ['#FFBD4A', '#F47D31'] },
  violet: { base: '#7559FF', solid: '#583CD9', deep: '#4229B0', soft: '#F2EEFF', onBase: '#FFFFFF', gradient: ['#9E87FF', '#583CD9'] },
  pink: { base: '#F26B94', solid: '#BD1E56', deep: '#911542', soft: '#FFF0F5', onBase: '#1F1D2B', gradient: ['#FF9FBC', '#BD1E56'] },
  gold: { base: '#E0A122', solid: '#855A00', deep: '#634300', soft: '#FDF4DC', onBase: '#1F1D2B', gradient: ['#FFE082', '#E0A122'] },
} as const satisfies Record<string, Accent>;

export type AccentName = keyof typeof accent;

/** Un color por habilidad / sección, igual en la app y en la web. */
export const skillAccent = {
  /** Hoy / ruta del día. */
  daily: 'blue',
  /** Cofre diario (tesoro). */
  chest: 'gold',
  speaking: 'coral',
  listening: 'violet',
  reading: 'green',
  writing: 'amber',
  lesson: 'violet',
  pet: 'pink',
  arena: 'pink',
  reward: 'gold',
} as const satisfies Record<string, AccentName>;

export type SkillName = keyof typeof skillAccent;

export function skillColor(skill: SkillName): Accent {
  return accent[skillAccent[skill]];
}

export const radius = { xs: 10, sm: 12, control: 16, tile: 22, card: 26, pill: 999 } as const;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const;

/** Escala tipográfica compartida (px). La app la usa tal cual; la web la convierte a rem/clamp. */
export const typeScale = {
  largeTitle: { size: 31, weight: 800, tracking: -0.8 },
  title1: { size: 25, weight: 800, tracking: -0.6 },
  title2: { size: 20, weight: 800, tracking: -0.4 },
  headline: { size: 16, weight: 700, tracking: -0.2 },
  body: { size: 16, weight: 500, tracking: -0.2, lineHeight: 23 },
  callout: { size: 15, weight: 500, tracking: -0.15, lineHeight: 21 },
  subhead: { size: 14, weight: 500, tracking: 0, lineHeight: 19 },
  footnote: { size: 13, weight: 500, tracking: 0, lineHeight: 18 },
  caption: { size: 11, weight: 700, tracking: 1, uppercase: true },
} as const;

export const fonts = {
  /** Títulos: redondeada y amigable; en Apple cae en SF Rounded. */
  display: "'Nunito', ui-rounded, 'SF Pro Rounded', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  /** Texto: la fuente del sistema (igual que la app). */
  body: "system-ui, -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif",
} as const;

export const motion = {
  fast: 140,
  mid: 260,
  slow: 520,
  easeOut: 'cubic-bezier(0.22, 1, 0.36, 1)',
  spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
} as const;

/* ------------------------------- Contraste ------------------------------- */

function channel(v: number) {
  const c = v / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Luminancia relativa de un color #RRGGBB (WCAG 2.x). */
export function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** Razón de contraste entre dos colores #RRGGBB (1 a 21). */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/* --------------------------- Variables CSS (web) --------------------------- */

function kebab(s: string) {
  return s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}

/**
 * Todas las variables CSS del sistema (`--lp-…`), para inyectarlas en :root de la web.
 * Ej.: --lp-bg, --lp-ink3, --lp-blue, --lp-blue-solid, --lp-blue-soft, --lp-speaking, --lp-radius-card…
 */
export function tokensToCssVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [k, v] of Object.entries(neutral)) vars[`--lp-${kebab(k)}`] = v;
  for (const [name, a] of Object.entries(accent)) {
    vars[`--lp-${name}`] = a.base;
    vars[`--lp-${name}-solid`] = a.solid;
    vars[`--lp-${name}-deep`] = a.deep;
    vars[`--lp-${name}-soft`] = a.soft;
    vars[`--lp-${name}-on`] = a.onBase;
    vars[`--lp-${name}-gradient`] = `linear-gradient(135deg, ${a.gradient[0]}, ${a.gradient[1]})`;
  }
  for (const [skill, name] of Object.entries(skillAccent)) {
    vars[`--lp-${skill}`] = `var(--lp-${name})`;
    vars[`--lp-${skill}-solid`] = `var(--lp-${name}-solid)`;
    vars[`--lp-${skill}-deep`] = `var(--lp-${name}-deep)`;
    vars[`--lp-${skill}-soft`] = `var(--lp-${name}-soft)`;
  }
  for (const [k, v] of Object.entries(radius)) vars[`--lp-radius-${k}`] = `${v}px`;
  vars['--lp-font-display'] = fonts.display;
  vars['--lp-font-body'] = fonts.body;
  return vars;
}

export function tokensToCss(selector = ':root'): string {
  const body = Object.entries(tokensToCssVars())
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n');
  return `${selector} {\n${body}\n}`;
}
