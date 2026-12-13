import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, PanResponder, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { resolveBakiShape } from '@lingopulse/shared';
import { Text, TextInput } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiSpeechBubble, VoiceDots, type BakiState } from '../components/BakiBuddy';
import { BakiCustomizer } from '../components/BakiCustomizer';
import { RiveCareOverlay, type RiveCareKind } from '../components/BakiReactionStage';
import { BakiRoomBackdrop } from '../components/BakiRoomBackdrop';
import { FlatIcon, type FlatIconName } from '../components/FlatIcons';
import { StreakSurpriseGiftsSection } from '../components/GameVfx';
import { haptic, PressableScale, Reveal } from '../components/motion';
import { Card, ui } from '../components/ui';
import {
  displayPetName,
  FOODS,
  PET_STAGES,
  resolveBakiRoom,
  stageCopyForShape,
  STREAK_SURPRISE_GIFTS,
  type PetStage,
} from '../game/pet';
import { FONTS, PASTEL, RADIUS, SHADOW, THEME, TYPE } from '../theme/colors';

type RightTab = 'style' | 'gifts';
type CareMode = 'pet' | 'feed' | 'clean';

const PET_LINES_EN = [
  'Hehe, that tickles! Let’s learn!',
  'Best study buddy ever!',
  'Yay! Ready for 5 minutes of English?',
  'So cozy! Thank you!',
];

const FEED_LINES_EN = [
  'Yum! That tasted amazing!',
  'Nom nom! Energy restored!',
  'Delicious! Ready to practice!',
];

const CLEAN_LINES_EN = [
  'So fresh and sparkling clean!',
  'Bubbles! I feel brand new!',
  'Zero crumbs! Looking sharp!',
];

const SNACK_ICONS: FlatIconName[] = ['berry', 'cup', 'cookie', 'cake', 'star', 'crown'];
const SNACK_COLORS = ['#EE428A', '#0D9488', '#F2A318', '#F25C19', '#6D4AFF', '#CA8A04'];
const NATIVE = Platform.OS !== 'web';

/**
 * Botón circular con medidor líquido de bienestar estilo Talking Tom, 100% adaptado a la estética flat de Baki.
 */
function CircularNeedButton({
  label,
  value,
  icon,
  fillColor,
  active,
  alert,
  dark,
  onPress,
}: {
  label: string;
  value: number;
  icon: FlatIconName;
  fillColor: string;
  active?: boolean;
  alert?: boolean;
  dark?: boolean;
  onPress: () => void;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const low = pct < 35;
  const liquidColor = low ? '#F59E0B' : fillColor;

  return (
    <PressableScale onPress={onPress} scaleTo={0.92} style={styles.needCol}>
      <View
        style={[
          styles.needCircle,
          dark && styles.needCircleDark,
          active && { borderColor: '#6D4AFF', borderWidth: 2.5, transform: [{ scale: 1.06 }] },
        ]}
      >
        {/* Nivel líquido ascendente */}
        <View
          style={[
            styles.needLiquid,
            {
              height: `${pct}%`,
              backgroundColor: `${liquidColor}38`,
            },
          ]}
        />
        <FlatIcon name={icon} size={20} color={active ? '#6D4AFF' : liquidColor} />
        {alert ? <View style={styles.careAlertDot} /> : null}
      </View>
      <Text style={[styles.needLabel, dark && { color: '#F8FAFC' }, active && { color: '#6D4AFF', fontWeight: '800' }]}>
        {label}
      </Text>
      <Text style={[styles.needPct, dark && { color: '#CBD5E1' }]}>{pct}%</Text>
    </PressableScale>
  );
}

/**
 * Anillo circular limpio de nivel estilo Talking Tom × Baki (sin ruido visual).
 */
function LevelProgressRing({ level, progress, dark }: { level: number; progress: number; dark?: boolean }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  const dash = Math.max(0.08, Math.min(1, progress)) * c;
  return (
    <View style={[styles.levelRingBox, dark && styles.pillDark]}>
      <Svg width={42} height={42} viewBox="0 0 42 42" fill="none">
        <Circle cx="21" cy="21" r={r} stroke={dark ? 'rgba(255,255,255,0.16)' : '#E5E0F5'} strokeWidth="4" />
        <Circle
          cx="21"
          cy="21"
          r={r}
          stroke="#6D4AFF"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${c}`}
          transform="rotate(-90 21 21)"
        />
      </Svg>
      <View style={styles.levelNumOverlay}>
        <Text style={[styles.levelNumText, dark && { color: '#FFFFFF' }]}>{level}</Text>
      </View>
    </View>
  );
}

/**
 * Cuarto interactivo de Baki — estética 100% Baki flat con HUD circular y cuidados táctiles reales:
 * - Mimar: frota o toca directamente sobre Baki para hacerle cosquillas con corazones Rive 60fps.
 * - Limpiar: activa la esponja de espuma y frota sobre Baki para lavar miguitas con burbujas Rive.
 * - Comer: bandeja flotante de snacks con animación de comida volando directo a la boca de Baki.
 * - Dormir: lámpara colgante interactiva en el techo del cuarto o botón lunar del dock.
 */
export function PetScreen() {
  const { width } = useWindowDimensions();
  const isDesktopSplit = width >= 820;
  const {
    pet,
    stats,
    mood,
    progress,
    playerLevel,
    updatePet,
    feedPet,
    petThePet,
    cleanPet,
    toggleSleepPet,
    buyOrEquipBakiItem,
    petStage,
  } = useGame();
  const { speakWithPip, pipIsSpeaking } = useAppState();

  const [rightTab, setRightTab] = useState<RightTab>('style');
  const [careMode, setCareMode] = useState<CareMode>('pet');
  const [editing, setEditing] = useState(false);
  const [reactiveState, setReactiveState] = useState<BakiState>('greet');
  const [careVfx, setCareVfx] = useState<RiveCareKind | null>(null);
  const [previewStage, setPreviewStage] = useState<PetStage | null>(null);
  const [scrubProgress, setScrubProgress] = useState(0);
  const [flyingSnack, setFlyingSnack] = useState<{ icon: FlatIconName; color: string } | null>(null);

  const vfxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastRubAtRef = useRef(0);

  // Animación de snack volando hacia la boca de Baki
  const snackFly = useRef(new Animated.Value(0)).current;
  // Posición flotante de la esponja / mano al frotar sobre Baki
  const toolX = useRef(new Animated.Value(0)).current;
  const toolY = useRef(new Animated.Value(0)).current;
  const lampPull = useRef(new Animated.Value(0)).current;

  const isSleeping = Boolean(stats.sleeping);
  const cleanliness = typeof stats.cleanliness === 'number' ? stats.cleanliness : 92;
  const isDirty = cleanliness < 72;
  const room = resolveBakiRoom(pet.room);
  const isDarkStage = Boolean(room.dark || isSleeping);

  const [bubbleText, setBubbleText] = useState<string>(() =>
    isSleeping
      ? 'Zzz… Recharging energy for our next lesson!'
      : 'Hi! Rub me to pet, or pick a tool below!',
  );
  const [notice, setNotice] = useState<string | null>(null);

  const displayedStage: PetStage = previewStage ?? petStage.stage;
  const displayedStageCopy = stageCopyForShape(displayedStage, pet.bakiShape);
  const actualStageCopy = stageCopyForShape(petStage.stage, pet.bakiShape);
  const isPreviewing = previewStage !== null && previewStage !== petStage.stage;

  useEffect(() => {
    const t = setTimeout(() => setReactiveState('idle'), 1300);
    return () => {
      clearTimeout(t);
      if (vfxTimerRef.current) clearTimeout(vfxTimerRef.current);
      if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
    };
  }, []);

  const name = displayPetName(pet.name);
  const shape = resolveBakiShape(pet.bakiShape);

  const hasGiftReady = STREAK_SURPRISE_GIFTS.some(
    (g) => !(progress.claimedGifts ?? []).includes(g.id) && progress.streak >= g.minStreak,
  );

  const triggerReaction = (next: BakiState, ms = 1400) => {
    if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
    setReactiveState(next);
    reactTimerRef.current = setTimeout(() => setReactiveState('idle'), ms);
  };

  const triggerCareVfx = (kind: RiveCareKind, ms = 2200) => {
    if (vfxTimerRef.current) clearTimeout(vfxTimerRef.current);
    setCareVfx(kind);
    vfxTimerRef.current = setTimeout(() => setCareVfx(null), ms);
  };

  // Interacción táctil directa sobre Baki (frotar o tocar): acaricia o lava con espuma según modo
  const handleDirectInteraction = (dx = 0, dy = 0) => {
    if (isPreviewing) {
      setPreviewStage(null);
      return;
    }
    const now = Date.now();
    if (now - lastRubAtRef.current < 260) return;
    lastRubAtRef.current = now;

    Animated.spring(toolX, { toValue: Math.max(-54, Math.min(54, dx)), friction: 6, tension: 140, useNativeDriver: NATIVE }).start();
    Animated.spring(toolY, { toValue: Math.max(-44, Math.min(44, dy)), friction: 6, tension: 140, useNativeDriver: NATIVE }).start();

    if (careMode === 'clean') {
      haptic('light');
      triggerCareVfx('clean', 2200);
      triggerReaction('greet', 900);
      setScrubProgress((prev) => {
        const next = Math.min(100, prev + 34);
        if (next >= 100) {
          cleanPet();
          const line = CLEAN_LINES_EN[Math.floor(Math.random() * CLEAN_LINES_EN.length)]!;
          setBubbleText(line);
          setNotice(`¡Baño de burbujas listo! ${name} está reluciente.`);
          setTimeout(() => {
            setCareMode('pet');
            setScrubProgress(0);
          }, 950);
        } else {
          setBubbleText('Scrub, scrub! Bubbles everywhere!');
        }
        return next;
      });
      return;
    }

    // Modo Mimar (por defecto): acariciar / frotar hace cosquillas
    haptic('light');
    petThePet();
    triggerReaction('greet', 1200);
    triggerCareVfx('pet', 1900);
    const line = PET_LINES_EN[Math.floor(Math.random() * PET_LINES_EN.length)]!;
    setBubbleText(line);
  };

  const directInteractionRef = useRef(handleDirectInteraction);
  directInteractionRef.current = handleDirectInteraction;

  const bakiPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderMove: (_, g) => {
        directInteractionRef.current(g.dx * 0.55, g.dy * 0.55);
      },
      onPanResponderRelease: () => {
        Animated.spring(toolX, { toValue: 0, friction: 6, tension: 120, useNativeDriver: NATIVE }).start();
        Animated.spring(toolY, { toValue: 0, friction: 6, tension: 120, useNativeDriver: NATIVE }).start();
      },
    }),
  ).current;

  const handleSleepToggle = () => {
    haptic('select');
    Animated.sequence([
      Animated.timing(lampPull, { toValue: 12, duration: 110, useNativeDriver: NATIVE }),
      Animated.spring(lampPull, { toValue: 0, friction: 4.5, tension: 170, useNativeDriver: NATIVE }),
    ]).start();
    const { sleeping } = toggleSleepPet();
    if (sleeping) {
      setCareMode('pet');
      setCareVfx(null);
      setReactiveState('idle');
      setBubbleText('Time to recharge… Zzz');
      setNotice(`${name} está descansando y recargando energía.`);
    } else {
      triggerReaction('greet', 1300);
      setBubbleText('Good morning! Ready for 5 minutes of English?');
      setNotice(`¡${name} despertó con energía!`);
    }
  };

  const handleFeed = (foodId: string, foodName: string, icon: FlatIconName, color: string) => {
    const res = feedPet(foodId);
    if (!res.ok) {
      setNotice(res.reason ?? null);
      return;
    }
    haptic('success');
    setFlyingSnack({ icon, color });
    snackFly.setValue(0);
    Animated.timing(snackFly, {
      toValue: 1,
      duration: 460,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start(() => {
      setFlyingSnack(null);
      triggerReaction('celebrate', 1500);
      triggerCareVfx('feed', 2200);
      const line = FEED_LINES_EN[Math.floor(Math.random() * FEED_LINES_EN.length)]!;
      setBubbleText(`${line} (${foodName})`);
      setNotice(`${name} disfrutó ${foodName}.`);
    });
  };

  const handleBuyOrEquip = (
    kind: 'shape' | 'skin' | 'accessory' | 'room',
    id: string,
    cost: number,
    label: string,
    unlockStreak?: number,
  ) => {
    const res = buyOrEquipBakiItem(kind, id, cost, unlockStreak);
    if (res.ok) {
      triggerReaction('celebrate', 1100);
      if (res.unlockedNow) {
        triggerCareVfx('pet', 1900);
        setBubbleText(`Whoa! I love my new ${label}!`);
        setNotice(`¡Desbloqueaste ${label}!`);
      } else {
        setBubbleText(`Looking fresh with ${label}!`);
        setNotice(null);
      }
    } else {
      setNotice(res.reason ?? null);
    }
  };

  const activeRiveOverlay: RiveCareKind | null = careVfx ?? (isSleeping ? 'sleep' : null);

  return (
    <View style={ui.screen}>
      {/* Cabecera limpia y mínima */}
      <Reveal index={0}>
        <View style={ui.rowBetween}>
          <View style={{ flex: 1, gap: 2 }}>
            {editing ? (
              <TextInput
                value={pet.name}
                autoFocus
                onChangeText={(n) => updatePet({ name: n.slice(0, 14), customNamed: true })}
                onBlur={() => setEditing(false)}
                style={[TYPE.largeTitle, styles.nameInput]}
                accessibilityLabel="Nombre de tu compañero"
              />
            ) : (
              <PressableScale onPress={() => setEditing(true)} hapticKind="select" style={{ alignSelf: 'flex-start' }}>
                <View style={ui.row}>
                  <Text style={TYPE.largeTitle}>{name}</Text>
                  <FlatIcon name="pencil" size={16} color={THEME.ink3} />
                </View>
              </PressableScale>
            )}
            <Text style={TYPE.subhead}>
              {shape.label} · {actualStageCopy.label} · {room.label}
            </Text>
          </View>
          <View style={styles.headerCoinPill}>
            <FlatIcon name="coin" size={15} color="#D97706" />
            <Text style={styles.headerCoinText}>{progress.coins.toLocaleString('es-CO')}</Text>
          </View>
        </View>
      </Reveal>

      {/* Layout 2 columnas en escritorio / 1 columna fluida en móvil */}
      <View style={isDesktopSplit ? styles.desktopSplit : styles.mobileStack}>
        <View style={isDesktopSplit ? styles.desktopLeftCol : undefined}>
          {/* Cuarto interactivo de Baki */}
          <Reveal index={1}>
            <View style={[styles.stage, SHADOW.card]}>
              <BakiRoomBackdrop roomId={room.id} sleeping={isSleeping} />

              {/* HUD superior limpio: Anillo de Nivel + Lámpara colgante interactiva + Audio */}
              <View style={styles.stageTop}>
                <View style={styles.topLeftGroup}>
                  <LevelProgressRing level={playerLevel} progress={petStage.progress} dark={isDarkStage} />
                  <View style={[styles.stagePill, isDarkStage && styles.pillDark]}>
                    <Text style={[styles.stagePillTitle, isDarkStage && { color: '#FFFFFF' }]}>
                      {actualStageCopy.label}
                    </Text>
                    <Text style={[styles.stagePillSub, isDarkStage && { color: '#CBD5E1' }]}>
                      {petStage.next ? `${progress.xp}/${petStage.next.minXp} XP` : 'Máximo'}
                    </Text>
                  </View>
                </View>

                <View style={styles.topRightGroup}>
                  <PressableScale
                    onPress={() => {
                      triggerReaction('speaking', 1900);
                      speakWithPip(bubbleText || `Hi! I'm ${name}. Let's practice English together!`);
                    }}
                    hapticKind="light"
                    style={[styles.iconCircleBtn, isDarkStage && styles.pillDark]}
                    accessibilityLabel={`Escuchar a ${name}`}
                  >
                    <FlatIcon name="volume" size={16} color={isDarkStage ? '#C4B5FD' : '#6D4AFF'} />
                  </PressableScale>

                  {/* Lámpara interactiva de cuarto (toca para apagar/encender luz) */}
                  <PressableScale
                    onPress={handleSleepToggle}
                    hapticKind="light"
                    style={styles.lampTouch}
                    accessibilityLabel={isSleeping ? 'Encender luz del cuarto' : 'Apagar luz para dormir'}
                  >
                    <Animated.View style={{ alignItems: 'center', transform: [{ translateY: lampPull }] }}>
                      <View style={[styles.lampCord, { backgroundColor: isDarkStage ? '#94A3B8' : '#6D4AFF' }]} />
                      <View style={[styles.lampBulb, isSleeping ? styles.lampBulbOff : styles.lampBulbOn]}>
                        <FlatIcon name="moon" size={13} color={isSleeping ? '#E2E8F0' : '#B45309'} />
                      </View>
                    </Animated.View>
                  </PressableScale>
                </View>
              </View>

              {/* Zona interactiva central de Baki (soporta frotar con dedo/mouse) */}
              <View style={styles.stageCenter} {...bakiPan.panHandlers}>
                {isPreviewing ? (
                  <PressableScale
                    onPress={() => setPreviewStage(null)}
                    hapticKind="select"
                    style={styles.previewPill}
                  >
                    <FlatIcon name="eye" size={14} color="#6D4AFF" />
                    <Text style={styles.previewPillText}>
                      Vista previa · {displayedStageCopy.label} · Volver
                    </Text>
                  </PressableScale>
                ) : (
                  <BakiSpeechBubble text={bubbleText} pointer="bottom" style={{ maxWidth: '88%', marginBottom: 2 }} />
                )}

                {careMode === 'clean' ? (
                  <View style={styles.modeBanner}>
                    <FlatIcon name="drop" size={13} color="#0284C7" />
                    <Text style={styles.modeBannerText}>
                      Frota sobre {name} para lavar ({scrubProgress}%)
                    </Text>
                  </View>
                ) : null}

                <View style={styles.bakiHeroWrap}>
                  <RiveCareOverlay kind={activeRiveOverlay} size={236} />
                  <BakiBuddy
                    config={pet}
                    mood={reactiveState === 'celebrate' || reactiveState === 'greet' ? 'celebrate' : mood}
                    stage={displayedStage}
                    state={pipIsSpeaking ? 'speaking' : reactiveState}
                    size={168}
                    dirty={isDirty}
                    sleeping={isSleeping}
                    onTap={() => handleDirectInteraction(0, 0)}
                  />

                  {/* Esponja flat interactiva flotando sobre Baki en modo Limpiar */}
                  {careMode === 'clean' ? (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.spongeFloat,
                        { transform: [{ translateX: toolX }, { translateY: toolY }] },
                      ]}
                    >
                      <Svg width={44} height={32} viewBox="0 0 44 32" fill="none">
                        <Rect x="2" y="4" width="40" height="24" rx="10" fill="#FDE047" stroke="#EAB308" strokeWidth="2" />
                        <Circle cx="13" cy="14" r="3" fill="#F59E0B" opacity="0.55" />
                        <Circle cx="24" cy="19" r="2.4" fill="#F59E0B" opacity="0.55" />
                        <Circle cx="32" cy="12" r="2.8" fill="#F59E0B" opacity="0.55" />
                        <Circle cx="36" cy="4" r="5" fill="#E0F7FA" stroke="#38BDF8" strokeWidth="1.5" />
                        <Circle cx="8" cy="26" r="4" fill="#E0F7FA" stroke="#38BDF8" strokeWidth="1.5" />
                      </Svg>
                    </Animated.View>
                  ) : null}

                  {/* Snack volando directo hacia la boca de Baki */}
                  {flyingSnack ? (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.flyingSnackBadge,
                        {
                          opacity: snackFly.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
                          transform: [
                            { translateY: snackFly.interpolate({ inputRange: [0, 0.5, 1], outputRange: [88, -12, 8] }) },
                            { scale: snackFly.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1.15, 1.05, 0.35] }) },
                          ],
                        },
                      ]}
                    >
                      <FlatIcon name={flyingSnack.icon} size={24} color={flyingSnack.color} />
                    </Animated.View>
                  ) : null}
                </View>

                <VoiceDots
                  mode={pipIsSpeaking ? 'speaking' : reactiveState === 'greet' ? 'celebrate' : reactiveState}
                  color={isDarkStage ? '#C4B5FD' : '#6D4AFF'}
                  size={6}
                  gap={6}
                />
              </View>

              {/* Bandeja flotante de snacks (aparece al tocar Comer — cero scroll extra!) */}
              {careMode === 'feed' ? (
                <View style={[styles.snackTray, isDarkStage && styles.careDockDark]}>
                  <View style={ui.rowBetween}>
                    <Text style={[styles.snackTrayTitle, isDarkStage && { color: '#FFFFFF' }]}>
                      Toca un snack para lanzarlo a {name}
                    </Text>
                    <PressableScale onPress={() => setCareMode('pet')} style={styles.snackCloseBtn}>
                      <FlatIcon name="close" size={13} color={THEME.ink2} />
                    </PressableScale>
                  </View>
                  <View style={styles.snackChipsRow}>
                    {FOODS.map((f, idx) => {
                      const icon = SNACK_ICONS[idx % SNACK_ICONS.length]!;
                      const col = SNACK_COLORS[idx % SNACK_COLORS.length]!;
                      return (
                        <PressableScale
                          key={f.id}
                          onPress={() => handleFeed(f.id, f.name, icon, col)}
                          scaleTo={0.93}
                          style={styles.snackChip}
                        >
                          <FlatIcon name={icon} size={18} color={col} />
                          <Text style={styles.snackChipName} numberOfLines={1}>{f.name}</Text>
                          <View style={styles.snackPriceRow}>
                            <FlatIcon name="coin" size={10} color="#B45309" />
                            <Text style={styles.snackChipCost}>{f.cost}</Text>
                          </View>
                        </PressableScale>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {/* Dock circular estilo Talking Tom 100% en lenguaje visual Baki */}
              <View style={[styles.careDock, isDarkStage && styles.careDockDark]}>
                <CircularNeedButton
                  label="Mimar"
                  value={stats.happiness}
                  icon="heart"
                  fillColor="#EC4899"
                  active={careMode === 'pet' && !isSleeping}
                  dark={isDarkStage}
                  onPress={() => {
                    setCareMode('pet');
                    handleDirectInteraction(0, 0);
                  }}
                />
                <CircularNeedButton
                  label="Comer"
                  value={stats.fullness}
                  icon="cookie"
                  fillColor="#F25C19"
                  active={careMode === 'feed'}
                  dark={isDarkStage}
                  onPress={() => {
                    haptic('select');
                    setCareMode((m) => (m === 'feed' ? 'pet' : 'feed'));
                  }}
                />
                <CircularNeedButton
                  label="Limpiar"
                  value={cleanliness}
                  icon="drop"
                  fillColor="#0EA5E9"
                  active={careMode === 'clean'}
                  alert={isDirty}
                  dark={isDarkStage}
                  onPress={() => {
                    haptic('select');
                    setScrubProgress(0);
                    setCareMode((m) => {
                      const next = m === 'clean' ? 'pet' : 'clean';
                      if (next === 'clean') {
                        setBubbleText('Yay, bubble bath! Rub me to scrub!');
                      }
                      return next;
                    });
                  }}
                />
                <CircularNeedButton
                  label={isSleeping ? 'Luz' : 'Dormir'}
                  value={stats.energy}
                  icon="moon"
                  fillColor="#6D4AFF"
                  active={isSleeping}
                  dark={isDarkStage}
                  onPress={handleSleepToggle}
                />
              </View>
            </View>
          </Reveal>

          {/* Barra evolutiva compacta debajo del cuarto */}
          <View style={[styles.growthBar, SHADOW.card]}>
            <View style={styles.growthRow}>
              {PET_STAGES.map((st, i) => {
                const isActual = i === petStage.index;
                const isSelected = displayedStage === st.id;
                const stCopy = stageCopyForShape(st.id, pet.bakiShape);
                return (
                  <PressableScale
                    key={st.id}
                    onPress={() => setPreviewStage(st.id === petStage.stage ? null : st.id)}
                    hapticKind="select"
                    scaleTo={0.94}
                    style={[styles.growthStep, isSelected && styles.growthStepSelected]}
                  >
                    <View
                      style={[
                        styles.growthDot,
                        i < petStage.index && { backgroundColor: THEME.green },
                        isActual && { backgroundColor: '#6D4AFF', transform: [{ scale: 1.25 }] },
                        isSelected && !isActual && { backgroundColor: '#FF7A3D', transform: [{ scale: 1.2 }] },
                      ]}
                    />
                    <Text
                      style={[
                        styles.growthLabel,
                        isActual && { color: '#6D4AFF', fontWeight: '800' },
                        isSelected && !isActual && { color: THEME.ink, fontWeight: '800' },
                      ]}
                    >
                      {stCopy.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
            <View style={styles.growthTrack}>
              <View style={[styles.growthFill, { width: `${Math.round(petStage.progress * 100)}%` }]} />
            </View>
            <Text style={styles.growthHint}>{displayedStageCopy.descEs}</Text>
          </View>

          {notice ? (
            <View style={styles.noticePill}>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}
        </View>

        {/* Columna derecha: Estudio & Tienda limpia (predeterminada) + Premios de racha */}
        <View style={isDesktopSplit ? styles.desktopRightCol : styles.mobileStack}>
          <View style={styles.sectionBar}>
            <PressableScale
              onPress={() => setRightTab('style')}
              hapticKind="select"
              scaleTo={0.96}
              style={[styles.sectionPill, rightTab === 'style' && styles.sectionPillActive]}
            >
              <FlatIcon name="palette" size={16} color={rightTab === 'style' ? '#FFFFFF' : THEME.ink2} />
              <Text style={[styles.sectionText, rightTab === 'style' && styles.sectionTextActive]}>
                Estilo & Tienda
              </Text>
            </PressableScale>
            <PressableScale
              onPress={() => setRightTab('gifts')}
              hapticKind="select"
              scaleTo={0.96}
              style={[styles.sectionPill, rightTab === 'gifts' && styles.sectionPillActive]}
            >
              <FlatIcon name="gift" size={16} color={rightTab === 'gifts' ? '#FFFFFF' : THEME.ink2} />
              <Text style={[styles.sectionText, rightTab === 'gifts' && styles.sectionTextActive]}>
                Premios de racha
              </Text>
              {hasGiftReady ? <View style={styles.redDot} /> : null}
            </PressableScale>
          </View>

          {rightTab === 'style' ? (
            <Reveal key="style" index={0}>
              <Card>
                <BakiCustomizer
                  pet={pet}
                  stage={petStage.stage}
                  xp={progress.xp}
                  coins={progress.coins}
                  bestStreak={Math.max(progress.streak, progress.bestStreak)}
                  unlockedItems={progress.unlockedBakiItems ?? []}
                  allowShapeChange={false}
                  onChange={(patch) => {
                    updatePet(patch);
                    triggerReaction('celebrate', 850);
                    setBubbleText('Looking awesome!');
                  }}
                  onBuyOrEquip={handleBuyOrEquip}
                />
              </Card>
            </Reveal>
          ) : (
            <Reveal key="gifts" index={0}>
              <Card>
                <StreakSurpriseGiftsSection
                  onNotice={(m) => {
                    triggerReaction('celebrate', 1300);
                    setNotice(m);
                  }}
                />
              </Card>
            </Reveal>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nameInput: {
    borderBottomWidth: 1.5,
    borderBottomColor: '#6D4AFF',
    paddingVertical: 0,
    minWidth: 140,
  },
  headerCoinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PASTEL.butter,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  headerCoinText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    fontWeight: '800',
    color: '#92400E',
  },
  stage: {
    borderRadius: 30,
    padding: 16,
    gap: 10,
    backgroundColor: PASTEL.violet,
    overflow: 'hidden',
    position: 'relative',
  },
  stageTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    zIndex: 3,
  },
  topLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topRightGroup: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  levelRingBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  levelNumOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelNumText: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    fontWeight: '800',
    color: THEME.ink,
  },
  stagePill: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 14,
  },
  stagePillTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    color: THEME.ink,
  },
  stagePillSub: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    fontWeight: '700',
    color: THEME.ink3,
  },
  pillDark: {
    backgroundColor: 'rgba(24,25,44,0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  iconCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lampTouch: {
    marginTop: -16,
    paddingHorizontal: 6,
    paddingBottom: 6,
  },
  lampCord: {
    width: 2.5,
    height: 22,
    borderRadius: 2,
    opacity: 0.7,
  },
  lampBulb: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  lampBulbOn: {
    backgroundColor: '#FEF08A',
    borderColor: '#F59E0B',
  },
  lampBulbOff: {
    backgroundColor: '#312E81',
    borderColor: '#818CF8',
  },
  stageCenter: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    zIndex: 2,
  },
  modeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  modeBannerText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0369A1',
  },
  bakiHeroWrap: {
    width: 236,
    height: 204,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  spongeFloat: {
    position: 'absolute',
    zIndex: 6,
  },
  flyingSnackBadge: {
    position: 'absolute',
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 7,
    shadowColor: '#181920',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  snackTray: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 20,
    padding: 12,
    gap: 9,
    zIndex: 3,
  },
  snackTrayTitle: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink,
  },
  snackCloseBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: THEME.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  snackChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  snackChip: {
    width: '30.5%',
    flexGrow: 1,
    alignItems: 'center',
    backgroundColor: THEME.fill,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 6,
    gap: 3,
  },
  snackChipName: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.ink,
  },
  snackPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  snackChipCost: {
    fontFamily: FONTS.extraBold,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#92400E',
  },
  careDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 24,
    paddingHorizontal: 10,
    paddingVertical: 11,
    zIndex: 3,
  },
  careDockDark: {
    backgroundColor: 'rgba(20,23,42,0.86)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  needCol: {
    alignItems: 'center',
    gap: 4,
    flex: 1,
  },
  needCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'rgba(24,25,32,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  needCircleDark: {
    backgroundColor: '#1E2238',
    borderColor: 'rgba(255,255,255,0.18)',
  },
  needLiquid: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  needLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  needPct: {
    fontFamily: FONTS.bold,
    fontSize: 10,
    fontWeight: '700',
    color: THEME.ink3,
  },
  careAlertDot: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  growthBar: {
    backgroundColor: THEME.surface,
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
    marginTop: 12,
  },
  growthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  growthStep: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
  },
  growthStepSelected: {
    backgroundColor: PASTEL.violet,
  },
  growthHint: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink2,
    textAlign: 'center',
    lineHeight: 16,
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    marginBottom: 4,
  },
  previewPillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: '#6D4AFF',
  },
  growthDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.border,
  },
  growthLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.ink3,
  },
  growthTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: THEME.fill2,
    overflow: 'hidden',
  },
  growthFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: '#6D4AFF',
  },
  noticePill: {
    backgroundColor: PASTEL.mint,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    marginTop: 10,
  },
  noticeText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.green,
    textAlign: 'center',
  },
  sectionBar: {
    flexDirection: 'row',
    gap: 8,
  },
  sectionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  sectionPillActive: {
    backgroundColor: '#181920',
    borderColor: '#181920',
  },
  sectionText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  sectionTextActive: {
    color: '#FFFFFF',
  },
  redDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF4B4B',
  },
  desktopSplit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  desktopLeftCol: {
    flex: 0.96,
    maxWidth: 460,
  },
  desktopRightCol: {
    flex: 1.24,
    gap: 12,
  },
  mobileStack: {
    gap: 14,
  },
});
