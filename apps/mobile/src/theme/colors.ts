import { Platform } from 'react-native';

import { accent, neutral, radius } from '@lingopulse/shared';

/**
 * Sistema de diseño Baki (6–50 años) — Calidez geométrica, bloques pastel juguetones,
 * tipografía redondeada amigable (Fredoka + Nunito) y superficies flat con textura de papel.
 */
export const COLORS = {
  bgCanvas: neutral.bg,
  cardSurface: neutral.surface,
  cardMuted: neutral.surfaceMuted,
  borderSubtle: neutral.hairline,
  inkPrimary: neutral.ink,
  inkSecondary: neutral.ink2,
  inkMuted: neutral.ink3,
  accentBlue: accent.blue.solid,
  accentSky: accent.sky.base,
  accentSoftBg: accent.blue.soft,
  coral: accent.coral.solid,
  coralSoftBg: accent.coral.soft,
  emerald: accent.green.solid,
  emeraldSoftBg: accent.green.soft,
  amber: accent.amber.solid,
  amberSoftBg: accent.amber.soft,
  purple: accent.violet.solid,
  purpleSoftBg: accent.violet.soft,
} as const;

export const THEME = {
  bg: neutral.bg,
  surface: neutral.surface,
  fill: neutral.fill,
  fill2: neutral.fill2,
  ink: neutral.ink,
  ink2: neutral.ink2,
  ink3: neutral.ink3,
  /** Bordes y elementos deshabilitados (no para texto). */
  ink4: neutral.ink4,
  /** Borde limpio de tarjetas. */
  border: neutral.border,
  hairline: neutral.hairline,
  blue: accent.blue.solid,
  green: accent.green.solid,
  red: accent.coral.solid,
  orange: accent.amber.solid,
  violet: accent.violet.solid,
  gold: accent.gold.solid,
  goldLight: accent.gold.soft,
  /** Versiones vivas para íconos grandes (estrellas, trofeos) y decoración. */
  goldBright: accent.gold.base,
  blueBright: accent.blue.base,
  greenBright: accent.green.base,
  /** Tonos profundos para contrastes puntuales. */
  blueDeep: accent.blue.deep,
  greenDeep: accent.green.deep,
  redDeep: accent.coral.deep,
  violetDeep: accent.violet.deep,
  goldDeep: accent.gold.deep,
};

/** Paleta de superficies pastel inspirada en Paired / Headspace / BitePal / Ahead. */
export const PASTEL = {
  violet: '#EFE8FF',
  peach: '#FFE9DD',
  butter: '#FFF4CE',
  mint: '#DFF7EE',
  sky: '#E3F2FF',
  blush: '#FFE6F0',
  cream: '#FFF9EC',
} as const;

/** Degradados de juego por habilidad y categoría (mismo color por habilidad que la web). */
export const GRADIENTS = {
  speaking: accent.coral.gradient,
  listening: accent.violet.gradient,
  reading: accent.green.gradient,
  writing: accent.amber.gradient,
  daily: accent.blue.gradient,
  lesson: ['#9B6BFF', '#5E35E8'],
  pet: accent.pink.gradient,
  gold: accent.gold.gradient,
  ink: ['#4A8CFF', '#0062FF'],
} as const satisfies Record<string, readonly [string, string]>;

export type GradientKey = keyof typeof GRADIENTS;

/** Familias tipográficas cargadas vía expo-font (Fredoka display + Nunito UI redondeada). */
export const FONTS = {
  displayBold: 'Fredoka_700Bold',
  displaySemi: 'Fredoka_600SemiBold',
  extraBold: 'Nunito_800ExtraBold',
  bold: 'Nunito_700Bold',
  semi: 'Nunito_600SemiBold',
  regular: 'Nunito_500Medium',
} as const;

export const FONT = Platform.select({
  web: '"Nunito", -apple-system, BlinkMacSystemFont, "SF Pro Rounded", system-ui, sans-serif',
  default: FONTS.regular,
});

export const TYPE = {
  largeTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 32,
    fontWeight: '700' as const,
    letterSpacing: -0.4,
    color: THEME.ink,
  },
  title1: {
    fontFamily: FONTS.displayBold,
    fontSize: 25,
    fontWeight: '700' as const,
    letterSpacing: -0.3,
    color: THEME.ink,
  },
  title2: {
    fontFamily: FONTS.displaySemi,
    fontSize: 21,
    fontWeight: '600' as const,
    letterSpacing: -0.2,
    color: THEME.ink,
  },
  headline: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    fontWeight: '800' as const,
    letterSpacing: -0.1,
    color: THEME.ink,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 16,
    lineHeight: 23,
    color: THEME.ink,
  },
  callout: {
    fontFamily: FONTS.semi,
    fontSize: 15,
    lineHeight: 21,
    color: THEME.ink,
  },
  subhead: {
    fontFamily: FONTS.semi,
    fontSize: 14,
    lineHeight: 19,
    color: THEME.ink2,
  },
  footnote: {
    fontFamily: FONTS.regular,
    fontSize: 13,
    lineHeight: 18,
    color: THEME.ink2,
  },
  caption: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700' as const,
    letterSpacing: 0,
    color: THEME.ink3,
  },
};

export const SHADOW = {
  card: {
    shadowColor: '#1F1D2B',
    shadowOpacity: 0.045,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  float: {
    shadowColor: '#1F1D2B',
    shadowOpacity: 0.1,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 9 },
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOpacity: 0.2,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 5,
  }),
};

export const RADIUS = { card: radius.card, tile: radius.tile, control: radius.control, pill: radius.pill };

/** Tinte sólido del color de la mascota (mezclado con blanco) para fondos pastel planos. */
export function petTint(hex: string, whiteRatio = 0.82): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * whiteRatio);
  const r = mix((n >> 16) & 255);
  const g = mix((n >> 8) & 255);
  const b = mix(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | (b & 255)).toString(16).slice(1)}`;
}
