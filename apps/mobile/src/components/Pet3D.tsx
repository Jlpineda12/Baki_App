import React, { useEffect, useMemo, useRef } from 'react';
import { PanResponder, Platform, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import * as THREE from 'three';
import type { PetConfig, PetMood, PetStage } from '../game/pet';
import type { PetSceneAction, SceneNpc, UnitSceneTheme } from '../game/unitScenes';
import { createPetScene, type PetSceneHandle } from '../pet3d/petScene';
import type { HouseSceneOptions } from '../pet3d/petHouse';
import { haptic } from './motion';
import { ErrorBoundary } from './ErrorBoundary';

// En React Native / expo-gl con Three.js r163+, Three.js rechaza contextos que sean instanceof WebGLRenderingContext.
// Este bypass permite que Three.js use el contexto acelerado de expo-gl como WebGL 2 sin lanzar error.
if (typeof WebGLRenderingContext !== 'undefined') {
  try {
    Object.defineProperty(WebGLRenderingContext, Symbol.hasInstance, {
      value: () => false,
      configurable: true,
    });
  } catch {
    // ignore
  }
}

/**
 * Mascota 3D en web (canvas WebGL) y en iOS/Android (expo-gl, funciona en Expo Go).
 * Arrastra para girarla 360°, tócala para que salte de alegría.
 */
interface Pet3DProps {
  config: PetConfig;
  mood: PetMood;
  size?: number;
  speaking?: boolean;
  /** 0–1: brillo del orbe de voz. */
  energy?: number;
  /** Cambia este número para disparar una reacción de alegría. */
  reactKey?: number;
  onTap?: () => void;
  /** Color de fondo en nativo (expo-gl no siempre admite transparencia). */
  backgroundColor?: string;
  /** Casa de la mascota (nivel y muebles colocados). */
  house?: HouseSceneOptions;
  /** Alto/ancho del lienzo (por defecto 0.95). */
  aspectRatio?: number;
  /** Etapa de crecimiento (huevo → adulto). Por defecto adulto. */
  stage?: PetStage;
  /** 0–1: progreso hacia la siguiente etapa. */
  growth?: number;
  /** 'face' = primer plano de la cara (editor de rasgos). */
  focus?: 'face' | 'body';
  /** Isla temática (decorado + invitado + acción). */
  scenario?: { theme: UnitSceneTheme; action: PetSceneAction; npc: SceneNpc };
  /** Reproduce la eclosión (el huevo estalla y sale la mascota bebé). */
  hatching?: boolean;
}

// Three.js llama a estas funciones de expo-gl que no implementa; silenciamos el ruido.
if (Platform.OS !== 'web') {
  const warn = console.warn;
  console.warn = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].includes('EXGL')) return;
    warn(...args);
  };
  const log = console.log;
  console.log = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].includes('EXGL')) return;
    log(...args);
  };
}

function Pet3DInner({
  config,
  mood,
  size = 180,
  speaking = false,
  energy = 0.7,
  reactKey = 0,
  onTap,
  backgroundColor = '#FFFFFF',
  house,
  aspectRatio = 0.95,
  stage = 'adult',
  growth = 0,
  focus = 'body',
  scenario,
  hatching = false,
}: Pet3DProps) {
  const height = Math.round(size * aspectRatio);
  const handleRef = useRef<PetSceneHandle | null>(null);
  const live = useRef({ mood, speaking, energy });
  live.current = { mood, speaking, energy };
  const onTapRef = useRef(onTap);
  onTapRef.current = onTap;
  // El huevo solo se reconstruye cuando cambia una grieta (cuartos de progreso), no con cada punto de XP.
  const growthStep = Math.floor(growth * 8);
  const configKey =
    JSON.stringify(config) + (house ? JSON.stringify(house) : '') + `|${stage}|${growthStep}|${focus}|${hatching}|${scenario ? `${scenario.theme}:${scenario.action}:${scenario.npc}` : ''}`;
  const mountRef = useRef<View | null>(null);

  useEffect(() => {
    handleRef.current?.setMood(mood);
  }, [mood]);
  useEffect(() => {
    handleRef.current?.setSpeaking(speaking);
  }, [speaking]);
  useEffect(() => {
    handleRef.current?.setEnergy(energy);
  }, [energy]);
  useEffect(() => {
    if (reactKey > 0) handleRef.current?.joy();
  }, [reactKey]);

  const attach = (h: PetSceneHandle) => {
    h.setMood(live.current.mood);
    h.setSpeaking(live.current.speaking);
    h.setEnergy(live.current.energy);
    handleRef.current = h;
  };

  /**
   * Gestos sobre la mascota (web y nativo): tocar (cabeza = caricia, barriga = cosquillas,
   * lado = giro), doble toque = voltereta, mantener = abrazo, frotar = mimos, agitar = mareo.
   */
  const gestures = useMemo(() => {
    const g = { x: 0, y: 0, t: 0, moved: 0, lastTap: 0, flips: 0, lastSign: 0, flipWindow: 0, shake: 0, lastMoveT: 0, longFired: false, timer: null as ReturnType<typeof setTimeout> | null };
    const norm = (x: number, y: number, w: number, hgt: number) => ({ nx: (x - w / 2) / (w / 2), ny: -(y - hgt * 0.5) / (hgt / 2) });
    return {
      down(x: number, y: number) {
        const now = Date.now();
        Object.assign(g, { x, y, t: now, moved: 0, flips: 0, lastSign: 0, flipWindow: now, shake: 0, lastMoveT: now, longFired: false });
        if (g.timer) clearTimeout(g.timer);
        g.timer = setTimeout(() => {
          if (g.moved < 10) {
            g.longFired = true;
            handleRef.current?.hug();
            haptic('success');
          }
        }, 550);
      },
      move(dx: number, dy: number) {
        const now = Date.now();
        g.moved += Math.abs(dx) + Math.abs(dy);
        // Frotar: varios cambios de dirección seguidos
        const sign = Math.abs(dx) > 1.5 ? Math.sign(dx) : 0;
        if (sign && g.lastSign && sign !== g.lastSign) g.flips += 1;
        if (sign) g.lastSign = sign;
        if (now - g.flipWindow > 1400) {
          g.flipWindow = now;
          g.flips = 0;
        }
        if (g.flips >= 4) {
          g.flips = 0;
          handleRef.current?.rub();
          haptic('light');
        }
        // Agitar: velocidad alta sostenida
        const speed = (Math.abs(dx) + Math.abs(dy)) / Math.max(1, now - g.lastMoveT);
        g.lastMoveT = now;
        g.shake = speed > 2.2 ? g.shake + 1 : Math.max(0, g.shake - 0.5);
        if (g.shake > 10) {
          g.shake = -30;
          handleRef.current?.dizzy();
          haptic('medium');
        }
      },
      up(x: number, y: number, w: number, hgt: number) {
        if (g.timer) clearTimeout(g.timer);
        g.timer = null;
        if (g.longFired || g.moved >= 8) return false;
        const now = Date.now();
        const h = handleRef.current;
        if (now - g.lastTap < 320) {
          h?.flip();
          g.lastTap = 0;
        } else {
          const { nx, ny } = norm(x, y, w, hgt);
          h?.poke(nx, ny);
          g.lastTap = now;
        }
        return true;
      },
    };
  }, []);

  /** Las pupilas siguen el dedo: coordenadas relativas a la cabeza (≈ 35 % de la altura). */
  const lookAtTouch = (x: number, y: number) =>
    handleRef.current?.lookAt((x - size / 2) / (size / 2), -(y - height * 0.35) / (height / 2));

  // Gestos (nativo): arrastrar gira, tocar alegra
  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 4,
        onPanResponderTerminationRequest: () => true,
        onPanResponderGrant: (e) => {
          lookAtTouch(e.nativeEvent.locationX, e.nativeEvent.locationY);
          gestures.down(e.nativeEvent.locationX, e.nativeEvent.locationY);
        },
        onPanResponderMove: (e, g) => {
          const h = handleRef.current as (PetSceneHandle & { _last?: { x: number; y: number } }) | null;
          if (!h) return;
          lookAtTouch(e.nativeEvent.locationX, e.nativeEvent.locationY);
          const last = h._last ?? { x: 0, y: 0 };
          gestures.move(g.dx - last.x, g.dy - last.y);
          h.drag(g.dx - last.x, g.dy - last.y);
          h._last = { x: g.dx, y: g.dy };
        },
        onPanResponderRelease: (e) => {
          const h = handleRef.current as (PetSceneHandle & { _last?: { x: number; y: number } }) | null;
          if (h) {
            h._last = undefined;
            h.release();
          }
          if (gestures.up(e.nativeEvent.locationX, e.nativeEvent.locationY, size, height)) {
            haptic('medium');
            onTapRef.current?.();
          }
        },
        onPanResponderTerminate: () => handleRef.current?.release(),
      }),
    []
  );

  // ---------------------------- Web: canvas ----------------------------
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const container = mountRef.current as unknown as HTMLElement | null;
    if (!container || typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    Object.assign(canvas.style, {
      width: `${size}px`,
      height: `${height}px`,
      display: 'block',
      cursor: 'grab',
      touchAction: 'pan-y',
    });
    container.innerHTML = '';
    container.appendChild(canvas);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    } catch {
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2.5));
    renderer.setSize(size, height, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    let h: PetSceneHandle;
    try {
      h = createPetScene(config, size / height, { house, stage, growth: growthStep / 8, focus, scenario, hatching });
    } catch (err) {
      renderer.dispose();
      console.warn(`[LingoPulse] No se pudo crear la mascota 3D: ${err instanceof Error ? err.message : err}`);
      return;
    }
    attach(h);

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const local = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const down = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      const p = local(e);
      gestures.down(p.x, p.y);
      canvas.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      // Las pupilas siguen al cursor cuando pasa cerca de la mascota
      const rect = canvas.getBoundingClientRect();
      const lx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
      const ly = -(e.clientY - (rect.top + rect.height * 0.35)) / (rect.height / 2);
      if (Math.abs(lx) < 2.2 && Math.abs(ly) < 2.2) h.lookAt(lx, ly);
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      gestures.move(dx, dy);
      h.drag(dx, dy);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = 'grab';
      h.release();
      const p = local(e);
      if (gestures.up(p.x, p.y, size, height)) onTapRef.current?.();
    };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);

    let raf = 0;
    let last = performance.now();
    const t0 = last;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      try {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        h.update(dt, (now - t0) / 1000);
        renderer.render(h.scene, h.camera);
      } catch (err) {
        // Un fallo de la escena congela la mascota, pero no la app.
        cancelAnimationFrame(raf);
        console.warn(`[LingoPulse] Mascota 3D detenida: ${err instanceof Error ? err.message : err}`);
      }
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      h.dispose();
      renderer.dispose();
      if (handleRef.current === h) handleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configKey, size, height]);

  // ------------------------ Nativo: expo-gl ------------------------
  const nativeCleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => nativeCleanup.current?.(), []);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    try {
      startNativeScene(gl);
    } catch (err) {
      // GL no disponible o escena inválida: sin mascota 3D, pero la app sigue.
      console.warn(`[LingoPulse] Mascota 3D no disponible: ${err instanceof Error ? err.message : err}`);
    }
  };

  const startNativeScene = (gl: ExpoWebGLRenderingContext) => {
    nativeCleanup.current?.();
    const w = gl.drawingBufferWidth;
    const hgt = gl.drawingBufferHeight;

    if (typeof WebGLRenderingContext !== 'undefined') {
      try {
        Object.defineProperty(WebGLRenderingContext, Symbol.hasInstance, {
          value: () => false,
          configurable: true,
        });
      } catch {
        // ignore
      }
    }
    if (typeof (global as any).WebGL2RenderingContext === 'undefined') {
      (global as any).WebGL2RenderingContext = (gl as any).constructor;
    }
    if (!(gl as any).getContextAttributes) {
      (gl as any).getContextAttributes = () => ({
        alpha: true,
        antialias: true,
        depth: true,
        stencil: true,
      });
    }

    const fakeCanvas = {
      width: w,
      height: hgt,
      style: {},
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      clientWidth: w,
      clientHeight: hgt,
      getContext: () => gl,
    };
    const renderer = new THREE.WebGLRenderer({
      canvas: fakeCanvas as unknown as HTMLCanvasElement,
      context: gl as unknown as WebGLRenderingContext,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(w, hgt, false);
    // 'transparent' no es un color de THREE: en ese caso se limpia con alfa 0 para ver el fondo de la pantalla.
    if (isTransparent(backgroundColor)) renderer.setClearColor(0x000000, 0);
    else renderer.setClearColor(new THREE.Color(backgroundColor), 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const h = createPetScene(config, w / hgt, { house, stage, growth: growthStep / 8, focus, scenario, hatching });
    attach(h);

    let raf = 0;
    let last = Date.now();
    const t0 = last;
    let alive = true;
    const loop = () => {
      if (!alive) return;
      raf = requestAnimationFrame(loop);
      try {
        const now = Date.now();
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        h.update(dt, (now - t0) / 1000);
        renderer.render(h.scene, h.camera);
        gl.endFrameEXP();
      } catch (err) {
        // En el teléfono una excepción aquí cerraría la app: se detiene solo la animación.
        alive = false;
        cancelAnimationFrame(raf);
        console.warn(`[LingoPulse] Mascota 3D detenida: ${err instanceof Error ? err.message : err}`);
      }
    };
    loop();

    nativeCleanup.current = () => {
      alive = false;
      cancelAnimationFrame(raf);
      h.dispose();
      if (handleRef.current === h) handleRef.current = null;
    };
  };

  if (Platform.OS === 'web') {
    return <View ref={mountRef} style={{ width: size, height }} />;
  }

  return (
    <View style={{ width: size, height }} {...pan.panHandlers}>
      <GLView
        key={`${configKey}-${backgroundColor}`}
        style={{ width: size, height, backgroundColor: 'transparent' }}
        onContextCreate={onContextCreate}
        msaaSamples={4}
      />
    </View>
  );
}

function isTransparent(color: string | undefined): boolean {
  return !color || color === 'transparent' || /^rgba\(.*,\s*0\s*\)$/.test(color);
}

/** Mascota 3D protegida: si la escena falla al dibujarse, queda un hueco del mismo tamaño. */
export function Pet3D(props: Pet3DProps) {
  const size = props.size ?? 180;
  const height = Math.round(size * (props.aspectRatio ?? 0.95));
  return (
    <ErrorBoundary name="mascota 3D" fallback={<View style={{ width: size, height }} />}>
      <Pet3DInner {...props} />
    </ErrorBoundary>
  );
}
