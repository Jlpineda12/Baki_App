import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import type { PetConfig, PetStage } from '../game/pet';
import { PASTEL } from '../theme/colors';
import { BakiBuddy, type BakiState } from './BakiBuddy';

export type BakiReactionKind = 'perfect' | 'passed' | 'combo' | 'mistake' | 'retry';
export type RiveCareKind = 'feed' | 'clean' | 'pet' | 'sleep';

const RIVE_SRC: Record<BakiReactionKind, string> = {
  perfect: '/rive/baki-perfect.riv',
  passed: '/rive/baki-passed.riv',
  combo: '/rive/baki-combo.riv',
  mistake: '/rive/baki-mistake.riv',
  retry: '/rive/baki-mistake.riv',
};

const RIVE_CARE_SRC: Record<RiveCareKind, string> = {
  feed: '/rive/baki-feed.riv',
  clean: '/rive/baki-clean.riv',
  pet: '/rive/baki-pet.riv',
  sleep: '/rive/baki-sleep.riv',
};

const FALLBACK_HALO: Record<BakiReactionKind, { bg: string; ring: string }> = {
  perfect: { bg: '#FFF7DF', ring: '#F2B830' },
  passed: { bg: PASTEL.mint, ring: '#18A86B' },
  combo: { bg: PASTEL.peach, ring: '#FF7A3D' },
  mistake: { bg: PASTEL.blush, ring: '#E85370' },
  retry: { bg: PASTEL.violet, ring: '#6D4AFF' },
};

let wasmConfigured = false;

/**
 * Lienzo Rive 60fps para Web/PWA (`@rive-app/canvas` con WASM autohospedado en `/rive/rive.wasm`).
 * En plataformas nativas o si el navegador no soporta WebAssembly, deja ver el halo suave de respaldo sin errores.
 */
function RiveWebBackdrop({ kind, size }: { kind: BakiReactionKind; size: number }) {
  const hostRef = useRef<View | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    let alive = true;
    let riveInstance: { cleanup?: () => void } | null = null;
    let canvasEl: HTMLCanvasElement | null = null;

    const mount = async () => {
      try {
        const host = hostRef.current as unknown as HTMLElement | null;
        if (!host || typeof host.appendChild !== 'function') return;

        const mod = await import('@rive-app/canvas');
        if (!alive) return;

        if (!wasmConfigured && mod.RuntimeLoader?.setWasmUrl) {
          mod.RuntimeLoader.setWasmUrl('/rive/rive.wasm');
          wasmConfigured = true;
        }

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvasEl = document.createElement('canvas');
        canvasEl.width = Math.round(size * dpr);
        canvasEl.height = Math.round(size * dpr);
        canvasEl.style.width = `${size}px`;
        canvasEl.style.height = `${size}px`;
        canvasEl.style.display = 'block';
        canvasEl.style.pointerEvents = 'none';
        host.innerHTML = '';
        host.appendChild(canvasEl);

        riveInstance = new mod.Rive({
          src: RIVE_SRC[kind],
          canvas: canvasEl,
          stateMachines: 'SM',
          autoplay: true,
          onLoad: () => {
            if (alive) setLoaded(true);
          },
          onLoadError: () => {
            if (alive) setLoaded(false);
          },
        });
      } catch {
        if (alive) setLoaded(false);
      }
    };

    setLoaded(false);
    void mount();

    return () => {
      alive = false;
      try {
        riveInstance?.cleanup?.();
      } catch {
        // Ignora errores al desmontar canvas
      }
      if (canvasEl && canvasEl.parentNode) {
        canvasEl.parentNode.removeChild(canvasEl);
      }
    };
  }, [kind, size]);

  const fallback = FALLBACK_HALO[kind];

  return (
    <View style={[styles.backdropWrap, { width: size, height: size }]} pointerEvents="none">
      {!loaded ? (
        <View
          style={[
            styles.fallbackHalo,
            {
              width: size * 0.78,
              height: size * 0.78,
              borderRadius: (size * 0.78) / 2,
              backgroundColor: fallback.bg,
              borderColor: `${fallback.ring}55`,
            },
          ]}
        />
      ) : null}
      {Platform.OS === 'web' ? (
        <View ref={hostRef} style={[StyleSheet.absoluteFill, styles.canvasHost]} />
      ) : null}
    </View>
  );
}

/**
 * Escenario animado estilo Duolingo que combina:
 * 1) Animación vectorial Rive (.riv a 60fps con State Machine) según el resultado (`perfect`, `passed`, `combo`, `mistake`, `retry`).
 * 2) El Baki personalizado de CADA usuario (su forma, color, ojos, etapa y accesorios) con coreografía squash-and-stretch específica por emoción.
 */
export function BakiReactionStage({
  kind,
  pet,
  stage,
  variant = 'hero',
  replayKey = 0,
}: {
  kind: BakiReactionKind;
  pet: PetConfig;
  stage: PetStage;
  variant?: 'hero' | 'compact';
  replayKey?: number;
}) {
  const stageSize = variant === 'hero' ? 216 : 92;
  const bakiSize = variant === 'hero' ? 114 : 52;
  const native = Platform.OS !== 'web';

  const translateY = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const scaleX = useRef(new Animated.Value(1)).current;
  const scaleY = useRef(new Animated.Value(1)).current;
  const rotate = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    translateY.setValue(0);
    translateX.setValue(0);
    scaleX.setValue(1);
    scaleY.setValue(1);
    rotate.setValue(0);

    let anim: Animated.CompositeAnimation;

    if (kind === 'perfect') {
      // Doble salto squash-and-stretch + giro alegre estilo Duolingo victory
      anim = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(scaleX, { toValue: 1.14, duration: 110, useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 0.86, duration: 110, useNativeDriver: native }),
            Animated.timing(translateY, { toValue: 6, duration: 110, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.timing(scaleX, { toValue: 0.9, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 1.14, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
            Animated.timing(translateY, { toValue: variant === 'hero' ? -22 : -10, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
            Animated.timing(rotate, { toValue: 1, duration: 220, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.spring(scaleX, { toValue: 1, friction: 5, tension: 110, useNativeDriver: native }),
            Animated.spring(scaleY, { toValue: 1, friction: 5, tension: 110, useNativeDriver: native }),
            Animated.timing(translateY, { toValue: 0, duration: 210, easing: Easing.in(Easing.quad), useNativeDriver: native }),
            Animated.timing(rotate, { toValue: -1, duration: 210, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.timing(translateY, { toValue: variant === 'hero' ? -12 : -6, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: native }),
            Animated.timing(rotate, { toValue: 0, duration: 180, useNativeDriver: native }),
          ]),
          Animated.timing(translateY, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: native }),
          Animated.delay(750),
        ]),
      );
    } else if (kind === 'combo') {
      // Rebote eléctrico rápido de racha encendida
      anim = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(scaleX, { toValue: 1.1, duration: 95, useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 0.9, duration: 95, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.timing(scaleX, { toValue: 0.94, duration: 165, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 1.1, duration: 165, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
            Animated.timing(translateY, { toValue: variant === 'hero' ? -16 : -8, duration: 165, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
            Animated.timing(rotate, { toValue: 1, duration: 165, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.spring(scaleX, { toValue: 1, friction: 6, tension: 120, useNativeDriver: native }),
            Animated.spring(scaleY, { toValue: 1, friction: 6, tension: 120, useNativeDriver: native }),
            Animated.timing(translateY, { toValue: 0, duration: 165, useNativeDriver: native }),
            Animated.timing(rotate, { toValue: 0, duration: 165, useNativeDriver: native }),
          ]),
          Animated.delay(450),
        ]),
      );
    } else if (kind === 'passed') {
      // Balanceo feliz y rebote cálido al aprobar
      anim = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(translateY, { toValue: variant === 'hero' ? -11 : -5, duration: 360, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
            Animated.timing(rotate, { toValue: 0.65, duration: 360, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 1.04, duration: 360, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.timing(translateY, { toValue: 0, duration: 360, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
            Animated.timing(rotate, { toValue: -0.65, duration: 360, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 0.97, duration: 360, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.timing(rotate, { toValue: 0, duration: 260, useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 1, duration: 260, useNativeDriver: native }),
          ]),
          Animated.delay(500),
        ]),
      );
    } else if (kind === 'mistake') {
      // Pequeño sobresalto + sacudida empática suave + recuperación optimista
      const amp = variant === 'hero' ? 9 : 6;
      anim = Animated.sequence([
        Animated.parallel([
          Animated.timing(scaleX, { toValue: 1.08, duration: 90, useNativeDriver: native }),
          Animated.timing(scaleY, { toValue: 0.92, duration: 90, useNativeDriver: native }),
          Animated.timing(translateX, { toValue: -amp, duration: 90, useNativeDriver: native }),
          Animated.timing(rotate, { toValue: -0.7, duration: 90, useNativeDriver: native }),
        ]),
        Animated.parallel([
          Animated.timing(translateX, { toValue: amp, duration: 100, useNativeDriver: native }),
          Animated.timing(rotate, { toValue: 0.7, duration: 100, useNativeDriver: native }),
        ]),
        Animated.parallel([
          Animated.timing(translateX, { toValue: -amp * 0.55, duration: 90, useNativeDriver: native }),
          Animated.timing(rotate, { toValue: -0.35, duration: 90, useNativeDriver: native }),
        ]),
        Animated.parallel([
          Animated.spring(translateX, { toValue: 0, friction: 6, tension: 110, useNativeDriver: native }),
          Animated.spring(scaleX, { toValue: 1, friction: 6, tension: 110, useNativeDriver: native }),
          Animated.spring(scaleY, { toValue: 1, friction: 6, tension: 110, useNativeDriver: native }),
          Animated.spring(rotate, { toValue: 0, friction: 6, tension: 110, useNativeDriver: native }),
        ]),
      ]);
    } else {
      // 'retry': suspiro suave hacia abajo y rebote de ánimo "tú puedes"
      anim = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(translateY, { toValue: 6, duration: 480, easing: Easing.inOut(Easing.sin), useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 0.94, duration: 480, useNativeDriver: native }),
            Animated.timing(scaleX, { toValue: 1.05, duration: 480, useNativeDriver: native }),
            Animated.timing(rotate, { toValue: -0.45, duration: 480, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.timing(translateY, { toValue: -7, duration: 360, easing: Easing.out(Easing.cubic), useNativeDriver: native }),
            Animated.timing(scaleY, { toValue: 1.05, duration: 360, useNativeDriver: native }),
            Animated.timing(scaleX, { toValue: 0.97, duration: 360, useNativeDriver: native }),
            Animated.timing(rotate, { toValue: 0.35, duration: 360, useNativeDriver: native }),
          ]),
          Animated.parallel([
            Animated.spring(translateY, { toValue: 0, friction: 7, tension: 90, useNativeDriver: native }),
            Animated.spring(scaleY, { toValue: 1, friction: 7, tension: 90, useNativeDriver: native }),
            Animated.spring(scaleX, { toValue: 1, friction: 7, tension: 90, useNativeDriver: native }),
            Animated.spring(rotate, { toValue: 0, friction: 7, tension: 90, useNativeDriver: native }),
          ]),
          Animated.delay(700),
        ]),
      );
    }

    anim.start();
    return () => anim.stop();
  }, [kind, replayKey, variant, native, translateY, translateX, scaleX, scaleY, rotate]);

  const bakiMood =
    kind === 'perfect' || kind === 'passed' || kind === 'combo'
      ? 'celebrate'
      : kind === 'mistake'
        ? 'oops'
        : 'sad';

  const bakiState: BakiState =
    kind === 'perfect' || kind === 'passed' || kind === 'combo' ? 'celebrate' : 'idle';

  const rotDeg = rotate.interpolate({
    inputRange: [-1, 1],
    outputRange: ['-9deg', '9deg'],
  });

  return (
    <View style={[styles.stage, { width: stageSize, height: stageSize }]}>
      <RiveWebBackdrop kind={kind} size={stageSize} />
      <Animated.View
        style={{
          transform: [
            { translateX },
            { translateY },
            { scaleX },
            { scaleY },
            { rotate: rotDeg },
          ],
        }}
      >
        <BakiBuddy
          config={pet}
          stage={stage}
          mood={bakiMood}
          state={bakiState}
          size={bakiSize}
          showVoiceDots={false}
        />
      </Animated.View>
    </View>
  );
}

/**
 * Overlay Rive 60fps transparente para cuidados estilo Pou en el cuarto de Baki:
 * alimentar (miguitas + estrellas), limpiar (burbujas de jabón), acariciar (corazones) y dormir (luna + Zzz).
 */
export function RiveCareOverlay({
  kind,
  size = 228,
}: {
  kind: RiveCareKind | null;
  size?: number;
}) {
  const hostRef = useRef<View | null>(null);

  useEffect(() => {
    if (!kind || Platform.OS !== 'web' || typeof document === 'undefined') return;
    let alive = true;
    let riveInstance: { cleanup?: () => void } | null = null;
    let canvasEl: HTMLCanvasElement | null = null;

    const mount = async () => {
      try {
        const host = hostRef.current as unknown as HTMLElement | null;
        if (!host || typeof host.appendChild !== 'function') return;

        const mod = await import('@rive-app/canvas');
        if (!alive) return;

        if (!wasmConfigured && mod.RuntimeLoader?.setWasmUrl) {
          mod.RuntimeLoader.setWasmUrl('/rive/rive.wasm');
          wasmConfigured = true;
        }

        const dpr = Math.min(2, window.devicePixelRatio || 1);
        canvasEl = document.createElement('canvas');
        canvasEl.width = Math.round(size * dpr);
        canvasEl.height = Math.round(size * dpr);
        canvasEl.style.width = `${size}px`;
        canvasEl.style.height = `${size}px`;
        canvasEl.style.display = 'block';
        canvasEl.style.pointerEvents = 'none';
        host.innerHTML = '';
        host.appendChild(canvasEl);

        riveInstance = new mod.Rive({
          src: RIVE_CARE_SRC[kind],
          canvas: canvasEl,
          stateMachines: 'SM',
          autoplay: true,
        });
      } catch {
        // Silencioso en entornos sin WebAssembly
      }
    };

    void mount();

    return () => {
      alive = false;
      try {
        riveInstance?.cleanup?.();
      } catch {
        // ignore cleanup errors
      }
      if (canvasEl && canvasEl.parentNode) {
        canvasEl.parentNode.removeChild(canvasEl);
      }
    };
  }, [kind, size]);

  if (!kind || Platform.OS !== 'web') return null;

  return (
    <View
      pointerEvents="none"
      style={[styles.backdropWrap, { width: size, height: size }]}
    >
      <View ref={hostRef} style={[StyleSheet.absoluteFill, styles.canvasHost]} />
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  backdropWrap: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  canvasHost: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackHalo: {
    borderWidth: 3,
  },
});
