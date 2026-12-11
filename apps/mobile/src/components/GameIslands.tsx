import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { accent, CEFR_LEVEL_META, type PracticeLevel } from '@lingopulse/shared';
import { Text } from '../i18n';
import { useGame } from '../context/GameContext';
import type { TopicIllustrationKind } from './CustomTopicIcons';
import type { PetSceneAction, SceneNpc, UnitSceneTheme } from '../game/unitScenes';
import { BakiBuddy } from './BakiBuddy';
import { FlatIcon, type FlatIconName } from './FlatIcons';
import { FlatTexturedBackdrop, PaperTextureOverlay } from './TexturedBackdrop';
import { PressableScale } from './motion';
import { RADIUS, SHADOW, THEME } from '../theme/colors';
import type { IconName } from './ui';

/**
 * Islas de LingoPulse — Rediseñadas en lenguaje 100% flat + papel texturizado:
 * - Cero 3D pesado, cero contornos negros de cómic, cero subtítulos antes de títulos.
 * - Plataformas geométricas flat en pasteles armónicos + íconos flat + Baki acompañando tu paso activo.
 */

export type IslandBiomeKey =
  | 'speaking'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'daily'
  | 'lesson'
  | 'roleplay'
  | 'placement'
  | 'topics';

export interface BiomePalette {
  worldNameEs: string;
  worldTagEs: string;
  topColors: readonly [string, string];
  softBg: string;
  accent: string;
  flatIcon: FlatIconName;
  mcIcon: string;
  ionIcon: IconName;
}

const NATIVE = Platform.OS !== 'web';

export const LEVEL_DIFFICULTY_ES: Record<PracticeLevel, string> = {
  A1: 'Fácil',
  A2: 'Básico',
  B1: 'Intermedio',
  B2: 'Intermedio Alto',
  C1: 'Avanzado',
  C2: 'Maestría',
};

export const BIOME_PALETTES: Record<IslandBiomeKey, BiomePalette> = {
  speaking: {
    worldNameEs: 'Hablar',
    worldTagEs: 'Voz',
    topColors: [accent.coral.soft, accent.coral.base],
    softBg: accent.coral.soft,
    accent: accent.coral.solid,
    flatIcon: 'mic',
    mcIcon: 'microphone-variant',
    ionIcon: 'mic',
  },
  listening: {
    worldNameEs: 'Escuchar',
    worldTagEs: 'Oído',
    topColors: [accent.violet.soft, accent.violet.base],
    softBg: accent.violet.soft,
    accent: accent.violet.solid,
    flatIcon: 'headphones',
    mcIcon: 'headphones-settings',
    ionIcon: 'headset',
  },
  reading: {
    worldNameEs: 'Leer',
    worldTagEs: 'Lectura',
    topColors: [accent.green.soft, accent.green.base],
    softBg: accent.green.soft,
    accent: accent.green.solid,
    flatIcon: 'book',
    mcIcon: 'book-open-page-variant',
    ionIcon: 'reader',
  },
  writing: {
    worldNameEs: 'Escribir',
    worldTagEs: 'Escritura',
    topColors: [accent.amber.soft, accent.amber.base],
    softBg: accent.amber.soft,
    accent: accent.amber.solid,
    flatIcon: 'pen',
    mcIcon: 'fountain-pen-tip',
    ionIcon: 'create',
  },
  daily: {
    worldNameEs: 'Cofre del día',
    worldTagEs: 'Diario',
    topColors: [accent.blue.soft, accent.blue.base],
    softBg: accent.blue.soft,
    accent: accent.blue.solid,
    flatIcon: 'chest',
    mcIcon: 'treasure-chest',
    ionIcon: 'sparkles',
  },
  lesson: {
    worldNameEs: 'Arena de voz',
    worldTagEs: 'Reto',
    topColors: [accent.violet.soft, accent.violet.base],
    softBg: accent.violet.soft,
    accent: accent.violet.solid,
    flatIcon: 'crown',
    mcIcon: 'sword-cross',
    ionIcon: 'planet',
  },
  roleplay: {
    worldNameEs: 'Roleplay IA',
    worldTagEs: 'Conversación',
    topColors: [accent.blue.soft, accent.blue.base],
    softBg: accent.blue.soft,
    accent: accent.blue.solid,
    flatIcon: 'chat',
    mcIcon: 'drama-masks',
    ionIcon: 'chatbubbles',
  },
  topics: {
    worldNameEs: 'Ruta de temas',
    worldTagEs: 'Unidades',
    topColors: [accent.green.soft, accent.green.base],
    softBg: accent.green.soft,
    accent: accent.green.solid,
    flatIcon: 'compass',
    mcIcon: 'island',
    ionIcon: 'map',
  },
  placement: {
    worldNameEs: 'Nivel',
    worldTagEs: 'Diagnóstico',
    topColors: [accent.sky.soft, accent.sky.base],
    softBg: accent.sky.soft,
    accent: accent.sky.solid,
    flatIcon: 'compass',
    mcIcon: 'compass-rose',
    ionIcon: 'compass',
  },
};

function useGentleFloat(duration = 2600) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration]);
  return v;
}

/**
 * Isla minimalista 100% flat (sin sombras duras ni 3D recargado):
 * base geométrica acolchada en pastel + ícono flat de la habilidad + anillo suave si está activa.
 */
export function FloatingIslandArt({
  biomeKey,
  size = 84,
  done = false,
  active = false,
  upcoming = false,
  floatPhase = 0,
}: {
  biomeKey: IslandBiomeKey;
  illustrationKind?: TopicIllustrationKind;
  size?: number;
  done?: boolean;
  active?: boolean;
  upcoming?: boolean;
  floatPhase?: number;
}) {
  const b = BIOME_PALETTES[biomeKey];
  const bob = useGentleFloat(2400 + (floatPhase % 3) * 280);
  const fill = done ? THEME.green : upcoming ? THEME.fill2 : b.accent;
  const iconSize = Math.round(size * 0.42);

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
        transform: [{ translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, active ? -4 : -2] }) }],
      }}
    >
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
          {active ? (
            <Circle cx="50" cy="50" r="46" stroke={b.accent} strokeWidth="2.5" strokeDasharray="5 5" opacity="0.45" />
          ) : null}
          <Rect x="10" y="14" width="80" height="72" rx="26" fill={done ? accent.green.soft : upcoming ? THEME.fill : b.softBg} />
          <Rect x="18" y="20" width="64" height="58" rx="20" fill={fill} />
        </Svg>
      </View>
      <View style={{ zIndex: 2 }}>
        <FlatIcon
          name={done ? 'check' : b.flatIcon}
          size={iconSize}
          color={upcoming ? THEME.ink3 : '#FFFFFF'}
          accent="#FFCA3A"
        />
      </View>
    </Animated.View>
  );
}

/** Conector editorial minimalista entre paradas de la ruta. */
export function SkyBridgeConnector({ fromLeft, lit = false }: { fromLeft: boolean; lit?: boolean }) {
  return (
    <View style={styles.bridgeWrap} pointerEvents="none">
      <Svg width={180} height={34} viewBox="0 0 180 34" fill="none">
        <Path
          d={fromLeft ? 'M 54 2 C 54 22, 126 12, 126 32' : 'M 126 2 C 126 22, 54 12, 54 32'}
          stroke={lit ? THEME.green : THEME.border}
          strokeWidth={2.5}
          strokeDasharray="5 6"
          strokeLinecap="round"
        />
      </Svg>
    </View>
  );
}

/**
 * Parada flat de la ruta de islas (estilo Paired + Headspace):
 * tarjeta limpia con título directo primero (sin subtítulo encima), ícono flat de isla y Baki acompañando el paso activo.
 */
export function FloatingIslandQuestNode({
  index,
  biomeKey,
  stepLabel,
  title,
  subtitle,
  level,
  done = false,
  active = false,
  showCompanion = false,
  onPress,
}: {
  scene?: { theme: UnitSceneTheme; action: PetSceneAction; npc: SceneNpc; bubbleEn: string };
  index: number;
  biomeKey: IslandBiomeKey;
  stepLabel?: string;
  title: string;
  subtitle?: string;
  level?: PracticeLevel;
  xpReward?: number;
  done?: boolean;
  active?: boolean;
  showCompanion?: boolean;
  illustrationKind?: TopicIllustrationKind;
  onPress: () => void;
}) {
  const { pet, mood } = useGame();
  const b = BIOME_PALETTES[biomeKey];
  const effectiveLevel: PracticeLevel = level ?? 'A1';
  const lvlMeta = CEFR_LEVEL_META[effectiveLevel];

  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      hapticKind="select"
      style={[
        styles.nodeCard,
        { backgroundColor: active ? THEME.surface : done ? THEME.surface : b.softBg },
        active && { borderWidth: 1.5, borderColor: b.accent },
      ]}
    >
      <FloatingIslandArt
        biomeKey={biomeKey}
        size={64}
        done={done}
        active={active}
        upcoming={!done && !active}
        floatPhase={index}
      />

      <View style={styles.nodeCopy}>
        <Text style={[styles.nodeTitle, done && styles.nodeTitleDone]} numberOfLines={2}>
          {title}
        </Text>
        <Text style={styles.nodeMeta} numberOfLines={1}>
          {subtitle ?? `${b.worldNameEs} · ${lvlMeta.titleEs}`}
        </Text>
      </View>

      {showCompanion ? (
        <View style={styles.nodeBuddy}>
          <BakiBuddy config={pet} mood={mood} state={active ? 'idle' : 'idle'} size={52} showVoiceDots={false} />
        </View>
      ) : (
        <View style={[styles.nodeStatus, done && { backgroundColor: accent.green.soft }]}>
          <FlatIcon name={done ? 'check' : b.flatIcon} size={16} color={done ? THEME.green : b.accent} />
        </View>
      )}
    </PressableScale>
  );
}

/** Nodo de cofre diario flat y limpio. */
export function RouteChestNode({ done, onPress }: { done: boolean; onPress?: () => void }) {
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.97}
      hapticKind="select"
      style={[styles.chestCard, done && { backgroundColor: accent.green.soft }]}
    >
      <View style={[styles.chestIcon, { backgroundColor: done ? THEME.green : accent.gold.base }]}>
        <FlatIcon name={done ? 'check' : 'chest'} size={22} color="#FFFFFF" accent="#FFF4D6" />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.nodeTitle}>{done ? 'Cofre abierto hoy' : 'Cofre de palabras'}</Text>
        <Text style={styles.nodeMeta}>
          {done ? 'Ya reclamaste tu vocabulario del día' : 'Toca para descubrir expresiones nuevas'}
        </Text>
      </View>
    </PressableScale>
  );
}

/** Lienzo flat con textura táctil de papel para la ruta de islas (reemplaza el cielo/océano ruidoso). */
export function IslandSkyBackdrop({
  children,
  style,
}: {
  children: React.ReactNode;
  topColor?: string;
  bottomColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.canvas, style]}>
      <FlatTexturedBackdrop themeId="warm-paper" variant="dots" />
      {children}
    </View>
  );
}

/** Cabecera flat y limpia para cada mundo/habilidad (título directo primero, sin subtítulo encima). */
export function WorldBiomeHeader({
  biomeKey,
  description,
  totalCount,
}: {
  biomeKey: IslandBiomeKey;
  description: string;
  totalCount: number;
}) {
  const b = BIOME_PALETTES[biomeKey];
  return (
    <View style={[styles.worldBanner, { backgroundColor: b.softBg }]}>
      <PaperTextureOverlay variant="grain" tone="light" opacity={0.05} />
      <View style={styles.worldBannerInfo}>
        <Text style={styles.worldBannerTitle}>{b.worldNameEs}</Text>
        <Text style={styles.worldBannerDesc} numberOfLines={2}>
          {description}
        </Text>
        <View style={styles.worldCountPill}>
          <Text style={[styles.worldCountText, { color: b.accent }]}>{totalCount} paradas</Text>
        </View>
      </View>
      <FloatingIslandArt biomeKey={biomeKey} size={74} active />
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: {
    borderRadius: 28,
    padding: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.hairline,
    ...SHADOW.card,
  },
  bridgeWrap: {
    alignItems: 'center',
    marginVertical: -2,
  },
  nodeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  nodeCopy: {
    flex: 1,
    gap: 3,
  },
  nodeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.2,
  },
  nodeTitleDone: {
    color: THEME.ink2,
  },
  nodeMeta: {
    fontSize: 13,
    fontWeight: '500',
    color: THEME.ink2,
  },
  nodeBuddy: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeStatus: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 22,
    backgroundColor: accent.gold.soft,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  chestIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  worldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 20,
    borderRadius: 26,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  worldBannerInfo: {
    flex: 1,
    gap: 6,
  },
  worldBannerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: THEME.ink,
    letterSpacing: -0.5,
  },
  worldBannerDesc: {
    fontSize: 14,
    color: THEME.ink2,
    lineHeight: 20,
  },
  worldCountPill: {
    alignSelf: 'flex-start',
    backgroundColor: THEME.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    marginTop: 2,
  },
  worldCountText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
