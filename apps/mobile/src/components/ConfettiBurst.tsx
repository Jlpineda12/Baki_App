import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';

const NATIVE = Platform.OS !== 'web';
const COLORS = ['#6D4AFF', '#22B07D', '#FF7A3D', '#FFCA3A', '#EE428A', '#1B6EF3'];

/**
 * Explosión ligera de confeti geométrico 100% flat (colores Baki) para rachas, quizzes aprobados y evolución.
 */
export function ConfettiBurst({ trigger, count = 18 }: { trigger: number; count?: number }) {
  const anim = useRef(new Animated.Value(0)).current;

  const pieces = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.22;
        const dist = 62 + ((i * 37) % 88);
        return {
          id: i,
          dx: Math.cos(angle) * dist,
          dy: Math.sin(angle) * dist - 34,
          rot: ((i % 2 === 0 ? 1 : -1) * (140 + (i * 29) % 180)),
          w: i % 3 === 0 ? 9 : 11,
          h: i % 3 === 0 ? 9 : 6,
          radius: i % 3 === 0 ? 5 : 3,
          color: COLORS[i % COLORS.length]!,
        };
      }),
    [count],
  );

  useEffect(() => {
    if (trigger <= 0) return;
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 820,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start();
  }, [trigger, anim]);

  if (trigger <= 0) return null;

  return (
    <View pointerEvents="none" style={styles.overlay}>
      {pieces.map((p) => (
        <Animated.View
          key={p.id}
          style={[
            styles.piece,
            {
              width: p.w,
              height: p.h,
              borderRadius: p.radius,
              backgroundColor: p.color,
              opacity: anim.interpolate({ inputRange: [0, 0.15, 0.72, 1], outputRange: [0, 1, 1, 0] }),
              transform: [
                { translateX: anim.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
                { translateY: anim.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, p.dy, p.dy + 42] }) },
                { rotate: anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.rot}deg`] }) },
                { scale: anim.interpolate({ inputRange: [0, 0.25, 1], outputRange: [0.4, 1.15, 0.65] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    zIndex: 50,
  },
  piece: {
    position: 'absolute',
  },
});
