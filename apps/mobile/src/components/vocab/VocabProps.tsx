import React from 'react';
import { Circle, Ellipse, G, Path, Polygon, Rect } from 'react-native-svg';
import type { VocabProp } from '@lingopulse/shared';
import { glyphObject } from '../Glyph';

/**
 * Objetos de los íconos de vocabulario en estilo 100% FLAT Baki (sin contornos negros caricaturescos):
 * geometría limpia, dos tonos suaves, destellos sutiles y paleta unificada de Baki. Lienzo 48 × 48.
 */

const INK = '#343B56';
const SW = 2.4;
const P = { stroke: INK, strokeWidth: SW, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const T = { stroke: INK, strokeWidth: 1.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

const C = {
  red: '#F2506E',
  redDark: '#CC3352',
  orange: '#FF7A3D',
  orangeDark: '#DC5B1E',
  yellow: '#F5B82E',
  yellowDark: '#D3930D',
  green: '#22B07D',
  greenDark: '#16875E',
  mint: '#2EC4B6',
  blue: '#2C82F6',
  blueDark: '#1B61C8',
  navy: '#2A3663',
  violet: '#6D4AFF',
  violetDark: '#5232DB',
  pink: '#F2629F',
  brown: '#9B6542',
  wood: '#D99A60',
  grey: '#9BA5BE',
  light: '#E6E9F4',
  skin: '#F8CAA8',
  skinDark: '#E4AC85',
  white: '#FFFFFF',
  paper: '#F6F5FC',
  cream: '#FFF1D6',
  slate: '#353C57',
};

const Shine = ({ x, y, rx = 3, ry = 1.8 }: { x: number; y: number; rx?: number; ry?: number }) => (
  <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill="#FFFFFF" opacity={0.45} transform={`rotate(-30 ${x} ${y})`} />
);

/** Persona flat minimalista Baki (sin contornos negros, hombros redondeados y silueta limpia). */
function Person({
  x,
  y,
  s = 1,
  body,
  hair,
  style = 'short',
}: {
  x: number;
  y: number;
  s?: number;
  body: string;
  hair: string;
  style?: 'short' | 'long' | 'bun' | 'spike' | 'tails' | 'none';
}) {
  const r = 7.2 * s;
  return (
    <G>
      {style === 'long' ? (
        <Path
          d={`M${x - r - 1.5} ${y - 1} Q${x - r - 2.5} ${y + r * 2.1} ${x} ${y + r * 1.9} Q${x + r + 2.5} ${y + r * 2.1} ${x + r + 1.5} ${y - 1} Z`}
          fill={hair}
        />
      ) : null}
      {style === 'tails' ? (
        <>
          <Circle cx={x - r - 2} cy={y + 1.5} r={3.2 * s} fill={hair} />
          <Circle cx={x + r + 2} cy={y + 1.5} r={3.2 * s} fill={hair} />
        </>
      ) : null}
      {/* Torso acolchado flat */}
      <Path
        d={`M${x - 9.5 * s} ${y + 22 * s} Q${x - 9.5 * s} ${y + 8.5 * s} ${x} ${y + 8.5 * s} Q${x + 9.5 * s} ${y + 8.5 * s} ${x + 9.5 * s} ${y + 22 * s} Z`}
        fill={body}
      />
      {/* Sombra sutil del cuello */}
      <Ellipse cx={x} cy={y + 9.2 * s} rx={3.6 * s} ry={1.6 * s} fill="#1E2436" opacity={0.14} />
      {/* Cabeza */}
      <Circle cx={x} cy={y} r={r} fill={C.skin} />
      {style === 'bun' ? <Circle cx={x} cy={y - r - 1.8} r={3.6 * s} fill={hair} /> : null}
      {style !== 'none' ? (
        <Path
          d={
            style === 'spike'
              ? `M${x - r - 0.3} ${y - 0.5} L${x - r + 2} ${y - r - 2} L${x - 2} ${y - r + 0.8} L${x + 1} ${y - r - 3} L${x + 3.2} ${y - r + 0.8} L${x + r} ${y - r - 1} L${x + r + 0.3} ${y - 0.5} Q${x} ${y - 4.8} ${x - r - 0.3} ${y - 0.5} Z`
              : `M${x - r - 0.3} ${y} Q${x - r - 0.2} ${y - r - 1.2} ${x} ${y - r - 0.6} Q${x + r + 0.2} ${y - r - 1.2} ${x + r + 0.3} ${y} Q${x + 2} ${y - 4.2} ${x - r - 0.3} ${y} Z`
          }
          fill={hair}
        />
      ) : null}
      {/* Ojos píldora sutiles estilo Baki + rubor suave */}
      <Rect x={x - 3.3 * s} y={y - 0.2 * s} width={1.8 * s} height={3 * s} rx={0.9 * s} fill={C.slate} />
      <Rect x={x + 1.5 * s} y={y - 0.2 * s} width={1.8 * s} height={3 * s} rx={0.9 * s} fill={C.slate} />
      <Circle cx={x - 4.5 * s} cy={y + 2.8 * s} r={1.2 * s} fill="#FF7AA8" opacity={0.4} />
      <Circle cx={x + 4.5 * s} cy={y + 2.8 * s} r={1.2 * s} fill="#FF7AA8" opacity={0.4} />
    </G>
  );
}

const arrow = (rot: number, color = C.blue) => (
  <G transform={`rotate(${rot} 24 24)`}>
    <Path d="M24 6 L40 22 Q41 24 38 24 H30 V39 Q30 42 27 42 H21 Q18 42 18 39 V24 H10 Q7 24 8 22 Z" fill={color} />
    <Path d="M24 9 L35 20 H29 V38 H24 Z" fill="#FFFFFF" opacity={0.18} />
  </G>
);

/** Objetos nuevos (los demás se toman de la tienda). */
const NEW: Partial<Record<VocabProp, () => React.ReactElement>> = {
  /* ---------------- Personas ---------------- */
  'id-card': () => (
    <>
      <Rect x={5} y={11} width={38} height={27} rx={5} fill={C.white} {...P} />
      <Rect x={5} y={11} width={38} height={7} rx={3} fill={C.blue} {...T} />
      <Circle cx={16} cy={26} r={4} fill={C.skin} {...T} />
      <Path d="M10 35 Q16 28 22 35" fill={C.orange} {...T} />
      <Path d="M26 25 H37 M26 30 H34" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  family: () => (
    <>
      <Person x={13} y={15} body={C.pink} hair={C.brown} style="long" />
      <Person x={35} y={15} body={C.blue} hair="#5B3A29" />
      <Person x={24} y={26} s={0.7} body={C.yellow} hair={C.orange} style="tails" />
    </>
  ),
  people: () => (
    <>
      <Person x={12} y={18} s={0.8} body={C.mint} hair="#5B3A29" />
      <Person x={36} y={18} s={0.8} body={C.orange} hair={INK} style="spike" />
      <Person x={24} y={14} s={0.9} body={C.violet} hair={C.brown} style="long" />
    </>
  ),
  woman: () => <Person x={24} y={15} s={1.25} body={C.pink} hair={C.brown} style="long" />,
  man: () => <Person x={24} y={15} s={1.25} body={C.blue} hair="#5B3A29" />,
  boy: () => <Person x={24} y={17} s={1.1} body={C.green} hair={INK} style="spike" />,
  girl: () => <Person x={24} y={17} s={1.1} body={C.violet} hair={C.orange} style="tails" />,
  kid: () => <Person x={24} y={20} s={0.95} body={C.yellow} hair={C.brown} />,
  grandma: () => (
    <>
      <Person x={24} y={16} s={1.2} body="#C9B8FF" hair="#D7DCE6" style="bun" />
      <Circle cx={21} cy={17} r={2.4} fill="none" stroke={INK} strokeWidth={1.2} />
      <Circle cx={27} cy={17} r={2.4} fill="none" stroke={INK} strokeWidth={1.2} />
    </>
  ),
  couple: () => (
    <>
      <Person x={15} y={18} body={C.blue} hair="#5B3A29" />
      <Person x={33} y={18} body={C.pink} hair={C.brown} style="long" />
      <Path d="M24 9 C22 5 17 7 19 11 L24 15 L29 11 C31 7 26 5 24 9Z" fill={C.red} {...T} />
    </>
  ),
  baby: () => (
    <>
      <Path d="M10 41 Q10 26 24 26 Q38 26 38 41 Z" fill="#9ED8FF" />
      <Circle cx={24} cy={19} r={11.5} fill={C.skin} />
      <Path d="M21 8.5 Q24 4.5 27 8.5" fill="none" stroke={C.brown} strokeWidth={2.2} strokeLinecap="round" />
      <Rect x={18.8} y={16.5} width={2.2} height={3.6} rx={1.1} fill={C.slate} />
      <Rect x={27} y={16.5} width={2.2} height={3.6} rx={1.1} fill={C.slate} />
      <Circle cx={16.5} cy={21.5} r={1.8} fill="#FF7AA8" opacity={0.45} />
      <Circle cx={31.5} cy={21.5} r={1.8} fill="#FF7AA8" opacity={0.45} />
      <Circle cx={24} cy={24.5} r={3.4} fill={C.pink} />
      <Circle cx={24} cy={24.5} r={1.3} fill="#FFFFFF" opacity={0.75} />
    </>
  ),
  handshake: () => (
    <>
      <Rect x={2} y={19} width={14} height={14} rx={3} fill={C.blue} />
      <Rect x={32} y={19} width={14} height={14} rx={3} fill={C.orange} />
      <Path d="M13 20 Q20 14 27 19 L34 20 Q37 23 35 28 L29 34 Q25 37 20 34 L13 28 Z" fill={C.skin} />
      <Path d="M21 26 L26 30 M25 23 L30 27" fill="none" stroke={C.skinDark} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  ring: () => (
    <>
      <Circle cx={24} cy={30} r={12} fill="none" stroke={INK} strokeWidth={7.5} />
      <Circle cx={24} cy={30} r={12} fill="none" stroke={C.yellow} strokeWidth={4} />
      <Polygon points="24,4 32,11 24,19 16,11" fill="#9EE7FF" {...P} />
      <Path d="M16 11 H32" stroke={INK} strokeWidth={1.2} />
    </>
  ),
  speech: () => (
    <>
      <Path d="M8 8 H40 Q44 8 44 12 V30 Q44 34 40 34 H22 L13 42 V34 H8 Q4 34 4 30 V12 Q4 8 8 8 Z" fill={C.white} {...P} />
      <Circle cx={15} cy={21} r={2.4} fill={C.violet} />
      <Circle cx={24} cy={21} r={2.4} fill={C.violet} />
      <Circle cx={33} cy={21} r={2.4} fill={C.violet} />
    </>
  ),
  chat: () => (
    <>
      <Path d="M4 8 H28 Q31 8 31 11 V24 Q31 27 28 27 H14 L8 33 V27 H4 Q1 27 1 24 V11 Q1 8 4 8Z" fill={C.blue} {...P} />
      <Path d="M20 20 H44 Q47 20 47 23 V36 Q47 39 44 39 H40 V45 L34 39 H20 Q17 39 17 36 V23 Q17 20 20 20Z" fill={C.white} {...P} />
      <Path d="M24 28 H40 M24 33 H35" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
    </>
  ),
  letter: () => (
    <>
      <Rect x={5} y={11} width={38} height={27} rx={4} fill={C.white} {...P} />
      <Path d="M6 13 L24 27 L42 13" fill="none" {...P} />
      <Path d="M24 21 C23 18 20 19 21 21 L24 24 L27 21 C28 19 25 18 24 21Z" fill={C.red} {...T} />
    </>
  ),
  'heart-broken': () => (
    <>
      <Path d="M24 41 C10 31 5 24 5 16 C5 9 10 5 16 5 C20 5 22 7 24 10 C26 7 28 5 32 5 C38 5 43 9 43 16 C43 24 38 31 24 41Z" fill={C.red} {...P} />
      <Path d="M24 10 L20 19 L27 24 L21 32 L24 40" fill="none" stroke={C.white} strokeWidth={3} strokeLinejoin="round" />
      <Shine x={13} y={13} />
    </>
  ),
  teddy: () => (
    <>
      <Circle cx={13} cy={10} r={5} fill={C.wood} {...P} />
      <Circle cx={35} cy={10} r={5} fill={C.wood} {...P} />
      <Ellipse cx={24} cy={36} rx={13} ry={9} fill={C.wood} {...P} />
      <Circle cx={24} cy={19} r={12} fill={C.wood} {...P} />
      <Ellipse cx={24} cy={23} rx={5} ry={4} fill={C.cream} {...T} />
      <Circle cx={24} cy={21.5} r={1.6} fill={INK} />
      <Circle cx={19} cy={17} r={1.3} fill={INK} />
      <Circle cx={29} cy={17} r={1.3} fill={INK} />
      <Path d="M19 36 L24 33 L29 36 L24 39Z" fill={C.red} {...T} />
    </>
  ),
  'thumbs-up': () => (
    <>
      <Rect x={6} y={22} width={8} height={20} rx={2} fill={C.blue} {...P} />
      <Path d="M14 23 L22 8 Q26 6 27 11 L25 20 H38 Q42 21 41 25 L38 38 Q37 41 33 41 H14 Z" fill={C.skin} {...P} />
      <Path d="M28 27 H39 M28 33 H38" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
    </>
  ),
  'thumbs-down': () => (
    <G transform="rotate(180 24 24)">
      <Rect x={6} y={22} width={8} height={20} rx={2} fill={C.red} {...P} />
      <Path d="M14 23 L22 8 Q26 6 27 11 L25 20 H38 Q42 21 41 25 L38 38 Q37 41 33 41 H14 Z" fill={C.skin} {...P} />
      <Path d="M28 27 H39 M28 33 H38" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
    </G>
  ),
  whistle: () => (
    <>
      <Path d="M8 16 C6 6 18 8 16 14" fill="none" stroke={C.red} strokeWidth={2} />
      <Rect x={26} y={16} width={16} height={9} rx={2} fill={C.grey} {...P} />
      <Circle cx={20} cy={28} r={12} fill={C.yellow} {...P} />
      <Circle cx={20} cy={28} r={4} fill={INK} />
      <Shine x={14} y={22} />
    </>
  ),

  /* ---------------- Casa ---------------- */
  door: () => (
    <>
      <Rect x={10} y={4} width={28} height={40} rx={3} fill="#8B5A2B" {...P} />
      <Path d="M14 8 L30 11 V44 L14 41 Z" fill={C.wood} {...P} />
      <Circle cx={26} cy={26} r={2} fill={C.yellow} {...T} />
    </>
  ),
  window: () => (
    <>
      <Rect x={7} y={7} width={34} height={34} rx={4} fill="#BFE6FF" {...P} />
      <Path d="M24 7 V41 M7 24 H41" stroke={INK} strokeWidth={2.6} />
      <Path d="M11 14 L16 10 M11 19 L19 11" stroke={C.white} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M5 41 H43" {...P} />
    </>
  ),
  key: () => (
    <>
      <Circle cx={14} cy={18} r={9} fill={C.yellow} {...P} />
      <Circle cx={14} cy={18} r={3.4} fill={C.white} {...T} />
      <Path d="M21 23 L39 39 M30 31 L34 27 M35 36 L39 32" fill="none" {...P} />
    </>
  ),
  bath: () => (
    <>
      <Circle cx={14} cy={13} r={4} fill={C.white} {...T} />
      <Circle cx={22} cy={10} r={3} fill={C.white} {...T} />
      <Circle cx={30} cy={13} r={4.5} fill={C.white} {...T} />
      <Path d="M4 22 H44 V27 Q44 40 31 40 H17 Q4 40 4 27 Z" fill={C.white} {...P} />
      <Path d="M8 26 Q16 22 24 26 Q32 30 40 26 V28 Q40 36 31 36 H17 Q8 36 8 28 Z" fill="#9EDBFF" />
      <Path d="M12 40 L10 44 M36 40 L38 44" {...P} />
    </>
  ),
  chair: () => (
    <>
      <Rect x={12} y={5} width={22} height={18} rx={4} fill={C.orange} {...P} />
      <Rect x={9} y={23} width={30} height={7} rx={3} fill={C.orange} {...P} />
      <Path d="M13 30 V43 M35 30 V43" {...P} />
    </>
  ),
  /* ---------------- Comida ---------------- */
  pot: () => (
    <>
      <Path d="M17 9 Q15 5 18 2 M24 9 Q22 5 25 2 M31 9 Q29 5 32 2" fill="none" stroke={C.grey} strokeWidth={2.2} strokeLinecap="round" opacity={0.8} />
      <Rect x={2} y={22} width={6} height={4.5} rx={2.2} fill={C.redDark} />
      <Rect x={40} y={22} width={6} height={4.5} rx={2.2} fill={C.redDark} />
      <Rect x={6} y={18} width={36} height={23} rx={7} fill={C.red} />
      <Path d="M6 32 H42 V34 Q42 41 35 41 H13 Q6 41 6 34 Z" fill={C.redDark} opacity={0.35} />
      <Rect x={4} y={14.5} width={40} height={4.8} rx={2.4} fill={C.redDark} />
      <Rect x={19} y={11} width={10} height={4} rx={2} fill={C.slate} />
      <Shine x={13} y={24} />
    </>
  ),
  pan: () => (
    <>
      <Path d="M30 27 L45 38" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path d="M30 27 L45 38" stroke={C.brown} strokeWidth={2.6} strokeLinecap="round" />
      <Circle cx={18} cy={22} r={15} fill="#3B3F4E" {...P} />
      <Path d="M10 22 Q12 14 20 14 Q27 16 25 23 Q22 30 15 28 Q9 27 10 22Z" fill={C.white} {...T} />
      <Circle cx={18} cy={21} r={3.6} fill={C.yellow} {...T} />
    </>
  ),
  oven: () => (
    <>
      <Rect x={6} y={6} width={36} height={36} rx={5} fill={C.light} {...P} />
      <Path d="M6 15 H42" {...P} />
      <Circle cx={13} cy={10.5} r={2} fill={C.red} />
      <Circle cx={20} cy={10.5} r={2} fill={C.grey} />
      <Rect x={12} y={20} width={24} height={16} rx={3} fill="#3B3F4E" {...T} />
      <Path d="M16 30 Q24 24 32 30" fill="none" stroke={C.orange} strokeWidth={2.4} strokeLinecap="round" />
    </>
  ),
  knife: () => (
    <>
      <Path d="M6 40 L28 18 Q38 8 42 6 Q40 12 30 22 Z" fill={C.light} {...P} />
      <Path d="M6 40 L14 32 L18 36 L10 44 Z" fill={C.brown} {...P} />
      <Shine x={33} y={14} />
    </>
  ),
  bowl: () => (
    <>
      <Path d="M30 4 L22 22 M38 6 L27 22" stroke={C.wood} strokeWidth={2.6} strokeLinecap="round" />
      <Path d="M8 22 Q12 12 24 12 Q36 12 40 22 Z" fill={C.white} {...P} />
      <Path d="M4 22 H44 Q42 40 24 40 Q6 40 4 22 Z" fill={C.blue} {...P} />
      <Path d="M12 30 Q24 34 36 30" fill="none" stroke={C.white} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  bread: () => (
    <>
      <Path d="M6 24 Q6 10 24 10 Q42 10 42 24 V36 Q42 40 38 40 H10 Q6 40 6 36 Z" fill={C.wood} {...P} />
      <Path d="M15 18 L19 24 M23 16 L27 22 M31 18 L35 24" stroke="#8B5A2B" strokeWidth={2.2} strokeLinecap="round" />
      <Shine x={12} y={17} />
    </>
  ),
  egg: () => (
    <>
      <Path d="M8 26 Q6 12 20 10 Q30 6 38 14 Q46 24 36 34 Q28 42 16 38 Q8 35 8 26Z" fill={C.white} {...P} />
      <Circle cx={23} cy={24} r={7} fill={C.yellow} {...P} />
      <Shine x={21} y={21} rx={2} ry={1.4} />
    </>
  ),
  bottle: () => (
    <>
      <Rect x={19} y={3} width={10} height={6} rx={2} fill={C.navy} {...P} />
      <Path d="M18 9 H30 V14 Q36 17 36 24 V40 Q36 44 32 44 H16 Q12 44 12 40 V24 Q12 17 18 14 Z" fill="#9EDBFF" {...P} />
      <Rect x={12} y={26} width={24} height={9} fill={C.white} {...T} />
      <Shine x={17} y={20} />
    </>
  ),
  carrot: () => (
    <>
      <Path d="M24 12 Q18 4 14 6 M24 12 Q24 3 28 3 M24 12 Q32 5 35 8" fill="none" stroke={C.green} strokeWidth={3.4} strokeLinecap="round" />
      <Path d="M14 14 Q24 8 34 14 L26 44 Q24 46 22 44 Z" fill={C.orange} {...P} />
      <Path d="M18 22 H23 M21 30 H26 M23 37 H26" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
    </>
  ),
  coffee: () => (
    <>
      <Path d="M16 10 Q13 6 16 2 M23 10 Q20 6 23 2" fill="none" stroke={C.grey} strokeWidth={2.2} strokeLinecap="round" opacity={0.8} />
      <Path d="M33 19 C42 19 43 26 41 30 C39.5 33 36 33.5 32 32.5" fill="none" stroke="#D5D0E6" strokeWidth={4.2} strokeLinecap="round" />
      <Path d="M8 14 H34 V31 Q34 42 23 42 H19 Q8 42 8 31 Z" fill="#F8F7FC" />
      <Path d="M8 33 Q14 38 21 38 Q28 38 34 33 V32 Q34 42 23 42 H19 Q8 42 8 32 Z" fill="#E3DFF2" />
      <Rect x={9.5} y={15.5} width={23} height={4} rx={2} fill={C.brown} />
      <Path d="M21 26 C20 23.2 16.2 24 18 27 L21 30.2 L24 27 C25.8 24 22 23.2 21 26 Z" fill={C.red} />
    </>
  ),
  burger: () => (
    <>
      <Path d="M6 20 Q6 7 24 7 Q42 7 42 20 Z" fill={C.wood} />
      <Path d="M6 17 H42 V20 H6 Z" fill={C.brown} opacity={0.18} />
      <Path d="M5 22 Q10 26 14.5 22 Q19 26 24 22 Q29 26 33.5 22 Q38 26 43 22" fill="none" stroke={C.green} strokeWidth={3.8} strokeLinecap="round" />
      <Rect x={6} y={25} width={36} height={7} rx={3.5} fill="#7B4828" />
      <Path d="M9 25 L16 31 L23 25 Z" fill={C.yellow} />
      <Path d="M6 34 H42 Q42 41 35 41 H13 Q6 41 6 34 Z" fill={C.wood} />
      <Circle cx={17} cy={13} r={1.2} fill={C.cream} />
      <Circle cx={24} cy={11.5} r={1.2} fill={C.cream} />
      <Circle cx={30} cy={13.5} r={1.2} fill={C.cream} />
    </>
  ),
  /* ---------------- Salud ---------------- */
  pill: () => (
    <G transform="rotate(-35 24 24)">
      <Path d="M24 13 H32 Q42 13 42 24 Q42 35 32 35 H24 Z" fill="#ECEAF6" />
      <Path d="M24 13 H16 Q6 13 6 24 Q6 35 16 35 H24 Z" fill={C.red} />
      <Path d="M24 28 H32 Q40 28 42 24 Q42 35 32 35 H24 Z" fill="#D8D4EA" opacity={0.7} />
      <Shine x={14} y={19} />
    </G>
  ),
  thermometer: () => (
    <>
      <Rect x={19} y={3} width={10} height={30} rx={5} fill={C.white} {...P} />
      <Circle cx={24} cy={36} r={8} fill={C.red} {...P} />
      <Rect x={22} y={14} width={4} height={20} rx={2} fill={C.red} />
      <Path d="M29 10 H32 M29 16 H32 M29 22 H32" stroke={INK} strokeWidth={1.4} />
    </>
  ),
  'first-aid': () => (
    <>
      <Path d="M18 12 V8 H30 V12" fill="none" {...P} />
      <Rect x={5} y={12} width={38} height={28} rx={5} fill={C.white} {...P} />
      <Path d="M21 19 H27 V23 H31 V29 H27 V33 H21 V29 H17 V23 H21 Z" fill={C.red} {...T} />
    </>
  ),
  bandage: () => (
    <G transform="rotate(-35 24 24)">
      <Rect x={3} y={16} width={42} height={16} rx={8} fill="#F6C89F" {...P} />
      <Rect x={17} y={16} width={14} height={16} fill="#FBE1C8" {...T} />
      <Circle cx={21} cy={21} r={0.9} fill={C.brown} />
      <Circle cx={27} cy={27} r={0.9} fill={C.brown} />
      <Circle cx={27} cy={21} r={0.9} fill={C.brown} />
      <Circle cx={21} cy={27} r={0.9} fill={C.brown} />
    </G>
  ),
  'battery-low': () => (
    <>
      <Rect x={4} y={14} width={36} height={20} rx={4} fill={C.white} {...P} />
      <Rect x={40} y={20} width={4} height={8} rx={1} fill={INK} />
      <Rect x={8} y={18} width={7} height={12} rx={2} fill={C.red} />
      <Path d="M24 16 L20 24 H26 L22 32" fill="none" stroke={C.orange} strokeWidth={2.2} strokeLinejoin="round" />
    </>
  ),
  /* ---------------- Tiempo ---------------- */
  clock: () => (
    <>
      <Circle cx={24} cy={24} r={19} fill={C.violet} />
      <Circle cx={24} cy={24} r={14.5} fill="#FFFFFF" />
      <Path d="M24 14 V24 L31 28.5" fill="none" stroke={C.slate} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={24} cy={24} r={2.3} fill={C.red} />
      <Circle cx={24} cy={11.5} r={1.1} fill={C.grey} />
      <Circle cx={24} cy={36.5} r={1.1} fill={C.grey} />
      <Circle cx={11.5} cy={24} r={1.1} fill={C.grey} />
      <Circle cx={36.5} cy={24} r={1.1} fill={C.grey} />
    </>
  ),
  alarm: () => (
    <>
      <Path d="M8 14 Q8 6 16 6 Z" fill={C.yellow} {...P} />
      <Path d="M40 14 Q40 6 32 6 Z" fill={C.yellow} {...P} />
      <Path d="M14 40 L10 45 M34 40 L38 45" {...P} />
      <Circle cx={24} cy={26} r={16} fill={C.red} {...P} />
      <Circle cx={24} cy={26} r={11} fill={C.white} {...T} />
      <Path d="M24 19 V26 L29 29" fill="none" {...T} />
    </>
  ),
  hourglass: () => (
    <>
      <Path d="M10 5 H38 M10 43 H38" {...P} />
      <Path d="M13 6 H35 Q35 18 24 24 Q35 30 35 42 H13 Q13 30 24 24 Q13 18 13 6 Z" fill="#DDF3FF" {...P} />
      <Path d="M17 12 H31 Q30 18 24 21 Q18 18 17 12Z" fill={C.yellow} />
      <Path d="M24 27 L24 33 M16 41 Q24 33 32 41 Z" fill={C.yellow} stroke={C.yellow} strokeWidth={1.4} />
    </>
  ),
  /* ---------------- Ropa ---------------- */
  shoe: () => (
    <>
      <Path d="M5 27 Q6 16 14 15 L20 15 Q24 23 34 23.5 Q43 24.5 43 32 V34 H5 Z" fill={C.red} />
      <Path d="M5 33.5 H43 V37 Q43 40 39 40 H9 Q5 40 5 37 Z" fill="#F4F3FA" />
      <Rect x={5} y={37} width={38} height={3} rx={1.5} fill="#DCD8EC" />
      <Path d="M17 20 L21 18.5 M19 24 L23 22.5" fill="none" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" />
    </>
  ),
  jacket: () => (
    <>
      <Path d="M16 6 L24 12 L32 6 L42 12 L44 40 H36 V24 L34 42 H14 L12 24 V40 H4 L6 12 Z" fill={C.blue} />
      <Path d="M24 12 H34 L36 42 H24 Z" fill={C.blueDark} opacity={0.28} />
      <Path d="M24 12 V42" fill="none" stroke={C.yellow} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M16 6 L22 15 L24 12 L26 15 L32 6" fill="#E6E9F4" />
      <Rect x={14} y={28} width={6} height={4} rx={1.5} fill="#8EC5FF" />
    </>
  ),
  shirt: () => (
    <>
      <Path d="M17 6 Q24 11 31 6 L44 13 L39 22 L34 19 V42 H14 V19 L9 22 L4 13 Z" fill={C.green} {...P} />
      <Path d="M17 6 Q24 14 31 6" fill="none" {...T} />
      <Path d="M20 28 L24 25 L28 28 L24 33 Z" fill={C.yellow} {...T} />
    </>
  ),
  umbrella: () => (
    <>
      <Path d="M24 22 V38 Q24 44 18 42" fill="none" {...P} />
      <Path d="M4 24 Q4 6 24 6 Q44 6 44 24 Q40 20 34 24 Q29 20 24 24 Q19 20 14 24 Q8 20 4 24Z" fill={C.red} {...P} />
      <Path d="M24 6 Q17 14 14 24 M24 6 Q31 14 34 24" fill="none" {...T} />
    </>
  ),
  mask: () => (
    <>
      <Path d="M6 10 Q24 4 42 10 Q42 34 24 42 Q6 34 6 10Z" fill={C.white} {...P} />
      <Path d="M12 17 Q16 13 20 17 M28 17 Q32 13 36 17" fill="none" {...P} />
      <Path d="M15 26 Q24 36 33 26 Q24 30 15 26Z" fill={C.red} {...T} />
      <Circle cx={11} cy={23} r={2.4} fill={C.pink} />
      <Circle cx={37} cy={23} r={2.4} fill={C.pink} />
    </>
  ),
  /* ---------------- Clima y naturaleza ---------------- */
  cloud: () => (
    <>
      <Path d="M12 36 Q4 36 4 29 Q4 21 13 22 Q14 12 24 12 Q34 12 35 21 Q44 20 44 28 Q44 36 36 36 Z" fill={C.white} {...P} />
      <Shine x={18} y={19} />
    </>
  ),
  rain: () => (
    <>
      <Path d="M12 28 Q4 28 4 21 Q4 13 13 14 Q14 4 24 4 Q34 4 35 13 Q44 12 44 20 Q44 28 36 28 Z" fill="#9AA8C7" />
      <Path d="M10 24 Q14 27 24 27 Q34 27 39 24 Q43 26 36 28 H12 Q5 28 10 24 Z" fill="#7D8CAE" opacity={0.5} />
      <Path d="M14 34 L11 42 M24 34 L21 42 M34 34 L31 42" fill="none" stroke={C.blue} strokeWidth={3.6} strokeLinecap="round" />
    </>
  ),
  snow: () => (
    <>
      <Circle cx={24} cy={33} r={11} fill={C.white} {...P} />
      <Circle cx={24} cy={15} r={8} fill={C.white} {...P} />
      <Rect x={17} y={4} width={14} height={4} rx={1} fill={INK} />
      <Rect x={19} y={-2} width={10} height={7} rx={1} fill={INK} />
      <Path d="M24 16 L32 18 L24 19 Z" fill={C.orange} {...T} />
      <Circle cx={21} cy={13} r={1.1} fill={INK} />
      <Circle cx={27} cy={13} r={1.1} fill={INK} />
      <Path d="M17 23 Q24 27 31 23" stroke={C.red} strokeWidth={3} fill="none" strokeLinecap="round" />
    </>
  ),
  snowflake: () => (
    <G stroke="#5CC8FF" strokeWidth={3.4} strokeLinecap="round" fill="none">
      <Path d="M24 4 V44 M6.7 14 L41.3 34 M6.7 34 L41.3 14" />
      <Path d="M18 8 L24 13 L30 8 M18 40 L24 35 L30 40 M8 21 L14 18 L12 11 M40 27 L34 30 L36 37 M8 27 L14 30 L12 37 M40 21 L34 18 L36 11" strokeWidth={2.4} />
    </G>
  ),
  wave: () => (
    <>
      <Path d="M3 30 Q10 14 22 16 Q32 18 30 28 Q26 24 22 28 Q20 32 26 34 Q36 36 45 28 V44 H3 Z" fill={C.blue} {...P} />
      <Path d="M8 38 Q14 34 20 38 Q26 42 32 38" fill="none" stroke={C.white} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  drop: () => (
    <>
      <Path d="M24 4 Q38 22 38 30 Q38 44 24 44 Q10 44 10 30 Q10 22 24 4Z" fill={C.blue} {...P} />
      <Shine x={18} y={28} rx={2.4} ry={4} />
    </>
  ),
  tree: () => (
    <>
      <Rect x={20} y={28} width={8} height={16} rx={3} fill={C.brown} />
      <Circle cx={24} cy={19.5} r={15.5} fill={C.green} />
      <Path d="M24 4 A15.5 15.5 0 0 1 24 35 A11 15.5 0 0 0 24 4 Z" fill={C.greenDark} opacity={0.35} />
      <Circle cx={17} cy={16} r={2.8} fill={C.red} />
      <Circle cx={30} cy={22} r={2.8} fill={C.red} />
      <Shine x={16} y={11} />
    </>
  ),
  leaf: () => (
    <>
      <Path d="M8 40 Q6 10 40 6 Q44 38 12 40 Z" fill={C.green} {...P} />
      <Path d="M8 40 Q20 24 34 12 M18 30 H26 M22 24 V18" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),
  mountain: () => (
    <>
      <Path d="M2 42 L18 14 L26 26 L32 18 L46 42 Z" fill="#7C8BA8" {...P} />
      <Path d="M18 14 L23 22 L20 24 L16 20 L13 22 Z" fill={C.white} {...T} />
      <Path d="M32 18 L36 25 L33 26 L30 23 Z" fill={C.white} {...T} />
      <Path d="M18 14 V4 L26 7 L18 10" fill={C.red} {...T} />
    </>
  ),
  clover: () => (
    <>
      <Path d="M24 26 Q28 36 26 44" fill="none" stroke={C.green} strokeWidth={3} strokeLinecap="round" />
      {[0, 90, 180, 270].map((r) => (
        <Path key={r} d="M24 24 C18 22 14 14 19 10 C22 8 24 10 24 13 C24 10 26 8 29 10 C34 14 30 22 24 24Z" fill={C.green} {...P} transform={`rotate(${r} 24 24) translate(0 -2)`} />
      ))}
    </>
  ),
  recycle: () => (
    <>
      <Circle cx={24} cy={24} r={20} fill={C.green} {...P} />
      {[0, 120, 240].map((r) => (
        <Path key={r} d="M15 19 L22 11 Q24 9 26 11 L31 18 L34 16 L33 25 L25 23 L28 21 L24 15 L19 22 Z" fill={C.white} transform={`rotate(${r} 24 24)`} />
      ))}
    </>
  ),
  trash: () => (
    <>
      <Path d="M18 8 V5 H30 V8" fill="none" {...P} />
      <Rect x={7} y={8} width={34} height={6} rx={2} fill={C.grey} {...P} />
      <Path d="M10 14 H38 L35 43 H13 Z" fill="#C7D0DE" {...P} />
      <Path d="M18 20 V37 M24 20 V37 M30 20 V37" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),
  factory: () => (
    <>
      <Path d="M10 6 Q6 6 6 10 Q4 4 10 2 Q16 0 16 6 Z" fill={C.grey} {...T} />
      <Rect x={8} y={10} width={7} height={18} fill="#8B95A8" {...P} />
      <Path d="M4 44 V24 L16 30 V24 L28 30 V24 L44 32 V44 Z" fill="#9AA5BA" {...P} />
      <Rect x={10} y={35} width={6} height={5} fill={C.yellow} {...T} />
      <Rect x={22} y={35} width={6} height={5} fill={C.yellow} {...T} />
      <Rect x={34} y={35} width={6} height={5} fill={C.yellow} {...T} />
    </>
  ),
  'earth-hot': () => (
    <>
      <Circle cx={22} cy={26} r={17} fill={C.blue} {...P} />
      <Path d="M10 20 Q16 16 20 22 Q18 28 12 30 Q8 26 10 20Z M26 14 Q34 16 32 24 Q36 30 30 36 Q26 30 28 24 Q24 20 26 14Z" fill={C.green} {...T} />
      <Path d="M38 4 Q46 12 42 18 Q40 22 36 20 Q32 16 36 12 Q36 16 38 15 Q40 10 38 4Z" fill={C.orange} {...P} />
      <Rect x={34} y={26} width={6} height={16} rx={3} fill={C.white} {...T} />
      <Circle cx={37} cy={42} r={4} fill={C.red} {...T} />
    </>
  ),
  elephant: () => (
    <>
      <Ellipse cx={26} cy={30} rx={16} ry={12} fill="#9AA5BA" {...P} />
      <Rect x={14} y={36} width={6} height={9} rx={2} fill="#9AA5BA" {...P} />
      <Rect x={32} y={36} width={6} height={9} rx={2} fill="#9AA5BA" {...P} />
      <Circle cx={14} cy={20} r={11} fill="#9AA5BA" {...P} />
      <Path d="M6 22 Q2 32 6 40 Q8 42 9 39 Q7 32 10 26" fill="#9AA5BA" {...P} />
      <Path d="M18 12 Q30 8 28 22 Q24 26 18 22 Z" fill="#C2CAD8" {...P} />
      <Circle cx={12} cy={18} r={1.4} fill={INK} />
      <Circle cx={10} cy={23} r={1.8} fill={C.pink} />
    </>
  ),
  /* ---------------- Ocio ---------------- */
  ball: () => (
    <>
      <Circle cx={24} cy={24} r={19} fill={C.white} {...P} />
      <Path d="M24 5 Q12 14 14 24 Q16 36 24 43" fill="none" stroke={C.red} strokeWidth={4} />
      <Path d="M24 5 Q36 14 34 24 Q32 36 24 43" fill="none" stroke={C.blue} strokeWidth={4} />
      <Path d="M5 24 H43" stroke={C.yellow} strokeWidth={4} />
      <Circle cx={24} cy={24} r={19} fill="none" {...P} />
    </>
  ),
  guitar: () => (
    <G transform="rotate(35 24 24)">
      <Rect x={21} y={1} width={6} height={21} rx={2.5} fill={C.brown} />
      <Path d="M24 18 Q14 16 14 25 Q14 29 17 31 Q12 34 13 40 Q15 47 24 47 Q33 47 35 40 Q36 34 31 31 Q34 29 34 25 Q34 16 24 18 Z" fill={C.orange} />
      <Circle cx={24} cy={32.5} r={4.2} fill={C.slate} />
      <Rect x={19.5} y={39} width={9} height={3.2} rx={1.5} fill={C.brown} />
      <Shine x={18} y={23} rx={2} ry={1.2} />
    </G>
  ),
  music: () => (
    <>
      <Path d="M18 34 V10 L40 5 V29" fill="none" {...P} />
      <Path d="M18 12 L40 7" stroke={INK} strokeWidth={5} />
      <Ellipse cx={13} cy={35} rx={6} ry={5} fill={C.violet} {...P} />
      <Ellipse cx={35} cy={30} rx={6} ry={5} fill={C.violet} {...P} />
    </>
  ),
  paint: () => (
    <>
      <Path d="M24 6 Q44 6 44 24 Q44 32 36 30 Q30 29 30 35 Q30 42 22 42 Q4 42 4 24 Q4 6 24 6Z" fill={C.cream} {...P} />
      <Circle cx={14} cy={20} r={3.4} fill={C.red} />
      <Circle cx={22} cy={13} r={3.4} fill={C.yellow} />
      <Circle cx={32} cy={15} r={3.4} fill={C.blue} />
      <Circle cx={14} cy={31} r={3.4} fill={C.green} />
      <Path d="M44 2 L30 24" stroke={C.brown} strokeWidth={4} strokeLinecap="round" />
      <Path d="M30 24 L27 30" stroke={C.violet} strokeWidth={4.5} strokeLinecap="round" />
    </>
  ),
  camera: () => (
    <>
      <Rect x={15} y={9} width={13} height={6} rx={3} fill={C.grey} />
      <Rect x={4} y={14} width={40} height={26} rx={7} fill={C.slate} />
      <Circle cx={24} cy={27} r={9.2} fill="#EAE8F5" />
      <Circle cx={24} cy={27} r={5.6} fill={C.blue} />
      <Circle cx={37} cy={20} r={2.2} fill={C.yellow} />
      <Circle cx={22} cy={25} r={1.8} fill="#FFFFFF" opacity={0.7} />
    </>
  ),
  tv: () => (
    <>
      <Path d="M16 4 L24 11 L32 4" fill="none" {...P} />
      <Rect x={4} y={11} width={40} height={28} rx={6} fill="#3B3F4E" {...P} />
      <Rect x={9} y={16} width={30} height={18} rx={3} fill="#8FD3FF" {...T} />
      <Path d="M21 21 L29 25 L21 29 Z" fill={C.white} />
      <Path d="M14 39 L12 44 M34 39 L36 44" {...P} />
    </>
  ),
  play: () => (
    <>
      <Rect x={4} y={8} width={40} height={32} rx={9} fill={C.red} {...P} />
      <Path d="M19 16 L33 24 L19 32 Z" fill={C.white} {...T} />
    </>
  ),
  game: () => (
    <>
      <Path d="M12 14 H36 Q44 14 45 24 Q46 38 38 38 Q34 38 31 32 H17 Q14 38 10 38 Q2 38 3 24 Q4 14 12 14Z" fill={C.violet} {...P} />
      <Path d="M14 21 V29 M10 25 H18" stroke={C.white} strokeWidth={2.8} strokeLinecap="round" />
      <Circle cx={33} cy={22} r={2.2} fill={C.yellow} />
      <Circle cx={38} cy={27} r={2.2} fill={C.mint} />
    </>
  ),
  confetti: () => (
    <>
      <Path d="M6 44 L16 18 L30 32 Z" fill={C.yellow} {...P} />
      <Path d="M11 31 L22 25 M8 39 L26 30" stroke={C.red} strokeWidth={2} />
      <Rect x={28} y={6} width={4} height={6} fill={C.pink} transform="rotate(25 30 9)" />
      <Rect x={38} y={14} width={4} height={6} fill={C.blue} transform="rotate(-20 40 17)" />
      <Circle cx={22} cy={10} r={2.2} fill={C.green} />
      <Circle cx={40} cy={28} r={2.2} fill={C.violet} />
      <Path d="M30 20 Q34 16 32 12 M36 34 Q40 30 44 32" fill="none" stroke={C.orange} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  firework: () => (
    <G strokeWidth={3} strokeLinecap="round">
      {[0, 45, 90, 135, 180, 225, 270, 315].map((r, i) => (
        <Path key={r} d="M24 14 V5" stroke={[C.red, C.yellow, C.blue, C.pink, C.green, C.orange, C.violet, C.mint][i]} transform={`rotate(${r} 24 24)`} />
      ))}
      <Circle cx={24} cy={24} r={5} fill={C.yellow} stroke={INK} strokeWidth={2} />
    </G>
  ),
  dumbbell: () => (
    <>
      <Rect x={12} y={21} width={24} height={6} rx={3} fill={C.grey} />
      <Rect x={4} y={12} width={8.5} height={24} rx={4} fill={C.slate} />
      <Rect x={35.5} y={12} width={8.5} height={24} rx={4} fill={C.slate} />
      <Rect x={6} y={15} width={2.2} height={18} rx={1} fill="#FFFFFF" opacity={0.22} />
      <Rect x={37.5} y={15} width={2.2} height={18} rx={1} fill="#FFFFFF" opacity={0.22} />
    </>
  ),
  dice: () => (
    <>
      <Rect x={8} y={8} width={32} height={32} rx={7} fill={C.white} {...P} transform="rotate(-10 24 24)" />
      <G transform="rotate(-10 24 24)" fill={C.red}>
        <Circle cx={16} cy={16} r={2.8} />
        <Circle cx={24} cy={24} r={2.8} />
        <Circle cx={32} cy={32} r={2.8} />
      </G>
    </>
  ),
  ghost: () => (
    <>
      <Path d="M8 43 V22 Q8 6 24 6 Q40 6 40 22 V43 L34 38.5 L29 43 L24 38.5 L19 43 L14 38.5 Z" fill="#ECE9F8" />
      <Path d="M24 6 Q40 6 40 22 V43 L34 38.5 L29 43 V20 Q29 10 24 6 Z" fill="#DCD6F2" opacity={0.75} />
      <Rect x={16} y={18.5} width={4.2} height={7} rx={2.1} fill={C.slate} />
      <Rect x={27.8} y={18.5} width={4.2} height={7} rx={2.1} fill={C.slate} />
      <Circle cx={13.5} cy={27.5} r={2.3} fill={C.pink} opacity={0.55} />
      <Circle cx={34.5} cy={27.5} r={2.3} fill={C.pink} opacity={0.55} />
    </>
  ),
  /* ---------------- Estudio y trabajo ---------------- */
  book: () => (
    <>
      <Path d="M8 8 H36 Q40 8 40 12 V40 H12 Q8 40 8 36 Z" fill={C.violet} {...P} />
      <Path d="M8 36 Q8 32 12 32 H40" fill="none" {...P} />
      <Rect x={15} y={14} width={18} height={8} rx={2} fill={C.white} {...T} />
      <Shine x={13} y={13} />
    </>
  ),
  pencil: () => (
    <G transform="rotate(45 24 24)">
      <Rect x={18} y={2} width={12} height={8} rx={2} fill={C.pink} {...P} />
      <Rect x={18} y={10} width={12} height={26} fill={C.yellow} {...P} />
      <Path d="M18 36 L24 46 L30 36 Z" fill={C.cream} {...P} />
      <Path d="M22.2 42.5 L24 46 L25.8 42.5 Z" fill={INK} />
    </G>
  ),
  notebook: () => (
    <>
      <Rect x={9} y={6} width={30} height={38} rx={4} fill={C.white} {...P} />
      <Path d="M14 4 V9 M20 4 V9 M26 4 V9 M32 4 V9" {...P} />
      <Path d="M15 18 H33 M15 25 H33 M15 32 H27" stroke={C.blue} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  newspaper: () => (
    <>
      <Rect x={4} y={8} width={36} height={34} rx={3} fill={C.white} {...P} />
      <Path d="M40 16 H44 V38 Q44 42 40 42" fill="none" {...P} />
      <Rect x={9} y={13} width={26} height={6} rx={1} fill={INK} />
      <Rect x={9} y={23} width={11} height={10} fill={C.blue} {...T} />
      <Path d="M24 24 H35 M24 29 H35 M9 37 H35" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),
  document: () => (
    <>
      <Path d="M10 4 H30 L38 12 V44 H10 Z" fill={C.white} {...P} />
      <Path d="M30 4 V12 H38" fill={C.light} {...T} />
      <Path d="M15 20 H33 M15 26 H33 M15 32 H27" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      <Circle cx={32} cy={37} r={4} fill={C.red} {...T} />
    </>
  ),
  briefcase: () => (
    <>
      <Path d="M18 12 V8 H30 V12" fill="none" {...P} />
      <Rect x={5} y={12} width={38} height={28} rx={5} fill={C.brown} {...P} />
      <Path d="M5 22 H43" {...T} />
      <Rect x={20} y={19} width={8} height={7} rx={1.5} fill={C.yellow} {...T} />
    </>
  ),
  ladder: () => (
    <>
      <Path d="M14 44 L18 4 M34 44 L30 4" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path d="M14 44 L18 4 M34 44 L30 4" stroke={C.wood} strokeWidth={3} strokeLinecap="round" />
      <Path d="M17 12 H31 M16 21 H32 M15 30 H33 M14 39 H34" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
    </>
  ),
  target: () => (
    <>
      <Circle cx={22} cy={26} r={18} fill={C.white} {...P} />
      <Circle cx={22} cy={26} r={12} fill={C.red} {...T} />
      <Circle cx={22} cy={26} r={6} fill={C.white} {...T} />
      <Circle cx={22} cy={26} r={2} fill={C.red} />
      <Path d="M22 26 L42 6" {...P} />
      <Path d="M36 6 L42 6 L42 12" fill="none" stroke={C.yellow} strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  puzzle: () => (
    <>
      <Path d="M8 12 H18 Q16 4 22 4 Q28 4 26 12 H36 V22 Q44 20 44 26 Q44 32 36 30 V40 H8 Z" fill={C.mint} {...P} />
      <Shine x={14} y={18} />
    </>
  ),
  brain: () => (
    <>
      <Path d="M24 8 Q20 4 14 7 Q7 8 8 15 Q3 19 6 26 Q4 33 11 36 Q14 42 21 40 Q24 42 24 40 Q24 42 27 40 Q34 42 37 36 Q44 33 42 26 Q45 19 40 15 Q41 8 34 7 Q28 4 24 8Z" fill={C.pink} {...P} />
      <Path d="M24 8 V40 M14 16 Q18 18 16 22 M34 16 Q30 18 32 22 M12 28 Q16 26 18 30 M36 28 Q32 26 30 30" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
    </>
  ),
  /* ---------------- Tecnología ---------------- */
  phone: () => (
    <>
      <Rect x={13} y={3} width={22} height={42} rx={5} fill="#3B3F4E" {...P} />
      <Rect x={16} y={8} width={16} height={30} rx={2} fill="#8FD3FF" />
      <Path d="M20 16 H28 M20 21 H26" stroke={C.white} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={24} cy={41} r={1.4} fill={C.grey} />
    </>
  ),
  laptop: () => (
    <>
      <Rect x={8} y={8} width={32} height={22} rx={4} fill={C.slate} />
      <Rect x={11} y={11} width={26} height={16} rx={2} fill="#7DCBFF" />
      <Path d="M3 33 H45 L42 39.5 Q41 40.5 39 40.5 H9 Q7 40.5 6 39.5 Z" fill={C.grey} />
      <Path d="M15 16 H27 M15 21 H23" fill="none" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" />
    </>
  ),
  robot: () => (
    <>
      <Path d="M24 9 V3" {...P} />
      <Circle cx={24} cy={3} r={2.4} fill={C.red} {...T} />
      <Rect x={8} y={9} width={32} height={26} rx={8} fill={C.light} {...P} />
      <Rect x={13} y={15} width={22} height={12} rx={6} fill="#3B3F4E" />
      <Circle cx={19} cy={21} r={2.6} fill="#7CEBFF" />
      <Circle cx={29} cy={21} r={2.6} fill="#7CEBFF" />
      <Path d="M5 20 V25 M43 20 V25" {...P} />
      <Rect x={14} y={35} width={20} height={8} rx={3} fill={C.blue} {...P} />
    </>
  ),
  chip: () => (
    <>
      <Path d="M16 4 V10 M24 4 V10 M32 4 V10 M16 38 V44 M24 38 V44 M32 38 V44 M4 16 H10 M4 24 H10 M4 32 H10 M38 16 H44 M38 24 H44 M38 32 H44" {...P} />
      <Rect x={10} y={10} width={28} height={28} rx={5} fill={C.violet} {...P} />
      <Rect x={17} y={17} width={14} height={14} rx={3} fill={C.mint} {...T} />
    </>
  ),
  plug: () => (
    <>
      <Path d="M18 4 V12 M30 4 V12" {...P} />
      <Path d="M12 12 H36 V22 Q36 32 24 32 Q12 32 12 22 Z" fill={C.light} {...P} />
      <Path d="M24 32 V38 Q24 44 32 44 H44" fill="none" {...P} />
    </>
  ),
  download: () => (
    <>
      <Path d="M6 32 V40 H42 V32" fill="none" {...P} />
      <Path d="M18 4 H30 V18 H38 L24 32 L10 18 H18 Z" fill={C.blue} {...P} />
    </>
  ),
  upload: () => (
    <>
      <Path d="M6 32 V40 H42 V32" fill="none" {...P} />
      <Path d="M18 32 H30 V18 H38 L24 4 L10 18 H18 Z" fill={C.green} {...P} />
    </>
  ),
  /* ---------------- Dinero ---------------- */
  cash: () => (
    <>
      <Rect x={4} y={10} width={40} height={24} rx={5} fill="#8CE2A9" transform="rotate(-7 24 22)" />
      <Rect x={4} y={14} width={40} height={24} rx={5} fill={C.green} />
      <Circle cx={24} cy={26} r={6.5} fill="#8CE2A9" />
      <Path d="M24 22 V30 M22 24 H26 M22 28 H26" fill="none" stroke={C.greenDark} strokeWidth={1.8} strokeLinecap="round" />
    </>
  ),
  card: () => (
    <>
      <Rect x={4} y={10} width={40} height={28} rx={5} fill={C.navy} {...P} />
      <Rect x={4} y={16} width={40} height={6} fill={INK} />
      <Rect x={9} y={27} width={8} height={6} rx={1.5} fill={C.yellow} {...T} />
      <Path d="M24 31 H38" stroke={C.white} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  wallet: () => (
    <>
      <Rect x={10} y={6} width={22} height={14} rx={2} fill={C.blue} {...P} transform="rotate(-12 21 13)" />
      <Rect x={4} y={14} width={40} height={28} rx={6} fill={C.brown} {...P} />
      <Path d="M30 24 H44 V34 H30 Q26 34 26 29 Q26 24 30 24Z" fill="#8B5A2B" {...P} />
      <Circle cx={32} cy={29} r={2} fill={C.yellow} />
    </>
  ),
  piggy: () => (
    <>
      <Circle cx={24} cy={8} r={5} fill={C.yellow} {...P} />
      <Ellipse cx={24} cy={28} rx={18} ry={13} fill={C.pink} {...P} />
      <Path d="M14 18 L12 10 L20 16" fill={C.pink} {...P} />
      <Ellipse cx={40} cy={28} rx={4} ry={5} fill="#FFB3CF" {...P} />
      <Rect x={18} y={15} width={10} height={3} rx={1.5} fill={INK} />
      <Circle cx={32} cy={23} r={1.4} fill={INK} />
      <Path d="M14 38 V43 M32 38 V43" {...P} />
    </>
  ),
  tag: () => (
    <>
      <Path d="M24 5 H40 Q43 5 43 8 V24 L22 45 L3 26 Z" fill={C.orange} {...P} />
      <Circle cx={35} cy={13} r={3} fill={C.white} {...T} />
      <Path d="M14 28 L22 20 M20 34 L28 26" stroke={C.white} strokeWidth={2.4} strokeLinecap="round" />
    </>
  ),
  receipt: () => (
    <>
      <Path d="M10 4 H38 V44 L34 40 L30 44 L26 40 L22 44 L18 40 L14 44 L10 40 Z" fill={C.white} {...P} />
      <Path d="M15 13 H33 M15 19 H33 M15 25 H27" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      <Path d="M15 32 H33" stroke={C.green} strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  bank: () => (
    <>
      <Path d="M4 16 L24 4 L44 16 Z" fill={C.yellow} {...P} />
      <Path d="M10 18 V36 M19 18 V36 M29 18 V36 M38 18 V36" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path d="M10 18 V36 M19 18 V36 M29 18 V36 M38 18 V36" stroke={C.light} strokeWidth={3} strokeLinecap="round" />
      <Rect x={4} y={38} width={40} height={6} rx={2} fill={C.light} {...P} />
      <Circle cx={24} cy={12} r={2.4} fill={C.white} {...T} />
    </>
  ),
  'chart-up': () => (
    <>
      <Path d="M5 43 H43" {...P} />
      <Rect x={8} y={30} width={7} height={12} rx={1.5} fill={C.blue} {...T} />
      <Rect x={19} y={23} width={7} height={19} rx={1.5} fill={C.blue} {...T} />
      <Rect x={30} y={15} width={7} height={27} rx={1.5} fill={C.blue} {...T} />
      <Path d="M6 26 L18 16 L26 20 L40 6" fill="none" stroke={C.green} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M32 6 H40 V14" fill="none" stroke={C.green} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  'chart-down': () => (
    <>
      <Path d="M5 43 H43" {...P} />
      <Rect x={8} y={15} width={7} height={27} rx={1.5} fill={C.grey} {...T} />
      <Rect x={19} y={23} width={7} height={19} rx={1.5} fill={C.grey} {...T} />
      <Rect x={30} y={31} width={7} height={11} rx={1.5} fill={C.grey} {...T} />
      <Path d="M6 6 L18 18 L26 14 L40 28" fill="none" stroke={C.red} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M32 28 H40 V20" fill="none" stroke={C.red} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  cart: () => (
    <>
      <Path d="M3 8 H10 L16 32 H38" fill="none" {...P} />
      <Path d="M11 13 H44 L39 27 H15 Z" fill={C.blue} {...P} />
      <Circle cx={18} cy={39} r={3.4} fill={INK} />
      <Circle cx={35} cy={39} r={3.4} fill={INK} />
      <Rect x={20} y={6} width={9} height={9} rx={2} fill={C.orange} {...T} />
    </>
  ),
  bag: () => (
    <>
      <Path d="M17 16 V11 Q17 5 24 5 Q31 5 31 11 V16" fill="none" {...P} />
      <Path d="M8 14 H40 L42 43 H6 Z" fill={C.pink} {...P} />
      <Path d="M18 26 Q24 32 30 26" fill="none" {...T} />
    </>
  ),
  /* ---------------- Lugares y viajes ---------------- */
  plane: () => (
    <>
      <Path d="M20 22 L13 7 H20 L31 22 Z M20 28 L13 43 H20 L31 28 Z" fill={C.blue} />
      <Path d="M6 22 L4 12 H9.5 L13.5 20 Z" fill={C.red} />
      <Path d="M4 25.5 Q4 20 12 20 H36 Q44 20 44 25 Q44 30 36 30 H12 Q4 30 4 25.5 Z" fill="#E8E5F5" />
      <Circle cx={38} cy={25} r={1.8} fill={C.blue} />
      <Circle cx={32.5} cy={25} r={1.8} fill={C.blue} />
    </>
  ),
  car: () => (
    <>
      <Path d="M4 33 V26 Q4 22 9 21 L14 12 Q16 9 20 9 H30 Q34 9 36 13 L40 21 Q44 22 44 27 V33 Z" fill={C.red} />
      <Path d="M16 13 H23 V20 H12 Z M26.5 13 H32 L36 20 H26.5 Z" fill="#BCE4FF" />
      <Circle cx={13} cy={34} r={5.4} fill={C.slate} />
      <Circle cx={35} cy={34} r={5.4} fill={C.slate} />
      <Circle cx={13} cy={34} r={2.2} fill={C.light} />
      <Circle cx={35} cy={34} r={2.2} fill={C.light} />
    </>
  ),
  bus: () => (
    <>
      <Rect x={6} y={4} width={36} height={34} rx={6} fill={C.yellow} {...P} />
      <Rect x={10} y={9} width={28} height={13} rx={2} fill="#BFE6FF" {...T} />
      <Circle cx={13} cy={30} r={2.4} fill={C.white} {...T} />
      <Circle cx={35} cy={30} r={2.4} fill={C.white} {...T} />
      <Path d="M12 38 V43 M36 38 V43" {...P} />
    </>
  ),
  train: () => (
    <>
      <Rect x={8} y={4} width={32} height={34} rx={8} fill={C.blue} {...P} />
      <Rect x={12} y={9} width={24} height={12} rx={3} fill="#BFE6FF" {...T} />
      <Circle cx={15} cy={29} r={2.4} fill={C.yellow} {...T} />
      <Circle cx={33} cy={29} r={2.4} fill={C.yellow} {...T} />
      <Path d="M14 38 L10 44 M34 38 L38 44 M12 44 H36" {...P} />
    </>
  ),
  bike: () => (
    <>
      <Circle cx={11} cy={32} r={8} fill="none" {...P} />
      <Circle cx={37} cy={32} r={8} fill="none" {...P} />
      <Path d="M11 32 L19 18 H33 L37 32 M19 18 L25 32 L33 18 M17 13 H23 M33 18 L31 11 H36" fill="none" stroke={C.red} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  road: () => (
    <>
      <Path d="M18 4 H30 L44 44 H4 Z" fill="#5E6678" {...P} />
      <Path d="M24 8 V13 M24 19 V26 M24 32 V41" stroke={C.yellow} strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  signpost: () => (
    <>
      <Path d="M24 6 V44" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path d="M24 6 V44" stroke={C.wood} strokeWidth={3} strokeLinecap="round" />
      <Path d="M8 8 H36 L42 13 L36 18 H8 Z" fill={C.green} {...P} />
      <Path d="M40 22 H12 L6 27 L12 32 H40 Z" fill={C.blue} {...P} />
    </>
  ),
  pin: () => (
    <>
      <Ellipse cx={24} cy={43} rx={9} ry={2.5} fill="#000" opacity={0.15} />
      <Path d="M24 44 Q10 28 10 18 Q10 4 24 4 Q38 4 38 18 Q38 28 24 44Z" fill={C.red} {...P} />
      <Circle cx={24} cy={18} r={5.4} fill={C.white} {...T} />
    </>
  ),
  ticket: () => (
    <>
      <Path d="M4 12 H44 V20 Q40 20 40 24 Q40 28 44 28 V36 H4 V28 Q8 28 8 24 Q8 20 4 20 Z" fill={C.yellow} {...P} />
      <Path d="M32 13 V35" stroke={INK} strokeWidth={1.6} strokeDasharray="2 3" />
      <Path d="M12 20 H26 M12 27 H22" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  passport: () => (
    <>
      <Rect x={9} y={4} width={30} height={40} rx={5.5} fill={C.navy} />
      <Rect x={9} y={4} width={5} height={40} rx={2.5} fill="#1E274A" />
      <Circle cx={25} cy={21} r={7} fill="none" stroke={C.yellow} strokeWidth={2.2} />
      <Path d="M18 21 H32 M25 14 Q21 21 25 28 Q29 21 25 14" fill="none" stroke={C.yellow} strokeWidth={1.6} />
      <Path d="M18 35 H32" fill="none" stroke={C.yellow} strokeWidth={2.2} strokeLinecap="round" />
    </>
  ),
  building: () => (
    <>
      <Rect x={10} y={4} width={28} height={40} rx={3} fill="#8FB8E8" {...P} />
      {[11, 19, 27].map((y) => (
        <G key={y}>
          <Rect x={15} y={y} width={6} height={5} rx={1} fill={C.yellow} {...T} />
          <Rect x={27} y={y} width={6} height={5} rx={1} fill="#BFE6FF" {...T} />
        </G>
      ))}
      <Rect x={20} y={35} width={8} height={9} fill={C.brown} {...T} />
    </>
  ),
  bridge: () => (
    <>
      <Path d="M2 26 H46 V32 H40 Q40 22 30 22 Q24 22 24 30 Q24 22 18 22 Q8 22 8 32 H2 Z" fill={C.orange} {...P} />
      <Path d="M2 38 Q8 34 14 38 Q20 42 26 38 Q32 34 38 38 Q42 41 46 38" fill="none" stroke={C.blue} strokeWidth={2.6} strokeLinecap="round" />
    </>
  ),
  fuel: () => (
    <>
      <Rect x={8} y={8} width={22} height={36} rx={4} fill={C.red} {...P} />
      <Rect x={12} y={13} width={14} height={9} rx={2} fill={C.white} {...T} />
      <Path d="M30 16 H36 Q40 16 40 20 V34 Q40 38 37 38 Q34 38 34 34 V26" fill="none" {...P} />
      <Rect x={5} y={40} width={28} height={4} rx={1} fill={INK} />
    </>
  ),
  towel: () => (
    <>
      <Rect x={6} y={28} width={36} height={12} rx={4} fill={C.blue} {...P} />
      <Rect x={9} y={17} width={30} height={12} rx={4} fill={C.pink} {...P} />
      <Rect x={12} y={6} width={24} height={12} rx={4} fill={C.mint} {...P} />
      <Path d="M12 22 H36 M9 34 H39" stroke={C.white} strokeWidth={1.6} strokeDasharray="2 2" />
    </>
  ),
  truck: () => (
    <>
      <Rect x={3} y={10} width={26} height={22} rx={3} fill={C.blue} {...P} />
      <Path d="M29 16 H38 L44 24 V32 H29 Z" fill={C.yellow} {...P} />
      <Path d="M32 19 H37 L40 24 H32 Z" fill="#BFE6FF" {...T} />
      <Circle cx={12} cy={34} r={4.4} fill={INK} />
      <Circle cx={36} cy={34} r={4.4} fill={INK} />
    </>
  ),
  box: () => (
    <>
      <Path d="M4 14 L24 6 L44 14 L24 22 Z" fill="#E8B77D" {...P} />
      <Path d="M4 14 V34 L24 42 V22 Z" fill={C.wood} {...P} />
      <Path d="M44 14 V34 L24 42 V22 Z" fill="#C98E4F" {...P} />
      <Path d="M14 10 L34 18 V24" fill="none" stroke={C.cream} strokeWidth={3} />
    </>
  ),
  /* ---------------- Ideas y justicia ---------------- */
  eye: () => (
    <>
      <Path d="M3 24 Q24 2 45 24 Q24 46 3 24Z" fill={C.white} {...P} />
      <Circle cx={24} cy={24} r={9} fill={C.blue} {...P} />
      <Circle cx={24} cy={24} r={4} fill={INK} />
      <Circle cx={27} cy={21} r={1.8} fill={C.white} />
    </>
  ),
  magnifier: () => (
    <>
      <Path d="M29 29 L43 43" stroke={INK} strokeWidth={8} strokeLinecap="round" />
      <Path d="M29 29 L43 43" stroke={C.brown} strokeWidth={4} strokeLinecap="round" />
      <Circle cx={19} cy={19} r={14} fill="#CFEFFF" {...P} />
      <Path d="M12 14 Q15 10 20 10" fill="none" stroke={C.white} strokeWidth={3} strokeLinecap="round" />
    </>
  ),
  fingerprint: () => (
    <G fill="none" stroke={C.violet} strokeWidth={2.6} strokeLinecap="round">
      <Path d="M12 34 Q8 14 24 10 Q40 12 36 32" />
      <Path d="M17 38 Q14 20 24 17 Q32 18 31 30" />
      <Path d="M22 42 Q19 26 24 24 Q27 25 26 36" />
      <Path d="M30 40 Q31 36 31 33" />
    </G>
  ),
  scale: () => (
    <>
      <Path d="M24 6 V40 M14 44 H34" {...P} />
      <Path d="M6 12 H42" {...P} />
      <Path d="M10 12 L4 26 H16 Z M38 12 L32 24 H44 Z" fill="none" stroke={INK} strokeWidth={1.4} />
      <Path d="M3 26 Q10 34 17 26 Z" fill={C.yellow} {...P} />
      <Path d="M31 24 Q38 32 45 24 Z" fill={C.yellow} {...P} />
      <Circle cx={24} cy={6} r={3} fill={C.yellow} {...T} />
    </>
  ),
  gavel: () => (
    <>
      <Rect x={6} y={38} width={24} height={6} rx={2} fill={C.brown} {...P} />
      <Path d="M22 22 L42 42" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path d="M22 22 L42 42" stroke={C.wood} strokeWidth={3} strokeLinecap="round" />
      <Rect x={8} y={8} width={22} height={12} rx={3} fill="#8B5A2B" {...P} transform="rotate(45 19 14)" />
    </>
  ),
  badge: () => (
    <>
      <Path d="M24 4 L29 14 L40 13 L34 23 L40 33 L29 32 L24 43 L19 32 L8 33 L14 23 L8 13 L19 14 Z" fill={C.yellow} {...P} />
      <Circle cx={24} cy={23} r={6} fill={C.navy} {...T} />
    </>
  ),
  chain: () => (
    <>
      <Rect x={3} y={18} width={24} height={14} rx={7} fill="none" stroke={INK} strokeWidth={7} />
      <Rect x={3} y={18} width={24} height={14} rx={7} fill="none" stroke={C.grey} strokeWidth={3.5} transform="rotate(-20 15 25)" />
      <Rect x={21} y={14} width={24} height={14} rx={7} fill="none" stroke={INK} strokeWidth={7} transform="rotate(-20 33 21)" />
      <Rect x={21} y={14} width={24} height={14} rx={7} fill="none" stroke={C.grey} strokeWidth={3.5} transform="rotate(-20 33 21)" />
    </>
  ),
  scissors: () => (
    <>
      <Path d="M20 24 L42 8 M20 24 L42 40" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path d="M20 24 L42 8 M20 24 L42 40" stroke={C.light} strokeWidth={3} strokeLinecap="round" />
      <Circle cx={11} cy={14} r={7} fill="none" stroke={C.red} strokeWidth={4} />
      <Circle cx={11} cy={34} r={7} fill="none" stroke={C.red} strokeWidth={4} />
    </>
  ),
  gear: () => (
    <>
      <G transform="translate(24 24)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
          <Rect key={r} x={-4} y={-20} width={8} height={9} rx={2} fill={C.grey} {...P} transform={`rotate(${r})`} />
        ))}
      </G>
      <Circle cx={24} cy={24} r={13} fill={C.grey} {...P} />
      <Circle cx={24} cy={24} r={5} fill={C.white} {...T} />
    </>
  ),
  magnet: () => (
    <>
      <Path d="M8 6 V26 Q8 42 24 42 Q40 42 40 26 V6 H30 V26 Q30 32 24 32 Q18 32 18 26 V6 Z" fill={C.red} {...P} />
      <Path d="M8 6 H18 V13 H8 Z M30 6 H40 V13 H30 Z" fill={C.light} {...T} />
    </>
  ),
  hook: () => (
    <>
      <Path d="M24 2 V8" stroke={INK} strokeWidth={1.4} />
      <Path d="M24 8 V30 Q24 42 14 40 Q8 38 10 30" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
      <Path d="M24 8 V30 Q24 42 14 40 Q8 38 10 30" fill="none" stroke={C.grey} strokeWidth={3} strokeLinecap="round" />
      <Path d="M10 30 L7 34 M10 30 L14 33" stroke={INK} strokeWidth={2} strokeLinecap="round" />
      <Rect x={28} y={14} width={14} height={9} rx={2} fill={C.yellow} {...T} />
      <Path d="M30 18.5 H40" stroke={INK} strokeWidth={1.2} />
    </>
  ),
  mirror: () => (
    <>
      <Path d="M24 34 V44" stroke={INK} strokeWidth={7} strokeLinecap="round" />
      <Path d="M24 34 V44" stroke={C.pink} strokeWidth={3.5} strokeLinecap="round" />
      <Ellipse cx={24} cy={19} rx={14} ry={16} fill={C.pink} {...P} />
      <Ellipse cx={24} cy={19} rx={9.5} ry={11.5} fill="#DDF3FF" {...T} />
      <Path d="M19 13 L24 9 M19 19 L28 11" stroke={C.white} strokeWidth={2} strokeLinecap="round" />
    </>
  ),
  filter: () => (
    <>
      <Path d="M4 6 H44 L28 24 V40 L20 44 V24 Z" fill={C.violet} {...P} />
      <Circle cx={14} cy={12} r={1.8} fill={C.white} />
      <Circle cx={24} cy={12} r={1.8} fill={C.white} />
      <Circle cx={34} cy={12} r={1.8} fill={C.white} />
    </>
  ),
  bubble: () => (
    <>
      <Circle cx={22} cy={24} r={17} fill="#DDF3FF" opacity={0.95} {...P} />
      <Path d="M12 18 Q15 11 22 10" fill="none" stroke={C.white} strokeWidth={3.4} strokeLinecap="round" />
      <Circle cx={40} cy={9} r={4} fill="#DDF3FF" {...T} />
      <Circle cx={40} cy={38} r={2.6} fill="#DDF3FF" {...T} />
    </>
  ),
  sword: () => (
    <G transform="rotate(45 24 24)">
      <Path d="M21 4 L24 0 L27 4 V30 H21 Z" fill={C.light} {...P} />
      <Rect x={13} y={30} width={22} height={5} rx={2} fill={C.yellow} {...P} />
      <Rect x={21} y={35} width={6} height={10} rx={2} fill={C.brown} {...P} />
    </G>
  ),
  flask: () => (
    <>
      <Path d="M18 4 H30 M20 4 V18 L8 40 Q7 44 12 44 H36 Q41 44 40 40 L28 18 V4" fill={C.white} {...P} />
      <Path d="M13 32 H35 L39 40 Q40 42 37 42 H11 Q8 42 9 40 Z" fill={C.mint} />
      <Circle cx={20} cy={36} r={2} fill={C.white} />
      <Circle cx={28} cy={28} r={1.6} fill={C.mint} />
      <Circle cx={24} cy={22} r={1.2} fill={C.mint} />
    </>
  ),
  microscope: () => (
    <>
      <Rect x={6} y={40} width={34} height={5} rx={2} fill={C.grey} {...P} />
      <Path d="M30 40 Q40 32 34 22" fill="none" {...P} />
      <Rect x={18} y={4} width={9} height={24} rx={3} fill={C.violet} {...P} transform="rotate(-25 22 16)" />
      <Rect x={12} y={30} width={18} height={4} rx={1} fill={INK} />
    </>
  ),
  dna: () => (
    <>
      <Path d="M14 4 Q34 14 14 24 Q34 34 14 44" fill="none" stroke={C.blue} strokeWidth={4} strokeLinecap="round" />
      <Path d="M34 4 Q14 14 34 24 Q14 34 34 44" fill="none" stroke={C.pink} strokeWidth={4} strokeLinecap="round" />
      <Path d="M18 9 H30 M18 19 H30 M18 29 H30 M18 39 H30" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
    </>
  ),
  /* ---------------- Señales y héroes flat Baki ---------------- */
  heart: () => (
    <>
      <Path d="M24 41 C10 31 5 24 5 16 C5 9.5 10 5.5 16 5.5 C20 5.5 22.5 7.5 24 10.5 C25.5 7.5 28 5.5 32 5.5 C38 5.5 43 9.5 43 16 C43 24 38 31 24 41 Z" fill={C.red} />
      <Shine x={14} y={14} rx={3.2} ry={2} />
    </>
  ),
  house: () => (
    <>
      <Rect x={9} y={20} width={30} height={22} rx={4} fill="#ECE9F8" />
      <Path d="M4 22 L24 6 L44 22 Q45 24 42 24 H6 Q3 24 4 22 Z" fill={C.red} />
      <Rect x={19.5} y={29} width={9} height={13} rx={3} fill={C.wood} />
      <Rect x={12} y={25} width={5.5} height={5.5} rx={1.5} fill="#8FD3FF" />
      <Rect x={30.5} y={25} width={5.5} height={5.5} rx={1.5} fill="#8FD3FF" />
    </>
  ),
  sun: () => (
    <>
      {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
        <Rect key={r} x={22.2} y={3} width={3.6} height={7} rx={1.8} fill={C.orange} transform={`rotate(${r} 24 24)`} />
      ))}
      <Circle cx={24} cy={24} r={11.5} fill={C.yellow} />
      <Shine x={20} y={19} rx={3} ry={2} />
    </>
  ),
  moon: () => (
    <>
      <Path d="M32 34 C22 34 15 27 15 17 C15 12 17 8 21 5 C12 7 7 15 7 24 C7 35 16 43 27 43 C34 43 40 39 43 33 C39 34 36 34 32 34 Z" fill="#8B6DFF" />
      <Path d="M36 9 L37.5 13 L41.5 14.5 L37.5 16 L36 20 L34.5 16 L30.5 14.5 L34.5 13 Z" fill={C.yellow} />
    </>
  ),
  trophy: () => (
    <>
      <Path d="M12 11 H7 Q5 11 5 15 Q5 23 13 24" fill="none" stroke={C.yellowDark} strokeWidth={3.4} strokeLinecap="round" />
      <Path d="M36 11 H41 Q43 11 43 15 Q43 23 35 24" fill="none" stroke={C.yellowDark} strokeWidth={3.4} strokeLinecap="round" />
      <Path d="M12 8 H36 V19 Q36 30 24 30 Q12 30 12 19 Z" fill={C.yellow} />
      <Rect x={21} y={29} width={6} height={8} rx={2} fill={C.yellowDark} />
      <Rect x={14} y={36} width={20} height={6} rx={3} fill={C.slate} />
      <Shine x={18} y={14} rx={2.5} ry={1.6} />
    </>
  ),
  flame: () => (
    <>
      <Path d="M24 4 C33 13 39 20 39 29 C39 38 32.5 44 24 44 C15.5 44 9 38 9 29 C9 22 13 17 16 14 C16 18 18 20 20 20 C19 14 21 8 24 4 Z" fill={C.orange} />
      <Path d="M24 20 C29 25 32 29 32 34 C32 39 28.5 42.5 24 42.5 C19.5 42.5 16 39 16 34 C16 29 19 25 24 20 Z" fill={C.yellow} />
    </>
  ),
  bulb: () => (
    <>
      <Circle cx={24} cy={19} r={13} fill={C.yellow} />
      <Path d="M17 28 H31 L29.5 34 H18.5 Z" fill={C.yellow} />
      <Rect x={18} y={34} width={12} height={4.5} rx={2} fill={C.grey} />
      <Rect x={20} y={39.5} width={8} height={3.5} rx={1.75} fill={C.slate} />
      <Shine x={19} y={14} rx={3} ry={2} />
    </>
  ),
  apple: () => (
    <>
      <Path d="M24 12 C24 7 28 4 33 5 C32 9 29 12 24 12 Z" fill={C.green} />
      <Path d="M24 13 C18 10 9 13 9 23 C9 34 16 42 22 42 C23.2 42 24 41.2 24 41.2 C24 41.2 24.8 42 26 42 C32 42 39 34 39 23 C39 13 30 10 24 13 Z" fill={C.red} />
      <Shine x={16} y={20} rx={2.5} ry={4} />
    </>
  ),
  taco: () => (
    <>
      <Path d="M7 33 Q9 12 24 12 Q39 12 41 33 Z" fill={C.brown} />
      <Path d="M7 26 Q13 15 19 21 Q24 14 30 21 Q36 15 41 26" fill="none" stroke={C.green} strokeWidth={4.5} strokeLinecap="round" />
      <Circle cx={16} cy={20} r={2.6} fill={C.red} />
      <Circle cx={29} cy={19} r={2.6} fill={C.red} />
      <Path d="M5 35 Q7 20 24 20 Q41 20 43 35 Q43 38 39 38 H9 Q5 38 5 35 Z" fill={C.yellow} />
      <Circle cx={16} cy={31} r={1.3} fill={C.orange} opacity={0.55} />
      <Circle cx={25} cy={28} r={1.3} fill={C.orange} opacity={0.55} />
      <Circle cx={33} cy={32} r={1.3} fill={C.orange} opacity={0.55} />
    </>
  ),
  rocket: () => (
    <>
      <Path d="M16 28 L8 36 L14 37 L18 33 Z M32 28 L40 36 L34 37 L30 33 Z" fill={C.red} />
      <Path d="M24 36 C20 39 20 43 24 46 C28 43 28 39 24 36 Z" fill={C.orange} />
      <Path d="M24 4 C31 10 34 19 33 34 H15 C14 19 17 10 24 4 Z" fill="#F2F1FA" />
      <Path d="M24 4 C27 7 29.5 10.5 31 14 H17 C18.5 10.5 21 7 24 4 Z" fill={C.red} />
      <Circle cx={24} cy={21} r={4.6} fill={C.blue} />
      <Circle cx={22.8} cy={19.8} r={1.4} fill="#FFFFFF" opacity={0.75} />
    </>
  ),
  question: () => (
    <>
      <Path d="M14 16 Q14 5 24 5 Q35 5 35 15 Q35 22 26 25 V30" fill="none" stroke={C.violet} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={26} cy={40} r={4.2} fill={C.violet} />
    </>
  ),
  exclamation: () => (
    <>
      <Rect x={20.5} y={5} width={7} height={24} rx={3.5} fill={C.orange} />
      <Circle cx={24} cy={39} r={4.4} fill={C.orange} />
    </>
  ),
  cross: () => (
    <>
      <Path d="M11 11 L37 37 M37 11 L11 37" fill="none" stroke={C.red} strokeWidth={7} strokeLinecap="round" />
    </>
  ),
  stop: () => (
    <>
      <Polygon points="16,4 32,4 44,16 44,32 32,44 16,44 4,32 4,16" fill={C.red} />
      <Rect x={12} y={21} width={24} height={6} rx={3} fill={C.white} />
    </>
  ),
  'arrow-up': () => arrow(0),
  'arrow-left': () => arrow(-90, C.violet),
  'arrow-right': () => arrow(90, C.green),
};

/* ---------- Normalizador automático a estilo 100% FLAT Baki ---------- */

const LEGACY_COLOR_MAP: Record<string, string> = {
  '#4facfe': '#2C82F6',
  '#ff4f5e': '#F2506E',
  '#ff8a3d': '#FF7A3D',
  '#ffc94d': '#F5B82E',
  '#22b567': '#22B07D',
  '#8e6cff': '#6D4AFF',
  '#ff8fb8': '#F2629F',
  '#aab6cc': '#9BA5BE',
  '#ffd9b8': '#F8CAA8',
  '#3d5afe': '#2C82F6',
  '#4fd1a5': '#2EC4B6',
};

function isInkStroke(c: unknown): boolean {
  if (typeof c !== 'string') return false;
  const lc = c.trim().toLowerCase();
  return lc === '#1e2436' || lc === '#343b56' || lc === '#181920' || lc === '#000' || lc === '#000000';
}

function isPureWhite(c: unknown): boolean {
  if (typeof c !== 'string') return false;
  const lc = c.trim().toLowerCase();
  return lc === '#ffffff' || lc === '#fff';
}

function remapBrandColor(c: unknown): unknown {
  if (typeof c !== 'string') return c;
  return LEGACY_COLOR_MAP[c.trim().toLowerCase()] ?? c;
}

/**
 * Convierte cualquier SVG heredado de estilo "sticker con contorno negro" al sistema flat Baki:
 * - Elimina contornos negros pesados en figuras rellenas.
 * - Protege figuras blancas con tinte lavanda sutil + borde suave translúcido para que nunca desaparezcan.
 * - Mantiene trazos abiertos (asas, agujas, gotas, tallos) con `fill="none"` y tono pizarra armonioso.
 */
function toBakiFlat(node: React.ReactNode): React.ReactNode {
  if (!React.isValidElement(node)) return node;
  const props = node.props as Record<string, unknown>;
  const children = props.children !== undefined ? React.Children.map(props.children as React.ReactNode, toBakiFlat) : undefined;

  // Fragmentos y grupos: procesamos sus hijos recursivamente
  if (node.type === React.Fragment || node.type === G) {
    const nextGroupProps: Record<string, unknown> = {};
    if (isInkStroke(props.stroke)) nextGroupProps.stroke = '#3B4362';
    if (isInkStroke(props.fill)) nextGroupProps.fill = '#353C57';
    return children !== undefined ? React.cloneElement(node, nextGroupProps, children) : React.cloneElement(node, nextGroupProps);
  }

  const fill = props.fill;
  const stroke = props.stroke;
  const sw = typeof props.strokeWidth === 'number' ? props.strokeWidth : Number(props.strokeWidth) || 0;
  const hasRealFill = typeof fill === 'string' && fill !== 'none' && fill !== 'transparent';

  // Descartar trazos negros gigantes de "doble contorno" detrás de trazos de color
  if (!hasRealFill && isInkStroke(stroke) && sw >= 6.5) {
    return null;
  }

  const nextProps: Record<string, unknown> = {};
  if (typeof fill === 'string') {
    nextProps.fill = isInkStroke(fill) ? '#353C57' : remapBrandColor(fill);
  }

  if (hasRealFill) {
    if (isInkStroke(stroke)) {
      if (isPureWhite(fill)) {
        // Superficie clara: tinte suave en lugar de borde negro caricaturesco
        nextProps.fill = '#F6F5FC';
        nextProps.stroke = '#D8D4EA';
        nextProps.strokeWidth = 1.25;
      } else {
        nextProps.stroke = 'none';
        nextProps.strokeWidth = 0;
      }
    } else if (typeof stroke === 'string') {
      nextProps.stroke = remapBrandColor(stroke);
    }
  } else if (stroke) {
    // Trazos lineales puros (manijas, rayos, agujas): garantizar fill="none" y suavizar tinta
    nextProps.fill = 'none';
    if (isInkStroke(stroke)) {
      nextProps.stroke = '#3B4362';
      if (sw > 2.4) nextProps.strokeWidth = 2.4;
    } else {
      nextProps.stroke = remapBrandColor(stroke);
    }
  }

  return children !== undefined
    ? React.cloneElement(node, nextProps, children)
    : React.cloneElement(node, nextProps);
}

/** Dibuja el objeto (lienzo 48 × 48) en estilo flat Baki limpio y sin contornos negros. */
export function renderVocabProp(prop: VocabProp): React.ReactElement | null {
  const own = NEW[prop];
  const raw = own ? own() : glyphObject(prop);
  if (!raw) return null;
  const flattened = toBakiFlat(raw);
  return React.isValidElement(flattened) ? flattened : <G>{flattened}</G>;
}

/** Lista de objetos que no tienen dibujo (debe quedar vacía). */
export function missingVocabProps(all: readonly VocabProp[]): VocabProp[] {
  return all.filter((p) => !NEW[p] && !glyphObject(p));
}

