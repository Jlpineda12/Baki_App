import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import type { BakiShapeId } from '@lingopulse/shared';
import { Text } from '../i18n';
import type { PetSpecies } from '../game/pet';
import { FONTS } from '../theme/colors';
import { BakiMiniShape } from './BakiBuddy';
import { BakiWordmarkSvg } from './BrandMark';

/**
 * Pantalla de carga con 4 escenas rotativas personalizadas (SIN barra de carga):
 * 1. `parade`: 5 personajes Baki caminando y saltando de lado a lado.
 * 2. `wave`: Ola sincronizada de saltos elásticos bajo el logo "baki".
 * 3. `peekaboo`: Personajes asomándose curiosos detrás de la tarjeta de marca "baki".
 * 4. `dance`: Pareja alegre bailando y girando con chispas alrededor de "baki".
 */

const NATIVE = Platform.OS !== 'web';
const MIN_MS = 1850;
let sceneCursor = Math.floor(Math.random() * 4);

type SplashVariant = 'parade' | 'wave' | 'peekaboo' | 'dance';
const VARIANTS: readonly SplashVariant[] = ['parade', 'wave', 'peekaboo', 'dance'];

const SCENE_META: Record<SplashVariant, { bg: string; tagline: string }> = {
  parade: { bg: '#6D4AFF', tagline: 'Preparando tus 5 minutos de inglés…' },
  wave: { bg: '#22B07D', tagline: 'Calentando tu pronunciación…' },
  peekaboo: { bg: '#181920', tagline: 'Tu compañero ya te está esperando…' },
  dance: { bg: '#5B3DF5', tagline: 'Listos para hablar en inglés…' },
};

const PARADE_CAST: Array<{ id: BakiShapeId; color: string; size: number; delay: number }> = [
  { id: 'chocoramo', color: '#ECE8DF', size: 54, delay: 0 },
  { id: 'arepa', color: '#FF7A3D', size: 50, delay: 130 },
  { id: 'dona', color: '#FFCA3A', size: 50, delay: 260 },
  { id: 'empanada', color: '#52D19A', size: 50, delay: 390 },
  { id: 'tinto', color: '#181920', size: 52, delay: 520 },
];

function WalkingBaki({ shapeId, color, size, delay }: { shapeId: BakiShapeId; color: string; size: number; delay: number }) {
  const step = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(step, { toValue: 1, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(step, { toValue: 0, duration: 240, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(step, { toValue: -1, duration: 240, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(step, { toValue: 0, duration: 240, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [step, delay]);

  return (
    <Animated.View
      style={{
        transform: [
          { translateY: step.interpolate({ inputRange: [-1, 0, 1], outputRange: [-11, 0, -11] }) },
          { rotate: step.interpolate({ inputRange: [-1, 0, 1], outputRange: ['-9deg', '0deg', '9deg'] }) },
          { scaleY: step.interpolate({ inputRange: [-1, 0, 1], outputRange: [1.06, 0.94, 1.06] }) },
          { scaleX: step.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.95, 1.05, 0.95] }) },
        ],
      }}
    >
      <BakiMiniShape shapeId={shapeId} color={color} size={size} />
    </Animated.View>
  );
}

/** Escena 1: Desfile caminando de lado a lado */
function ParadeScene() {
  const march = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const parade = Animated.loop(
      Animated.sequence([
        Animated.timing(march, { toValue: 1, duration: 3100, easing: Easing.linear, useNativeDriver: NATIVE }),
        Animated.timing(march, { toValue: 0, duration: 0, useNativeDriver: NATIVE }),
      ]),
    );
    parade.start();
    return () => parade.stop();
  }, [march]);

  return (
    <View style={styles.paradeWindow}>
      <Animated.View
        style={[
          styles.paradeTrack,
          { transform: [{ translateX: march.interpolate({ inputRange: [0, 1], outputRange: [-300, 300] }) }] },
        ]}
      >
        {PARADE_CAST.map((c) => (
          <WalkingBaki key={c.id} shapeId={c.id} color={c.color} size={c.size} delay={c.delay} />
        ))}
      </Animated.View>
      <View style={styles.groundLine} />
    </View>
  );
}

/** Escena 2: Ola sincronizada de saltos elásticos */
function WaveJumpScene() {
  const cast: Array<{ id: BakiShapeId; color: string }> = [
    { id: 'chocoramo', color: '#ECE8DF' },
    { id: 'cupcake', color: '#EE428A' },
    { id: 'croissant', color: '#FFCA3A' },
    { id: 'galleta', color: '#181920' },
  ];
  const jumps = useRef(cast.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = jumps.map((v, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(idx * 170),
          Animated.timing(v, { toValue: 1, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
          Animated.timing(v, { toValue: 0, duration: 340, easing: Easing.bounce, useNativeDriver: NATIVE }),
          Animated.delay((cast.length - 1 - idx) * 170 + 220),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.waveRow}>
      {cast.map((c, idx) => {
        const v = jumps[idx]!;
        return (
          <Animated.View
            key={c.id}
            style={{
              transform: [
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) },
                { scaleY: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.94, 1.1, 1.02] }) },
                { scaleX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1.06, 0.92, 0.98] }) },
              ],
            }}
          >
            <BakiMiniShape shapeId={c.id} color={c.color} size={56} />
          </Animated.View>
        );
      })}
    </View>
  );
}

/** Escena 3: Asomándose curiosos sobre la insignia "baki" */
function PeekabooScene() {
  const trio: Array<{ id: BakiShapeId; color: string; tilt: string }> = [
    { id: 'arepa', color: '#FF7A3D', tilt: '-10deg' },
    { id: 'chocoramo', color: '#6D4AFF', tilt: '0deg' },
    { id: 'tinto', color: '#FFCA3A', tilt: '10deg' },
  ];
  const peeks = useRef(trio.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const loops = peeks.map((v, idx) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(idx * 260),
          Animated.spring(v, { toValue: 1, friction: 5, tension: 110, useNativeDriver: NATIVE }),
          Animated.delay(420),
          Animated.timing(v, { toValue: 0, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }),
          Animated.delay((2 - idx) * 260 + 180),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={styles.peekStage}>
      <View style={styles.peekHeads}>
        {trio.map((c, idx) => {
          const v = peeks[idx]!;
          return (
            <Animated.View
              key={c.id}
              style={{
                transform: [
                  { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [34, 0] }) },
                  { rotate: c.tilt },
                ],
              }}
            >
              <BakiMiniShape shapeId={c.id} color={c.color} size={58} />
            </Animated.View>
          );
        })}
      </View>
      <View style={styles.peekBanner}>
        <BakiWordmarkSvg height={42} />
      </View>
    </View>
  );
}

/** Escena 4: Baile alegre con giros y rebotes junto a la marca */
function DanceScene() {
  const sway = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sway, { toValue: 1, duration: 480, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(sway, { toValue: -1, duration: 480, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [sway]);

  return (
    <View style={styles.danceRow}>
      <Animated.View
        style={{
          transform: [
            { translateY: sway.interpolate({ inputRange: [-1, 0, 1], outputRange: [-8, 4, -8] }) },
            { rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['-14deg', '14deg'] }) },
          ],
        }}
      >
        <BakiMiniShape shapeId="dona" color="#FFCA3A" size={56} />
      </Animated.View>
      <Animated.View
        style={{
          transform: [
            { translateY: sway.interpolate({ inputRange: [-1, 0, 1], outputRange: [6, -12, 6] }) },
            { scale: sway.interpolate({ inputRange: [-1, 0, 1], outputRange: [0.96, 1.08, 0.96] }) },
          ],
        }}
      >
        <BakiMiniShape shapeId="chocoramo" color="#ECE8DF" size={76} />
      </Animated.View>
      <Animated.View
        style={{
          transform: [
            { translateY: sway.interpolate({ inputRange: [-1, 0, 1], outputRange: [-8, 4, -8] }) },
            { rotate: sway.interpolate({ inputRange: [-1, 1], outputRange: ['14deg', '-14deg'] }) },
          ],
        }}
      >
        <BakiMiniShape shapeId="empanada" color="#FF7A3D" size={56} />
      </Animated.View>
    </View>
  );
}

export function SplashScreen({
  onFinish,
  ready = true,
  petSpecies: _petSpecies = 'puff',
}: {
  onFinish: () => void;
  ready?: boolean;
  petSpecies?: PetSpecies;
}) {
  const variant = useMemo<SplashVariant>(() => {
    const picked = VARIANTS[sceneCursor % VARIANTS.length]!;
    sceneCursor += 1;
    return picked;
  }, []);
  const meta = SCENE_META[variant];

  const enter = useRef(new Animated.Value(0)).current;
  const exit = useRef(new Animated.Value(1)).current;
  const [minDone, setMinDone] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    Animated.spring(enter, {
      toValue: 1,
      friction: 7,
      tension: 62,
      useNativeDriver: NATIVE,
    }).start();

    const t = setTimeout(() => setMinDone(true), MIN_MS);
    return () => clearTimeout(t);
  }, [enter]);

  useEffect(() => {
    if (!minDone || !ready || finishedRef.current) return;
    finishedRef.current = true;
    const t = setTimeout(() => {
      Animated.timing(exit, {
        toValue: 0,
        duration: 320,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: NATIVE,
      }).start(() => onFinish());
    }, 200);
    return () => clearTimeout(t);
  }, [minDone, ready, exit, onFinish]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.root, { backgroundColor: meta.bg, opacity: exit }]}>
      <Animated.View
        style={[
          styles.center,
          {
            opacity: enter,
            transform: [{ scale: enter.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
          },
        ]}
      >
        {variant === 'peekaboo' ? (
          <>
            <PeekabooScene />
            <Text style={styles.tagline}>{meta.tagline}</Text>
          </>
        ) : (
          <>
            <View style={styles.brandBlock}>
              <BakiWordmarkSvg height={52} inverted />
              <Text style={styles.tagline}>{meta.tagline}</Text>
            </View>
            {variant === 'parade' ? <ParadeScene /> : null}
            {variant === 'wave' ? <WaveJumpScene /> : null}
            {variant === 'dance' ? <DanceScene /> : null}
          </>
        )}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 100,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  center: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    gap: 28,
  },
  brandBlock: {
    alignItems: 'center',
    gap: 10,
  },
  tagline: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.88)',
    textAlign: 'center',
  },
  paradeWindow: {
    width: '100%',
    height: 92,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: 10,
  },
  paradeTrack: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
  },
  groundLine: {
    width: '74%',
    height: 3,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginTop: 6,
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 14,
    height: 96,
    paddingBottom: 6,
  },
  peekStage: {
    alignItems: 'center',
  },
  peekHeads: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    marginBottom: -14,
    zIndex: 1,
  },
  peekBanner: {
    backgroundColor: '#FAF9F6',
    paddingHorizontal: 32,
    paddingVertical: 18,
    borderRadius: 28,
    zIndex: 2,
  },
  danceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    height: 96,
  },
});
