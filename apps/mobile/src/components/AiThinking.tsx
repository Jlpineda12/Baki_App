import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import type { BakiShapeId } from '@lingopulse/shared';
import { Text, tr } from '../i18n';
import { useOptionalGame } from '../context/GameContext';
import { FONTS, PASTEL, THEME } from '../theme/colors';
import { BakiMiniShape } from './BakiBuddy';

const NATIVE = Platform.OS !== 'web';

const DEFAULT_STEPS = [
  'Leyendo tu respuesta…',
  'Revisando fluidez y gramática…',
  'Preparando consejos claros…',
  'Casi listo…',
];

function MiniWalker({
  shapeId,
  color,
  accessory,
  eyeStyle,
  eyeColor,
  delay,
}: {
  shapeId: BakiShapeId;
  color?: string;
  accessory?: string;
  eyeStyle?: string;
  eyeColor?: string;
  delay: number;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 280, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(v, { toValue: 0, duration: 280, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }),
        Animated.delay(240),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);

  return (
    <Animated.View
      style={{
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -7] }) },
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-6deg', '6deg'] }) },
        ],
      }}
    >
      <BakiMiniShape
        shapeId={shapeId}
        color={color}
        accessory={accessory as any}
        eyeStyle={eyeStyle as any}
        eyeColor={eyeColor}
        size={28}
      />
    </Animated.View>
  );
}

/**
 * Carga personalizada sin barra: 3 personajes Baki dando pasitos alegres mientras piensan tu respuesta.
 */
export function AiThinking({ steps = DEFAULT_STEPS, label = 'Baki está pensando' }: { steps?: string[]; label?: string }) {
  const game = useOptionalGame();
  const [elapsed, setElapsed] = useState(0);
  const fade = useRef(new Animated.Value(1)).current;
  const stepIdx = Math.min(steps.length - 1, Math.floor(elapsed / 3));

  useEffect(() => {
    const t0 = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - t0) / 1000)), 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 280, useNativeDriver: NATIVE }).start();
  }, [stepIdx, fade]);

  const myShape = game?.pet.bakiShape ?? 'chocoramo';
  const trio: Array<{
    id: BakiShapeId;
    color?: string;
    accessory?: string;
    eyeStyle?: string;
    eyeColor?: string;
  }> = [
    {
      id: myShape,
      color: game?.pet.bodyColor,
      accessory: game?.pet.accessory,
      eyeStyle: game?.pet.eyeStyle,
      eyeColor: game?.pet.eyeColor,
    },
    { id: myShape === 'arepa' ? 'dona' : 'arepa' },
    { id: myShape === 'tinto' ? 'croissant' : 'tinto' },
  ];

  return (
    <View style={styles.wrap}>
      <View style={styles.walkersRow}>
        {trio.map((c, idx) => (
          <MiniWalker
            key={`${c.id}-${idx}`}
            shapeId={c.id}
            color={c.color}
            accessory={c.accessory}
            eyeStyle={c.eyeStyle}
            eyeColor={c.eyeColor}
            delay={idx * 160}
          />
        ))}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.label}>{label}</Text>
        <Animated.Text style={[styles.step, { opacity: fade }]}>{tr(steps[stepIdx] ?? '')}</Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: PASTEL.violet,
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 15,
  },
  walkersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  label: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: '#6D4AFF' },
  step: { fontFamily: FONTS.semi, fontSize: 14, fontWeight: '600', color: THEME.ink },
});
