import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { BakiAccessoryId, BakiShapeId } from '@lingopulse/shared';
import { Text } from '../i18n';
import type { EyeStyle, PetConfig, PetStage } from '../game/pet';
import { FONTS, RADIUS, SHADOW, THEME } from '../theme/colors';
import { BakiBuddy } from './BakiBuddy';

const NATIVE = Platform.OS !== 'web';

export interface DuelFighterSummary {
  name: string;
  handle?: string;
  level?: string;
  bakiShape?: BakiShapeId;
  bodyColor?: string;
  accessory?: BakiAccessoryId | string;
  eyeStyle?: EyeStyle | string;
  eyeColor?: string;
}

/**
 * Animación cinemática smooth 60fps de enfrentamiento 1v1:
 * Ambos Bakis (con sus skins, patrones, ojos y accesorios exactos) entran enfrentados
 * desde lados opuestos mientras el escudo VS hace pulso elástico al centro.
 */
export function DuelVsIntro({
  me,
  myPet,
  myStage,
  opponent,
  level,
  countdown,
}: {
  me: DuelFighterSummary;
  myPet: PetConfig;
  myStage: PetStage;
  opponent: DuelFighterSummary;
  level: string;
  countdown: number;
}) {
  const leftSlide = useRef(new Animated.Value(-140)).current;
  const rightSlide = useRef(new Animated.Value(140)).current;
  const vsScale = useRef(new Animated.Value(0.2)).current;
  const vsOpacity = useRef(new Animated.Value(0)).current;
  const clashPulse = useRef(new Animated.Value(0)).current;
  const countPop = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(leftSlide, {
        toValue: 0,
        friction: 6.2,
        tension: 78,
        useNativeDriver: NATIVE,
      }),
      Animated.spring(rightSlide, {
        toValue: 0,
        friction: 6.2,
        tension: 78,
        useNativeDriver: NATIVE,
      }),
      Animated.sequence([
        Animated.delay(140),
        Animated.parallel([
          Animated.timing(vsOpacity, { toValue: 1, duration: 180, useNativeDriver: NATIVE }),
          Animated.spring(vsScale, { toValue: 1, friction: 4.5, tension: 140, useNativeDriver: NATIVE }),
        ]),
      ]),
    ]).start();

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(clashPulse, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(clashPulse, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [leftSlide, rightSlide, vsScale, vsOpacity, clashPulse]);

  useEffect(() => {
    countPop.setValue(0.55);
    Animated.spring(countPop, {
      toValue: 1,
      friction: 4.5,
      tension: 165,
      useNativeDriver: NATIVE,
    }).start();
  }, [countdown, countPop]);

  const oppConfig: Partial<PetConfig> = {
    bakiShape: opponent.bakiShape ?? 'arepa',
    bodyColor: opponent.bodyColor ?? '#22B07D',
    accessory: (opponent.accessory as BakiAccessoryId) ?? 'none',
    eyeStyle: (opponent.eyeStyle as EyeStyle) ?? 'round',
    eyeColor: opponent.eyeColor,
  };

  return (
    <View style={[styles.arena, SHADOW.card]}>
      {/* Fondo diagonal dinámico dividido Violeta vs Coral */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 420 290" preserveAspectRatio="xMidYMid slice" fill="none">
          <Defs>
            <LinearGradient id="vsLeft" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#261B59" />
              <Stop offset="1" stopColor="#4F36C9" />
            </LinearGradient>
            <LinearGradient id="vsRight" x1="1" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#9A2D18" />
              <Stop offset="1" stopColor="#E85A2A" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="420" height="290" fill="url(#vsRight)" />
          <Path d="M 0 0 H 242 L 178 290 H 0 Z" fill="url(#vsLeft)" />
          {/* Líneas cinéticas suaves de choque */}
          <Line x1="242" y1="0" x2="178" y2="290" stroke="#FFFFFF" strokeWidth="3" opacity="0.45" />
          <Line x1="20" y1="54" x2="140" y2="54" stroke="#FFFFFF" strokeWidth="2" opacity="0.16" strokeLinecap="round" />
          <Line x1="280" y1="234" x2="395" y2="234" stroke="#FFFFFF" strokeWidth="2" opacity="0.16" strokeLinecap="round" />
          <Circle cx="210" cy="145" r="56" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.18" />
        </Svg>
      </View>

      <View style={styles.topTag}>
        <Text style={styles.topTagText}>DUELO EN VIVO · NIVEL {level}</Text>
      </View>

      {/* Enfrentamiento frente a frente */}
      <View style={styles.fightersRow}>
        {/* Jugador 1 (Izquierda, mirando hacia el rival) */}
        <Animated.View
          style={[
            styles.fighterCol,
            {
              transform: [
                { translateX: leftSlide },
                { rotate: '5deg' },
              ],
            },
          ]}
        >
          <BakiBuddy
            config={myPet}
            stage={myStage}
            mood="celebrate"
            state="celebrate"
            size={108}
            showVoiceDots={false}
          />
          <View style={styles.nameBadge}>
            <Text style={styles.nameText} numberOfLines={1}>{me.name}</Text>
          </View>
        </Animated.View>

        {/* Escudo central VS con pulso cinético */}
        <Animated.View
          style={[
            styles.vsCenter,
            {
              opacity: vsOpacity,
              transform: [
                { scale: vsScale },
                {
                  scale: clashPulse.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.96, 1.08],
                  }),
                },
              ],
            },
          ]}
        >
          <View style={styles.vsRing}>
            <Text style={styles.vsText}>VS</Text>
          </View>
        </Animated.View>

        {/* Jugador 2 (Derecha, reflejado encarando al jugador 1) */}
        <Animated.View
          style={[
            styles.fighterCol,
            {
              transform: [
                { translateX: rightSlide },
                { rotate: '-5deg' },
              ],
            },
          ]}
        >
          <View style={{ transform: [{ scaleX: -1 }] }}>
            <BakiBuddy
              config={oppConfig}
              mood="celebrate"
              state="celebrate"
              size={108}
              showVoiceDots={false}
            />
          </View>
          <View style={styles.nameBadge}>
            <Text style={styles.nameText} numberOfLines={1}>{opponent.name}</Text>
          </View>
        </Animated.View>
      </View>

      {/* Conteo regresivo animado */}
      <View style={styles.footerWrap}>
        <Animated.View style={[styles.countPill, { transform: [{ scale: countPop }] }]}>
          <Text style={styles.countText}>{countdown > 0 ? countdown : '¡YA!'}</Text>
        </Animated.View>
        <Text style={styles.footerSub}>4 preguntas rápidas + 1 reto final de voz</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  arena: {
    borderRadius: 30,
    overflow: 'hidden',
    paddingHorizontal: 18,
    paddingVertical: 22,
    gap: 16,
    alignItems: 'center',
    backgroundColor: '#1E1B4B',
  },
  topTag: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.24)',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  topTagText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#FFFFFF',
  },
  fightersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    paddingVertical: 6,
  },
  fighterCol: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  nameBadge: {
    backgroundColor: 'rgba(24,25,32,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    maxWidth: 136,
  },
  nameText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  vsCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: -6,
    zIndex: 4,
  },
  vsRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: '#FFCA3A',
    borderWidth: 4,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
  },
  vsText: {
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    fontWeight: '900',
    color: '#181920',
    letterSpacing: -0.5,
  },
  footerWrap: {
    alignItems: 'center',
    gap: 8,
  },
  countPill: {
    minWidth: 68,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
  },
  countText: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    fontWeight: '900',
    color: THEME.ink,
  },
  footerSub: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.86)',
    textAlign: 'center',
  },
});
