import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { useGame } from '../context/GameContext';
import { displayPetName, stageCopyForShape, type PetStage } from '../game/pet';
import { playSfx } from '../services/sfx';
import { FONTS, RADIUS } from '../theme/colors';
import { BakiBuddy, VoiceDots } from './BakiBuddy';
import { PaperTextureOverlay } from './TexturedBackdrop';
import { haptic } from './motion';

const NATIVE = Platform.OS !== 'web';
const CONFETTI = ['#FFCA3A', '#FF7AA8', '#7CEBFF', '#52D19A', '#C3B2FF', '#FF7A3D'];

/**
 * Celebración evolutiva de Baki (100% flat, sin 3D):
 * Baki vibra con ilusión, destella suavemente y aparece en su nueva etapa evolutiva con confeti geométrico.
 */
export function GrowthCelebration() {
  const { pendingGrowth, dismissGrowth, pet, petStage } = useGame();
  const [phase, setPhase] = useState<'before' | 'after'>('before');
  const shake = useRef(new Animated.Value(0)).current;
  const flash = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!pendingGrowth) return;
    setPhase('before');
    shake.setValue(0);
    flash.setValue(0);
    burst.setValue(0);
    text.setValue(0);
    haptic('medium');

    const wobble = Animated.loop(
      Animated.sequence([
        Animated.timing(shake, { toValue: 1, duration: 110, useNativeDriver: NATIVE }),
        Animated.timing(shake, { toValue: -1, duration: 110, useNativeDriver: NATIVE }),
      ]),
    );
    wobble.start();

    const t1 = setTimeout(() => {
      wobble.stop();
      shake.setValue(0);
      Animated.timing(flash, { toValue: 1, duration: 240, useNativeDriver: NATIVE }).start(() => {
        setPhase('after');
        haptic('success');
        playSfx('fanfare');
        Animated.parallel([
          Animated.timing(flash, { toValue: 0, duration: 480, useNativeDriver: NATIVE }),
          Animated.timing(burst, { toValue: 1, duration: 1050, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
          Animated.spring(text, { toValue: 1, useNativeDriver: NATIVE, speed: 9, bounciness: 11 }),
        ]).start();
      });
    }, 1450);
    return () => {
      wobble.stop();
      clearTimeout(t1);
    };
  }, [pendingGrowth, shake, flash, burst, text]);

  if (!pendingGrowth) return null;
  const toCopy = stageCopyForShape(pendingGrowth.to, pet.bakiShape);
  const hatched = pendingGrowth.from === 'egg';
  const shownStage: PetStage = phase === 'before' ? pendingGrowth.from : pendingGrowth.to;
  const name = displayPetName(pet.name);
  const nextCopy = petStage.next ? stageCopyForShape(petStage.next.id, pet.bakiShape) : null;

  return (
    <Modal transparent visible animationType="fade" onRequestClose={dismissGrowth}>
      <Pressable style={styles.backdrop} onPress={phase === 'after' ? dismissGrowth : undefined}>
        <PaperTextureOverlay variant="dots" tone="dark" opacity={0.1} />
        <View style={styles.center}>
          {phase === 'after'
            ? Array.from({ length: 14 }).map((_, i) => {
                const a = (i / 14) * Math.PI * 2;
                const r = 115 + (i % 3) * 24;
                return (
                  <Animated.View
                    key={i}
                    style={[
                      styles.confetti,
                      {
                        backgroundColor: CONFETTI[i % CONFETTI.length],
                        borderRadius: i % 2 === 0 ? 7 : 3,
                        opacity: burst.interpolate({ inputRange: [0, 0.72, 1], outputRange: [1, 1, 0] }),
                        transform: [
                          { translateX: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(a) * r] }) },
                          { translateY: burst.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(a) * r] }) },
                          { rotate: `${i * 38}deg` },
                        ],
                      },
                    ]}
                  />
                );
              })
            : null}

          <Animated.View
            style={{
              transform: [
                { rotate: shake.interpolate({ inputRange: [-1, 1], outputRange: ['-7deg', '7deg'] }) },
                { scale: phase === 'after' ? text.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1.06] }) : 1 },
              ],
            }}
          >
            <BakiBuddy
              config={pet}
              stage={shownStage}
              mood={phase === 'after' ? 'celebrate' : 'happy'}
              state={phase === 'after' ? 'celebrate' : 'thinking'}
              size={186}
            />
          </Animated.View>

          <Animated.View pointerEvents="none" style={[styles.flash, { opacity: flash }]} />
        </View>

        {phase === 'before' ? (
          <View style={{ alignItems: 'center', gap: 10 }}>
            <Text style={styles.title}>{hatched ? `¡${name} está despertando!` : `¡${name} está creciendo!`}</Text>
            <VoiceDots mode="thinking" color="#FFCA3A" size={8} gap={7} />
          </View>
        ) : (
          <Animated.View
            style={{
              alignItems: 'center',
              gap: 10,
              opacity: text,
              transform: [{ scale: text.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] }) }],
            }}
          >
            <Text style={styles.title}>
              {hatched
                ? pet.bakiShape === 'tinto'
                  ? `¡${name} ya está recién colado!`
                  : `¡${name} salió del horno!`
                : `¡${name} subió a ${toCopy.label.toLowerCase()}!`}
            </Text>
            <Text style={styles.sub}>{toCopy.descEs}</Text>
            {nextCopy ? (
              <View style={styles.nextPill}>
                <Text style={styles.next}>
                  Siguiente etapa: {nextCopy.label} · faltan {petStage.xpToNext} XP
                </Text>
              </View>
            ) : null}
            <Pressable onPress={dismissGrowth} style={styles.cta} accessibilityRole="button">
              <Text style={styles.ctaText}>¡Vamos!</Text>
            </Pressable>
          </Animated.View>
        )}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#312594',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 26,
    gap: 18,
  },
  center: {
    width: 240,
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flash: {
    position: 'absolute',
    width: 220,
    height: 220,
    backgroundColor: '#FFFFFF',
    borderRadius: 110,
  },
  confetti: { position: 'absolute', width: 12, height: 12 },
  title: {
    fontFamily: FONTS.displayBold,
    color: '#FFFFFF',
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    letterSpacing: -0.4,
  },
  sub: {
    fontFamily: FONTS.semi,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 15,
    textAlign: 'center',
    maxWidth: 310,
    lineHeight: 22,
  },
  nextPill: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  next: {
    fontFamily: FONTS.bold,
    color: '#FFCA3A',
    fontSize: 13,
    fontWeight: '700',
  },
  cta: {
    marginTop: 8,
    backgroundColor: '#FFCA3A',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 38,
    paddingVertical: 15,
  },
  ctaText: {
    fontFamily: FONTS.extraBold,
    color: '#181920',
    fontWeight: '800',
    fontSize: 17,
  },
});
