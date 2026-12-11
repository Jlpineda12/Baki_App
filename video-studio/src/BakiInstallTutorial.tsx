import React from 'react';
import { AbsoluteFill, Audio, Img, interpolate, Series, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { z } from 'zod';
import { BakiSvg } from './BakiSvg';
import { DISPLAY_FONT, SANS_FONT, useBakiFonts } from './fonts';

export const installTutorialSchema = z.object({
  platform: z.enum(['ios', 'android']),
});

export type InstallTutorialProps = z.infer<typeof installTutorialSchema>;

const COLORS = {
  bg: '#FAF8F5',
  white: '#FFFFFF',
  ink: '#181920',
  ink2: '#54576B',
  violet: '#6D4AFF',
  violetDark: '#5131D9',
  violetSoft: '#EFEAFF',
  mint: '#18A86B',
  mintDark: '#118252',
  mintSoft: '#E3F8EE',
  peach: '#FF7A3D',
  peachSoft: '#FFF0E4',
  border: '#E5E1EE',
};

const TapFinger: React.FC<{ x: number; y: number; startFrame: number; color: string }> = ({
  x,
  y,
  startFrame,
  color,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rel = frame - startFrame;
  if (rel < 0 || rel > 36) return null;

  const enter = spring({ frame: rel, fps, config: { damping: 14, stiffness: 180 } });
  const rippleScale = interpolate(rel, [6, 32], [0.4, 2.35], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const rippleOpacity = interpolate(rel, [6, 16, 34], [0, 0.7, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const dotScale =
    rel >= 6 && rel <= 16
      ? interpolate(rel, [6, 11, 16], [1, 0.78, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 1;
  const exitOpacity = interpolate(rel, [28, 36], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        pointerEvents: 'none',
        opacity: enter * exitOpacity,
      }}
    >
      <div
        style={{
          position: 'absolute',
          left: -34,
          top: -34,
          width: 68,
          height: 68,
          borderRadius: 999,
          border: `5px solid ${color}`,
          backgroundColor: `${color}28`,
          transform: `scale(${rippleScale})`,
          opacity: rippleOpacity,
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -18,
          top: -18,
          width: 36,
          height: 36,
          borderRadius: 999,
          backgroundColor: color,
          border: '5px solid #FFFFFF',
          boxShadow: '0 8px 20px rgba(24,25,32,0.22)',
          transform: `scale(${dotScale})`,
        }}
      />
    </div>
  );
};

const ConfettiBurst: React.FC<{ startFrame: number; cx: number; cy: number }> = ({ startFrame, cx, cy }) => {
  const frame = useCurrentFrame();
  const rel = frame - startFrame;
  if (rel < 0 || rel > 42) return null;
  const palette = ['#6D4AFF', '#18A86B', '#FF7A3D', '#FFCA3A', '#EE428A', '#1B6EF3'];
  return (
    <div style={{ position: 'absolute', left: cx, top: cy, pointerEvents: 'none', zIndex: 20 }}>
      {Array.from({ length: 12 }).map((_, k) => {
        const angle = (k / 12) * Math.PI * 2 + 0.2;
        const dist = interpolate(rel, [0, 34], [14, 155 + (k % 3) * 35], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const opacity = interpolate(rel, [0, 8, 38], [0, 1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const x = Math.cos(angle) * dist;
        const y = Math.sin(angle) * dist + rel * 1.1;
        return (
          <div
            key={k}
            style={{
              position: 'absolute',
              left: x,
              top: y,
              width: k % 2 === 0 ? 14 : 10,
              height: k % 2 === 0 ? 14 : 10,
              borderRadius: k % 2 === 0 ? 7 : 3,
              backgroundColor: palette[k % palette.length],
              opacity,
              transform: `rotate(${rel * 9 + k * 25}deg)`,
            }}
          />
        );
      })}
    </div>
  );
};

const PhoneFrame: React.FC<{ isIos: boolean; children: React.ReactNode }> = ({ isIos, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rise = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });
  const y = interpolate(rise, [0, 1], [38, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const sc = interpolate(rise, [0, 1], [0.95, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  return (
    <div
      style={{
        width: 584,
        height: 894,
        borderRadius: 74,
        backgroundColor: COLORS.ink,
        padding: 18,
        boxShadow: '0 34px 72px rgba(24, 25, 32, 0.2), 0 0 0 4px rgba(255,255,255,0.65)',
        transform: `translateY(${y}px) scale(${sc})`,
        position: 'relative',
      }}
    >
      <div
        style={{
          width: '100%',
          height: '100%',
          borderRadius: 56,
          backgroundColor: COLORS.bg,
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {/* Status bar realista + Notch / Punch hole */}
        <div
          style={{
            height: 54,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 32px',
            position: 'relative',
            zIndex: 5,
          }}
        >
          <span style={{ fontFamily: SANS_FONT, fontSize: 17, fontWeight: 800, color: COLORS.ink }}>9:41</span>
          {isIos ? (
            <div style={{ width: 130, height: 30, borderRadius: 15, backgroundColor: COLORS.ink }} />
          ) : (
            <div style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: COLORS.ink }} />
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 14, height: 10, borderRadius: 3, backgroundColor: COLORS.ink }} />
            <div style={{ width: 26, height: 13, borderRadius: 4, border: `2px solid ${COLORS.ink}`, padding: 2 }}>
              <div style={{ width: '82%', height: '100%', borderRadius: 1.5, backgroundColor: COLORS.mint }} />
            </div>
          </div>
        </div>
        {children}
      </div>
    </div>
  );
};

/* ------------------------- Escena 1: Intro animada ------------------------- */

const HookScene: React.FC<{ isIos: boolean }> = ({ isIos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = isIos ? COLORS.violet : COLORS.mint;
  const accentSoft = isIos ? COLORS.violetSoft : COLORS.mintSoft;

  const iconPop = spring({ frame: frame - 4, fps, config: { damping: 12, stiffness: 140 } });
  const titlePop = spring({ frame: frame - 14, fps, config: { damping: 16, stiffness: 130 } });
  const subPop = spring({ frame: frame - 24, fps, config: { damping: 18, stiffness: 120 } });
  const troupePop = spring({ frame: frame - 18, fps, config: { damping: 13, stiffness: 110 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 64,
        gap: 32,
      }}
    >
      {/* Personajes rodeando el ícono oficial */}
      <div
        style={{
          position: 'relative',
          width: 760,
          height: 440,
          borderRadius: 56,
          backgroundColor: accentSoft,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ position: 'absolute', left: 56, top: 44, transform: `scale(${troupePop})` }}>
          <BakiSvg kind="tinto" size={144} bobPhase={1} />
        </div>
        <div style={{ position: 'absolute', right: 56, top: 48, transform: `scale(${troupePop})` }}>
          <BakiSvg kind="empanada" size={140} bobPhase={2} />
        </div>
        <div style={{ position: 'absolute', left: 82, bottom: 36, transform: `scale(${troupePop})` }}>
          <BakiSvg kind="arepa" size={134} bobPhase={3} />
        </div>
        <div style={{ position: 'absolute', right: 76, bottom: 36, transform: `scale(${troupePop})` }}>
          <BakiSvg kind="dona" size={138} bobPhase={4} />
        </div>

        <div
          style={{
            transform: `scale(${iconPop})`,
            width: 210,
            height: 210,
            borderRadius: 52,
            overflow: 'hidden',
            boxShadow: '0 22px 44px rgba(109, 74, 255, 0.28)',
            border: '8px solid #FFFFFF',
          }}
        >
          <Img src={staticFile('baki-icon.png')} style={{ width: '100%', height: '100%' }} />
        </div>
      </div>

      <div
        style={{
          textAlign: 'center',
          transform: `translateY(${interpolate(titlePop, [0, 1], [28, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px)`,
          opacity: titlePop,
        }}
      >
        <div
          style={{
            fontFamily: DISPLAY_FONT,
            fontSize: 70,
            fontWeight: 700,
            color: COLORS.ink,
            lineHeight: 1.06,
            letterSpacing: -1,
          }}
        >
          Instala Baki en {isIos ? 'iPhone' : 'Android'}
        </div>
      </div>

      <div
        style={{
          opacity: subPop,
          transform: `scale(${interpolate(subPop, [0, 1], [0.92, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })})`,
          backgroundColor: accent,
          color: '#FFFFFF',
          fontFamily: SANS_FONT,
          fontSize: 32,
          fontWeight: 800,
          padding: '20px 44px',
          borderRadius: 999,
          borderBottom: `6px solid ${isIos ? COLORS.violetDark : COLORS.mintDark}`,
        }}
      >
        En 4 pasos · Sin tiendas · Nunca vence
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------- Escena 2: Paso 1 Abrir navegador ------------------------- */

const Step1OpenBrowser: React.FC<{ isIos: boolean }> = ({ isIos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const url = 'baki-s1a4.onrender.com';
  const typedCount = Math.floor(interpolate(frame, [6, 46], [0, url.length], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const bakiAppear = spring({ frame: frame - 40, fps, config: { damping: 14, stiffness: 130 } });

  return (
    <PhoneFrame isIos={isIos}>
      {/* Chrome top bar (Android) */}
      {!isIos ? (
        <div style={{ padding: '8px 22px' }}>
          <div
            style={{
              height: 60,
              borderRadius: 30,
              backgroundColor: COLORS.white,
              border: `3px solid ${COLORS.mint}`,
              display: 'flex',
              alignItems: 'center',
              padding: '0 24px',
              fontFamily: SANS_FONT,
              fontSize: 24,
              fontWeight: 800,
              color: COLORS.ink,
            }}
          >
            {url.slice(0, typedCount)}
            {typedCount < url.length ? <span style={{ color: COLORS.mint }}>|</span> : null}
          </div>
        </div>
      ) : null}

      {/* Baki welcome blooming inside phone */}
      <div
        style={{
          flex: 1,
          height: 670,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
          opacity: bakiAppear,
          transform: `scale(${interpolate(bakiAppear, [0, 1], [0.85, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })})`,
        }}
      >
        <div
          style={{
            width: 240,
            height: 240,
            borderRadius: 120,
            backgroundColor: COLORS.violetSoft,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <BakiSvg kind="ponque" size={184} bobPhase={0} />
        </div>
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 64, fontWeight: 700, color: COLORS.ink, lineHeight: 1 }}>
          baki<span style={{ color: COLORS.violet }}>.</span>
        </div>
        <div style={{ fontFamily: SANS_FONT, fontSize: 24, fontWeight: 600, color: COLORS.ink2, textAlign: 'center', padding: '0 40px' }}>
          Aprende inglés en 5 minutos al día
        </div>
      </div>

      {/* Safari bottom bar (iOS) */}
      {isIos ? (
        <div style={{ position: 'absolute', left: 22, right: 22, bottom: 28 }}>
          <div
            style={{
              height: 62,
              borderRadius: 22,
              backgroundColor: COLORS.white,
              border: `3px solid ${COLORS.violet}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: SANS_FONT,
              fontSize: 24,
              fontWeight: 800,
              color: COLORS.ink,
            }}
          >
            {url.slice(0, typedCount)}
            {typedCount < url.length ? <span style={{ color: COLORS.violet }}>|</span> : null}
          </div>
        </div>
      ) : null}
    </PhoneFrame>
  );
};

/* ------------------------- Escena 3: Paso 2 Código escolar ------------------------- */

const Step2SchoolCode: React.FC<{ isIos: boolean }> = ({ isIos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dots = Math.floor(interpolate(frame, [8, 42], [0, 8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }));
  const unlocked = frame >= 60;
  const unlockPop = spring({ frame: frame - 60, fps, config: { damping: 12, stiffness: 160 } });

  return (
    <PhoneFrame isIos={isIos}>
      <div
        style={{
          height: 800,
          padding: '44px 36px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          position: 'relative',
        }}
      >
        <div
          style={{
            width: 180,
            height: 180,
            borderRadius: 54,
            backgroundColor: unlocked ? COLORS.mintSoft : COLORS.violetSoft,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transform: unlocked ? `scale(${1 + 0.08 * Math.sin(unlockPop * Math.PI)})` : undefined,
          }}
        >
          <BakiSvg kind="ponque" size={146} happy={unlocked} />
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontFamily: DISPLAY_FONT, fontSize: 40, fontWeight: 700, color: COLORS.ink }}>
            Acceso privado
          </div>
          <div style={{ fontFamily: SANS_FONT, fontSize: 22, fontWeight: 600, color: COLORS.ink2, marginTop: 6 }}>
            Escribe el código que te dio tu profesor
          </div>
        </div>

        <div
          style={{
            width: '100%',
            height: 78,
            borderRadius: 24,
            backgroundColor: COLORS.white,
            border: `3px solid ${unlocked ? COLORS.mint : COLORS.violet}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
          }}
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              style={{
                width: 16,
                height: 16,
                borderRadius: 8,
                backgroundColor: idx < dots ? (unlocked ? COLORS.mint : COLORS.violet) : '#E2DFEC',
                transform: idx < dots ? 'scale(1)' : 'scale(0.8)',
              }}
            />
          ))}
        </div>

        <div
          style={{
            width: '100%',
            height: 74,
            borderRadius: 26,
            backgroundColor: unlocked ? COLORS.mint : COLORS.violet,
            borderBottom: `6px solid ${unlocked ? COLORS.mintDark : COLORS.violetDark}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: SANS_FONT,
            fontSize: 26,
            fontWeight: 800,
            color: '#FFFFFF',
          }}
        >
          {unlocked ? '¡Acceso desbloqueado! ✓' : 'Entrar a Baki'}
        </div>

        <TapFinger x={272} y={598} startFrame={46} color={COLORS.violet} />
        <ConfettiBurst startFrame={60} cx={272} cy={410} />
      </div>
    </PhoneFrame>
  );
};

/* ------------------------- Escena 4: Paso 3 Compartir / Menú Chrome ------------------------- */

const Step3InstallAction: React.FC<{ isIos: boolean }> = ({ isIos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sheetOpen = spring({ frame: frame - 36, fps, config: { damping: 16, stiffness: 135 } });
  const rowActive = frame >= 68;

  return (
    <PhoneFrame isIos={isIos}>
      {/* Mini Baki app background */}
      <div style={{ padding: '18px 28px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {!isIos ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                flex: 1,
                height: 54,
                borderRadius: 27,
                backgroundColor: COLORS.white,
                border: `2px solid ${COLORS.border}`,
                display: 'flex',
                alignItems: 'center',
                padding: '0 22px',
                fontFamily: SANS_FONT,
                fontSize: 20,
                fontWeight: 700,
                color: COLORS.ink2,
              }}
            >
              baki-s1a4.onrender.com
            </div>
            <div
              style={{
                width: 54,
                height: 54,
                borderRadius: 27,
                backgroundColor: COLORS.mintSoft,
                border: `3px solid ${COLORS.mint}`,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <div style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.mint }} />
              <div style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.mint }} />
              <div style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.mint }} />
            </div>
          </div>
        ) : null}

        <div
          style={{
            borderRadius: 34,
            backgroundColor: COLORS.violetSoft,
            padding: '28px 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <BakiSvg kind="tinto" size={136} bobPhase={2} />
          <div style={{ fontFamily: DISPLAY_FONT, fontSize: 30, fontWeight: 700, color: COLORS.ink }}>
            ¡Hola! Tu ruta está lista
          </div>
        </div>
      </div>

      {isIos ? (
        <>
          {/* Safari bottom bar with Share button */}
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 92,
              backgroundColor: COLORS.white,
              borderTop: `2px solid ${COLORS.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: 66,
                height: 66,
                borderRadius: 33,
                backgroundColor: COLORS.violetSoft,
                border: `3px solid ${COLORS.violet}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke={COLORS.violet} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v12" />
                <path d="M7 8l5-5 5 5" />
                <path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
              </svg>
            </div>
          </div>

          <TapFinger x={272} y={778} startFrame={12} color={COLORS.violet} />

          {/* iOS Share Sheet sliding up */}
          <div
            style={{
              position: 'absolute',
              left: 16,
              right: 16,
              bottom: 14,
              borderRadius: 36,
              backgroundColor: COLORS.white,
              border: `2px solid ${COLORS.border}`,
              boxShadow: '0 -12px 36px rgba(24,25,32,0.12)',
              padding: '18px 22px 26px',
              transform: `translateY(${interpolate(sheetOpen, [0, 1], [420, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px)`,
            }}
          >
            <div style={{ width: 56, height: 6, borderRadius: 3, backgroundColor: '#DAD6E5', margin: '0 auto 18px' }} />
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
              <Img src={staticFile('baki-icon.png')} style={{ width: 52, height: 52, borderRadius: 14 }} />
              <div>
                <div style={{ fontFamily: DISPLAY_FONT, fontSize: 24, fontWeight: 700, color: COLORS.ink }}>Baki</div>
                <div style={{ fontFamily: SANS_FONT, fontSize: 17, fontWeight: 600, color: COLORS.ink2 }}>baki-s1a4.onrender.com</div>
              </div>
            </div>

            <div
              style={{
                borderRadius: 22,
                padding: '18px 20px',
                backgroundColor: rowActive ? COLORS.violet : COLORS.violetSoft,
                border: `3px solid ${COLORS.violet}`,
                display: 'flex',
                alignItems: 'center',
                gap: 16,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 10,
                  border: `3px solid ${rowActive ? '#FFFFFF' : COLORS.violet}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: DISPLAY_FONT,
                  fontSize: 28,
                  color: rowActive ? '#FFFFFF' : COLORS.violet,
                  lineHeight: 1,
                }}
              >
                +
              </div>
              <div
                style={{
                  fontFamily: SANS_FONT,
                  fontSize: 23,
                  fontWeight: 800,
                  color: rowActive ? '#FFFFFF' : COLORS.violet,
                }}
              >
                Agregar a pantalla de inicio
              </div>
            </div>
          </div>

          <TapFinger x={280} y={774} startFrame={62} color={COLORS.violet} />
        </>
      ) : (
        <>
          <TapFinger x={492} y={98} startFrame={12} color={COLORS.mint} />

          {/* Android Chrome dropdown menu */}
          <div
            style={{
              position: 'absolute',
              right: 22,
              top: 132,
              width: 390,
              borderRadius: 28,
              backgroundColor: COLORS.white,
              border: `2px solid ${COLORS.border}`,
              boxShadow: '0 20px 44px rgba(24,25,32,0.16)',
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              transformOrigin: 'top right',
              transform: `scale(${interpolate(sheetOpen, [0, 1], [0.4, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })})`,
              opacity: sheetOpen,
            }}
          >
            <div style={{ padding: '12px 16px', fontFamily: SANS_FONT, fontSize: 21, fontWeight: 700, color: COLORS.ink2 }}>
              Nueva pestaña
            </div>
            <div
              style={{
                borderRadius: 18,
                padding: '18px 18px',
                backgroundColor: rowActive ? COLORS.mint : COLORS.mintSoft,
                border: `3px solid ${COLORS.mint}`,
                fontFamily: SANS_FONT,
                fontSize: 23,
                fontWeight: 800,
                color: rowActive ? '#FFFFFF' : COLORS.mint,
              }}
            >
              Instalar aplicación
            </div>
            <div style={{ padding: '12px 16px', fontFamily: SANS_FONT, fontSize: 21, fontWeight: 700, color: COLORS.ink2 }}>
              Compartir enlace
            </div>
          </div>

          <TapFinger x={340} y={248} startFrame={62} color={COLORS.mint} />
        </>
      )}
    </PhoneFrame>
  );
};

/* ------------------------- Escena 5: Paso 4 ¡Instalada en Inicio! ------------------------- */

const Step4HomeInstalled: React.FC<{ isIos: boolean }> = ({ isIos }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const iconPop = spring({ frame: frame - 10, fps, config: { damping: 10, stiffness: 150 } });
  const cardPop = spring({ frame: frame - 26, fps, config: { damping: 15, stiffness: 130 } });

  const placeholderColors = ['#DCE9FB', '#D8F5E7', '#FFE8D6', '#F4E4FB', '#FFF4D2', '#E2ECFA', '#E5F7EE'];

  return (
    <PhoneFrame isIos={isIos}>
      <div
        style={{
          height: 800,
          backgroundColor: '#F2EEFF',
          padding: '12px 34px 30px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <div style={{ textAlign: 'center', fontFamily: DISPLAY_FONT, fontSize: 56, fontWeight: 700, color: COLORS.ink }}>
            09:41
          </div>

          <div
            style={{
              marginTop: 32,
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 24,
              justifyItems: 'center',
            }}
          >
            {placeholderColors.map((bg, idx) => (
              <div key={idx} style={{ width: 92, height: 92, borderRadius: 24, backgroundColor: bg }} />
            ))}

            {/* Baki App Icon popping in! */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 24,
                  overflow: 'hidden',
                  boxShadow: '0 12px 26px rgba(109, 74, 255, 0.34)',
                  transform: `scale(${iconPop})`,
                }}
              >
                <Img src={staticFile('baki-icon.png')} style={{ width: '100%', height: '100%' }} />
              </div>
              <div style={{ fontFamily: SANS_FONT, fontSize: 19, fontWeight: 800, color: COLORS.ink, opacity: iconPop }}>
                Baki
              </div>
            </div>
          </div>
        </div>

        {/* Celebración final */}
        <ConfettiBurst startFrame={14} cx={410} cy={290} />
        <div
          style={{
            borderRadius: 34,
            backgroundColor: COLORS.white,
            padding: 26,
            boxShadow: '0 16px 34px rgba(24,25,32,0.1)',
            display: 'flex',
            alignItems: 'center',
            gap: 20,
            transform: `translateY(${interpolate(cardPop, [0, 1], [60, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })}px)`,
            opacity: cardPop,
          }}
        >
          <BakiSvg kind="ponque" size={96} happy bobPhase={1} />
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: DISPLAY_FONT, fontSize: 32, fontWeight: 700, color: COLORS.ink }}>
              ¡Baki instalada!
            </div>
            <div style={{ fontFamily: SANS_FONT, fontSize: 21, fontWeight: 800, color: COLORS.mint, marginTop: 4 }}>
              Sin tiendas · No vence nunca
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
              <span style={{ fontFamily: SANS_FONT, fontSize: 17, fontWeight: 700, color: COLORS.ink2 }}>
                Hecho por
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  backgroundColor: '#0b0b0b',
                  borderRadius: 10,
                  padding: '4px 10px 6px',
                }}
              >
                <span
                  style={{
                    fontFamily: SANS_FONT,
                    fontSize: 19,
                    fontWeight: 900,
                    letterSpacing: -1,
                    color: '#efede6',
                    lineHeight: 1,
                  }}
                >
                  186
                </span>
                <span style={{ width: '100%', height: 3, backgroundColor: '#d4ff3a', borderRadius: 2, marginTop: 3 }} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
};

/* ------------------------- Marco común de pasos 1 a 4 ------------------------- */

const StepShell: React.FC<{
  isIos: boolean;
  stepIndex: number;
  headline: string;
  children: React.ReactNode;
}> = ({ isIos, stepIndex, headline, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const accent = isIos ? COLORS.violet : COLORS.mint;
  const accentSoft = isIos ? COLORS.violetSoft : COLORS.mintSoft;
  const localProgress = Math.min(1, frame / Math.max(1, durationInFrames));

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '54px 48px 46px',
      }}
    >
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
        <div style={{ fontFamily: DISPLAY_FONT, fontSize: 50, fontWeight: 700, color: COLORS.ink, lineHeight: 1.05 }}>
          {isIos ? 'iPhone y iPad (Safari)' : 'Android (Chrome)'}
        </div>
        <div
          style={{
            backgroundColor: accentSoft,
            color: accent,
            fontFamily: DISPLAY_FONT,
            fontSize: 36,
            fontWeight: 700,
            padding: '14px 36px',
            borderRadius: 999,
          }}
        >
          {headline}
        </div>
      </div>

      {children}

      {/* Barra de progreso de 4 etapas */}
      <div style={{ width: 680, display: 'flex', gap: 12 }}>
        {[0, 1, 2, 3].map((i) => {
          const pct = i < stepIndex ? 100 : i === stepIndex ? Math.round(localProgress * 100) : 0;
          return (
            <div key={i} style={{ flex: 1, height: 14, borderRadius: 7, backgroundColor: '#E5E1EE', overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', borderRadius: 7, backgroundColor: accent }} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------- Composición principal ------------------------- */

export const BakiInstallTutorial: React.FC<InstallTutorialProps> = ({ platform }) => {
  useBakiFonts();
  const isIos = platform === 'ios';

  return (
    <AbsoluteFill
      style={{
        background: isIos
          ? 'radial-gradient(circle at 50% 18%, #F4F0FF 0%, #FAF8F5 68%)'
          : 'radial-gradient(circle at 50% 18%, #EBFBF3 0%, #FAF8F5 68%)',
      }}
    >
      <Audio src={staticFile(isIos ? 'audio/ios-audio.mp3' : 'audio/android-audio.mp3')} />
      <Series>
        <Series.Sequence durationInFrames={90}>
          <HookScene isIos={isIos} />
        </Series.Sequence>
        <Series.Sequence durationInFrames={90}>
          <StepShell isIos={isIos} stepIndex={0} headline={isIos ? '1. Abre Safari y entra a Baki' : '1. Abre Chrome y entra a Baki'}>
            <Step1OpenBrowser isIos={isIos} />
          </StepShell>
        </Series.Sequence>
        <Series.Sequence durationInFrames={90}>
          <StepShell isIos={isIos} stepIndex={1} headline="2. Escribe el código escolar">
            <Step2SchoolCode isIos={isIos} />
          </StepShell>
        </Series.Sequence>
        <Series.Sequence durationInFrames={114}>
          <StepShell
            isIos={isIos}
            stepIndex={2}
            headline={isIos ? '3. Toca Compartir y Agregar' : '3. Menú superior e Instalar'}
          >
            <Step3InstallAction isIos={isIos} />
          </StepShell>
        </Series.Sequence>
        <Series.Sequence durationInFrames={96}>
          <StepShell isIos={isIos} stepIndex={3} headline="4. ¡Listo en tu pantalla de inicio!">
            <Step4HomeInstalled isIos={isIos} />
          </StepShell>
        </Series.Sequence>
      </Series>
    </AbsoluteFill>
  );
};
