import React, { useEffect, useId, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from 'react-native-svg';
import {
  resolveBakiColor,
  resolveBakiEyeColor,
  resolveBakiShape,
  vocabIconFor,
  type BakiAccessoryId,
  type BakiColorDef,
  type BakiShapeId,
  type VocabIconSpec,
  type VocabPose,
  type VocabProp,
  type VocabTone,
} from '@lingopulse/shared';
import { useOptionalGame } from '../../context/GameContext';
import { useAppState } from '../../context/AppStateContext';
import {
  mapAccessory,
  renderBackAccessory,
  renderDetailPiece,
  renderFaceAccessory,
  renderFrontHeadAccessory,
  renderSkinPattern,
} from '../BakiBuddy';
import { haptic } from '../motion';
import { sayEnglish } from '../../services/neuralTts';
import { PASTEL } from '../../theme/colors';
import { renderVocabProp } from './VocabProps';

/**
 * Ícono de vocabulario 100% fiel a la identidad de Baki:
 * - Usa el render oficial de tu Baki (forma completa con detalles monocromáticos, skin, ojos y accesorio).
 * - Sin manos ni bocas caricaturescas: expresa cada acción/emoción con postura, ojos flat minimalistas y micro-acentos limpios.
 * - Animaciones físicas suaves (squash & stretch con spring + respiración orgánica en reposo).
 */

const NATIVE = Platform.OS !== 'web';
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_SINE = Easing.inOut(Easing.sin);

const TONE_BG: Record<VocabTone, string> = {
  violet: PASTEL.violet,
  peach: PASTEL.peach,
  butter: PASTEL.butter,
  mint: PASTEL.mint,
  sky: PASTEL.sky,
  blush: PASTEL.blush,
};

type Eyes =
  | 'pill'
  | 'happy'
  | 'closed'
  | 'big'
  | 'heart'
  | 'shades'
  | 'angry'
  | 'sad'
  | 'tired'
  | 'spiral'
  | 'up'
  | 'star';

type Fx =
  | 'zzz'
  | 'tear'
  | 'anger'
  | 'hearts'
  | 'bang'
  | 'question'
  | 'sweat'
  | 'shiver'
  | 'confetti'
  | 'speed'
  | 'notes'
  | 'blush'
  | 'sparkle'
  | 'sound'
  | 'steam'
  | 'check'
  | 'cross'
  | 'green'
  | 'chill';

type Motion = 'bounce' | 'wiggle' | 'shake' | 'dash' | 'float' | 'pop';

interface PoseDef {
  eyes: Eyes;
  fx?: Fx[];
  motion: Motion;
  /** Inclinación expresiva adicional en grados (sin brazos: la postura comunica la acción). */
  tilt?: number;
  /** Escala horizontal/vertical sutil para expresar emoción o postura. */
  sx?: number;
  sy?: number;
  /** Desplazamiento vertical sutil en coords del personaje. */
  dy?: number;
}

const POSE: Record<VocabPose, PoseDef> = {
  idle: { eyes: 'pill', motion: 'pop' },
  happy: { eyes: 'happy', fx: ['sparkle', 'blush'], motion: 'bounce', dy: -3 },
  wave: { eyes: 'happy', fx: ['blush'], motion: 'wiggle', tilt: -6 },
  hold: { eyes: 'pill', motion: 'pop', tilt: 3 },
  point: { eyes: 'pill', motion: 'dash', tilt: 6 },
  think: { eyes: 'up', motion: 'float', tilt: -5 },
  talk: { eyes: 'happy', fx: ['sound'], motion: 'wiggle', tilt: 4 },
  listen: { eyes: 'pill', fx: ['sound'], motion: 'pop', tilt: -5 },
  look: { eyes: 'big', motion: 'pop', tilt: 4 },
  eat: { eyes: 'happy', fx: ['blush'], motion: 'bounce', sx: 1.04, sy: 0.97 },
  sleep: { eyes: 'closed', fx: ['zzz'], motion: 'float', sx: 1.05, sy: 0.92, dy: 5 },
  run: { eyes: 'pill', fx: ['speed'], motion: 'dash', tilt: 9, sx: 1.03, sy: 0.97 },
  dance: { eyes: 'happy', fx: ['notes'], motion: 'wiggle', tilt: -8, dy: -3 },
  sad: { eyes: 'sad', fx: ['tear'], motion: 'float', tilt: -4, sy: 0.95, dy: 4 },
  surprised: { eyes: 'big', fx: ['bang'], motion: 'pop', sx: 0.96, sy: 1.06, dy: -4 },
  scared: { eyes: 'big', fx: ['shiver', 'sweat'], motion: 'shake', sx: 0.93, sy: 1.04 },
  angry: { eyes: 'angry', fx: ['anger'], motion: 'shake', tilt: 4, sx: 1.04, sy: 0.97 },
  love: { eyes: 'heart', fx: ['hearts', 'blush'], motion: 'bounce', dy: -2 },
  cool: { eyes: 'shades', fx: ['sparkle'], motion: 'pop', tilt: -4 },
  celebrate: { eyes: 'star', fx: ['confetti'], motion: 'bounce', dy: -5 },
  cold: { eyes: 'tired', fx: ['shiver', 'chill'], motion: 'shake', sx: 0.94, sy: 0.98 },
  hot: { eyes: 'closed', fx: ['sweat', 'steam'], motion: 'float', sx: 1.05, sy: 0.93, dy: 3 },
  sick: { eyes: 'spiral', fx: ['green', 'sweat'], motion: 'float', tilt: -5, sy: 0.94, dy: 3 },
  tired: { eyes: 'tired', fx: ['sweat'], motion: 'float', sx: 1.05, sy: 0.92, dy: 5 },
  strong: { eyes: 'angry', fx: ['sparkle'], motion: 'pop', sx: 1.06, sy: 1.03, dy: -2 },
  shrug: { eyes: 'tired', fx: ['question'], motion: 'wiggle', tilt: -6 },
  nervous: { eyes: 'big', fx: ['sweat'], motion: 'shake', sx: 0.96, sy: 1.02 },
  calm: { eyes: 'closed', fx: ['sparkle'], motion: 'float' },
  proud: { eyes: 'happy', fx: ['sparkle'], motion: 'bounce', sx: 1.04, sy: 1.03, dy: -3 },
  shy: { eyes: 'closed', fx: ['blush'], motion: 'pop', tilt: -5, sx: 0.96, sy: 0.97 },
  confused: { eyes: 'up', fx: ['question'], motion: 'wiggle', tilt: 7 },
  no: { eyes: 'angry', fx: ['cross'], motion: 'shake', tilt: -3 },
  yes: { eyes: 'happy', fx: ['check'], motion: 'bounce', dy: -3 },
  sit: { eyes: 'pill', motion: 'pop', sx: 1.06, sy: 0.9, dy: 6 },
};

type Placement = 'side' | 'bubble';
function placementFor(pose: VocabPose): Placement {
  if (pose === 'think' || pose === 'confused') return 'bubble';
  return 'side';
}

const PROP_BOX: Record<Placement, string> = {
  side: 'translate(88 50) scale(1.32)',
  bubble: 'translate(92 14) scale(1.06)',
};

const FACE_ACCESSORIES = new Set<BakiAccessoryId>([
  'glasses',
  'hp_glasses',
  'scouter',
  'spidey_lenses',
  'iron_mask',
  'squid_mask',
  'shades',
  'pixel_shades',
  'vr',
]);

/* ------------------------- Ojos flat puros Baki ------------------------- */

function renderPoseEyes(
  kind: Eyes,
  ex: number,
  ey: number,
  es: number,
  color: string,
  palette: BakiColorDef,
) {
  const ew = 8 * es;
  const eh = 15 * es;
  const er = ew / 2;
  const L = ex - 10.5;
  const R = ex + 10.5;
  const arc = (x: number, up: boolean) =>
    `M ${x - 6} ${ey + (up ? 2 : -1)} C ${x - 3} ${ey + (up ? -4.5 : 3.8)} ${x + 3} ${ey + (up ? -4.5 : 3.8)} ${x + 6} ${ey + (up ? 2 : -1)}`;

  switch (kind) {
    case 'happy':
      return (
        <>
          <Path d={arc(L, true)} stroke={color} strokeWidth={3.8} strokeLinecap="round" fill="none" />
          <Path d={arc(R, true)} stroke={color} strokeWidth={3.8} strokeLinecap="round" fill="none" />
        </>
      );
    case 'closed':
      return (
        <>
          <Path d={arc(L, false)} stroke={color} strokeWidth={3.5} strokeLinecap="round" fill="none" />
          <Path d={arc(R, false)} stroke={color} strokeWidth={3.5} strokeLinecap="round" fill="none" />
        </>
      );
    case 'big':
      return (
        <>
          <Circle cx={L} cy={ey} r={6.6 * es} fill={color} />
          <Circle cx={R} cy={ey} r={6.6 * es} fill={color} />
          <Circle cx={L + 1.8 * es} cy={ey - 1.6 * es} r={2 * es} fill={palette.tone} opacity={0.45} />
          <Circle cx={R + 1.8 * es} cy={ey - 1.6 * es} r={2 * es} fill={palette.tone} opacity={0.45} />
        </>
      );
    case 'heart': {
      const heart = (x: number) =>
        `M ${x} ${ey + 6.2 * es} C ${x - 8.5 * es} ${ey + 0.5} ${x - 6.8 * es} ${ey - 7.5 * es} ${x} ${ey - 2.6 * es} C ${x + 6.8 * es} ${ey - 7.5 * es} ${x + 8.5 * es} ${ey + 0.5} ${x} ${ey + 6.2 * es} Z`;
      const isWarmPinkOrRed =
        palette.id === 'pink' || palette.id === 'sakura' || palette.id === 'crimson_hero' || palette.fill.toLowerCase().startsWith('#ee4') || palette.fill.toLowerCase().startsWith('#e11') || palette.fill.toLowerCase().startsWith('#dc2');
      const heartCol = isWarmPinkOrRed ? '#FFFFFF' : '#FF548A';
      return (
        <>
          <Path d={heart(L)} fill={heartCol} />
          <Path d={heart(R)} fill={heartCol} />
        </>
      );
    }
    case 'shades':
      return (
        <G>
          <Rect x={ex - 24} y={ey - 8} width={21} height={14.5} rx={5.5} fill="#181920" />
          <Rect x={ex + 3} y={ey - 8} width={21} height={14.5} rx={5.5} fill="#181920" />
          <Path d={`M ${ex - 4} ${ey - 2.5} H ${ex + 4}`} stroke="#181920" strokeWidth={3} strokeLinecap="round" fill="none" />
          <Path d={`M ${ex - 19} ${ey - 3.5} L ${ex - 13} ${ey + 2.5}`} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.42} fill="none" />
          <Path d={`M ${ex + 8} ${ey - 3.5} L ${ex + 14} ${ey + 2.5}`} stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.42} fill="none" />
        </G>
      );
    case 'angry':
      return (
        <>
          <Rect x={L - ew / 2} y={ey - eh / 2 + 2.5} width={ew} height={eh - 3} rx={er} fill={color} />
          <Rect x={R - ew / 2} y={ey - eh / 2 + 2.5} width={ew} height={eh - 3} rx={er} fill={color} />
          <Path d={`M ${L - 6.5} ${ey - 9.5} L ${L + 5.5} ${ey - 5.5}`} stroke={color} strokeWidth={3.2} strokeLinecap="round" fill="none" />
          <Path d={`M ${R + 6.5} ${ey - 9.5} L ${R - 5.5} ${ey - 5.5}`} stroke={color} strokeWidth={3.2} strokeLinecap="round" fill="none" />
        </>
      );
    case 'sad':
      return (
        <>
          <Path d={`M ${L - 5.5} ${ey + 1} C ${L - 2} ${ey - 2.2} ${L + 2} ${ey - 2.2} ${L + 5.5} ${ey + 3}`} stroke={color} strokeWidth={3.4} strokeLinecap="round" fill="none" />
          <Path d={`M ${R - 5.5} ${ey + 3} C ${R - 2} ${ey - 2.2} ${R + 2} ${ey - 2.2} ${R + 5.5} ${ey + 1}`} stroke={color} strokeWidth={3.4} strokeLinecap="round" fill="none" />
        </>
      );
    case 'tired':
      return (
        <>
          <Path d={`M ${L - 6} ${ey - 1} H ${L + 6}`} stroke={color} strokeWidth={3.4} strokeLinecap="round" fill="none" />
          <Path d={`M ${R - 6} ${ey - 1} H ${R + 6}`} stroke={color} strokeWidth={3.4} strokeLinecap="round" fill="none" />
          <Path d={`M ${L - 4.8} ${ey - 0.5} Q ${L} ${ey + 5.2} ${L + 4.8} ${ey - 0.5} Z`} fill={color} />
          <Path d={`M ${R - 4.8} ${ey - 0.5} Q ${R} ${ey + 5.2} ${R + 4.8} ${ey - 0.5} Z`} fill={color} />
        </>
      );
    case 'spiral': {
      const sp = (x: number) =>
        `M ${x} ${ey} m -1 0 a 1.5 1.5 0 1 1 3 0 a 3 3 0 1 1 -6 0 a 4.4 4.4 0 1 1 8.8 0`;
      return (
        <>
          <Path d={sp(L)} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
          <Path d={sp(R)} stroke={color} strokeWidth={2.5} fill="none" strokeLinecap="round" />
        </>
      );
    }
    case 'up':
      return (
        <>
          <Rect x={L - ew / 2 + 2.2} y={ey - eh / 2 - 2.5} width={ew} height={eh} rx={er} fill={color} />
          <Rect x={R - ew / 2 + 2.2} y={ey - eh / 2 - 2.5} width={ew} height={eh} rx={er} fill={color} />
        </>
      );
    case 'star': {
      const star = (x: number) => {
        const pts: string[] = [];
        for (let i = 0; i < 10; i++) {
          const r = (i % 2 ? 3.5 : 7.8) * es;
          const a = (Math.PI / 5) * i - Math.PI / 2;
          pts.push(`${x + r * Math.cos(a)} ${ey + r * Math.sin(a)}`);
        }
        return `M ${pts.join(' L ')} Z`;
      };
      return (
        <>
          <Path d={star(L)} fill="#FFD447" />
          <Path d={star(R)} fill="#FFD447" />
        </>
      );
    }
    default:
      return (
        <>
          <Rect x={L - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={er} fill={color} />
          <Rect x={R - ew / 2} y={ey - eh / 2} width={ew} height={eh} rx={er} fill={color} />
        </>
      );
  }
}

/* --------------------- Micro-acentos flat sin contorno --------------------- */

function FlatEffects({
  fx,
  ex,
  ey,
  top,
  tone,
}: {
  fx: Fx[];
  ex: number;
  ey: number;
  top: number;
  tone: string;
}) {
  return (
    <G>
      {fx.map((f) => {
        switch (f) {
          case 'blush':
            return (
              <G key={f}>
                <Ellipse cx={ex - 20} cy={ey + 10} rx={5.6} ry={3} fill="#FF7AA8" opacity={0.42} />
                <Ellipse cx={ex + 20} cy={ey + 10} rx={5.6} ry={3} fill="#FF7AA8" opacity={0.42} />
              </G>
            );
          case 'green':
            return (
              <G key={f}>
                <Ellipse cx={ex - 20} cy={ey + 10} rx={5.6} ry={3} fill="#4ADE80" opacity={0.55} />
                <Ellipse cx={ex + 20} cy={ey + 10} rx={5.6} ry={3} fill="#4ADE80" opacity={0.55} />
              </G>
            );
          case 'chill':
            return (
              <G key={f}>
                <Ellipse cx={ex - 20} cy={ey + 10} rx={5.6} ry={3} fill="#60A5FA" opacity={0.52} />
                <Ellipse cx={ex + 20} cy={ey + 10} rx={5.6} ry={3} fill="#60A5FA" opacity={0.52} />
              </G>
            );
          case 'zzz':
            return (
              <G key={f} stroke="#6D4AFF" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.85}>
                <Path d={`M ${ex + 22} ${top - 4} h 9 l -9 10 h 9`} />
                <Path d={`M ${ex + 35} ${top - 18} h 6 l -6 7 h 6`} strokeWidth={2.5} opacity={0.7} />
              </G>
            );
          case 'tear':
            return (
              <Path
                key={f}
                d={`M ${ex - 11} ${ey + 8} C ${ex - 15.5} ${ey + 15.5} ${ex - 14.5} ${ey + 19.5} ${ex - 11} ${ey + 19.5} C ${ex - 7.5} ${ey + 19.5} ${ex - 6.5} ${ey + 15.5} ${ex - 11} ${ey + 8} Z`}
                fill="#5BC0FF"
              />
            );
          case 'anger':
            return (
              <G key={f}>
                <Circle cx={ex + 32} cy={top + 4} r={8.5} fill="#FFE2E8" />
                <Path
                  d={`M ${ex + 28} ${top + 1} L ${ex + 31} ${top + 4} L ${ex + 28} ${top + 7} M ${ex + 36} ${top + 1} L ${ex + 33} ${top + 4} L ${ex + 36} ${top + 7}`}
                  stroke="#F2506E"
                  strokeWidth={2.4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
              </G>
            );
          case 'hearts':
            return (
              <G key={f} fill="#FF548A">
                <Path d={`M ${ex - 30} ${top + 5} c -5 -4 -2 -9 2 -6 c 4 -3 7 2 2 6 l -2 2 z`} opacity={0.85} />
                <Path d={`M ${ex + 30} ${top - 5} c -6 -5 -2 -11 3 -7 c 5 -4 9 2 3 7 l -3 3 z`} />
              </G>
            );
          case 'bang':
            return (
              <G key={f}>
                <Rect x={ex + 27} y={top - 16} width={5.5} height={15} rx={2.75} fill="#FF7A3D" />
                <Circle cx={ex + 29.75} cy={top + 5} r={3.2} fill="#FF7A3D" />
              </G>
            );
          case 'question':
            return (
              <G key={f}>
                <Path
                  d={`M ${ex + 24} ${top - 8} q 0 -8.5 7.5 -8.5 q 7.5 0 7.5 6.8 q 0 4.5 -5.5 6.5 v 3.5`}
                  stroke="#6D4AFF"
                  strokeWidth={4.2}
                  strokeLinecap="round"
                  fill="none"
                />
                <Circle cx={ex + 33.5} cy={top + 7.5} r={2.6} fill="#6D4AFF" />
              </G>
            );
          case 'sweat':
            return (
              <Path
                key={f}
                d={`M ${ex + 32} ${ey - 17} C ${ex + 27} ${ey - 9} ${ex + 28} ${ey - 4.5} ${ex + 32} ${ey - 4.5} C ${ex + 36} ${ey - 4.5} ${ex + 37} ${ey - 9} ${ex + 32} ${ey - 17} Z`}
                fill="#5BC0FF"
              />
            );
          case 'shiver':
            return (
              <G key={f} stroke="#5BC0FF" strokeWidth={2.8} strokeLinecap="round" fill="none" opacity={0.8}>
                <Path d={`M 11 ${ey - 7} Q 6 ${ey} 11 ${ey + 7}`} />
                <Path d={`M 109 ${ey - 7} Q 114 ${ey} 109 ${ey + 7}`} />
              </G>
            );
          case 'confetti':
            return (
              <G key={f}>
                <Rect x={ex - 35} y={top - 7} width={5.5} height={9} rx={2.5} fill="#F2506E" transform={`rotate(24 ${ex - 32} ${top - 2})`} />
                <Rect x={ex + 29} y={top - 13} width={5.5} height={9} rx={2.5} fill="#2C82F6" transform={`rotate(-20 ${ex + 32} ${top - 8})`} />
                <Circle cx={ex - 18} cy={top - 16} r={3.2} fill="#F5B82E" />
                <Circle cx={ex + 15} cy={top - 20} r={3.2} fill="#22B07D" />
                <Circle cx={ex + 40} cy={top + 4} r={2.6} fill="#FF7AA8" />
              </G>
            );
          case 'speed':
            return (
              <G key={f} stroke={tone} strokeWidth={3.8} strokeLinecap="round" fill="none" opacity={0.55}>
                <Path d={`M -2 ${ey - 2} h -14 M 2 ${ey + 12} h -18 M -2 ${ey + 26} h -11`} />
              </G>
            );
          case 'notes':
            return (
              <G key={f} fill="#6D4AFF">
                <Path d={`M ${ex - 33} ${top + 2} v -13 l 9 -2.5 v 12`} stroke="#6D4AFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
                <Circle cx={ex - 35.5} cy={top + 3} r={3.4} />
                <Circle cx={ex - 26.5} cy={top} r={3.4} />
              </G>
            );
          case 'sparkle':
            return (
              <G key={f} fill="#F5B82E">
                <Path d={`M ${ex - 33} ${top + 2} l 2.2 -6.5 l 2.2 6.5 l 6.5 2.2 l -6.5 2.2 l -2.2 6.5 l -2.2 -6.5 l -6.5 -2.2 z`} />
                <Path d={`M ${ex + 31} ${top - 10} l 1.6 -4.5 l 1.6 4.5 l 4.5 1.6 l -4.5 1.6 l -1.6 4.5 l -1.6 -4.5 l -4.5 -1.6 z`} opacity={0.85} />
              </G>
            );
          case 'sound':
            return (
              <G key={f} stroke={tone} strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.65}>
                <Path d={`M ${ex + 28} ${ey + 4} q 4.5 5 0 10 M ${ex + 34} ${ey} q 7.5 9 0 18`} />
              </G>
            );
          case 'steam':
            return (
              <G key={f} stroke="#FF7A3D" strokeWidth={2.8} strokeLinecap="round" fill="none" opacity={0.75}>
                <Path d={`M ${ex - 12} ${top - 5} q -4 -5 0 -10 M ${ex} ${top - 8} q -4 -5 0 -10 M ${ex + 12} ${top - 5} q -4 -5 0 -10`} />
              </G>
            );
          case 'check':
            return (
              <G key={f}>
                <Circle cx={ex + 33} cy={top - 4} r={10} fill="#22B07D" />
                <Path d={`M ${ex + 28} ${top - 4} l 3.5 3.5 l 6.5 -7`} stroke="#FFFFFF" strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              </G>
            );
          case 'cross':
            return (
              <G key={f}>
                <Circle cx={ex + 33} cy={top - 4} r={10} fill="#F2506E" />
                <Path d={`M ${ex + 29} ${top - 8} l 8 8 M ${ex + 37} ${top - 8} l -8 8`} stroke="#FFFFFF" strokeWidth={2.8} strokeLinecap="round" fill="none" />
              </G>
            );
          default:
            return null;
        }
      })}
    </G>
  );
}

/* ------------------ Animaciones físicas suaves (60fps) ------------------ */

function useSmoothPoseMotion(motion: Motion) {
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const rot = useRef(new Animated.Value(0)).current;
  const sx = useRef(new Animated.Value(1)).current;
  const sy = useRef(new Animated.Value(1)).current;

  const play = () => {
    tx.stopAnimation();
    ty.stopAnimation();
    rot.stopAnimation();
    sx.stopAnimation();
    sy.stopAnimation();
    tx.setValue(0);
    ty.setValue(0);
    rot.setValue(0);
    sx.setValue(1);
    sy.setValue(1);

    switch (motion) {
      case 'bounce':
        Animated.sequence([
          // Anticipación suave (squash)
          Animated.parallel([
            Animated.timing(sx, { toValue: 1.09, duration: 95, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.timing(sy, { toValue: 0.91, duration: 95, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.timing(ty, { toValue: 3, duration: 95, easing: EASE_OUT, useNativeDriver: NATIVE }),
          ]),
          // Salto elástico (stretch)
          Animated.parallel([
            Animated.timing(sx, { toValue: 0.94, duration: 150, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.timing(sy, { toValue: 1.08, duration: 150, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.timing(ty, { toValue: -12, duration: 165, easing: EASE_OUT, useNativeDriver: NATIVE }),
          ]),
          // Aterrizaje acolchado con resorte
          Animated.parallel([
            Animated.spring(ty, { toValue: 0, friction: 5.2, tension: 140, useNativeDriver: NATIVE }),
            Animated.spring(sx, { toValue: 1, friction: 5.2, tension: 140, useNativeDriver: NATIVE }),
            Animated.spring(sy, { toValue: 1, friction: 5.2, tension: 140, useNativeDriver: NATIVE }),
          ]),
        ]).start();
        break;

      case 'wiggle':
        Animated.parallel([
          Animated.sequence([
            Animated.timing(rot, { toValue: -8, duration: 105, easing: EASE_SINE, useNativeDriver: NATIVE }),
            Animated.timing(rot, { toValue: 7.5, duration: 135, easing: EASE_SINE, useNativeDriver: NATIVE }),
            Animated.timing(rot, { toValue: -4.5, duration: 120, easing: EASE_SINE, useNativeDriver: NATIVE }),
            Animated.spring(rot, { toValue: 0, friction: 5.5, tension: 130, useNativeDriver: NATIVE }),
          ]),
          Animated.sequence([
            Animated.timing(sy, { toValue: 1.06, duration: 110, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.spring(sy, { toValue: 1, friction: 5.5, tension: 130, useNativeDriver: NATIVE }),
          ]),
        ]).start();
        break;

      case 'shake':
        Animated.sequence([
          Animated.timing(tx, { toValue: -5.5, duration: 60, easing: EASE_SINE, useNativeDriver: NATIVE }),
          Animated.timing(tx, { toValue: 5.5, duration: 70, easing: EASE_SINE, useNativeDriver: NATIVE }),
          Animated.timing(tx, { toValue: -4, duration: 65, easing: EASE_SINE, useNativeDriver: NATIVE }),
          Animated.timing(tx, { toValue: 3.5, duration: 65, easing: EASE_SINE, useNativeDriver: NATIVE }),
          Animated.spring(tx, { toValue: 0, friction: 6, tension: 180, useNativeDriver: NATIVE }),
        ]).start();
        break;

      case 'dash':
        Animated.sequence([
          Animated.parallel([
            Animated.timing(tx, { toValue: 9, duration: 140, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.timing(rot, { toValue: 7, duration: 140, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.timing(sx, { toValue: 1.06, duration: 140, easing: EASE_OUT, useNativeDriver: NATIVE }),
          ]),
          Animated.parallel([
            Animated.spring(tx, { toValue: 0, friction: 5.8, tension: 125, useNativeDriver: NATIVE }),
            Animated.spring(rot, { toValue: 0, friction: 5.8, tension: 125, useNativeDriver: NATIVE }),
            Animated.spring(sx, { toValue: 1, friction: 5.8, tension: 125, useNativeDriver: NATIVE }),
          ]),
        ]).start();
        break;

      case 'float':
        Animated.sequence([
          Animated.parallel([
            Animated.timing(ty, { toValue: -8.5, duration: 360, easing: EASE_SINE, useNativeDriver: NATIVE }),
            Animated.timing(sy, { toValue: 1.03, duration: 360, easing: EASE_SINE, useNativeDriver: NATIVE }),
          ]),
          Animated.parallel([
            Animated.timing(ty, { toValue: 0, duration: 420, easing: EASE_SINE, useNativeDriver: NATIVE }),
            Animated.timing(sy, { toValue: 1, duration: 420, easing: EASE_SINE, useNativeDriver: NATIVE }),
          ]),
        ]).start();
        break;

      default:
        Animated.sequence([
          Animated.parallel([
            Animated.timing(sx, { toValue: 1.08, duration: 105, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.timing(sy, { toValue: 1.08, duration: 105, easing: EASE_OUT, useNativeDriver: NATIVE }),
            Animated.timing(ty, { toValue: -4, duration: 105, easing: EASE_OUT, useNativeDriver: NATIVE }),
          ]),
          Animated.parallel([
            Animated.spring(sx, { toValue: 1, friction: 5, tension: 150, useNativeDriver: NATIVE }),
            Animated.spring(sy, { toValue: 1, friction: 5, tension: 150, useNativeDriver: NATIVE }),
            Animated.spring(ty, { toValue: 0, friction: 5, tension: 150, useNativeDriver: NATIVE }),
          ]),
        ]).start();
        break;
    }
  };

  const rotate = rot.interpolate({ inputRange: [-15, 15], outputRange: ['-15deg', '15deg'] });
  const style = useMemo(
    () => ({
      transform: [{ translateX: tx }, { translateY: ty }, { rotate }, { scaleX: sx }, { scaleY: sy }],
    }),
    [tx, ty, rotate, sx, sy],
  );
  return { play, style };
}

/* ----------------------------- Componente ----------------------------- */

export interface VocabIconProps {
  /** Palabra en inglés (se usa para elegir el ícono y para decirla al tocar). */
  term?: string;
  /** Tipo de palabra (noun, verb, idiom…), para el ícono de respaldo. */
  kind?: string;
  /** Ícono explícito (para escenas o personajes). */
  spec?: Pick<VocabIconSpec, 'pose' | 'prop'> & { tone?: VocabTone };
  size?: number;
  /** Decir la palabra al tocar (por defecto sí, si hay `term`). */
  speak?: boolean;
  /** Animación suave continua (para el ícono grande de una tarjeta). */
  idle?: boolean;
  /** Personaje distinto al Baki del usuario (personajes de las escenas). */
  shapeId?: BakiShapeId;
  color?: string;
  /** Sin baldosa de color detrás. */
  bare?: boolean;
  /** Modo avatar: Baki grande al centro y el objeto como insignia en la esquina. */
  badge?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function VocabIcon({
  term,
  kind,
  spec,
  size = 96,
  speak = true,
  idle = false,
  shapeId,
  color,
  bare = false,
  badge = false,
  onPress,
  style,
  accessibilityLabel,
}: VocabIconProps) {
  const game = useOptionalGame();
  const pet = game?.pet;
  const { locale } = useAppState();
  const icon = useMemo(() => {
    if (spec) return { ...spec, tone: spec.tone ?? 'violet' };
    return vocabIconFor(term ?? '', kind);
  }, [spec, term, kind]);

  const isUserPet = !shapeId;
  const shape = resolveBakiShape(shapeId ?? pet?.bakiShape);
  const palette = resolveBakiColor(color ?? pet?.bodyColor ?? shape.defaultColor);
  const resolvedEye = isUserPet ? resolveBakiEyeColor(pet?.eyeColor, palette.eye) : palette.eye;
  const userAcc = isUserPet ? mapAccessory(pet?.accessory, pet?.glasses) : 'none';

  const pose = POSE[icon.pose];
  const place = placementFor(icon.pose);
  const prop = icon.prop as VocabProp | null;
  const rawId = useId();
  const clipId = `vi${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;

  const bakiMotion = useSmoothPoseMotion(pose.motion);
  const propMotion = useSmoothPoseMotion('pop');

  // Respiración orgánica + flotación contrafase del objeto en reposo (smooth 60fps)
  const breath = useRef(new Animated.Value(0)).current;
  const propBob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!idle) return undefined;
    const bLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breath, { toValue: 1, duration: 1550, easing: EASE_SINE, useNativeDriver: NATIVE }),
        Animated.timing(breath, { toValue: 0, duration: 1550, easing: EASE_SINE, useNativeDriver: NATIVE }),
      ]),
    );
    const pLoop = Animated.loop(
      Animated.sequence([
        Animated.delay(350),
        Animated.timing(propBob, { toValue: 1, duration: 1700, easing: EASE_SINE, useNativeDriver: NATIVE }),
        Animated.timing(propBob, { toValue: 0, duration: 1700, easing: EASE_SINE, useNativeDriver: NATIVE }),
      ]),
    );
    bLoop.start();
    pLoop.start();
    return () => {
      bLoop.stop();
      pLoop.stop();
    };
  }, [idle, breath, propBob]);

  const ex = shape.eyeX;
  const ey = shape.eyeY;
  const es = shape.eyeScale ?? 1;
  const ty = shape.topY;

  // Ocultamos gafas del usuario solo si la pose ya usa gafas/ojos especiales (evita encimar accesorios)
  const hideFaceAcc = pose.eyes === 'shades' || pose.eyes === 'heart' || pose.eyes === 'star';
  const activeAcc: BakiAccessoryId = hideFaceAcc && FACE_ACCESSORIES.has(userAcc) ? 'none' : userAcc;

  const poseTilt = shape.tilt + (pose.tilt ?? 0);
  const sx = pose.sx ?? 1;
  const sy = pose.sy ?? 1;
  const dy = pose.dy ?? 0;

  // Composición limpia y equilibrada (Baki con presencia real + objeto flat al lado o en nube)
  const bakiScale = prop && !badge ? 0.84 : 1.06;
  const bakiX = prop && !badge ? 2 : 16;
  const bakiY = (prop && !badge ? 46 : 26) + dy;
  const bakiTransform = `translate(${bakiX} ${bakiY}) scale(${bakiScale * sx} ${bakiScale * sy})`;

  const handlePress = () => {
    haptic('light');
    bakiMotion.play();
    if (prop) setTimeout(() => propMotion.play(), 85);
    if (speak && term) sayEnglish(term.replace(/\([^)]*\)/g, '').trim(), locale);
    onPress?.();
  };

  const bg = bare ? 'transparent' : TONE_BG[icon.tone];
  const idleBakiStyle = idle
    ? {
        transform: [
          { translateY: breath.interpolate({ inputRange: [0, 1], outputRange: [0, -3] }) },
          { scaleY: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 1.028] }) },
          { scaleX: breath.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985] }) },
        ],
      }
    : undefined;
  const idlePropStyle = idle
    ? {
        transform: [
          { translateY: propBob.interpolate({ inputRange: [0, 1], outputRange: [0, -3.5] }) },
        ],
      }
    : undefined;

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (term ? `Escuchar ${term}` : undefined)}
      style={[{ width: size, height: size }, style]}
    >
      {!bare ? (
        <View style={[StyleSheet.absoluteFill, styles.tile, { backgroundColor: bg, borderRadius: size * 0.27 }]} />
      ) : null}

      <Animated.View style={[StyleSheet.absoluteFill, idleBakiStyle]}>
        <Animated.View style={[StyleSheet.absoluteFill, bakiMotion.style]}>
          <Svg width={size} height={size} viewBox="0 0 160 160" fill="none">
            {!bare ? (
              <Ellipse
                cx={prop && !badge ? 52 : 80}
                cy={141}
                rx={prop && !badge ? 34 : 43}
                ry={5.5}
                fill="#1E2436"
                opacity={0.07}
              />
            ) : null}

            {/* Nube de pensamiento 100% flat sin contorno negro */}
            {place === 'bubble' && prop && !badge ? (
              <G>
                <Circle cx={79} cy={78} r={4.2} fill="#FFFFFF" opacity={0.94} />
                <Circle cx={89} cy={65} r={6.2} fill="#FFFFFF" opacity={0.96} />
                <Circle cx={118} cy={41} r={34} fill="#6D4AFF" opacity={0.08} />
                <Circle cx={118} cy={39} r={33} fill="#FFFFFF" />
              </G>
            ) : null}

            {/* Baki completo con todos sus detalles monocromáticos, skin y accesorio */}
            <G transform={bakiTransform}>
              <G transform={`rotate(${poseTilt} 60 60)`}>
                <Defs>
                  <ClipPath id={clipId}>
                    <Path d={shape.path} clipRule={shape.evenOdd ? 'evenodd' : 'nonzero'} />
                  </ClipPath>
                </Defs>

                {shape.hasSteam && activeAcc === 'none' ? (
                  <G opacity={0.68}>
                    <Path d="M 42 24 C 39 19 45 15 42 10" fill="none" stroke={palette.fill} strokeWidth={4} strokeLinecap="round" />
                    <Path d="M 55 21 C 52 16 58 12 55 7" fill="none" stroke={palette.fill} strokeWidth={4.4} strokeLinecap="round" />
                    <Path d="M 68 24 C 65 19 71 15 68 10" fill="none" stroke={palette.fill} strokeWidth={4} strokeLinecap="round" />
                  </G>
                ) : null}

                {activeAcc !== 'none' ? (
                  <G transform={`translate(${ex - 60} 0)`}>
                    {renderBackAccessory(activeAcc, ex, ey, ty, palette)}
                  </G>
                ) : null}

                {shape.extraPath ? (
                  shape.extraStroke ? (
                    <Path
                      d={shape.extraPath}
                      fill="none"
                      stroke={palette.fill}
                      strokeWidth={6.5}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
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
                    .map((d, i) => renderDetailPiece(d, palette, `vc-${i}`))}
                </G>

                {(shape.details ?? [])
                  .filter((d) => !d.clipped)
                  .map((d, i) => renderDetailPiece(d, palette, `vo-${i}`))}

                {renderPoseEyes(pose.eyes, ex, ey, es, resolvedEye, palette)}

                {activeAcc !== 'none' ? (
                  <G transform={`translate(${ex - 60} 0)`}>
                    {renderFrontHeadAccessory(activeAcc, ex, ey, ty, palette)}
                  </G>
                ) : null}
                {activeAcc !== 'none' ? renderFaceAccessory(activeAcc, ex, ey, ty, palette) : null}

                <FlatEffects fx={pose.fx ?? []} ex={ex} ey={ey} top={ty} tone={palette.tone} />
              </G>
            </G>
          </Svg>
        </Animated.View>
      </Animated.View>

      {prop ? (
        <Animated.View style={[StyleSheet.absoluteFill, idlePropStyle]} pointerEvents="none">
          <Animated.View style={[StyleSheet.absoluteFill, propMotion.style]} pointerEvents="none">
            <Svg width={size} height={size} viewBox="0 0 160 160" fill="none">
              {badge ? (
                <G>
                  <Circle cx={128} cy={130} r={26} fill="#1E2436" opacity={0.07} />
                  <Circle cx={128} cy={127} r={26} fill="#FFFFFF" />
                  <G transform="translate(109 108) scale(0.8)">{renderVocabProp(prop)}</G>
                </G>
              ) : (
                <G transform={PROP_BOX[place]}>{renderVocabProp(prop)}</G>
              )}
            </Svg>
          </Animated.View>
        </Animated.View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderWidth: 1.5,
    borderColor: 'rgba(30,36,54,0.05)',
    borderBottomWidth: 3.5,
    borderBottomColor: 'rgba(30,36,54,0.08)',
  },
});
