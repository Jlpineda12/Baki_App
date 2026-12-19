import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';
import {
  BAKI_COLORS,
  BAKI_SHAPES,
  resolveBakiColor,
  resolveBakiEyeColor,
  resolveBakiOriginShape,
  resolveBakiShape,
  type BakiAccentPiece,
  type BakiAccessoryId,
  type BakiColorDef,
  type BakiEyeId,
  type BakiShapeId,
} from '@lingopulse/shared';
import type { AccessoryId, EyeStyle, PetConfig, PetMood, PetStage } from '../game/pet';
import { haptic } from './motion';

const NATIVE = Platform.OS !== 'web';

export type BakiState = 'idle' | 'greet' | 'listening' | 'thinking' | 'speaking' | 'celebrate';

export { BAKI_COLORS, BAKI_SHAPES, resolveBakiColor, resolveBakiShape };
export type { BakiAccessoryId, BakiColorDef, BakiEyeId, BakiShapeId };

function mapEyeStyle(style?: EyeStyle | BakiEyeId): BakiEyeId {
  if (!style || style === 'round' || style === 'pill') return 'pill';
  if (style === 'cool' || style === 'visor') return 'visor';
  if (style === 'happy') return 'happy';
  if (style === 'wink') return 'wink';
  if (style === 'sleepy' || style === 'zen') return 'zen';
  if (style === 'sparkle' || style === 'bright') return 'round';
  return 'pill';
}

const VALID_ACCESSORIES: ReadonlySet<BakiAccessoryId> = new Set([
  'none',
  'candle',
  'cherry',
  'sprout',
  'glasses',
  'headphones',
  'halo',
  'crown',
  'vr',
  'pixel_shades',
  'cat_headphones',
  'wizard',
  'antenna',
  'lightning',
  // Anime & Manga
  'poke_cap',
  'pikachu_ears',
  'shinobi_band',
  'straw_hat',
  'scouter',
  'kitsune_mask',
  'saiyan_aura',
  // Cómics & Superhéroes
  'spidey_lenses',
  'hero_star',
  'viking_helm',
  'bat_cowl',
  'iron_mask',
  // Series & Cine
  'hp_glasses',
  'heisenberg',
  'squid_mask',
  'grogu_ears',
  'trooper_helm',
  // Estilo & Cute
  'cap',
  'beanie',
  'beret',
  'bow',
  'flower',
  'tiara',
  'shades',
  'vueltiao',
  'grad',
  'chef',
]);

export function mapAccessory(acc?: AccessoryId | BakiAccessoryId, glasses?: string): BakiAccessoryId {
  if (acc && VALID_ACCESSORIES.has(acc as BakiAccessoryId)) {
    return acc as BakiAccessoryId;
  }
  if (glasses && glasses !== 'none') return 'glasses';
  return 'none';
}

export function renderSkinPattern(palette: BakiColorDef) {
  switch (palette.pattern) {
    case 'cyber':
      return (
        <G opacity={0.85}>
          <Path d="M 18 46 H 38 L 45 53 H 54" fill="none" stroke="#00F0FF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="54" cy="53" r="2.2" fill="#00F0FF" />
          <Path d="M 102 48 H 84 L 77 41 H 68" fill="none" stroke="#FF3DF0" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="68" cy="41" r="2.2" fill="#FF3DF0" />
          <Path d="M 24 84 H 46 L 52 90 H 72 L 78 84 H 98" fill="none" stroke="#00F0FF" strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
        </G>
      );
    case 'galaxy':
      return (
        <G>
          <Circle cx="34" cy="42" r="9" fill="#6D4AFF" opacity="0.34" />
          <Circle cx="86" cy="80" r="12" fill="#EC4899" opacity="0.24" />
          <Path d="M 35 44 L 36.4 40.6 L 37.8 44 L 41 45.4 L 37.8 46.8 L 36.4 50 L 35 46.8 L 31.8 45.4 Z" fill="#FFF6D6" />
          <Path d="M 82 40 L 83.2 37.5 L 84.4 40 L 87 41.2 L 84.4 42.4 L 83.2 45 L 82 42.4 L 79.5 41.2 Z" fill="#9EF0FF" />
          <Circle cx="44" cy="86" r="1.8" fill="#FFF6D6" opacity="0.85" />
          <Circle cx="78" cy="82" r="2.2" fill="#E9D5FF" opacity="0.85" />
          <Circle cx="60" cy="34" r="1.6" fill="#9EF0FF" opacity="0.9" />
          <Circle cx="92" cy="60" r="1.5" fill="#FFF6D6" opacity="0.75" />
        </G>
      );
    case 'sakura':
      return (
        <G opacity={0.85}>
          <Path d="M 33 44 C 36 39 42 40 41 46 C 39 49 33 48 33 44 Z" fill="#FFF0F7" />
          <Path d="M 81 42 C 85 38 90 41 88 46 C 86 49 80 46 81 42 Z" fill="#FFF0F7" />
          <Path d="M 78 82 C 82 79 87 82 85 86 C 82 88 77 86 78 82 Z" fill="#F472B6" opacity="0.7" />
          <Circle cx="36" cy="83" r="2.4" fill="#FFF0F7" opacity="0.8" />
        </G>
      );
    case 'rainbow':
      return (
        <G opacity={0.88}>
          <Rect x="10" y="20" width="100" height="6" fill="#FF6B8B" />
          <Rect x="10" y="26" width="100" height="5.5" fill="#FFB347" />
          <Rect x="10" y="31.5" width="100" height="5.5" fill="#FFE066" />
          <Rect x="10" y="37" width="100" height="5.5" fill="#52D19A" />
          <Rect x="10" y="42.5" width="100" height="5.5" fill="#4DA6FF" />
          <Rect x="10" y="48" width="100" height="5.5" fill="#9B7BFF" />
        </G>
      );
    case 'pixel':
      return (
        <G opacity={0.7}>
          <Rect x="28" y="34" width="7" height="7" fill="#5EFCE8" />
          <Rect x="35" y="41" width="7" height="7" fill="#FFE66D" />
          <Rect x="82" y="36" width="7" height="7" fill="#FF5CA8" />
          <Rect x="75" y="43" width="7" height="7" fill="#5EFCE8" />
          <Rect x="32" y="82" width="6" height="6" fill="#FF5CA8" />
          <Rect x="80" y="80" width="6" height="6" fill="#FFE66D" />
        </G>
      );
    case 'gold':
      return (
        <G>
          <Path d="M 28 24 L 44 24 L 30 96 L 14 96 Z" fill="#FEF08A" opacity="0.34" />
          <Path d="M 52 24 L 60 24 L 46 96 L 38 96 Z" fill="#FFFFFF" opacity="0.28" />
          <Path d="M 82 40 L 83.5 36 L 85 40 L 89 41.5 L 85 43 L 83.5 47 L 82 43 L 78 41.5 Z" fill="#FFFDF0" />
          <Circle cx="36" cy="83" r="2.2" fill="#FFFDF0" opacity="0.85" />
        </G>
      );
    case 'ice':
      return (
        <G opacity={0.72}>
          <Path d="M 28 24 L 46 24 L 32 96 L 16 96 Z" fill="#E0F7FF" opacity="0.45" />
          <Path d="M 80 42 L 86 42 M 83 39 L 83 45 M 81 40 L 85 44 M 85 40 L 81 44" fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          <Circle cx="38" cy="82" r="2.2" fill="#FFFFFF" />
        </G>
      );
    case 'tokyo':
      return (
        <G opacity={0.9}>
          <Path d="M 16 40 L 42 32 M 78 34 L 104 42" fill="none" stroke="#FF4FD8" strokeWidth="3" strokeLinecap="round" />
          <Path d="M 20 84 L 44 90 M 76 90 L 100 84" fill="none" stroke="#00F0FF" strokeWidth="2.6" strokeLinecap="round" />
          <Circle cx="86" cy="44" r="2.4" fill="#FFE66D" />
          <Circle cx="34" cy="46" r="2" fill="#00F0FF" />
        </G>
      );
    case 'tech_hero':
      return (
        <G>
          <Path d="M 22 34 L 44 46 H 76 L 98 34" fill="none" stroke="#FACC15" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.92" />
          <Circle cx="60" cy="86" r="6.5" fill="#7CEBFF" />
          <Circle cx="60" cy="86" r="3.6" fill="#FFFFFF" />
        </G>
      );
    case 'knight':
      return (
        <G>
          <Rect x="16" y="81" width="88" height="6" fill="#EAB308" opacity="0.92" />
          <Rect x="53" y="79" width="14" height="10" rx="2.5" fill="#FACC15" />
          <Path d="M 26 36 L 42 42 M 94 36 L 78 42" fill="none" stroke="#334155" strokeWidth="2.4" strokeLinecap="round" />
        </G>
      );
    case 'force':
      return (
        <G opacity={0.85}>
          <Path d="M 24 88 L 96 36" fill="none" stroke="#A7F3D0" strokeWidth="3.5" strokeLinecap="round" opacity="0.45" />
          <Path d="M 24 88 L 96 36" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
          <Circle cx="36" cy="42" r="2.2" fill="#FEF08A" />
          <Circle cx="84" cy="82" r="2" fill="#7CEBFF" />
        </G>
      );
    default:
      return null;
  }
}

/** Accesorios que físicamente salen por DETRÁS del cuerpo (orejas laterales, aura, diadema trasera de audífonos, antena, velita, halo). */
export function renderBackAccessory(
  accessory: BakiAccessoryId,
  ex: number,
  ey: number,
  ty: number,
  palette: BakiColorDef,
) {
  switch (accessory) {
    case 'candle':
      return (
        <G>
          <Rect x="56.5" y={ty - 13} width="7" height="15" rx="3" fill={palette.tone} />
          <Path
            d={`M 60 ${ty - 24} C 63.4 ${ty - 20} 63.6 ${ty - 16} 60 ${ty - 14.2} C 56.4 ${ty - 16} 56.6 ${ty - 20} 60 ${ty - 24} Z`}
            fill="#FFCA3A"
          />
        </G>
      );
    case 'cherry':
      return (
        <G>
          <Path d={`M 60 ${ty - 8} C 61 ${ty - 13} 64 ${ty - 16} 68 ${ty - 17}`} fill="none" stroke="#5A332A" strokeWidth="2.4" strokeLinecap="round" />
          <Circle cx="60" cy={ty - 4} r="7.4" fill="#E0434E" />
          <Circle cx="57.6" cy={ty - 6.6} r="1.9" fill="#FFFFFF" opacity="0.4" />
        </G>
      );
    case 'halo':
      return (
        <Ellipse
          cx="60"
          cy={ty - 11}
          rx="19"
          ry="5"
          fill="none"
          stroke="#FACC15"
          strokeWidth="2.8"
          strokeDasharray="5 3"
          opacity="0.95"
        />
      );
    case 'sprout':
      return (
        <G>
          <Path d={`M 60 ${ty + 2} V ${ty - 14}`} fill="none" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
          <Path d={`M 60 ${ty - 11} C 52 ${ty - 13} 47 ${ty - 20} 51 ${ty - 23} C 56 ${ty - 25} 61 ${ty - 19} 60 ${ty - 11} Z`} fill="#22C55E" />
          <Path d={`M 60 ${ty - 12} C 68 ${ty - 14} 73 ${ty - 21} 69 ${ty - 24} C 64 ${ty - 26} 59 ${ty - 20} 60 ${ty - 12} Z`} fill="#4ADE80" />
        </G>
      );
    case 'antenna':
      return (
        <G>
          <Path d={`M 60 ${ty + 2} C 60 ${ty - 8} 63 ${ty - 14} 65 ${ty - 19}`} fill="none" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
          <Circle cx="65" cy={ty - 21} r="5.5" fill="#00F0FF" />
          <Circle cx="63.5" cy={ty - 22.5} r="1.8" fill="#FFFFFF" />
        </G>
      );
    case 'lightning':
      return (
        <Path
          d={`M 63 ${ty - 24} L 51 ${ty - 9} H 60 L 56 ${ty + 2} L 70 ${ty - 13} H 61 Z`}
          fill="#FACC15"
          stroke="#B45309"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      );
    case 'pikachu_ears':
      return (
        <G>
          <Path d={`M 42 ${ty + 7} C 31 ${ty - 6} 24 ${ty - 20} 27 ${ty - 23} C 33 ${ty - 24} 46 ${ty - 12} 51 ${ty + 5} Z`} fill="#FACC15" />
          <Path d={`M 27 ${ty - 23} C 31 ${ty - 24} 37 ${ty - 19} 39 ${ty - 15} L 31 ${ty - 13} C 28 ${ty - 17} 26 ${ty - 21} 27 ${ty - 23} Z`} fill="#181920" />
          <Path d={`M 78 ${ty + 7} C 89 ${ty - 6} 96 ${ty - 20} 93 ${ty - 23} C 87 ${ty - 24} 74 ${ty - 12} 69 ${ty + 5} Z`} fill="#FACC15" />
          <Path d={`M 93 ${ty - 23} C 89 ${ty - 24} 83 ${ty - 19} 81 ${ty - 15} L 89 ${ty - 13} C 92 ${ty - 17} 94 ${ty - 21} 93 ${ty - 23} Z`} fill="#181920" />
        </G>
      );
    case 'grogu_ears':
      return (
        <G>
          <Path d={`M 27 ${ey - 8} C 11 ${ey - 13} 2 ${ey - 6} 4 ${ey + 1} C 6 ${ey + 8} 18 ${ey + 5} 28 ${ey + 2} Z`} fill="#34D399" />
          <Path d={`M 24 ${ey - 4} C 14 ${ey - 6} 8 ${ey - 2} 9 ${ey + 1} C 11 ${ey + 3} 18 ${ey + 2} 24 ${ey} Z`} fill="#FDA4AF" opacity="0.85" />
          <Path d={`M 93 ${ey - 8} C 109 ${ey - 13} 118 ${ey - 6} 116 ${ey + 1} C 114 ${ey + 8} 102 ${ey + 5} 92 ${ey + 2} Z`} fill="#34D399" />
          <Path d={`M 96 ${ey - 4} C 106 ${ey - 6} 112 ${ey - 2} 111 ${ey + 1} C 109 ${ey + 3} 102 ${ey + 2} 96 ${ey} Z`} fill="#FDA4AF" opacity="0.85" />
        </G>
      );
    case 'saiyan_aura':
      return (
        <G>
          <Path
            d={`M 30 ${ty + 9} L 24 ${ty - 9} L 39 ${ty - 4} L 37 ${ty - 23} L 52 ${ty - 11} L 60 ${ty - 29} L 68 ${ty - 11} L 83 ${ty - 23} L 81 ${ty - 4} L 96 ${ty - 9} L 90 ${ty + 9} Z`}
            fill="#FACC15"
            stroke="#F59E0B"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <Path d={`M 48 ${ty - 3} L 60 ${ty - 21} L 72 ${ty - 3}`} fill="#FEF08A" opacity="0.72" />
        </G>
      );
    case 'headphones':
      return (
        <Path
          d={`M 16 ${ey} C 16 ${ty - 10} 35 ${ty - 15} 60 ${ty - 15} C 85 ${ty - 15} 104 ${ty - 10} 104 ${ey}`}
          fill="none"
          stroke={palette.tone}
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      );
    case 'cat_headphones':
      return (
        <G>
          <Path
            d={`M 16 ${ey} C 16 ${ty - 10} 35 ${ty - 15} 60 ${ty - 15} C 85 ${ty - 15} 104 ${ty - 10} 104 ${ey}`}
            fill="none"
            stroke="#1E2030"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <Path d={`M 31 ${ty - 10} L 35 ${ty - 24} L 46 ${ty - 13} Z`} fill="#1E2030" />
          <Path d={`M 34 ${ty - 12} L 36.5 ${ty - 20} L 42.5 ${ty - 13.5} Z`} fill="#FF4FD8" />
          <Path d={`M 89 ${ty - 10} L 85 ${ty - 24} L 74 ${ty - 13} Z`} fill="#1E2030" />
          <Path d={`M 86 ${ty - 12} L 83.5 ${ty - 20} L 77.5 ${ty - 13.5} Z`} fill="#00F0FF" />
        </G>
      );
    default:
      return null;
  }
}

/** Sombreros, gorras, cascos, coronas, moños y copas de audífonos que van ENCIMA de la frente (capa frontal, nunca detrás de la cabeza!). */
export function renderFrontHeadAccessory(
  accessory: BakiAccessoryId,
  ex: number,
  ey: number,
  ty: number,
  palette: BakiColorDef,
) {
  // Ajuste vertical suave para que todos los gorros abracen de verdad la frente (4px sobre la silueta superior)
  const y = ty + 4;
  switch (accessory) {
    case 'crown':
      return (
        <G>
          <Path d={`M 45 ${y + 1} L 48 ${y - 13} L 55 ${y - 6} L 60 ${y - 16} L 65 ${y - 6} L 72 ${y - 13} L 75 ${y + 1} C 66 ${y + 3} 54 ${y + 3} 45 ${y + 1} Z`} fill="#FBBF24" />
          <Circle cx="60" cy={y - 4} r="2.2" fill="#EF4444" />
        </G>
      );
    case 'headphones':
      return (
        <G>
          <Rect x="10" y={ey - 13} width="10.5" height="24" rx="5.2" fill={palette.fill} stroke={palette.tone} strokeWidth="1.6" />
          <Rect x="99.5" y={ey - 13} width="10.5" height="24" rx="5.2" fill={palette.fill} stroke={palette.tone} strokeWidth="1.6" />
        </G>
      );
    case 'cat_headphones':
      return (
        <G>
          <Rect x="9.5" y={ey - 13} width="11.5" height="24" rx="5.5" fill="#1E2030" />
          <Rect x="13" y={ey - 7} width="3.5" height="12" rx="1.8" fill="#FF4FD8" />
          <Rect x="99" y={ey - 13} width="11.5" height="24" rx="5.5" fill="#1E2030" />
          <Rect x="103.5" y={ey - 7} width="3.5" height="12" rx="1.8" fill="#00F0FF" />
        </G>
      );
    case 'saiyan_aura':
      return (
        <G>
          {/* Pequeño flequillo dorado frontal que ancla el cabello encima de la frente */}
          <Path d={`M 45 ${y - 4} L 51 ${y + 4} L 57 ${y - 3} L 62 ${y + 5} L 68 ${y - 3} L 74 ${y + 3} L 77 ${y - 5} Z`} fill="#FACC15" />
        </G>
      );
    // --- ANIME & MANGA ---
    case 'poke_cap':
      return (
        <G>
          <Path d={`M 33 ${y + 1} C 33 ${y - 15} 45 ${y - 21} 60 ${y - 21} C 75 ${y - 21} 87 ${y - 15} 87 ${y + 1} Z`} fill="#EF4444" />
          <Path d={`M 45 ${y} C 45 ${y - 11} 51 ${y - 16} 60 ${y - 16} C 69 ${y - 16} 75 ${y - 11} 75 ${y} Z`} fill="#FFFFFF" />
          <Path d={`M 54 ${y - 6} C 55 ${y - 11} 65 ${y - 11} 66 ${y - 6}`} fill="none" stroke="#16A34A" strokeWidth="2.6" strokeLinecap="round" />
          <Path d={`M 30 ${y} C 48 ${y - 3} 76 ${y - 3} 96 ${y + 2} C 97 ${y + 5} 88 ${y + 7} 74 ${y + 4} C 56 ${y + 2} 40 ${y + 3} 30 ${y} Z`} fill="#DC2626" />
        </G>
      );
    case 'straw_hat':
      return (
        <G>
          <Ellipse cx="60" cy={y} rx="40" ry="8.5" fill="#FACC15" stroke="#CA8A04" strokeWidth="1.8" />
          <Path d={`M 39 ${y - 1} C 39 ${y - 16} 48 ${y - 22} 60 ${y - 22} C 72 ${y - 22} 81 ${y - 16} 81 ${y - 1} Z`} fill="#FDE047" stroke="#CA8A04" strokeWidth="1.8" />
          <Path d={`M 39.5 ${y - 3} C 50 ${y} 70 ${y} 80.5 ${y - 3} L 79.5 ${y - 8} C 69 ${y - 6} 51 ${y - 6} 40.5 ${y - 8} Z`} fill="#DC2626" />
        </G>
      );
    case 'kitsune_mask':
      return (
        <G>
          <Path d={`M 45 ${y - 12} L 42 ${y - 25} L 54 ${y - 16} Z`} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.4" />
          <Path d={`M 45 ${y - 14} L 44 ${y - 21} L 51 ${y - 16} Z`} fill="#DC2626" />
          <Path d={`M 75 ${y - 12} L 78 ${y - 25} L 66 ${y - 16} Z`} fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.4" />
          <Path d={`M 75 ${y - 14} L 76 ${y - 21} L 69 ${y - 16} Z`} fill="#DC2626" />
          <Path d={`M 43 ${y - 11} C 43 ${y - 18} 77 ${y - 18} 77 ${y - 11} L 60 ${y + 3} Z`} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1.5" />
          <Path d={`M 49 ${y - 10} L 55 ${y - 8} M 71 ${y - 10} L 65 ${y - 8}`} fill="none" stroke="#181920" strokeWidth="2.4" strokeLinecap="round" />
          <Path d={`M 56 ${y - 14} L 60 ${y - 11} L 64 ${y - 14}`} fill="none" stroke="#DC2626" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="60" cy={y - 2} r="1.8" fill="#DC2626" />
        </G>
      );
    // --- CÓMICS & SUPERHÉROES ---
    case 'bat_cowl':
      return (
        <G>
          <Path d={`M 33 ${y + 3} L 34 ${y - 24} L 46 ${y - 9} C 54 ${y - 12} 66 ${y - 12} 74 ${y - 9} L 86 ${y - 24} L 87 ${y + 3} C 74 ${y + 6} 46 ${y + 6} 33 ${y + 3} Z`} fill="#111827" />
          <Path d={`M 37 ${y - 2} L 37 ${y - 16} L 44 ${y - 7}`} fill="none" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
          <Path d={`M 83 ${y - 2} L 83 ${y - 16} L 76 ${y - 7}`} fill="none" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" />
        </G>
      );
    case 'hero_star':
      return (
        <G>
          <Path d={`M 34 ${y + 3} C 34 ${y - 14} 45 ${y - 20} 60 ${y - 20} C 75 ${y - 20} 86 ${y - 14} 86 ${y + 3} C 74 ${y + 6} 46 ${y + 6} 34 ${y + 3} Z`} fill="#1D4ED8" />
          <Path d={`M 34 ${y - 4} L 23 ${y - 11} L 29 ${y - 2} L 25 ${y + 1} L 34 ${y + 1} Z`} fill="#FFFFFF" />
          <Path d={`M 86 ${y - 4} L 97 ${y - 11} L 91 ${y - 2} L 95 ${y + 1} L 86 ${y + 1} Z`} fill="#FFFFFF" />
          <Path d={`M 60 ${y - 15} L 62 ${y - 10} L 67 ${y - 10} L 63 ${y - 7} L 64.5 ${y - 2} L 60 ${y - 5} L 55.5 ${y - 2} L 57 ${y - 7} L 53 ${y - 10} L 58 ${y - 10} Z`} fill="#FFFFFF" />
        </G>
      );
    case 'viking_helm':
      return (
        <G>
          <Path d={`M 36 ${y + 2} C 36 ${y - 13} 47 ${y - 19} 60 ${y - 19} C 73 ${y - 19} 84 ${y - 13} 84 ${y + 2} C 72 ${y + 5} 48 ${y + 5} 36 ${y + 2} Z`} fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />
          <Rect x="57.5" y={y - 19} width="5" height="22" rx="2" fill="#CBD5E1" />
          <Path d={`M 36 ${y - 3} L 20 ${y - 19} L 25 ${y - 7} L 18 ${y - 9} L 28 ${y} L 36 ${y + 1} Z`} fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />
          <Path d={`M 84 ${y - 3} L 100 ${y - 19} L 95 ${y - 7} L 102 ${y - 9} L 92 ${y} L 84 ${y + 1} Z`} fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />
        </G>
      );
    // --- SERIES & CINE ---
    case 'heisenberg':
      return (
        <G>
          <Ellipse cx="60" cy={y} rx="35" ry="6.5" fill="#111827" />
          <Path d={`M 40 ${y - 1} L 43 ${y - 16} C 48 ${y - 19} 72 ${y - 19} 77 ${y - 16} L 80 ${y - 1} Z`} fill="#1F2937" />
          <Rect x="41" y={y - 6} width="38" height="4" fill="#0F172A" />
        </G>
      );
    case 'trooper_helm':
      return (
        <G>
          <Path d={`M 32 ${y + 6} C 31 ${y - 15} 44 ${y - 22} 60 ${y - 22} C 76 ${y - 22} 89 ${y - 15} 88 ${y + 6} C 76 ${y + 9} 44 ${y + 9} 32 ${y + 6} Z`} fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.6" />
          <Path d={`M 33 ${y - 1} C 48 ${y - 4} 72 ${y - 4} 87 ${y - 1}`} fill="none" stroke="#0F172A" strokeWidth="4.2" strokeLinecap="round" />
          <Path d={`M 42 ${y + 1} L 54 ${y + 1.5} L 52 ${y + 6} L 44 ${y + 5.5} Z`} fill="#0F172A" />
          <Path d={`M 78 ${y + 1} L 66 ${y + 1.5} L 68 ${y + 6} L 76 ${y + 5.5} Z`} fill="#0F172A" />
          <Path d={`M 50 ${y - 13} H 70`} fill="none" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />
        </G>
      );
    // --- ESTILO, CUTE & GEEK ---
    case 'cap':
      return (
        <G>
          <Path d={`M 34 ${y + 1} C 34 ${y - 14} 46 ${y - 20} 60 ${y - 20} C 74 ${y - 20} 86 ${y - 14} 86 ${y + 1} Z`} fill="#2563EB" />
          <Path d={`M 32 ${y} C 46 ${y - 3} 76 ${y - 3} 96 ${y + 2} C 97 ${y + 5} 88 ${y + 7} 74 ${y + 4} C 58 ${y + 2} 42 ${y + 3} 32 ${y} Z`} fill="#1D4ED8" />
          <Circle cx="60" cy={y - 20.5} r="2.8" fill="#93C5FD" />
          <Rect x="54" y={y - 12} width="12" height="5" rx="2.5" fill="#FFFFFF" opacity="0.92" />
        </G>
      );
    case 'beanie':
      return (
        <G>
          <Circle cx="60" cy={y - 23} r="5" fill="#E07A5F" />
          <Path d={`M 34 ${y + 1} C 35 ${y - 15} 45 ${y - 21} 60 ${y - 21} C 75 ${y - 21} 85 ${y - 15} 86 ${y + 1} Z`} fill="#C85A32" />
          <Rect x="31" y={y - 5} width="58" height="9" rx="4.5" fill="#E07A5F" />
          <Path d={`M 45 ${y - 5} V ${y + 4} M 60 ${y - 5} V ${y + 4} M 75 ${y - 5} V ${y + 4}`} fill="none" stroke="#9C3E1C" strokeWidth="1.8" opacity="0.55" />
        </G>
      );
    case 'beret':
      return (
        <G>
          <Path d={`M 59 ${y - 18} L 63 ${y - 23}`} fill="none" stroke="#881337" strokeWidth="2.8" strokeLinecap="round" />
          <Path d={`M 31 ${y - 2} C 29 ${y - 14} 44 ${y - 20} 63 ${y - 19} C 82 ${y - 18} 92 ${y - 9} 87 ${y + 1} C 76 ${y + 4} 44 ${y + 4} 31 ${y - 2} Z`} fill="#BE123C" />
          <Path d={`M 36 ${y + 1} C 50 ${y - 1} 70 ${y - 1} 84 ${y + 1}`} fill="none" stroke="#881337" strokeWidth="3" strokeLinecap="round" />
        </G>
      );
    case 'bow':
      return (
        <G>
          <Path d={`M 60 ${y - 6} C 52 ${y - 16} 40 ${y - 16} 41 ${y - 5} C 42 ${y + 3} 52 ${y + 2} 60 ${y - 4} Z`} fill="#F472B6" />
          <Path d={`M 60 ${y - 6} C 68 ${y - 16} 80 ${y - 16} 79 ${y - 5} C 78 ${y + 3} 68 ${y + 2} 60 ${y - 4} Z`} fill="#F472B6" />
          <Circle cx="60" cy={y - 5} r="4.5" fill="#DB2777" />
        </G>
      );
    case 'flower':
      return (
        <G>
          <Circle cx="52" cy={y - 10} r="6" fill="#FDA4AF" />
          <Circle cx="68" cy={y - 10} r="6" fill="#FDA4AF" />
          <Circle cx="55" cy={y - 18} r="6" fill="#FB7185" />
          <Circle cx="65" cy={y - 18} r="6" fill="#FB7185" />
          <Circle cx="60" cy={y - 6} r="6" fill="#FDA4AF" />
          <Circle cx="60" cy={y - 12} r="4.8" fill="#FDE047" />
        </G>
      );
    case 'tiara':
      return (
        <G>
          <Path d={`M 42 ${y + 1} C 48 ${y - 5} 72 ${y - 5} 78 ${y + 1} L 74 ${y - 8} L 66 ${y - 3} L 60 ${y - 15} L 54 ${y - 3} L 46 ${y - 8} Z`} fill="#FBBF24" />
          <Path d={`M 60 ${y - 11} L 62.6 ${y - 7.5} L 60 ${y - 4} L 57.4 ${y - 7.5} Z`} fill="#38BDF8" />
          <Circle cx="49" cy={y - 4} r="1.8" fill="#FFFBEB" />
          <Circle cx="71" cy={y - 4} r="1.8" fill="#FFFBEB" />
        </G>
      );
    case 'chef':
      return (
        <G>
          <Circle cx="46" cy={y - 13} r="9" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.4" />
          <Circle cx="60" cy={y - 17} r="10.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.4" />
          <Circle cx="74" cy={y - 13} r="9" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.4" />
          <Rect x="41" y={y - 9} width="38" height="11" rx="3" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
          <Path d={`M 49 ${y - 7} V ${y + 1} M 60 ${y - 7} V ${y + 1} M 71 ${y - 7} V ${y + 1}`} fill="none" stroke="#CBD5E1" strokeWidth="1.4" />
        </G>
      );
    case 'vueltiao':
      return (
        <G>
          <Ellipse cx="60" cy={y} rx="38" ry="8.5" fill="#EAD7B7" stroke="#181920" strokeWidth="2.2" />
          <Path d={`M 42 ${y - 1} C 44 ${y - 16} 50 ${y - 20} 60 ${y - 20} C 70 ${y - 20} 76 ${y - 16} 78 ${y - 1} Z`} fill="#EAD7B7" stroke="#181920" strokeWidth="2" />
          <Path d={`M 43 ${y - 5} H 77`} fill="none" stroke="#181920" strokeWidth="4.2" />
          <Path d={`M 48 ${y - 5} L 52 ${y - 8} L 56 ${y - 5} L 60 ${y - 8} L 64 ${y - 5} L 68 ${y - 8} L 72 ${y - 5}`} stroke="#EAD7B7" strokeWidth="1.6" fill="none" />
        </G>
      );
    case 'grad':
      return (
        <G>
          <Rect x="44" y={y - 7} width="32" height="9" rx="2.5" fill="#1E293B" />
          <Path d={`M 60 ${y - 21} L 90 ${y - 11} L 60 ${y - 2} L 30 ${y - 11} Z`} fill="#0F172A" />
          <Path d={`M 60 ${y - 11} L 83 ${y - 8} L 85 ${y + 4}`} fill="none" stroke="#FACC15" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="85" cy={y + 5} r="2.6" fill="#FACC15" />
        </G>
      );
    case 'wizard':
      return (
        <G>
          <Ellipse cx="60" cy={y} rx="31" ry="6.5" fill="#4C1D95" />
          <Path d={`M 42 ${y - 1} L 58 ${y - 28} L 78 ${y - 1} Z`} fill="#5B21B6" />
          <Path d={`M 44 ${y - 4} C 54 ${y - 2} 66 ${y - 2} 76 ${y - 4}`} fill="none" stroke="#FACC15" strokeWidth="3.5" strokeLinecap="round" />
          <Path d={`M 58 ${y - 17} L 59.6 ${y - 13.5} L 63 ${y - 13} L 60.4 ${y - 10.6} L 61 ${y - 7} L 58 ${y - 8.8} L 55 ${y - 7} L 55.6 ${y - 10.6} L 53 ${y - 13} L 56.4 ${y - 13.5} Z`} fill="#FDE047" />
        </G>
      );
    default:
      return null;
  }
}

export function renderFaceAccessory(
  accessory: BakiAccessoryId,
  ex: number,
  ey: number,
  ty: number,
  palette: BakiColorDef,
) {
  switch (accessory) {
    case 'glasses':
      return (
        <G>
          <Circle cx={ex - 12} cy={ey} r="11" fill="none" stroke={palette.light ? '#181920' : '#FFFFFF'} strokeWidth="2.2" />
          <Circle cx={ex + 12} cy={ey} r="11" fill="none" stroke={palette.light ? '#181920' : '#FFFFFF'} strokeWidth="2.2" />
          <Path d={`M ${ex - 1} ${ey} H ${ex + 1}`} fill="none" stroke={palette.light ? '#181920' : '#FFFFFF'} strokeWidth="2.2" strokeLinecap="round" />
        </G>
      );
    case 'hp_glasses': {
      const scarY = Math.max(ty + 2, ey - 22);
      return (
        <G>
          <Circle cx={ex - 12} cy={ey} r="10.5" stroke="#181920" strokeWidth="2.5" fill="#FFFFFF" fillOpacity="0.14" />
          <Circle cx={ex + 12} cy={ey} r="10.5" stroke="#181920" strokeWidth="2.5" fill="#FFFFFF" fillOpacity="0.14" />
          <Path d={`M ${ex - 1.5} ${ey} H ${ex + 1.5}`} fill="none" stroke="#181920" strokeWidth="2.4" />
          <Path d={`M ${ex + 9} ${scarY} L ${ex + 5} ${scarY + 7} H ${ex + 9} L ${ex + 6} ${scarY + 12}`} fill="none" stroke="#FACC15" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      );
    }
    case 'shinobi_band': {
      const bandY = Math.max(ty + 2, ey - 21);
      return (
        <G>
          <Rect x={ex - 34} y={bandY} width="68" height="10" rx="5" fill="#1E3A8A" />
          <Rect x={ex - 14} y={bandY + 1} width="28" height="8" rx="3" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
          <Path d={`M ${ex - 4} ${bandY + 5} C ${ex - 4} ${bandY + 2.5} ${ex + 3} ${bandY + 2.5} ${ex + 3} ${bandY + 5} C ${ex + 3} ${bandY + 7} ${ex - 1} ${bandY + 7} ${ex - 1} ${bandY + 5}`} fill="none" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />
        </G>
      );
    }
    case 'scouter':
      return (
        <G>
          {/* Scouter Saiyajin translúcido sobre ojo derecho */}
          <Rect x={ex + 22} y={ey - 7} width="8" height="14" rx="3" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
          <Path d={`M ${ex + 2} ${ey - 9} H ${ex + 24} V ${ey + 8} L ${ex + 6} ${ey + 8} L ${ex + 2} ${ey + 3} Z`} fill="#22C55E" fillOpacity="0.58" stroke="#15803D" strokeWidth="1.8" />
          <Path d={`M ${ex + 8} ${ey - 2} H ${ex + 18} M ${ex + 13} ${ey - 6} V ${ey + 2}`} fill="none" stroke="#BBF7D0" strokeWidth="1.4" strokeLinecap="round" />
        </G>
      );
    case 'spidey_lenses':
      return (
        <G>
          <Path d={`M ${ex - 25} ${ey - 6} C ${ex - 18} ${ey - 12} ${ex - 8} ${ey - 9} ${ex - 4} ${ey + 2} C ${ex - 10} ${ey + 9} ${ex - 22} ${ey + 6} ${ex - 25} ${ey - 6} Z`} fill="#FFFFFF" stroke="#111827" strokeWidth="3.2" strokeLinejoin="round" />
          <Path d={`M ${ex + 25} ${ey - 6} C ${ex + 18} ${ey - 12} ${ex + 8} ${ey - 9} ${ex + 4} ${ey + 2} C ${ex + 10} ${ey + 9} ${ex + 22} ${ey + 6} ${ex + 25} ${ey - 6} Z`} fill="#FFFFFF" stroke="#111827" strokeWidth="3.2" strokeLinejoin="round" />
        </G>
      );
    case 'iron_mask':
      return (
        <G>
          {/* Careta tecnológica roja y dorada con ojos cian brillantes */}
          <Path d={`M ${ex - 26} ${ey - 17} H ${ex + 26} L ${ex + 22} ${ey + 16} L ${ex + 9} ${ey + 20} H ${ex - 9} L ${ex - 22} ${ey + 16} Z`} fill="#FACC15" stroke="#B91C1C" strokeWidth="3.2" strokeLinejoin="round" />
          <Rect x={ex - 19} y={ey - 4} width="14" height="5.5" rx="2.5" fill="#7CEBFF" />
          <Rect x={ex + 5} y={ey - 4} width="14" height="5.5" rx="2.5" fill="#7CEBFF" />
          <Path d={`M ${ex - 9} ${ey + 11} H ${ex + 9}`} fill="none" stroke="#B91C1C" strokeWidth="2.4" strokeLinecap="round" />
        </G>
      );
    case 'squid_mask':
      return (
        <G>
          <Rect x={ex - 24} y={ey - 16} width="48" height="34" rx="16" fill="#111827" stroke="#334155" strokeWidth="1.6" />
          <Path d={`M ${ex} ${ey - 9} L ${ex + 11} ${ey + 9} H ${ex - 11} Z`} fill="none" stroke="#FF4FD8" strokeWidth="3" strokeLinejoin="round" />
        </G>
      );
    case 'heisenberg':
    case 'shades':
      return (
        <G>
          <Rect x={ex - 25} y={ey - 8.5} width="22" height="15" rx="5" fill="#111827" stroke="#FFFFFF" strokeWidth="1.5" />
          <Rect x={ex + 3} y={ey - 8.5} width="22" height="15" rx="5" fill="#111827" stroke="#FFFFFF" strokeWidth="1.5" />
          <Path d={`M ${ex - 3} ${ey - 2} H ${ex + 3}`} fill="none" stroke="#FFFFFF" strokeWidth="2.2" />
          <Path d={`M ${ex - 21} ${ey - 4} L ${ex - 15} ${ey + 3}`} fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          <Path d={`M ${ex + 7} ${ey - 4} L ${ex + 13} ${ey + 3}`} fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        </G>
      );
    case 'pixel_shades':
      return (
        <G>
          <Rect x={ex - 26} y={ey - 7} width="52" height="4" fill="#0F172A" />
          <Rect x={ex - 23} y={ey - 3} width="19" height="8" fill="#0F172A" />
          <Rect x={ex - 19} y={ey + 5} width="11" height="3" fill="#0F172A" />
          <Rect x={ex + 4} y={ey - 3} width="19" height="8" fill="#0F172A" />
          <Rect x={ex + 8} y={ey + 5} width="11" height="3" fill="#0F172A" />
          <Rect x={ex - 19} y={ey - 2} width="3" height="3" fill="#FFFFFF" />
          <Rect x={ex - 15} y={ey + 1} width="3" height="3" fill="#FFFFFF" />
          <Rect x={ex + 8} y={ey - 2} width="3" height="3" fill="#FFFFFF" />
          <Rect x={ex + 12} y={ey + 1} width="3" height="3" fill="#FFFFFF" />
        </G>
      );
    case 'vr':
      return (
        <G>
          <Path d={`M ${ex - 30} ${ey} H ${ex + 30}`} fill="none" stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
          <Rect x={ex - 27} y={ey - 11} width="54" height="22" rx="9" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
          <Rect x={ex - 20} y={ey - 4} width="40" height="8" rx="4" fill="#00F0FF" opacity="0.9" />
          <Rect x={ex - 16} y={ey - 2} width="14" height="3" rx="1.5" fill="#FFFFFF" opacity="0.8" />
        </G>
      );
    default:
      return null;
  }
}

function resolveDetailColor(c: BakiAccentPiece['color'], palette: BakiColorDef): string {
  if (c === 'tone') return palette.tone;
  if (c === 'fill') return palette.fill;
  if (c === 'eye') return palette.eye;
  return c;
}

export function renderDetailPiece(d: BakiAccentPiece, palette: BakiColorDef, key: string) {
  const col = resolveDetailColor(d.color, palette);
  const isStroke = d.d.startsWith('M') && !d.d.includes('Z');
  if (isStroke) {
    return (
      <Path
        key={key}
        d={d.d}
        fill="none"
        stroke={col}
        strokeWidth={2.6}
        strokeLinecap="round"
        opacity={d.opacity ?? 1}
      />
    );
  }
  return <Path key={key} d={d.d} fill={col} opacity={d.opacity ?? 1} />;
}

/**
 * Dots vivos estilo OpenAI Voice Mode:
 * 4 puntos flat y fluidos que respiran en calma, ondean en `thinking`,
 * y se estiran en vivo con el volumen de voz en `listening` / `speaking`.
 */
export function VoiceDots({
  mode = 'idle',
  level = 0,
  color = '#181920',
  size = 10,
  gap = 7,
  style,
}: {
  mode?: BakiState;
  level?: number;
  color?: string;
  size?: number;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const anims = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;

  useEffect(() => {
    const loops: Animated.CompositeAnimation[] = [];
    if (mode === 'thinking' || mode === 'speaking') {
      const dur = mode === 'speaking' ? 300 : 460;
      const stagger = mode === 'speaking' ? 80 : 120;
      anims.forEach((v, i) => {
        v.setValue(0);
        const loop = Animated.loop(
          Animated.sequence([
            Animated.delay(i * stagger),
            Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
            Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
            Animated.delay((3 - i) * stagger),
          ]),
        );
        loops.push(loop);
        loop.start();
      });
    } else if (mode === 'idle' || mode === 'celebrate') {
      const dur = mode === 'celebrate' ? 340 : 1450;
      anims.forEach((v, i) => {
        v.setValue(0);
        const loop = Animated.loop(
          Animated.sequence([
            Animated.delay(i * (mode === 'celebrate' ? 70 : 180)),
            Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
            Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
          ]),
        );
        loops.push(loop);
        loop.start();
      });
    } else {
      anims.forEach((v) => v.stopAnimation());
    }
    return () => loops.forEach((l) => l.stop());
  }, [mode, anims]);

  const weights = [0.62, 1.0, 0.92, 0.58];
  const clamped = Math.max(0.06, Math.min(1, level));

  return (
    <View style={[styles.dotsRow, { gap, height: size * 3.1 }, style]} accessibilityRole="progressbar">
      {anims.map((v, i) => {
        if (mode === 'listening') {
          const factor = 1 + clamped * 2.15 * weights[i]!;
          return (
            <View
              key={i}
              style={{
                width: size,
                height: Math.round(size * factor),
                borderRadius: size / 2,
                backgroundColor: color,
                opacity: 0.72 + clamped * 0.28,
              }}
            />
          );
        }

        const scaleY =
          mode === 'speaking'
            ? v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.35 * weights[i]!] })
            : mode === 'thinking'
              ? v.interpolate({ inputRange: [0, 1], outputRange: [0.86, 1.42] })
              : mode === 'celebrate'
                ? v.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1.6] })
                : v.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.08] });

        const translateY =
          mode === 'thinking'
            ? v.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.55] })
            : mode === 'celebrate'
              ? v.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.7] })
              : 0;

        const opacity = v.interpolate({
          inputRange: [0, 1],
          outputRange: mode === 'idle' ? [0.42, 0.85] : [0.48, 1],
        });

        return (
          <Animated.View
            key={i}
            style={{
              width: size,
              height: size,
              borderRadius: size / 2,
              backgroundColor: color,
              opacity,
              transform: [{ translateY }, { scaleY }],
            }}
          />
        );
      })}
    </View>
  );
}

/**
 * Vapor animado vivo para Tinto: 3 hebras suaves que suben con ondulación y se desvanecen en bucle.
 */
function AnimatedCoffeeSteam({ size, color }: { size: number; color: string }) {
  const s1 = useRef(new Animated.Value(0)).current;
  const s2 = useRef(new Animated.Value(0)).current;
  const s3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const startWisp = (v: Animated.Value, delay: number, duration: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
          Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: NATIVE }),
        ]),
      );
    const loops = [startWisp(s1, 0, 2100), startWisp(s2, 650, 2300), startWisp(s3, 1250, 2000)];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [s1, s2, s3]);

  const wisps = [
    { v: s1, left: size * 0.31, top: size * 0.04, sw: 4.2, w: size * 0.14, h: size * 0.2 },
    { v: s2, left: size * 0.43, top: size * 0.01, sw: 4.8, w: size * 0.15, h: size * 0.22 },
    { v: s3, left: size * 0.54, top: size * 0.05, sw: 4.2, w: size * 0.14, h: size * 0.2 },
  ];

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {wisps.map((w, idx) => (
        <Animated.View
          key={idx}
          style={{
            position: 'absolute',
            left: w.left,
            top: w.top,
            opacity: w.v.interpolate({ inputRange: [0, 0.25, 0.72, 1], outputRange: [0, 0.85, 0.7, 0] }),
            transform: [
              { translateY: w.v.interpolate({ inputRange: [0, 1], outputRange: [size * 0.08, -size * 0.09] }) },
              {
                translateX: w.v.interpolate({
                  inputRange: [0, 0.35, 0.7, 1],
                  outputRange: [0, idx % 2 === 0 ? -3 : 3, idx % 2 === 0 ? 3 : -3, 0],
                }),
              },
              { scale: w.v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.82, 1.06, 0.92] }) },
            ],
          }}
        >
          <Svg width={w.w} height={w.h} viewBox="0 0 20 30" fill="none">
            <Path
              d="M 10 26 C 5 20 14 14 10 5"
              stroke={color}
              strokeWidth={w.sw}
              strokeLinecap="round"
            />
          </Svg>
        </Animated.View>
      ))}
    </View>
  );
}

/**
 * Chupón 100% flat monocromático (mismo lenguaje visual de los ojos Baki, cero trazos caricaturescos)
 * con animación suave y rítmica de succión (doble succión tierna + pausa serena en bucle a 60fps).
 */
function AnimatedFlatPacifier({
  stageSize,
  ex,
  ey,
  tilt,
  gazeX,
  palette,
}: {
  stageSize: number;
  ex: number;
  ey: number;
  tilt: number;
  gazeX: number;
  palette: BakiColorDef;
}) {
  const suck = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const pulse = (depth: number) =>
      Animated.sequence([
        Animated.timing(suck, {
          toValue: depth,
          duration: 190,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: NATIVE,
        }),
        Animated.timing(suck, {
          toValue: -0.25,
          duration: 170,
          easing: Easing.out(Easing.sin),
          useNativeDriver: NATIVE,
        }),
        Animated.timing(suck, {
          toValue: 0,
          duration: 150,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: NATIVE,
        }),
      ]);

    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(900),
        pulse(1),
        Animated.delay(90),
        pulse(0.85),
        Animated.delay(1300),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [suck]);

  const scaleX = suck.interpolate({ inputRange: [-0.25, 0, 1], outputRange: [1.04, 1, 0.85] });
  const scaleY = suck.interpolate({ inputRange: [-0.25, 0, 1], outputRange: [0.97, 1, 1.08] });
  const shiftY = suck.interpolate({ inputRange: [-0.25, 0, 1], outputRange: [0.6, 0, -1.6] });

  // Posición exacta en coordenadas del stage aplicando la misma rotación `tilt` alrededor de (60, 60)
  // Despejada debajo de los ojos para que se lea 100% como chupón y nunca toque los ojos
  const rad = (tilt * Math.PI) / 180;
  const dx = ex + gazeX - 60;
  const dy = ey + 15.5 - 60;
  const rx = 60 + dx * Math.cos(rad) - dy * Math.sin(rad);
  const ry = 60 + dx * Math.sin(rad) + dy * Math.cos(rad);
  const px = ((rx + 14) / 148) * stageSize;
  const py = ((ry + 20) / 144) * stageSize;
  const box = stageSize * 0.17;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: px - box / 2,
        top: py - box / 2,
        width: box,
        height: box,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ rotate: `${tilt}deg` }, { translateY: shiftY }, { scaleX }, { scaleY }],
      }}
    >
      <Svg width={box} height={box} viewBox="0 0 32 32" fill="none">
        {/* Escudo minimalista tipo cápsula suave en el mismo color plano de los ojos */}
        <Path
          d="M 6.5 11.5 C 6.5 8.2 9.4 6.5 13 7.4 C 15 7.9 17 7.9 19 7.4 C 22.6 6.5 25.5 8.2 25.5 11.5 C 25.5 15.2 22.6 17.5 19 16.7 C 17 16.2 15 16.2 13 16.7 C 9.4 17.5 6.5 15.2 6.5 11.5 Z"
          fill={palette.eye}
        />
        {/* Arito delicado minimalista debajo (armonizado en el color de ojos) */}
        <Path
          d="M 12.2 15.6 C 11.2 20.6 13.4 23.2 16 23.2 C 18.6 23.2 20.8 20.6 19.8 15.6"
          stroke={palette.eye}
          strokeWidth="2.3"
          strokeLinecap="round"
          fill="none"
          opacity="0.92"
        />
        {/* Botón central monocromático en el tono del propio personaje (cero colores ajenos!) */}
        <Circle cx="16" cy="12" r="3.6" fill={palette.tone} />
      </Svg>
    </Animated.View>
  );
}

/** Miniatura SVG flat pura (sin sombras) de cualquiera de las 10 formas Baki refinadas, con soporte opcional de skins, patrones, ojos, color de ojos y accesorios. */
export function BakiMiniShape({
  shapeId,
  color,
  accessory,
  eyeStyle,
  eyeColor,
  size = 44,
}: {
  shapeId: BakiShapeId;
  color?: string;
  accessory?: AccessoryId | BakiAccessoryId;
  eyeStyle?: EyeStyle | BakiEyeId;
  eyeColor?: string;
  size?: number;
}) {
  const shape = resolveBakiShape(shapeId);
  const palette = resolveBakiColor(color ?? shape.defaultColor);
  const resolvedEye = resolveBakiEyeColor(eyeColor, palette.eye);
  const acc = mapAccessory(accessory);
  const mappedEyes = mapEyeStyle(eyeStyle);
  const clipId = `mini-${shape.id}-${palette.id}-${acc}-${size}`;
  const ex = shape.eyeX;
  const ey = shape.eyeY;
  const ty = shape.topY;
  const es = shape.eyeScale ?? 1;
  const ew = 8 * es;
  const eh = 15 * es;
  const er = ew / 2;

  return (
    <Svg width={size} height={size} viewBox="-14 -20 148 144" fill="none">
      <Defs>
        <ClipPath id={clipId}>
          <Path d={shape.path} clipRule={shape.evenOdd ? 'evenodd' : 'nonzero'} />
        </ClipPath>
      </Defs>
      <G transform={`rotate(${shape.tilt} 60 60)`}>
        {shape.hasSteam && acc === 'none' ? (
          <G opacity={0.75}>
            <Path d="M 42 24 C 39 19 45 15 42 10" fill="none" stroke={palette.fill} strokeWidth="4" strokeLinecap="round" />
            <Path d="M 55 21 C 52 16 58 12 55 7" fill="none" stroke={palette.fill} strokeWidth="4.4" strokeLinecap="round" />
            <Path d="M 68 24 C 65 19 71 15 68 10" fill="none" stroke={palette.fill} strokeWidth="4" strokeLinecap="round" />
          </G>
        ) : null}
        <G transform={`translate(${ex - 60} 0)`}>{renderBackAccessory(acc, ex, ey, ty, palette)}</G>
        {shape.extraPath ? (
          shape.extraStroke ? (
            <Path d={shape.extraPath} fill="none" stroke={palette.fill} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          ) : (
            <Path d={shape.extraPath} fill={palette.tone} />
          )
        ) : null}
        <G clipPath={`url(#${clipId})`}>
          <Path d={shape.path} fill={palette.fill} fillRule={shape.evenOdd ? 'evenodd' : 'nonzero'} />
          {shape.glazePath ? <Path d={shape.glazePath} fill={palette.tone} /> : null}
          {renderSkinPattern(palette)}
          {(shape.details ?? [])
            .filter((d) => d.clipped)
            .map((d, i) => renderDetailPiece(d, palette, `mc-${i}`))}
        </G>
        {(shape.details ?? [])
          .filter((d) => !d.clipped)
          .map((d, i) => renderDetailPiece(d, palette, `mo-${i}`))}
        {mappedEyes === 'visor' ? (
          <G>
            <Rect x={ex - 25} y={ey - 10} width="50" height="20" rx="10" fill={palette.light ? '#181920' : palette.tone} />
            <Rect x={ex - 14} y={ey - 6} width="7" height="12" rx="3.5" fill={eyeColor && eyeColor !== 'auto' ? resolvedEye : palette.visorGlow} />
            <Rect x={ex + 7} y={ey - 6} width="7" height="12" rx="3.5" fill={eyeColor && eyeColor !== 'auto' ? resolvedEye : palette.visorGlow} />
          </G>
        ) : mappedEyes === 'happy' ? (
          <>
            <Path d={`M ${ex - 17} ${ey + 2} C ${ex - 14} ${ey - 4.5} ${ex - 8} ${ey - 4.5} ${ex - 5} ${ey + 2}`} fill="none" stroke={resolvedEye} strokeWidth="3.8" strokeLinecap="round" />
            <Path d={`M ${ex + 5} ${ey + 2} C ${ex + 8} ${ey - 4.5} ${ex + 14} ${ey - 4.5} ${ex + 17} ${ey + 2}`} fill="none" stroke={resolvedEye} strokeWidth="3.8" strokeLinecap="round" />
          </>
        ) : mappedEyes === 'wink' ? (
          <>
            <Rect x={ex - 10.5 - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={er} fill={resolvedEye} />
            <Path d={`M ${ex + 5} ${ey + 1} C ${ex + 8} ${ey - 4.5} ${ex + 14} ${ey - 4.5} ${ex + 17} ${ey + 1}`} fill="none" stroke={resolvedEye} strokeWidth="3.8" strokeLinecap="round" />
          </>
        ) : mappedEyes === 'zen' ? (
          <>
            <Path d={`M ${ex - 17} ${ey} C ${ex - 14} ${ey + 3.5} ${ex - 8} ${ey + 3.5} ${ex - 5} ${ey}`} fill="none" stroke={resolvedEye} strokeWidth="3.5" strokeLinecap="round" />
            <Path d={`M ${ex + 5} ${ey} C ${ex + 8} ${ey + 3.5} ${ex + 14} ${ey + 3.5} ${ex + 17} ${ey}`} fill="none" stroke={resolvedEye} strokeWidth="3.5" strokeLinecap="round" />
          </>
        ) : mappedEyes === 'round' ? (
          <>
            <Circle cx={ex - 11} cy={ey} r={6.3 * es} fill={resolvedEye} />
            <Circle cx={ex + 11} cy={ey} r={6.3 * es} fill={resolvedEye} />
          </>
        ) : (
          <>
            <Rect x={ex - 10.5 - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={er} fill={resolvedEye} />
            <Rect x={ex + 10.5 - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={er} fill={resolvedEye} />
          </>
        )}
        <G transform={`translate(${ex - 60} 0)`}>{renderFrontHeadAccessory(acc, ex, ey, ty, palette)}</G>
        {renderFaceAccessory(acc, ex, ey, ty, palette)}
      </G>
    </Svg>
  );
}

/** Todos los usuarios pueden vestir y personalizar su Baki desde el primer día. */
export function canUseAccessories(_stage?: PetStage): boolean {
  return true;
}

/**
 * Escala y transformación evolutiva 100% flat (sin perder jamás la identidad ni los ojos Baki):
 * - Etapa 1 (`egg`): Nace en su forma de origen/ingrediente (ej. Grano de café → luego Tinto; Maíz → luego Arepa; Bolita → luego Dona).
 * - Etapa 2 (`baby`): Ya toma la silueta de tu Baki en tamaño pequeñito y tierno (sin accesorios todavía).
 * - Etapa 3 (`kid`): Crece en tamaño con destellos suaves de energía.
 * - Etapa 4 (`teen`): Joven en tamaño completo — ¡Accesorios desbloqueados!
 * - Etapa 5 (`adult`): Maestro/Barista con destellos dorados.
 */
/** Ajuste geométrico de la barba sabia monocromática adaptado a cada silueta Baki. */
const BEARD_ADAPT: Record<BakiShapeId, { scale: number; eyeLift: number; offsetY: number }> = {
  chocoramo: { scale: 0.96, eyeLift: 5.5, offsetY: 0.5 },
  tinto:     { scale: 0.90, eyeLift: 5.5, offsetY: 0.5 },
  empanada:  { scale: 0.92, eyeLift: 6.5, offsetY: 0.0 },
  arepa:     { scale: 0.96, eyeLift: 5.5, offsetY: 0.5 },
  dona:      { scale: 0.80, eyeLift: 1.5, offsetY: 0.5 },
  pandebono: { scale: 0.94, eyeLift: 5.5, offsetY: 0.5 },
  cupcake:   { scale: 0.82, eyeLift: 0.5, offsetY: 1.5 },
  croissant: { scale: 0.86, eyeLift: 2.5, offsetY: 0.0 },
  torta:     { scale: 0.88, eyeLift: 4.5, offsetY: 0.5 },
  galleta:   { scale: 0.94, eyeLift: 4.5, offsetY: 0.5 },
  pandeyuca: { scale: 0.84, eyeLift: 3.5, offsetY: 0.5 },
  corazon:   { scale: 0.84, eyeLift: 4.5, offsetY: 0.5 },
  liberal:   { scale: 0.86, eyeLift: 2.5, offsetY: 0.5 },
  aguacate:  { scale: 0.82, eyeLift: 3.0, offsetY: 0.5 },
  mazorca:   { scale: 0.82, eyeLift: 4.0, offsetY: 0.5 },
  platano:   { scale: 0.86, eyeLift: 4.0, offsetY: 0.5 },
  tamalito:  { scale: 0.88, eyeLift: 5.0, offsetY: 0.5 },
};

/** Mezcla el color del personaje hacia blanco para crear un tinte monocromático suave visible sobre cuerpo y fondo blanco. */
function softMonochromeTint(hex: string, light?: boolean): string {
  if (light) return '#D8D2C6';
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#EAE4DC';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const mix = (c: number) => Math.round(c + (255 - c) * 0.78);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

const STAGE_VISUAL: Record<
  PetStage,
  {
    scale: number;
    eyeBoost: number;
    useOriginForm: boolean;
    pacifier: boolean;
    backwardCap: boolean;
    wiseBeard: boolean;
    warmSparks: boolean;
    masterSparks: boolean;
  }
> = {
  egg: { scale: 0.72, eyeBoost: 1.08, useOriginForm: true, pacifier: false, backwardCap: false, wiseBeard: false, warmSparks: false, masterSparks: false },
  baby: { scale: 0.77, eyeBoost: 1.12, useOriginForm: false, pacifier: true, backwardCap: false, wiseBeard: false, warmSparks: false, masterSparks: false },
  kid: { scale: 0.88, eyeBoost: 1.05, useOriginForm: false, pacifier: false, backwardCap: false, wiseBeard: false, warmSparks: true, masterSparks: false },
  teen: { scale: 0.98, eyeBoost: 1.0, useOriginForm: false, pacifier: false, backwardCap: true, wiseBeard: false, warmSparks: false, masterSparks: false },
  adult: { scale: 1.06, eyeBoost: 1.0, useOriginForm: false, pacifier: false, backwardCap: false, wiseBeard: true, warmSparks: false, masterSparks: true },
};

/**
 * Baki: compañero 100% flat monocromático (sin sombras, sin degradados) con 10 siluetas únicas
 * auditadas de pastelería/café, vapor vivo animado en Tinto, etapas evolutivas y dots de voz OpenAI.
 */
export function BakiBuddy({
  config,
  shapeId,
  colorOverride,
  mood = 'happy',
  state = 'idle',
  stage: petStage,
  level = 0,
  size = 132,
  showVoiceDots = true,
  dirty = false,
  sleeping = false,
  onTap,
  style,
}: {
  config?: Partial<PetConfig>;
  shapeId?: BakiShapeId;
  colorOverride?: string;
  mood?: PetMood;
  state?: BakiState;
  stage?: PetStage;
  level?: number;
  size?: number;
  showVoiceDots?: boolean;
  dirty?: boolean;
  sleeping?: boolean;
  onTap?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const shape = useMemo(
    () => resolveBakiShape(shapeId ?? config?.bakiShape),
    [shapeId, config?.bakiShape],
  );
  const palette = useMemo(
    () => resolveBakiColor(colorOverride ?? config?.bodyColor ?? shape.defaultColor),
    [colorOverride, config?.bodyColor, shape.defaultColor],
  );
  const accessoriesAllowed = canUseAccessories(petStage);
  const accessory: BakiAccessoryId = accessoriesAllowed
    ? mapAccessory(config?.accessory ?? shape.defaultAccessory, config?.glasses)
    : 'none';
  const eyeStyle = mapEyeStyle(config?.eyeStyle);
  const resolvedEyeColor = resolveBakiEyeColor(config?.eyeColor, palette.eye);
  const resolvedVisorGlow =
    config?.eyeColor && config.eyeColor !== 'auto' && resolvedEyeColor !== palette.eye
      ? resolvedEyeColor
      : palette.visorGlow;
  const stageMeta = petStage ? STAGE_VISUAL[petStage] : null;

  const breathe = useRef(new Animated.Value(0)).current;
  const ring = useRef(new Animated.Value(0)).current;
  const tapSquish = useRef(new Animated.Value(0)).current;
  const reactTilt = useRef(new Animated.Value(0)).current;
  const reactHop = useRef(new Animated.Value(0)).current;
  const [blinking, setBlinking] = useState(false);
  const [gazeX, setGazeX] = useState(0);

  // Reacciones orgánicas suaves según emoción o estado (sin botones de prueba)
  useEffect(() => {
    if (state === 'greet') {
      reactHop.setValue(0);
      reactTilt.setValue(0);
      Animated.sequence([
        Animated.delay(140),
        Animated.parallel([
          Animated.sequence([
            Animated.timing(reactHop, { toValue: -14, duration: 190, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
            Animated.spring(reactHop, { toValue: 0, friction: 4.5, tension: 150, useNativeDriver: NATIVE }),
          ]),
          Animated.sequence([
            Animated.timing(reactTilt, { toValue: -1.1, duration: 140, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
            Animated.timing(reactTilt, { toValue: 1.1, duration: 170, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
            Animated.timing(reactTilt, { toValue: -0.7, duration: 150, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
            Animated.spring(reactTilt, { toValue: 0, friction: 5, tension: 140, useNativeDriver: NATIVE }),
          ]),
        ]),
      ]).start();
    } else if (state === 'celebrate' || mood === 'celebrate' || mood === 'love') {
      reactHop.setValue(0);
      reactTilt.setValue(0);
      Animated.parallel([
        Animated.sequence([
          Animated.timing(reactHop, { toValue: -12, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
          Animated.spring(reactHop, { toValue: 0, friction: 4.2, tension: 160, useNativeDriver: NATIVE }),
        ]),
        Animated.sequence([
          Animated.timing(reactTilt, { toValue: 1, duration: 150, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
          Animated.timing(reactTilt, { toValue: -1, duration: 190, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
          Animated.spring(reactTilt, { toValue: 0, friction: 5, tension: 140, useNativeDriver: NATIVE }),
        ]),
      ]).start();
    } else if (mood === 'eating') {
      const chomp = Animated.sequence([
        Animated.timing(tapSquish, { toValue: 0.7, duration: 120, useNativeDriver: NATIVE }),
        Animated.spring(tapSquish, { toValue: 0, friction: 4, tension: 170, useNativeDriver: NATIVE }),
        Animated.timing(tapSquish, { toValue: 0.6, duration: 120, useNativeDriver: NATIVE }),
        Animated.spring(tapSquish, { toValue: 0, friction: 4, tension: 170, useNativeDriver: NATIVE }),
      ]);
      chomp.start();
    } else if (mood === 'angry' || mood === 'rage') {
      Animated.sequence([
        Animated.timing(reactTilt, { toValue: -1.2, duration: 65, useNativeDriver: NATIVE }),
        Animated.timing(reactTilt, { toValue: 1.2, duration: 65, useNativeDriver: NATIVE }),
        Animated.timing(reactTilt, { toValue: -0.8, duration: 65, useNativeDriver: NATIVE }),
        Animated.timing(reactTilt, { toValue: 0, duration: 80, useNativeDriver: NATIVE }),
      ]).start();
    } else if (state === 'thinking') {
      const sway = Animated.loop(
        Animated.sequence([
          Animated.timing(reactTilt, { toValue: 0.75, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
          Animated.timing(reactTilt, { toValue: -0.75, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        ]),
      );
      sway.start();
      return () => {
        sway.stop();
        reactTilt.setValue(0);
      };
    }
    return undefined;
  }, [mood, state, reactHop, reactTilt, tapSquish]);

  useEffect(() => {
    const duration = state === 'speaking' ? 680 : state === 'celebrate' ? 420 : 2400;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(breathe, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathe, state]);

  useEffect(() => {
    if (state === 'idle') {
      ring.setValue(0);
      return;
    }
    const duration = state === 'speaking' ? 1050 : state === 'listening' ? 1350 : 1750;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ring, { toValue: 1, duration, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
        Animated.timing(ring, { toValue: 0, duration: 0, useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [ring, state]);

  useEffect(() => {
    let tBlink: ReturnType<typeof setTimeout> | undefined;
    let step = 0;
    const gazes = [0, 2.4, 0, -2.4, 0];
    const id = setInterval(() => {
      setBlinking(true);
      tBlink = setTimeout(() => {
        setBlinking(false);
        step = (step + 1) % gazes.length;
        setGazeX(state === 'idle' ? gazes[step]! : 0);
      }, 135);
    }, 3400);
    return () => {
      clearInterval(id);
      if (tBlink) clearTimeout(tBlink);
    };
  }, [state]);

  const handlePress = () => {
    haptic('light');
    Animated.sequence([
      Animated.timing(tapSquish, { toValue: 1, duration: 85, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
      Animated.spring(tapSquish, { toValue: 0, friction: 4, tension: 190, useNativeDriver: NATIVE }),
    ]).start();
    onTap?.();
  };

  const isHappy = !sleeping && (mood === 'celebrate' || mood === 'love' || state === 'celebrate' || state === 'greet' || eyeStyle === 'happy');
  const isSad = !sleeping && mood === 'sad';
  const isZen = sleeping || mood === 'sleepy' || eyeStyle === 'zen';
  const isVisor = eyeStyle === 'visor';
  const isWink = eyeStyle === 'wink';
  const isRoundEyes = eyeStyle === 'round';
  const voiceBoost = (state === 'listening' ? 1 + Math.min(0.09, level * 0.13) : 1) * (stageMeta?.scale ?? 1);

  const scaleY = Animated.multiply(
    breathe.interpolate({ inputRange: [0, 1], outputRange: [1, state === 'speaking' ? 1.05 : 1.028] }),
    tapSquish.interpolate({ inputRange: [0, 1], outputRange: [1, 0.88] }),
  );
  const scaleX = Animated.multiply(
    breathe.interpolate({ inputRange: [0, 1], outputRange: [1, state === 'speaking' ? 0.97 : 0.985] }),
    tapSquish.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] }),
  );
  const floatY = breathe.interpolate({
    inputRange: [0, 1],
    outputRange: [0, state === 'celebrate' ? -9 : -4],
  });

  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1.32] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 0.28, 1], outputRange: [0, 0.3, 0] });

  const stageSize = Math.round(size * 1.2);
  const useOrigin = Boolean(stageMeta?.useOriginForm);
  const origin = useMemo(() => resolveBakiOriginShape(shape.id), [shape.id]);

  // En Etapa 1 (`egg`) se transforma en su forma de origen/ingrediente (ej. Grano de café → Tinto, Maíz → Arepa)
  const bodyPath = useOrigin ? origin.path : shape.path;
  const bodyEvenOdd = useOrigin ? false : Boolean(shape.evenOdd);
  const bodyGlaze = useOrigin ? origin.glazePath : shape.glazePath;
  const bodyDetails = useOrigin ? origin.details ?? [] : shape.details ?? [];
  const bodyExtra = useOrigin ? undefined : shape.extraPath;
  const bodyExtraStroke = useOrigin ? false : Boolean(shape.extraStroke);
  const wearsCap = Boolean(stageMeta?.backwardCap && accessory === 'none');
  const wearsBeard = Boolean(stageMeta?.wiseBeard);
  // Sin vapor en etapa Origen ni cuando lleva la gorra puesta (cubre la parte superior)
  const showSteam = useOrigin || wearsCap ? false : Boolean(shape.hasSteam);
  const bodyTilt = useOrigin ? origin.tilt : shape.tilt;

  const clipId = `bakiClip-${shape.id}-${useOrigin ? 'o' : 'f'}-${palette.id}-${size}`;
  const beardCfg = BEARD_ADAPT[shape.id] ?? { scale: 0.9, eyeLift: 5, offsetY: 0.5 };
  const beardTint = softMonochromeTint(palette.fill, palette.light);
  const ex = useOrigin ? origin.eyeX : shape.eyeX;
  const baseEy = useOrigin ? origin.eyeY : shape.eyeY;
  // Subimos ligeramente los ojos en etapa con chupón o barba sabia para dar aire limpio debajo
  const ey =
    stageMeta?.pacifier && state !== 'speaking' && !isSad
      ? baseEy - 3
      : wearsBeard && state !== 'speaking'
        ? baseEy - beardCfg.eyeLift
        : baseEy;
  const ty = useOrigin ? origin.topY : shape.topY;
  const es = (useOrigin ? origin.eyeScale ?? 1 : shape.eyeScale ?? 1) * (stageMeta?.eyeBoost ?? 1);
  const ew = 8.4 * es;
  const eh = 16.6 * es;
  const er = ew / 2;

  const body = (
    <View style={[styles.stage, { width: stageSize, height: stageSize }, style]}>
      {state !== 'idle' ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.pulseRing,
            {
              width: size * 0.94,
              height: size * 0.94,
              borderRadius: size * 0.47,
              borderColor: palette.fill,
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
      ) : null}

      <Animated.View
        style={{
          width: stageSize,
          height: stageSize,
          transform: [
            { translateY: Animated.add(floatY, reactHop) },
            { rotate: reactTilt.interpolate({ inputRange: [-1.5, 1.5], outputRange: ['-9deg', '9deg'] }) },
            { scaleX },
            { scaleY },
            { scale: voiceBoost },
          ],
        }}
      >
        {/* Vapor vivo flotando arriba cuando la forma es Tinto (ya transformado en pocillo) */}
        {showSteam ? <AnimatedCoffeeSteam size={stageSize} color={palette.fill} /> : null}

        <Svg width={stageSize} height={stageSize} viewBox="-14 -20 148 144" fill="none">
          <Defs>
            <ClipPath id={clipId}>
              <Path d={bodyPath} clipRule={bodyEvenOdd ? 'evenodd' : 'nonzero'} />
            </ClipPath>
          </Defs>

          {/* Dots flat en órbita (guiño a los dots de OpenAI) */}
          {showVoiceDots ? (
            <>
              <Circle cx="10" cy="48" r="2.6" fill={palette.fill} opacity="0.52" />
              <Circle cx="110" cy="42" r="3" fill={palette.fill} opacity="0.62" />
              <Circle cx="107" cy="76" r="2" fill={palette.fill} opacity="0.38" />
            </>
          ) : null}

          {/* Destellos suaves de crecimiento en etapa Peque */}
          {stageMeta?.warmSparks ? (
            <G>
              <Path d="M 18 30 L 19.6 26 L 21.2 30 L 25 31.6 L 21.2 33.2 L 19.6 37 L 18 33.2 L 14 31.6 Z" fill="#FFCA3A" />
              <Circle cx="101" cy="30" r="3" fill="#52D19A" />
            </G>
          ) : null}

          {/* Chispas de etapa Maestro */}
          {stageMeta?.masterSparks ? (
            <G>
              <Path d="M 16 26 L 18 21 L 20 26 L 25 28 L 20 30 L 18 35 L 16 30 L 11 28 Z" fill="#FFCA3A" />
              <Circle cx="104" cy="24" r="3.2" fill="#FF7A3D" />
              <Circle cx="106" cy="40" r="2" fill="#FFCA3A" />
            </G>
          ) : null}

          <G transform={`rotate(${bodyTilt} 60 60)`}>

            {/* Accesorios traseros (orejas laterales, aura, diadema de audífonos, antena, velita, halo) */}
            <G transform={`translate(${ex - 60} 0)`}>{renderBackAccessory(accessory, ex, ey, ty, palette)}</G>

            {/* Trazo externo opcional (ej. asa de taza de Tinto ya transformado) */}
            {bodyExtra ? (
              bodyExtraStroke ? (
                <Path d={bodyExtra} fill="none" stroke={palette.fill} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
              ) : (
                <Path d={bodyExtra} fill={palette.tone} />
              )
            ) : null}

            {/* Cuerpo 100% FLAT sin sombras (admite evenodd para hueco real de Dona) */}
            <G clipPath={`url(#${clipId})`}>
              <Path d={bodyPath} fill={palette.fill} fillRule={bodyEvenOdd ? 'evenodd' : 'nonzero'} />
              {bodyGlaze ? <Path d={bodyGlaze} fill={palette.tone} /> : null}
              {renderSkinPattern(palette)}
              {bodyDetails
                .filter((d) => d.clipped)
                .map((d, i) => renderDetailPiece(d, palette, `bc-${i}`))}
            </G>

            {/* Detalles externos (mantequilla de arepa, migajas de galleta, platillo de tinto) */}
            {bodyDetails
              .filter((d) => !d.clipped)
              .map((d, i) => renderDetailPiece(d, palette, `bo-${i}`))}

            {/* Ojos minimalistas de alto contraste (con soporte de color de ojos personalizado) */}
            <G transform={`translate(${gazeX} 0)`}>
              {isVisor ? (
                <G>
                  <Rect x={ex - 25} y={ey - 10} width="50" height="20" rx="10" fill={palette.light ? '#181920' : palette.tone} />
                  {blinking ? (
                    <>
                      <Rect x={ex - 16} y={ey - 1.5} width="10" height="3" rx="1.5" fill={resolvedVisorGlow} />
                      <Rect x={ex + 6} y={ey - 1.5} width="10" height="3" rx="1.5" fill={resolvedVisorGlow} />
                    </>
                  ) : (
                    <>
                      <Rect x={ex - 14} y={ey - 6} width="7" height="12" rx="3.5" fill={resolvedVisorGlow} />
                      <Rect x={ex + 7} y={ey - 6} width="7" height="12" rx="3.5" fill={resolvedVisorGlow} />
                    </>
                  )}
                </G>
              ) : blinking || isZen ? (
                <>
                  <Path d={`M ${ex - 17} ${ey} C ${ex - 14} ${ey + 3.5} ${ex - 8} ${ey + 3.5} ${ex - 5} ${ey}`} fill="none" stroke={resolvedEyeColor} strokeWidth="3.5" strokeLinecap="round" />
                  <Path d={`M ${ex + 5} ${ey} C ${ex + 8} ${ey + 3.5} ${ex + 14} ${ey + 3.5} ${ex + 17} ${ey}`} fill="none" stroke={resolvedEyeColor} strokeWidth="3.5" strokeLinecap="round" />
                </>
              ) : isSad ? (
                <>
                  <Path d={`M ${ex - 16} ${ey + 1} C ${ex - 12} ${ey - 2} ${ex - 8} ${ey - 2} ${ex - 5} ${ey + 3}`} fill="none" stroke={resolvedEyeColor} strokeWidth="3.4" strokeLinecap="round" />
                  <Path d={`M ${ex + 5} ${ey + 3} C ${ex + 8} ${ey - 2} ${ex + 12} ${ey - 2} ${ex + 16} ${ey + 1}`} fill="none" stroke={resolvedEyeColor} strokeWidth="3.4" strokeLinecap="round" />
                  <Circle cx={ex - 11} cy={ey + 6.5} r="2.2" fill="#7CEBFF" opacity="0.9" />
                </>
              ) : isHappy ? (
                <>
                  <Path d={`M ${ex - 17} ${ey + 2} C ${ex - 14} ${ey - 4.5} ${ex - 8} ${ey - 4.5} ${ex - 5} ${ey + 2}`} fill="none" stroke={resolvedEyeColor} strokeWidth="3.8" strokeLinecap="round" />
                  <Path d={`M ${ex + 5} ${ey + 2} C ${ex + 8} ${ey - 4.5} ${ex + 14} ${ey - 4.5} ${ex + 17} ${ey + 2}`} fill="none" stroke={resolvedEyeColor} strokeWidth="3.8" strokeLinecap="round" />
                </>
              ) : isWink ? (
                <>
                  <Rect x={ex - 10.5 - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={er} fill={resolvedEyeColor} />
                  <Path d={`M ${ex + 5} ${ey + 1} C ${ex + 8} ${ey - 4.5} ${ex + 14} ${ey - 4.5} ${ex + 17} ${ey + 1}`} fill="none" stroke={resolvedEyeColor} strokeWidth="3.8" strokeLinecap="round" />
                </>
              ) : isRoundEyes ? (
                <>
                  <Circle cx={ex - 11} cy={ey} r={6.3 * es} fill={resolvedEyeColor} />
                  <Circle cx={ex + 11} cy={ey} r={6.3 * es} fill={resolvedEyeColor} />
                </>
              ) : (
                <>
                  <Rect x={ex - 10.5 - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={er} fill={resolvedEyeColor} />
                  <Rect x={ex + 10.5 - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={er} fill={resolvedEyeColor} />
                </>
              )}

              {state === 'speaking' ? (
                <Rect x={ex - 5} y={ey + 12.5} width="10" height="4.2" rx="2.1" fill={resolvedEyeColor} opacity="0.92" />
              ) : null}
            </G>

            {/* Barba sabia 100% monocromática adaptada a cada personaje en etapa Leyenda (`adult`) */}
            {wearsBeard && state !== 'speaking' ? (
              <G
                transform={`translate(${ex + gazeX} ${ey + 13.5 * beardCfg.scale + beardCfg.offsetY}) scale(${beardCfg.scale})`}
              >
                <Path
                  d="M -22 1.2 C -22 -2.2 -12.5 -3.6 0 -3.6 C 12.5 -3.6 22 -2.2 22 1.2 C 22 9.5 18 15.8 12.5 19 C 9.4 23.6 4.9 26.2 0 26.2 C -4.9 26.2 -9.4 23.6 -12.5 19 C -18 15.8 -22 9.5 -22 1.2 Z"
                  fill={beardTint}
                />
                <Path
                  d="M 0 -2.6 C -4.6 -5.8 -13.6 -5.8 -21.2 -1.8 C -23.6 -0.5 -23.8 2.6 -21.4 3.8 C -18 5.5 -10.8 4.6 -5.2 2.4 C -2.8 1.5 -1.1 0.8 0 0.2 C 1.1 0.8 2.8 1.5 5.2 2.4 C 10.8 4.6 18 5.5 21.4 3.8 C 23.8 2.6 23.6 -0.5 21.2 -1.8 C 13.6 -5.8 4.6 -5.8 0 -2.6 Z"
                  fill="#FFFFFF"
                  opacity={palette.light ? '0.45' : '0.62'}
                />
                <Path
                  d="M -4.2 4.6 C -2.6 7.5 2.6 7.5 4.2 4.6 C 2.3 5.5 -2.3 5.5 -4.2 4.6 Z"
                  fill={palette.fill}
                />
              </G>
            ) : null}

            {/* Gorra street hacia atrás de etapa Joven (`teen`) — SIEMPRE en capa frontal sobre la frente */}
            {wearsCap ? (
              <G>
                <Path
                  d={`M ${ex - 48} ${ty + 2} C ${ex - 49} ${ty - 2} ${ex - 43} ${ty - 4} ${ex - 28} ${ty - 3} L ${ex - 28} ${ty + 5} C ${ex - 41} ${ty + 6} ${ex - 47} ${ty + 6} ${ex - 48} ${ty + 2} Z`}
                  fill={palette.tone}
                />
                <Path
                  d={`M ${ex - 32} ${ty + 6} C ${ex - 32} ${ty - 11} ${ex - 19} ${ty - 17} ${ex} ${ty - 17} C ${ex + 19} ${ty - 17} ${ex + 32} ${ty - 11} ${ex + 32} ${ty + 6} C ${ex + 20} ${ty + 9} ${ex - 20} ${ty + 9} ${ex - 32} ${ty + 6} Z`}
                  fill={palette.tone}
                />
                <Path
                  d={`M ${ex - 28} ${ty + 4} C ${ex - 28} ${ty - 2} ${ex - 22} ${ty - 4} ${ex - 18} ${ty + 4} Z`}
                  fill={palette.fill}
                />
                <Circle cx={ex} cy={ty - 17.5} r="3.4" fill={palette.eye} />
                <Rect x={ex - 7} y={ty - 8} width="14" height="4.5" rx="2.25" fill={palette.eye} opacity="0.9" />
              </G>
            ) : null}

            {/* Sombreros, gorras, cascos, coronas y moños EN CAPA FRONTAL (siempre bien puestos sobre la frente!) */}
            <G transform={`translate(${ex - 60} 0)`}>{renderFrontHeadAccessory(accessory, ex, ey, ty, palette)}</G>

            {/* Accesorios faciales y máscaras (anime, cómics, series, geek, gafas) */}
            {renderFaceAccessory(accessory, ex, ey, ty, palette)}

            {/* Miguitas sutiles cuando la limpieza está baja (estilo Pou limpio y adorable) */}
            {dirty ? (
              <G opacity={0.85}>
                <Circle cx={ex - 21} cy={ey + 14} r="3.4" fill="#B67642" />
                <Circle cx={ex - 15} cy={ey + 18} r="2.1" fill="#8C5427" />
                <Circle cx={ex + 22} cy={ey - 12} r="3" fill="#B67642" />
                <Circle cx={ex + 18} cy={ey + 16} r="2.5" fill="#8C5427" />
              </G>
            ) : null}
          </G>
        </Svg>

        {/* Chupón 100% flat monocromático con animación suave de succión en etapa Peque (`baby`) */}
        {stageMeta?.pacifier && state !== 'speaking' && !isSad ? (
          <AnimatedFlatPacifier
            stageSize={stageSize}
            ex={ex}
            ey={ey}
            tilt={bodyTilt}
            gazeX={gazeX}
            palette={palette}
          />
        ) : null}
      </Animated.View>
    </View>
  );

  if (!onTap) return body;
  return (
    <Pressable onPress={handlePress} accessibilityRole="button" accessibilityLabel={`Tocar a ${shape.label}`}>
      {body}
    </Pressable>
  );
}

/**
 * Caja de texto animada con la que Baki te saluda y reacciona (sin voz intrusiva).
 */
export function BakiSpeechBubble({
  text,
  pointer = 'bottom',
  style,
}: {
  text: string;
  pointer?: 'bottom' | 'left' | 'right' | 'none';
  style?: StyleProp<ViewStyle>;
}) {
  const pop = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pop.setValue(0);
    Animated.spring(pop, {
      toValue: 1,
      friction: 6.5,
      tension: 120,
      useNativeDriver: NATIVE,
    }).start();
  }, [text, pop]);

  return (
    <Animated.View
      style={[
        styles.speechBubble,
        style,
        {
          opacity: pop,
          transform: [
            { scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.84, 1] }) },
            { translateY: pop.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) },
          ],
        },
      ]}
    >
      <Animated.Text style={styles.speechBubbleText}>{text}</Animated.Text>
      {pointer === 'bottom' ? <View style={styles.tailBottom} /> : null}
      {pointer === 'left' ? <View style={styles.tailLeft} /> : null}
      {pointer === 'right' ? <View style={styles.tailRight} /> : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 2,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  speechBubble: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(24,25,32,0.08)',
    shadowColor: '#181920',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  speechBubbleText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#181920',
    textAlign: 'center',
    lineHeight: 18,
  },
  tailBottom: {
    position: 'absolute',
    bottom: -5,
    left: '50%',
    marginLeft: -5,
    width: 10,
    height: 10,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(24,25,32,0.08)',
    transform: [{ rotate: '45deg' }],
  },
  tailLeft: {
    position: 'absolute',
    left: -5,
    top: '50%',
    marginTop: -5,
    width: 10,
    height: 10,
    backgroundColor: '#FFFFFF',
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(24,25,32,0.08)',
    transform: [{ rotate: '45deg' }],
  },
  tailRight: {
    position: 'absolute',
    right: -5,
    top: '50%',
    marginTop: -5,
    width: 10,
    height: 10,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderTopWidth: 1,
    borderColor: 'rgba(24,25,32,0.08)',
    transform: [{ rotate: '45deg' }],
  },
});
