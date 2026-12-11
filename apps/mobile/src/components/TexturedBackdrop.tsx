import React from 'react';
import { StyleSheet, View } from 'react-native';

export interface PaperTheme {
  id: string;
  label: string;
  bg: string;
  swatch: string;
  ink: string;
  inkMuted: string;
  dark?: boolean;
}

/**
 * Superficie limpia flat de Baki (sin patrones de puntos ni ruido visual).
 * Mantenemos el export por compatibilidad con perfiles guardados.
 */
export const PAPER_THEMES: readonly PaperTheme[] = [
  { id: 'warm-paper', label: 'Limpio', bg: '#FAF9F6', swatch: '#FAF9F6', ink: '#181920', inkMuted: '#646273' },
] as const;

export function resolvePaperTheme(_id?: string): PaperTheme {
  return PAPER_THEMES[0]!;
}

/** Superficie limpia sin puntos. */
export function PaperTextureOverlay(_props: {
  variant?: 'dots' | 'grain';
  tone?: 'light' | 'dark';
  opacity?: number;
}) {
  return null;
}

/** Fondo sólido plano y limpio (#FAF9F6). */
export function FlatTexturedBackdrop({
  themeId,
}: {
  themeId?: string;
  variant?: 'dots' | 'grain';
}) {
  const theme = resolvePaperTheme(themeId);
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg }]} />;
}
