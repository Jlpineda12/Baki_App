import React from 'react';
import { interpolate, useCurrentFrame } from 'remotion';

export type BakiKind = 'ponque' | 'tinto' | 'empanada' | 'arepa' | 'dona';

const SHAPES: Record<
  BakiKind,
  {
    fill: string;
    tone: string;
    eye: string;
    path: string;
    glaze?: string;
    extraStroke?: string;
    evenOdd?: boolean;
    hasSteam?: boolean;
    butter?: string;
    eyeX: number;
    eyeY: number;
    eyeScale?: number;
  }
> = {
  ponque: {
    fill: '#181920',
    tone: '#2E3142',
    eye: '#FFFFFF',
    path: 'M 24 44 C 24 27 33 23 60 23 C 87 23 96 27 96 44 L 97 76 C 97 93 88 99 60 99 C 32 99 23 93 23 76 Z',
    glaze:
      'M 20 20 H 100 V 44 C 95 51 89 51 85 45 C 81 39 76 40 73 48 C 70 55 63 55 60 47 C 57 40 51 40 47 47 C 43 53 35 53 31 46 C 28 40 24 42 20 46 Z',
    eyeX: 60,
    eyeY: 68,
  },
  tinto: {
    fill: '#523222',
    tone: '#3B2216',
    eye: '#FFF8EE',
    path: 'M 21 43 C 21 36 27 33 54 33 C 81 33 87 36 87 43 L 85 78 C 84 92 73 99 54 99 C 35 99 24 92 23 78 Z',
    glaze: 'M 19 33 H 89 V 45 C 76 48 32 48 19 45 Z',
    extraStroke: 'M 85 49 C 102 49 106 59 103 71 C 100.5 80 92 84 82 82',
    hasSteam: true,
    eyeX: 54,
    eyeY: 68,
  },
  empanada: {
    fill: '#F2A318',
    tone: '#D18106',
    eye: '#FFFFFF',
    path: 'M 12 79 C 12 67 17 57 22 51 C 23 41 31 33 39 34 C 44 26 53 23 60 25 C 67 23 76 26 81 34 C 89 33 97 41 98 51 C 103 57 108 67 108 79 C 108 92 89 98 60 98 C 31 98 12 92 12 79 Z',
    glaze: 'M 12 66 C 17 42 35 23 60 23 C 85 23 103 42 108 66 C 102 51 85 37 60 37 C 35 37 18 51 12 66 Z',
    eyeX: 60,
    eyeY: 72,
  },
  arepa: {
    fill: '#F25C19',
    tone: '#CF460A',
    eye: '#FFFFFF',
    path: 'M 60 32 C 89 32 106 45 106 66 C 106 87 89 99 60 99 C 31 99 14 87 14 66 C 14 45 31 32 60 32 Z',
    butter:
      'M 46 31 C 46 27 49 25 53 25 L 68 25 C 72 25 74 27 74 31 L 73 38 C 72 41 68 42 63 40 C 59 38.5 55 41 50 40 C 47 39.5 46 36 46 31 Z',
    eyeX: 60,
    eyeY: 67,
  },
  dona: {
    fill: '#6D4AFF',
    tone: '#5131D9',
    eye: '#FFFFFF',
    evenOdd: true,
    path:
      'M 60 24 C 91 24 108 42 108 65 C 108 87 90 100 60 100 C 30 100 12 87 12 65 C 12 42 29 24 60 24 Z ' +
      'M 60 36 C 48 36 42 40.5 42 45 C 42 49.5 48 53 60 53 C 72 53 78 49.5 78 45 C 78 40.5 72 36 60 36 Z',
    glaze:
      'M 10 22 H 110 V 74 C 104 82 95 81 90 74 C 85 68 78 69 74 77 C 70 84 63 84 59 76 C 55 69 47 69 43 77 C 38 84 29 83 25 75 C 21 69 15 71 10 75 Z',
    eyeX: 60,
    eyeY: 67,
    eyeScale: 0.88,
  },
};

export const BakiSvg: React.FC<{
  kind: BakiKind;
  size?: number;
  bobPhase?: number;
  happy?: boolean;
}> = ({ kind, size = 140, bobPhase = 0, happy = false }) => {
  const frame = useCurrentFrame();
  const s = SHAPES[kind];
  const clipId = `rem-clip-${kind}-${bobPhase}`;
  const bob = Math.sin((frame + bobPhase * 12) * 0.14) * 6;
  const tilt = Math.sin((frame + bobPhase * 17) * 0.1) * 3.5;

  // Deterministic eye blink every 95 frames
  const blinkCycle = (frame + bobPhase * 23) % 95;
  const eyeScaleY =
    blinkCycle >= 88 && blinkCycle <= 92
      ? interpolate(blinkCycle, [88, 90, 92], [1, 0.12, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 1;

  const steamY = interpolate((frame + bobPhase * 9) % 45, [0, 45], [5, -10], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const steamOpacity = interpolate((frame + bobPhase * 9) % 45, [0, 18, 45], [0, 0.72, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const sc = s.eyeScale ?? 1;
  const dx = 10.5 * sc;
  const ew = 7.4 * sc;
  const eh = 16.5 * sc;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      style={{
        transform: `translateY(${bob}px) rotate(${tilt}deg)`,
        overflow: 'visible',
      }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={s.path} fillRule={s.evenOdd ? 'evenodd' : 'nonzero'} />
        </clipPath>
      </defs>

      {s.hasSteam ? (
        <g
          stroke={s.tone}
          strokeWidth={3.4}
          strokeLinecap="round"
          opacity={steamOpacity}
          transform={`translate(0, ${steamY})`}
        >
          <path d="M 42 25 C 39 19 45 14 42 8" />
          <path d="M 54 23 C 51 16 57 11 54 5" />
          <path d="M 66 25 C 63 19 69 14 66 8" />
        </g>
      ) : null}

      {s.extraStroke ? (
        <path d={s.extraStroke} stroke={s.fill} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
      ) : null}

      <path d={s.path} fill={s.fill} fillRule={s.evenOdd ? 'evenodd' : 'nonzero'} />

      {s.glaze ? (
        <g clipPath={`url(#${clipId})`}>
          <path d={s.glaze} fill={s.tone} />
        </g>
      ) : null}

      {s.butter ? <path d={s.butter} fill="#FFE066" /> : null}

      {happy ? (
        <g stroke={s.eye} strokeWidth={4.5} strokeLinecap="round" fill="none">
          <path d={`M ${s.eyeX - dx - 5} ${s.eyeY + 2} Q ${s.eyeX - dx} ${s.eyeY - 8} ${s.eyeX - dx + 5} ${s.eyeY + 2}`} />
          <path d={`M ${s.eyeX + dx - 5} ${s.eyeY + 2} Q ${s.eyeX + dx} ${s.eyeY - 8} ${s.eyeX + dx + 5} ${s.eyeY + 2}`} />
        </g>
      ) : (
        <g
          transform={`translate(${s.eyeX}, ${s.eyeY}) scale(1, ${eyeScaleY}) translate(${-s.eyeX}, ${-s.eyeY})`}
        >
          <rect x={s.eyeX - dx - ew / 2} y={s.eyeY - eh / 2} width={ew} height={eh} rx={ew / 2} fill={s.eye} />
          <rect x={s.eyeX + dx - ew / 2} y={s.eyeY - eh / 2} width={ew} height={eh} rx={ew / 2} fill={s.eye} />
        </g>
      )}
    </svg>
  );
};
