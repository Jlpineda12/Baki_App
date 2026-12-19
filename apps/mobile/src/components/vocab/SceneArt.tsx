import React from 'react';
import Svg from 'react-native-svg';
import type { BakiShapeId, RoleplayScene, VocabPose, VocabProp, VocabTone } from '@lingopulse/shared';
import { VocabIcon } from './VocabIcon';
import { renderVocabProp } from './VocabProps';

/**
 * Arte de las escenas de roleplay, sin emojis: el personaje es un Baki (forma y color propios,
 * siempre los mismos para ese nombre) con el objeto de su oficio; la escena se marca con un objeto SVG.
 */

const SHAPES: BakiShapeId[] = ['empanada', 'arepa', 'cupcake', 'pandebono', 'croissant', 'torta', 'dona', 'tinto', 'galleta', 'chocoramo'];
const COLORS = ['orange', 'mint', 'violet', 'pink', 'cobalt', 'sage', 'amber', 'lavender', 'sakura', 'terracotta', 'cocoa', 'matcha'];
const TONES: VocabTone[] = ['peach', 'sky', 'mint', 'butter', 'blush', 'violet'];

function hash(text: string): number {
  let h = 7;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** Forma y color fijos para un personaje (por su nombre). */
export function personaLook(name: string): { shapeId: BakiShapeId; color: string } {
  const h = hash(name);
  return { shapeId: SHAPES[h % SHAPES.length]!, color: COLORS[(h >>> 5) % COLORS.length]! };
}

export function sceneTone(scene: Pick<RoleplayScene, 'unitId'>): VocabTone {
  const n = Number(scene.unitId.slice(-2)) || 0;
  return TONES[n % TONES.length]!;
}

/** Avatar del personaje de una escena. Al tocarlo, reacciona según la pose. */
export function PersonaAvatar({
  scene,
  size = 56,
  pose = 'wave',
  withProp = true,
}: {
  scene: RoleplayScene;
  size?: number;
  pose?: VocabPose;
  withProp?: boolean;
}) {
  const look = personaLook(scene.persona.name);
  return (
    <VocabIcon
      spec={{ pose, prop: withProp ? scene.persona.prop : null, tone: sceneTone(scene) }}
      shapeId={look.shapeId}
      color={look.color}
      size={size}
      speak={false}
      badge
      accessibilityLabel={scene.persona.name}
    />
  );
}

/** Objeto suelto (sin Baki), para marcar una escena junto a su título. */
export function PropGlyph({ prop, size = 20 }: { prop: VocabProp; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      {renderVocabProp(prop)}
    </Svg>
  );
}
