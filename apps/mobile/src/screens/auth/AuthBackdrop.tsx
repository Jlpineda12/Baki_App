import React from 'react';
import { FlatTexturedBackdrop } from '../../components/TexturedBackdrop';

/**
 * Fondo flat con textura sutil de papel fino (sin degradados plásticos ni adornos invasivos).
 * Deja que el minimalismo y la personalización de Baki sean el centro de atención.
 */
export function AnimatedShowcaseBackdrop({
  variant,
  themeId,
}: {
  variant: 'pool' | 'teal' | 'pastel';
  themeId?: string;
}) {
  const resolved = themeId ?? (variant === 'teal' ? 'mint-paper' : 'warm-paper');
  return <FlatTexturedBackdrop themeId={resolved} variant="dots" />;
}
