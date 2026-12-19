import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  interpolate,
  OffthreadVideo,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BakiSvg, type BakiKind } from './BakiSvg';
import { DISPLAY_FONT as FONT_DISPLAY, SANS_FONT as FONT_BODY, useBakiFonts } from './fonts';

const BG = '#FAF9F6';
const INK = '#181920';
const VIOLET = '#6D4AFF';
const GREEN = '#22B07D';
const CORAL = '#FF7A3D';
const PINK = '#EE428A';
const GOLD = '#F2A318';

const SMOOTH_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const SMOOTH_IN_OUT = Easing.bezier(0.65, 0, 0.35, 1);

// Exact 120 BPM @ 60 fps = 30 frames per beat!
const beatPulse = (frame: number, period = 30) => {
  const f = ((frame % period) + period) % period;
  return Math.exp(-f * 0.2);
};

const beatSquash = (frame: number, offset = 0, intensity = 0.095) => {
  const p = beatPulse(frame + offset, 30);
  const sx = 1 + p * intensity;
  const sy = 1 - p * intensity * 0.85;
  const ty = -Math.sin(Math.min(1, ((frame + offset) % 30) / 13) * Math.PI) * 18;
  return { sx, sy, ty };
};

/* ---------------- VECTOR SPARKLES ---------------- */
const SparkleField: React.FC<{ color?: string; count?: number; seed?: number }> = ({
  color = '#FFFFFF',
  count = 14,
  seed = 1,
}) => {
  const frame = useCurrentFrame();
  const items = Array.from({ length: count }, (_, i) => {
    const a = (i * 137.5 + seed * 43) % 360;
    const x = ((i * 193 + seed * 97) % 1760) + 80;
    const y = ((i * 149 + seed * 61) % 920) + 80;
    const size = 14 + ((i * 17 + seed * 7) % 22);
    const drift = Math.sin(frame * 0.06 + i) * 18;
    const spin = frame * (i % 2 === 0 ? 2.4 : -2.0) + a;
    const scale = 0.7 + beatPulse(frame + i * 5, 30) * 0.38;
    const shape = i % 3;
    return { x, y: y + drift, size, spin, scale, shape };
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      {items.map((it, idx) => (
        <div
          key={idx}
          style={{
            position: 'absolute',
            left: it.x,
            top: it.y,
            width: it.size,
            height: it.size,
            opacity: 0.25,
            transform: `rotate(${it.spin}deg) scale(${it.scale})`,
          }}
        >
          {it.shape === 0 ? (
            <svg width={it.size} height={it.size} viewBox="0 0 24 24" fill={color}>
              <path d="M12 0 L15 9 L24 12 L15 15 L12 24 L9 15 L0 12 L9 9 Z" />
            </svg>
          ) : it.shape === 1 ? (
            <div style={{ width: '100%', height: '100%', borderRadius: 999, backgroundColor: color }} />
          ) : (
            <div style={{ width: '100%', height: '42%', borderRadius: 999, backgroundColor: color, marginTop: '29%' }} />
          )}
        </div>
      ))}
    </AbsoluteFill>
  );
};

/* ---------------- 1-WORD APPLE "DON'T BLINK" BEAT CARD (30 frames = 0.5s) ---------------- */
const SingleWordBeat: React.FC<{
  word: string;
  bg: string;
  color: string;
  mascot?: BakiKind;
  mascotSide?: 'left' | 'right';
  fontSize?: number;
}> = ({ word, bg, color, mascot, mascotSide = 'right', fontSize = 186 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 280, mass: 0.7 } });
  const push = interpolate(frame, [0, 30], [0.96, 1.07], { easing: SMOOTH_OUT });
  const { sx, sy } = beatSquash(frame, 0, 0.12);

  return (
    <AbsoluteFill style={{ backgroundColor: bg, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
      <SparkleField color={color} count={10} seed={word.length * 7} />

      {mascot ? (
        <div
          style={{
            position: 'absolute',
            bottom: 84,
            left: mascotSide === 'left' ? 120 : undefined,
            right: mascotSide === 'right' ? 120 : undefined,
            transform: `scale(${pop * sx}, ${pop * sy}) rotate(${mascotSide === 'left' ? -12 : 12}deg)`,
          }}
        >
          <BakiSvg kind={mascot} size={220} happy />
        </div>
      ) : null}

      <div
        style={{
          fontFamily: FONT_DISPLAY,
          fontWeight: 700,
          fontSize,
          color,
          letterSpacing: -5,
          lineHeight: 1,
          transform: `scale(${(0.7 + pop * 0.3) * push})`,
          opacity: Math.min(1, pop * 1.4),
        }}
      >
        {word}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- BEAT 4 OF INTRO: LOGO SLAM WITH ALL 5 BAKIS (30 frames = 0.5s) ---------------- */
const IntroLogoSlam: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const slam = spring({ frame, fps, config: { damping: 11, stiffness: 250, mass: 0.75 } });
  const cast: Array<{ kind: BakiKind; x: number; y: number; size: number; rot: number }> = [
    { kind: 'ponque', x: 180, y: 170, size: 176, rot: -10 },
    { kind: 'empanada', x: 1550, y: 165, size: 186, rot: 10 },
    { kind: 'arepa', x: 210, y: 720, size: 172, rot: 8 },
    { kind: 'tinto', x: 1540, y: 710, size: 178, rot: -8 },
    { kind: 'dona', x: 890, y: 80, size: 146, rot: 6 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: BG, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' }}>
      {cast.map((c) => (
        <div
          key={c.kind}
          style={{
            position: 'absolute',
            left: c.x,
            top: c.y,
            transform: `scale(${0.4 + slam * 0.6}) rotate(${c.rot}deg)`,
            opacity: slam,
          }}
        >
          <BakiSvg kind={c.kind} size={c.size} happy />
        </div>
      ))}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 30,
          transform: `scale(${0.55 + slam * 0.45})`,
          opacity: slam,
        }}
      >
        <Img
          src={staticFile('baki-icon.png')}
          style={{ width: 138, height: 138, borderRadius: 38, boxShadow: '0 22px 48px rgba(109,74,255,0.34)' }}
        />
        <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 164, color: INK, letterSpacing: -5 }}>
          baki
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- DYNAMIC APPLE/LINEAR CAMERA SHOT: TARGETED ZOOM-IN + SMOOTH PAN + 3D TILT + ZOOM-OUT ---------------- */
const BeatUIShot: React.FC<{
  src: string;
  startFrom?: number;
  playbackRate?: number;
  punchAtFrame?: number;
  zoomStart?: number;
  zoomPeak?: number;
  zoomEnd?: number;
  /** Punto focal exacto (px desde el centro) al que apunta la cámara durante el zoom-in */
  panX?: number;
  panY?: number;
  tiltDir?: -1 | 1;
  mascot?: BakiKind;
  mascotCorner?: 'br' | 'bl';
}> = ({
  src,
  startFrom = 0,
  playbackRate = 1.25,
  punchAtFrame = 22,
  zoomStart = 1.03,
  zoomPeak = 1.46,
  zoomEnd = 1.05,
  panX = 0,
  panY = 0,
  tiltDir = 1,
  mascot,
  mascotCorner = 'br',
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  // Movimiento continuo orgánico (nunca se siente estático!)
  const continuousDrift = interpolate(frame, [0, durationInFrames], [-16 * tiltDir, 16 * tiltDir], {
    easing: SMOOTH_IN_OUT,
  });
  const continuousBreath = interpolate(frame, [0, durationInFrames], [0, 0.045]);

  // Zoom-IN ágil directo al elemento clave + Zoom-OUT fluido al ritmo
  const zoomInS = spring({
    frame: Math.max(0, frame - punchAtFrame),
    fps,
    config: { damping: 14, stiffness: 135, mass: 0.9 },
  });
  const zoomOutS = spring({
    frame: Math.max(0, frame - (punchAtFrame + 58)),
    fps,
    config: { damping: 16, stiffness: 115, mass: 0.95 },
  });
  const focusWeight = Math.max(0, Math.min(1, zoomInS - zoomOutS * 0.92));
  const scale = zoomStart + continuousBreath + focusWeight * (zoomPeak - zoomStart);
  const tx = panX * focusWeight + continuousDrift * (1 - focusWeight * 0.4);
  const ty = panY * focusWeight;
  const rotY = focusWeight * 2.4 * tiltDir;
  const rotX = focusWeight * 1.4;

  // Personaje Baki asomándose feliz al ritmo
  const peekS = spring({
    frame: Math.max(0, frame - (punchAtFrame - 4)),
    fps,
    config: { damping: 12, stiffness: 170 },
  });
  const { sx, sy, ty: hopY } = beatSquash(frame, 0, 0.08);

  return (
    <AbsoluteFill style={{ backgroundColor: BG, overflow: 'hidden' }}>
      <div
        style={{
          width: '100%',
          height: '100%',
          transform: `perspective(1600px) translate3d(${tx}px, ${ty}px, 0) scale(${scale}) rotateY(${rotY}deg) rotateX(${rotX}deg)`,
          transformOrigin: '50% 50%',
        }}
      >
        <OffthreadVideo
          src={staticFile(src)}
          startFrom={startFrom}
          playbackRate={playbackRate}
          muted
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
      </div>

      {/* Sutil viñeta de profundidad durante el zoom-in */}
      <AbsoluteFill
        style={{
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at 50% 50%, rgba(24,25,32,0) 50%, rgba(24,25,32,0.28) 100%)',
          opacity: focusWeight * 0.85,
        }}
      />

      {mascot ? (
        <div
          style={{
            position: 'absolute',
            bottom: -14 + (1 - peekS) * 160 + hopY * 0.45,
            right: mascotCorner === 'br' ? 38 : undefined,
            left: mascotCorner === 'bl' ? 270 : undefined,
            zIndex: 20,
            transform: `scale(${sx}, ${sy}) rotate(${mascotCorner === 'br' ? -8 : 8}deg)`,
            filter: 'drop-shadow(0 16px 24px rgba(24,25,32,0.22))',
          }}
        >
          <BakiSvg kind={mascot} size={142} happy />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ---------------- FAST SNAPPY CHARACTER WAVE TRANSITION (36 frames = 0.6s) ---------------- */
const CharacterWaveTransition: React.FC<{
  color: string;
  accentColor: string;
  mascots: BakiKind[];
  direction?: 'left-to-right' | 'right-to-left';
  durationInFrames?: number;
}> = ({ color, accentColor, mascots, direction = 'left-to-right', durationInFrames = 36 }) => {
  const frame = useCurrentFrame();
  const dir = direction === 'left-to-right' ? 1 : -1;
  const x = interpolate(frame, [0, durationInFrames], [-2480 * dir, 2480 * dir], {
    easing: SMOOTH_IN_OUT,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const trailX = interpolate(frame, [2, durationInFrames], [-2640 * dir, 2400 * dir], {
    easing: SMOOTH_IN_OUT,
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden', zIndex: 50 }}>
      <div
        style={{
          position: 'absolute',
          top: -90,
          left: 0,
          width: 2420,
          height: 1260,
          borderRadius: 260,
          backgroundColor: accentColor,
          transform: `translateX(${trailX}px) skewX(${-10 * dir}deg)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: -90,
          left: 0,
          width: 2320,
          height: 1260,
          borderRadius: 260,
          backgroundColor: color,
          transform: `translateX(${x}px) skewX(${-8 * dir}deg)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 80,
        }}
      >
        {mascots.map((k, idx) => {
          const hop = Math.abs(Math.sin(frame * 0.32 + idx * 1.15)) * -58;
          const tilt = Math.sin(frame * 0.25 + idx) * 15;
          return (
            <div key={`${k}-${idx}`} style={{ transform: `skewX(${8 * dir}deg) translateY(${hop}px) rotate(${tilt}deg)` }}>
              <BakiSvg kind={k} size={236} happy />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- HERO MOBILE MOMENT (16.0s - 20.0s · 240 frames · ZERO FLUFF) ---------------- */
const SceneMobileHero: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneS = spring({ frame, fps, config: { damping: 14, stiffness: 150 } });
  const w1 = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 13, stiffness: 190 } });
  const w2 = spring({ frame: Math.max(0, frame - 30), fps, config: { damping: 13, stiffness: 190 } });
  const badgeS = spring({ frame: Math.max(0, frame - 60), fps, config: { damping: 16, stiffness: 160 } });
  const punchIn = spring({ frame: Math.max(0, frame - 78), fps, config: { damping: 15, stiffness: 145 } });
  const punchOut = spring({ frame: Math.max(0, frame - 168), fps, config: { damping: 17, stiffness: 130 } });
  const mobileZoom = 1 + punchIn * 0.24 - punchOut * 0.2;
  const floatY = Math.sin(frame * 0.08) * 8;
  const bgSlide = interpolate(frame, [0, 240], [50, -80]);
  const { sx, sy, ty } = beatSquash(frame, 0, 0.09);

  const innerH = 916;
  const innerW = Math.round((innerH * 430) / 932);
  const tiltY = interpolate(frame, [0, 120, 240], [-7, 4, -3], { easing: SMOOTH_IN_OUT });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#14151D',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 120,
        padding: '0 100px',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '50%',
          left: bgSlide,
          transform: 'translateY(-50%)',
          fontFamily: FONT_DISPLAY,
          fontWeight: 700,
          fontSize: 380,
          color: 'rgba(255,255,255,0.035)',
          letterSpacing: -12,
          whiteSpace: 'nowrap',
          pointerEvents: 'none',
        }}
      >
        MÓVIL
      </div>

      <div
        style={{
          position: 'absolute',
          left: 170,
          top: 150,
          width: 740,
          height: 740,
          borderRadius: 370,
          backgroundColor: GREEN,
          opacity: 0.18,
          transform: `scale(${1 + beatPulse(frame, 30) * 0.05})`,
        }}
      />

      <SparkleField color={GREEN} count={12} seed={11} />

      <div style={{ position: 'relative', zIndex: 3 }}>
        <div
          style={{
            position: 'absolute',
            left: -115,
            top: 120 + ty,
            zIndex: 5,
            transform: `scale(${sx}, ${sy}) rotate(-10deg)`,
            opacity: phoneS,
          }}
        >
          <BakiSvg kind="arepa" size={154} happy />
        </div>
        <div
          style={{
            position: 'absolute',
            right: -108,
            bottom: 95 - ty,
            zIndex: 5,
            transform: `scale(${sx}, ${sy}) rotate(9deg)`,
            opacity: phoneS,
          }}
        >
          <BakiSvg kind="dona" size={146} happy />
        </div>

        <div
          style={{
            width: innerW + 24,
            height: innerH + 24,
            borderRadius: 56,
            backgroundColor: '#0C0D12',
            padding: 12,
            border: '2.5px solid rgba(255,255,255,0.18)',
            boxShadow: '0 40px 100px rgba(0,0,0,0.58)',
            transform: `perspective(1400px) translateY(${(1 - phoneS) * 140 + floatY}px) rotate(${(1 - phoneS) * -8}deg) rotateY(${tiltY}deg) scale(${(0.86 + phoneS * 0.14) * mobileZoom})`,
            position: 'relative',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: 20,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 102,
              height: 25,
              borderRadius: 999,
              backgroundColor: '#0C0D12',
              zIndex: 4,
            }}
          />
          <div style={{ width: innerW, height: innerH, borderRadius: 44, overflow: 'hidden', backgroundColor: BG }}>
            <OffthreadVideo
              src={staticFile('gameplay/mobile-tour.mp4')}
              startFrom={85}
              playbackRate={1.22}
              muted
              style={{ width: '100%', height: '100%', objectFit: 'fill' }}
            />
          </div>
        </div>
      </div>

      {/* Solo 2 palabras limpias y humanas + badge minimal de plataformas */}
      <div style={{ width: 760, display: 'flex', flexDirection: 'column', gap: 22, zIndex: 4 }}>
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: 132,
            color: '#FFFFFF',
            lineHeight: 0.96,
            letterSpacing: -4,
            opacity: w1,
            transform: `translateY(${(1 - w1) * 44}px)`,
          }}
        >
          Tu Baki,
        </div>
        <div
          style={{
            fontFamily: FONT_DISPLAY,
            fontWeight: 700,
            fontSize: 132,
            color: '#47E5A8',
            lineHeight: 0.96,
            letterSpacing: -4,
            opacity: w2,
            transform: `translateY(${(1 - w2) * 44}px)`,
          }}
        >
          contigo.
        </div>

        <div
          style={{
            marginTop: 14,
            display: 'inline-flex',
            alignSelf: 'flex-start',
            padding: '14px 28px',
            borderRadius: 999,
            backgroundColor: 'rgba(255,255,255,0.1)',
            border: '1.5px solid rgba(255,255,255,0.18)',
            color: 'rgba(255,255,255,0.9)',
            fontFamily: FONT_BODY,
            fontWeight: 800,
            fontSize: 26,
            letterSpacing: 1.5,
            opacity: badgeS,
            transform: `translateY(${(1 - badgeS) * 20}px)`,
          }}
        >
          iOS · Android · Web
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- GRAND FINALE (20.0s - 24.0s · 240 frames) ---------------- */
const SceneFinale: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logoS = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 13, stiffness: 170 } });
  const ctaS = spring({ frame: Math.max(0, frame - 26), fps, config: { damping: 14, stiffness: 155 } });
  const pulse = beatPulse(frame, 30);
  const mascots: BakiKind[] = ['ponque', 'empanada', 'arepa', 'tinto', 'dona'];

  return (
    <AbsoluteFill
      style={{
        backgroundColor: VIOLET,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 34,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 980,
          height: 980,
          borderRadius: 490,
          border: '3px solid rgba(255,255,255,0.13)',
          transform: `scale(${1 + pulse * 0.06})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 1440,
          height: 1440,
          borderRadius: 720,
          border: '3px solid rgba(255,255,255,0.07)',
          transform: `scale(${1 + pulse * 0.04})`,
        }}
      />

      <SparkleField color="#FFFFFF" count={20} seed={19} />

      <div style={{ display: 'flex', gap: 28, alignItems: 'center', zIndex: 4 }}>
        {mascots.map((k, i) => {
          const s = spring({ frame: Math.max(0, frame - i * 4), fps, config: { damping: 11, stiffness: 170 } });
          const { sx, sy, ty } = beatSquash(frame, i * 6, 0.09);
          const rot = Math.sin(frame * 0.09 + i) * 7;
          return (
            <div
              key={k}
              style={{
                width: 164,
                height: 164,
                borderRadius: 82,
                backgroundColor: '#FFFFFF',
                boxShadow: '0 20px 44px rgba(24,25,32,0.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: s,
                transform: `translateY(${ty * 1.2}px) rotate(${rot}deg) scale(${(0.65 + s * 0.35) * sx}, ${(0.65 + s * 0.35) * sy})`,
              }}
            >
              <BakiSvg kind={k} size={126} happy />
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 24,
          opacity: logoS,
          transform: `scale(${0.75 + logoS * 0.25})`,
          zIndex: 4,
        }}
      >
        <Img
          src={staticFile('baki-icon.png')}
          style={{ width: 96, height: 96, borderRadius: 28, boxShadow: '0 18px 40px rgba(24,25,32,0.26)' }}
        />
        <div style={{ fontFamily: FONT_DISPLAY, fontWeight: 700, fontSize: 122, color: '#FFFFFF', letterSpacing: -3.5 }}>
          baki
        </div>
      </div>

      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 999,
          padding: '18px 50px',
          boxShadow: '0 24px 64px rgba(24,25,32,0.28)',
          opacity: ctaS,
          transform: `scale(${(0.84 + ctaS * 0.16) * (1 + pulse * 0.025)})`,
          zIndex: 4,
          fontFamily: FONT_DISPLAY,
          fontWeight: 700,
          fontSize: 38,
          color: INK,
        }}
      >
        playbaki.com
      </div>

      <div
        style={{
          position: 'absolute',
          bottom: 42,
          fontFamily: FONT_BODY,
          fontWeight: 800,
          fontSize: 22,
          color: 'rgba(255,255,255,0.88)',
          letterSpacing: 1.2,
          zIndex: 4,
        }}
      >
        Hecho por 186
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- MASTER COMPOSITION: 24.0s @ 60fps = 1,440 frames (120 BPM · BEAT-LOCKED) ---------------- */
export const BakiCommercial: React.FC = () => {
  useBakiFonts();
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Audio src={staticFile('audio/commercial-music-24s.mp3')} volume={0.96} />

      {/* BAR 0 (0.0s - 2.0s): Apple "Don't Blink" 4-beat rapid hook */}
      <Sequence from={0} durationInFrames={30}>
        <SingleWordBeat word="Inglés." bg={INK} color="#FFFFFF" fontSize={196} />
      </Sequence>
      <Sequence from={30} durationInFrames={30}>
        <SingleWordBeat word="Sin." bg={BG} color={VIOLET} mascot="ponque" mascotSide="left" fontSize={210} />
      </Sequence>
      <Sequence from={60} durationInFrames={30}>
        <SingleWordBeat word="Aburrirte." bg={VIOLET} color="#FFFFFF" mascot="empanada" mascotSide="right" fontSize={174} />
      </Sequence>
      <Sequence from={90} durationInFrames={30}>
        <IntroLogoSlam />
      </Sequence>

      {/* BAR 1-2 (2.0s - 6.0s): DROP #1 · Quiz Enfoque Kahoot EN VIVO (clic + feedback verde!) -> Islas */}
      <Sequence from={120} durationInFrames={120}>
        <BeatUIShot
          src="gameplay/desktop-overview-1080p.mp4"
          startFrom={110}
          playbackRate={1.25}
          punchAtFrame={20}
          zoomStart={1.04}
          zoomPeak={1.52}
          zoomEnd={1.06}
          panX={0}
          panY={-40}
          tiltDir={1}
          mascot="empanada"
          mascotCorner="br"
        />
      </Sequence>
      <Sequence from={240} durationInFrames={120}>
        <BeatUIShot
          src="gameplay/desktop-overview-1080p.mp4"
          startFrom={315}
          playbackRate={1.22}
          punchAtFrame={22}
          zoomStart={1.04}
          zoomPeak={1.42}
          zoomEnd={1.04}
          panX={80}
          panY={60}
          tiltDir={-1}
          mascot="arepa"
          mascotCorner="bl"
        />
      </Sequence>

      {/* BAR 3 (6.0s - 8.0s): Staccato clap break · 4 single-word slams on exact beats */}
      <Sequence from={360} durationInFrames={30}>
        <SingleWordBeat word="Habla." bg={CORAL} color="#FFFFFF" mascot="tinto" mascotSide="left" fontSize={196} />
      </Sequence>
      <Sequence from={390} durationInFrames={30}>
        <SingleWordBeat word="Juega." bg={INK} color={GOLD} mascot="arepa" mascotSide="right" fontSize={196} />
      </Sequence>
      <Sequence from={420} durationInFrames={30}>
        <SingleWordBeat word="Reta." bg={GREEN} color="#FFFFFF" mascot="dona" mascotSide="left" fontSize={204} />
      </Sequence>
      <Sequence from={450} durationInFrames={30}>
        <SingleWordBeat word="Evoluciona." bg={VIOLET} color="#FFF2A6" mascot="ponque" mascotSide="right" fontSize={166} />
      </Sequence>

      {/* BAR 4-5 (8.0s - 12.0s): DROP #2 · Quiz 4x Kahoot del Cofre EN VIVO (clic + feedback!) -> Voice Arena rediseñado con Zoom al Micrófono */}
      <Sequence from={480} durationInFrames={120}>
        <BeatUIShot
          src="gameplay/desktop-features-1080p.mp4"
          startFrom={105}
          playbackRate={1.18}
          punchAtFrame={18}
          zoomStart={1.05}
          zoomPeak={1.54}
          zoomEnd={1.06}
          panX={0}
          panY={-35}
          tiltDir={1}
          mascot="dona"
          mascotCorner="br"
        />
      </Sequence>
      <Sequence from={600} durationInFrames={120}>
        <BeatUIShot
          src="gameplay/desktop-features-1080p.mp4"
          startFrom={318}
          playbackRate={1.15}
          punchAtFrame={20}
          zoomStart={1.04}
          zoomPeak={1.48}
          zoomEnd={1.04}
          panX={0}
          panY={-95}
          tiltDir={-1}
          mascot="tinto"
          mascotCorner="bl"
        />
      </Sequence>

      {/* BAR 6-7 (12.0s - 16.0s): CHORUS DROP #3 · Liga interactiva en vivo -> Estudio de tu Baki cambiando estilo */}
      <Sequence from={720} durationInFrames={120}>
        <BeatUIShot
          src="gameplay/desktop-compete-1080p.mp4"
          startFrom={30}
          playbackRate={1.22}
          punchAtFrame={20}
          zoomStart={1.04}
          zoomPeak={1.44}
          zoomEnd={1.04}
          panX={0}
          panY={20}
          tiltDir={1}
          mascot="empanada"
          mascotCorner="bl"
        />
      </Sequence>
      <Sequence from={840} durationInFrames={120}>
        <BeatUIShot
          src="gameplay/desktop-compete-1080p.mp4"
          startFrom={240}
          playbackRate={1.2}
          punchAtFrame={20}
          zoomStart={1.04}
          zoomPeak={1.46}
          zoomEnd={1.04}
          panX={90}
          panY={-20}
          tiltDir={-1}
          mascot="ponque"
          mascotCorner="br"
        />
      </Sequence>

      {/* BAR 8-9 (16.0s - 20.0s): Hero Mobile Moment */}
      <Sequence from={960} durationInFrames={240}>
        <SceneMobileHero />
      </Sequence>

      {/* BAR 10-11 (20.0s - 24.0s): Grand Finale */}
      <Sequence from={1200} durationInFrames={240}>
        <SceneFinale />
      </Sequence>

      {/* 4 Snappy Beat-Locked Character Wave Transitions (6s, 12s, 16s, 20s) */}
      <Sequence from={342} durationInFrames={36}>
        <CharacterWaveTransition color={CORAL} accentColor={GOLD} mascots={['tinto', 'dona']} direction="left-to-right" />
      </Sequence>
      <Sequence from={702} durationInFrames={36}>
        <CharacterWaveTransition color={PINK} accentColor={VIOLET} mascots={['arepa', 'empanada']} direction="right-to-left" />
      </Sequence>
      <Sequence from={942} durationInFrames={36}>
        <CharacterWaveTransition color={GREEN} accentColor={INK} mascots={['ponque', 'arepa', 'dona']} direction="left-to-right" />
      </Sequence>
      <Sequence from={1182} durationInFrames={36}>
        <CharacterWaveTransition color={VIOLET} accentColor={GOLD} mascots={['ponque', 'empanada', 'arepa', 'tinto', 'dona']} direction="right-to-left" />
      </Sequence>
    </AbsoluteFill>
  );
};
