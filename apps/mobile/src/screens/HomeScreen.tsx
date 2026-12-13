import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { getUiLanguage, Text } from '../i18n';
import {
  accent,
  addDaysKey,
  CEFR_LEVEL_META,
  getDailyDrop,
  getDailyPractice,
  getDailyVoiceArenaTheme,
  isDuelUnlockedForLevel,
  seededShuffle,
  SPANGLISH_TRAPS,
  weekStartKey,
} from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame, type ActivityKind } from '../context/GameContext';
import { LEVEL_DIFFICULTY_ES } from '../components/GameIslands';
import { BakiBuddy, BakiSpeechBubble, type BakiState } from '../components/BakiBuddy';
import { BakiReactionStage } from '../components/BakiReactionStage';
import { FlatIcon, type FlatIconName } from '../components/FlatIcons';
import { OptionButton } from '../components/MultipleChoice';
import { AnimatedBar, haptic, PressableScale, Reveal } from '../components/motion';
import { Badge, Button, Card, ui, type IconName } from '../components/ui';
import { displayPetName, moodMessage } from '../game/pet';
import { sayEnglish } from '../services/neuralTts';
import { FONTS, PASTEL, RADIUS, SHADOW, THEME, TYPE, type GradientKey } from '../theme/colors';
import { eventMissions } from '../game/events';
import { LEAGUE_TIERS } from '../game/league';

const NATIVE = Platform.OS !== 'web';
const DAY_LABELS_ES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DAY_LABELS_EN = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const PATH_OFFSETS = [0, -54, -74, -22, 48, 66] as const;

export const KIND_META: Record<ActivityKind, { icon: IconName; label: string; gradient: GradientKey }> = {
  speaking: { icon: 'mic', label: 'Speaking', gradient: 'speaking' },
  listening: { icon: 'headphones', label: 'Listening', gradient: 'listening' },
  reading: { icon: 'book', label: 'Reading', gradient: 'reading' },
  writing: { icon: 'pen', label: 'Writing', gradient: 'writing' },
  daily: { icon: 'sparkle', label: 'Daily Drop', gradient: 'daily' },
  lesson: { icon: 'crown', label: 'Voice Arena', gradient: 'lesson' },
};

export const NEED_RINGS = {
  fullness: ['#FF8FA8', '#FF375F'] as const,
  energy: ['#C8F56A', '#5CD62E'] as const,
  happiness: ['#7FE0FF', '#20A4F3'] as const,
};

interface PathNodeDef {
  id: string;
  label: string;
  sub: string;
  icon: FlatIconName;
  color: string;
  soft: string;
  done: boolean;
  onPress: () => void;
}

/** Burbuja flotante "EMPEZAR" sobre el nodo activo estilo Duolingo. */
function StartBeacon({ label, color }: { label: string; color: string }) {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: -6, duration: 850, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(bob, { toValue: 0, duration: 850, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob]);

  return (
    <Animated.View style={[styles.beacon, { transform: [{ translateY: bob }] }]}>
      <Text style={[styles.beaconText, { color }]}>{label}</Text>
      <View style={styles.beaconArrow} />
    </Animated.View>
  );
}

/** Nodo circular táctil del camino serpenteante estilo Duolingo. */
function WindingPathNode({
  node,
  offsetX,
  isActive,
  showBaki,
  bakiSide,
  petProps,
}: {
  node: PathNodeDef;
  offsetX: number;
  isActive: boolean;
  showBaki: boolean;
  bakiSide: 'left' | 'right';
  petProps?: React.ReactNode;
}) {
  const circleBg = node.done ? THEME.green : isActive ? node.color : '#ECEAE4';
  const iconColor = node.done || isActive ? '#FFFFFF' : THEME.ink3;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isActive) {
      pulse.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(pulse, { toValue: 0, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isActive, pulse]);

  const haloScale = isActive ? pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.07] }) : 1;

  return (
    <View style={styles.pathRow}>
      {/* Baki acompañando al costado opuesto del nodo activo */}
      {showBaki ? (
        <View style={[styles.bakiBeside, bakiSide === 'left' ? { left: 4 } : { right: 4 }]}>
          {petProps}
        </View>
      ) : null}

      <View style={[styles.nodeAnchor, { transform: [{ translateX: offsetX }] }]}>
        {isActive ? <StartBeacon label={getUiLanguage() === 'en' ? 'START' : 'EMPEZAR'} color={node.color} /> : null}

        <PressableScale
          onPress={node.onPress}
          scaleTo={0.91}
          hapticKind="medium"
          accessibilityLabel={`${node.label}: ${node.sub}`}
          style={styles.nodePressable}
        >
          <Animated.View
            style={[
              styles.nodeHalo,
              isActive && {
                borderColor: node.color,
                borderWidth: 3.5,
                backgroundColor: node.soft,
                transform: [{ scale: haloScale }],
              },
              node.done && { borderColor: '#B8EBD4', borderWidth: 2.5, backgroundColor: PASTEL.mint },
            ]}
          >
            <View style={[styles.nodeCircle, { backgroundColor: circleBg }]}>
              <FlatIcon name={node.done ? 'check' : node.icon} size={28} color={iconColor} />
            </View>
          </Animated.View>
        </PressableScale>

        <View style={styles.nodeCaptionWrap}>
          <Text style={[styles.nodeTitle, isActive && { color: node.color }]} numberOfLines={1}>
            {node.label}
          </Text>
          <Text style={styles.nodeSub} numberOfLines={1}>
            {node.sub}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * Inicio estilo Duolingo × Headspace × Baki:
 * - Banner de unidad limpio y colorido arriba + semana de 7 puntos.
 * - Camino serpenteante centrado de nodos circulares táctiles con Baki acompañándote junto al paso activo.
 * - Accesos rápidos limpios abajo (Evento, Liga, Minijuegos, Spanglish) sobre fondo limpio sin puntos.
 */
export function HomeScreen() {
  const { width } = useWindowDimensions();
  const isDesktopGrid = width >= 820;
  const isWideDesktop = width >= 1220;
  const isUltraWide = width >= 1440;
  const { locale, babbleWithPip } = useAppState();
  const {
    pet,
    mood,
    progress,
    currentAccount,
    todayKey,
    todayActivities,
    setTab,
    openScreen,
    eventState,
    league,
    replayTutorial,
    petStage,
    mistakes,
    recordMistake,
    dailyQuests,
    claimDailyQuest,
    completeActivity,
    isDoneToday,
    markDoneToday,
  } = useGame();

  const SPANGLISH_DAILY_COUNT = 5;
  const spanglishDoneToday = isDoneToday('spanglish:daily');
  const [trapIdx, setTrapIdx] = useState(0);
  const [trapRight, setTrapRight] = useState(0);
  const [trapPicked, setTrapPicked] = useState<number | null>(null);
  const [trapOpen, setTrapOpen] = useState(false);
  const [bakiState, setBakiState] = useState<BakiState>('greet');
  const [greetIdx, setGreetIdx] = useState(0);
  const [dailyNotice, setDailyNotice] = useState<string | null>(null);

  const drop = useMemo(() => getDailyDrop(todayKey, progress.level), [todayKey, progress.level]);
  const practice = useMemo(() => getDailyPractice(todayKey, progress.level), [todayKey, progress.level]);
  const arenaTheme = useMemo(() => getDailyVoiceArenaTheme(todayKey, progress.level), [todayKey, progress.level]);
  const levelInfo = CEFR_LEVEL_META[progress.level];
  const petName = displayPetName(pet.name);
  const greeting = moodMessage(petName, mood, pet.catchphrase);

  const isEnUi = getUiLanguage() === 'en';
  const HOME_GREETINGS = useMemo(
    () =>
      isEnUi
        ? [
            currentAccount ? `Hi, ${currentAccount.playerName}! Ready for 5 min?` : 'Hi! Ready for today?',
            `Let’s tackle step ${Math.min(5, todayActivities.length + 1)}!`,
            `I’m ${petName} — tap a step to begin`,
          ]
        : [
            currentAccount ? `¡Hola, ${currentAccount.playerName}! ¿5 min hoy?` : '¡Hola! ¿Listo para hoy?',
            greeting.es,
            `¡Vamos por el paso ${Math.min(5, todayActivities.length + 1)}!`,
            `Soy ${petName}, toca un círculo para empezar`,
          ],
    [isEnUi, currentAccount, greeting.es, todayActivities.length, petName],
  );

  // Saludo animado al entrar a Inicio (con caja de texto, sin voz)
  useEffect(() => {
    setBakiState('greet');
    const t = setTimeout(() => setBakiState('idle'), 1300);
    return () => clearTimeout(t);
  }, []);

  const week = useMemo(() => {
    const monday = weekStartKey(todayKey);
    const labels = isEnUi ? DAY_LABELS_EN : DAY_LABELS_ES;
    return labels.map((label, i) => {
      const key = addDaysKey(monday, i);
      const active = (progress.activityLog[key]?.length ?? 0) > 0;
      return { key, label, active, isToday: key === todayKey };
    });
  }, [progress.activityLog, todayKey, isEnUi]);

  const speakingDoneToday = isDoneToday(`speaking:${practice.speaking.id}`) || todayActivities.some((a) => a.kind === 'speaking');
  const listeningDoneToday = isDoneToday(`listening:${practice.listening.id}`) || todayActivities.some((a) => a.kind === 'listening');
  const readingDoneToday = isDoneToday(`reading:${practice.reading.id}`) || todayActivities.some((a) => a.kind === 'reading') || todayActivities.some((a) => a.kind === 'writing');
  const arenaDoneToday = isDoneToday('arena:daily') || todayActivities.some((a) => a.kind === 'lesson');

  const notifyAlreadyDone = (label: string) => {
    haptic('light');
    setDailyNotice(`¡Ya completaste «${label}» hoy! Mañana llega un reto nuevo.`);
  };

  const pathNodes: PathNodeDef[] = [
    {
      id: 'word',
      label: 'Palabra del día',
      sub: `“${drop.featured.term}”`,
      icon: 'chest',
      color: '#6D4AFF',
      soft: PASTEL.violet,
      done: todayActivities.some((a) => a.kind === 'daily'),
      onPress: () => {
        setDailyNotice(null);
        setTab('daily');
      },
    },
    {
      id: 'speaking',
      label: `Habla con ${petName}`,
      sub: practice.speaking.title,
      icon: 'mic',
      color: '#FF7A3D',
      soft: PASTEL.peach,
      done: speakingDoneToday,
      onPress: () => {
        if (speakingDoneToday) {
          notifyAlreadyDone(`Habla con ${petName}`);
          return;
        }
        setDailyNotice(null);
        openScreen({ name: 'speaking', topicId: practice.speaking.id });
      },
    },
    {
      id: 'listening',
      label: 'Escucha',
      sub: practice.listening.title,
      icon: 'headphones',
      color: '#1B6EF3',
      soft: PASTEL.sky,
      done: listeningDoneToday,
      onPress: () => {
        if (listeningDoneToday) {
          notifyAlreadyDone('Escucha');
          return;
        }
        setDailyNotice(null);
        openScreen({ name: 'listening', trackId: practice.listening.id });
      },
    },
    {
      id: 'reading',
      label: 'Lectura',
      sub: practice.reading.title,
      icon: 'book',
      color: '#22B07D',
      soft: PASTEL.mint,
      done: readingDoneToday,
      onPress: () => {
        if (readingDoneToday) {
          notifyAlreadyDone('Lectura');
          return;
        }
        setDailyNotice(null);
        openScreen({ name: 'reading', passageId: practice.reading.id });
      },
    },
    {
      id: 'arena',
      label: 'Voice Arena',
      sub: arenaTheme,
      icon: 'crown',
      color: '#EE428A',
      soft: PASTEL.blush,
      done: arenaDoneToday,
      onPress: () => {
        if (arenaDoneToday) {
          notifyAlreadyDone('Voice Arena');
          return;
        }
        setDailyNotice(null);
        openScreen({ name: 'lesson' });
      },
    },
    {
      id: 'worlds',
      label: 'Explorar islas',
      sub: `Nivel ${progress.level} · 1 isla/día`,
      icon: 'compass',
      color: '#F2A318',
      soft: PASTEL.butter,
      done: false,
      onPress: () => {
        setDailyNotice(null);
        setTab('practice');
      },
    },
  ];

  const doneCount = pathNodes.slice(0, 5).filter((n) => n.done).length;
  const activeIdx = Math.max(0, pathNodes.findIndex((n) => !n.done));

  const levelTraps = useMemo(() => {
    const matching = SPANGLISH_TRAPS.filter((t) => t.level === progress.level);
    const pool = matching.length > 0 ? matching : SPANGLISH_TRAPS;
    return seededShuffle(pool, `spanglish-day-${todayKey}-${progress.level}`).slice(0, SPANGLISH_DAILY_COUNT);
  }, [progress.level, todayKey]);
  const currentTrapRaw = levelTraps[trapIdx % levelTraps.length]!;
  const currentTrap = useMemo(() => {
    const indexed = currentTrapRaw.options.map((text, idx) => ({
      text,
      isAnswer: idx === currentTrapRaw.answerIndex,
    }));
    const mixed = seededShuffle(indexed, `home-trap-${currentTrapRaw.id}-${trapIdx}`);
    return {
      ...currentTrapRaw,
      options: mixed.map((m) => m.text),
      answerIndex: mixed.findIndex((m) => m.isAnswer),
    };
  }, [currentTrapRaw, trapIdx]);
  const league_tier = LEAGUE_TIERS[league.tier] ?? LEAGUE_TIERS[0]!;
  const activeNode = pathNodes[activeIdx] ?? pathNodes[0]!;

  const tapBaki = () => {
    setGreetIdx((i) => (i + 1) % HOME_GREETINGS.length);
    setBakiState('greet');
    setTimeout(() => setBakiState('idle'), 1100);
  };

  return (
    <View style={ui.screen}>
      {/* Banner de unidad estilo Duolingo (sólido, limpio y alegre) */}
      <Reveal index={0}>
        <View style={[styles.unitBanner, isDesktopGrid && styles.unitBannerDesktop]}>
          <View style={styles.unitBannerTop}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[styles.unitTitle, isDesktopGrid && styles.unitTitleDesktop]}>
                {currentAccount ? `Hola, ${currentAccount.playerName}` : 'Tu ruta diaria'}
              </Text>
              <Text style={[styles.unitSub, isDesktopGrid && { fontSize: 14.5 }]}>
                {levelInfo.titleEs} · {LEVEL_DIFFICULTY_ES[progress.level]} · Cambia cada día
              </Text>
            </View>
            <PressableScale onPress={() => setTab('practice')} hapticKind="select" style={styles.unitGuideBtn}>
              <FlatIcon name="book" size={isDesktopGrid ? 20 : 18} color="#FFFFFF" />
              <Text style={[styles.unitProgressText, isDesktopGrid && { fontSize: 15.5 }]}>{doneCount}/5</Text>
            </PressableScale>
          </View>

          {/* Acción directa principal para orientación instantánea */}
          <PressableScale
            onPress={activeNode.onPress}
            scaleTo={0.98}
            hapticKind="medium"
            style={[styles.nextStepBar, isDesktopGrid && styles.nextStepBarDesktop]}
          >
            <View style={[styles.nextStepIcon, isDesktopGrid && { width: 46, height: 46, borderRadius: 16 }]}>
              <FlatIcon name={activeNode.icon} size={isDesktopGrid ? 21 : 17} color="#6D4AFF" />
            </View>
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={[styles.nextStepKicker, isDesktopGrid && { fontSize: 11.5 }]}>SIGUIENTE PASO</Text>
              <Text style={[styles.nextStepTitle, isDesktopGrid && { fontSize: 17.5 }]} numberOfLines={1}>
                {activeNode.label} · {activeNode.sub}
              </Text>
            </View>
            <View style={[styles.nextStepGo, isDesktopGrid && { width: 40, height: 40, borderRadius: 20 }]}>
              <FlatIcon name="play" size={isDesktopGrid ? 16 : 13} color="#FFFFFF" />
            </View>
          </PressableScale>

          {/* Tira semanal de 7 puntos integrada */}
          <View style={[styles.weekRow, isDesktopGrid && { paddingVertical: 11, paddingHorizontal: 18 }]}>
            {week.map((d) => (
              <View key={d.key} style={styles.weekCol}>
                <Text style={[styles.weekLetter, isDesktopGrid && { fontSize: 12 }, d.isToday && styles.weekLetterToday]}>
                  {d.label}
                </Text>
                <View
                  style={[
                    styles.weekDot,
                    isDesktopGrid && { width: 28, height: 28, borderRadius: 14 },
                    d.active && styles.weekDotLit,
                    d.isToday && !d.active && styles.weekDotToday,
                  ]}
                >
                  {d.active ? <FlatIcon name="check" size={isDesktopGrid ? 14 : 11} color="#181920" /> : null}
                </View>
              </View>
            ))}
          </View>
        </View>
      </Reveal>

      {dailyNotice ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            backgroundColor: '#EAFBF1',
            borderWidth: 1.5,
            borderColor: '#B5EAD0',
            borderRadius: 18,
            paddingHorizontal: 14,
            paddingVertical: 11,
          }}
        >
          <FlatIcon name="check-circle" size={18} color={THEME.green} />
          <Text style={{ flex: 1, fontFamily: FONTS.bold, fontSize: 13.5, color: '#147A52' }}>
            {dailyNotice}
          </Text>
          <PressableScale onPress={() => setDailyNotice(null)} hapticKind="light">
            <FlatIcon name="close" size={15} color="#147A52" />
          </PressableScale>
        </View>
      ) : null}

      {/* En escritorio: cuadrícula limpia de 2 columnas sin saturar; en móvil: camino serpenteante estilo Duolingo */}
      <Reveal index={1}>
        {isDesktopGrid ? (
          <View style={styles.desktopPathGrid}>
            {pathNodes.map((node, idx) => {
              const isActive = idx === activeIdx;
              return (
                <PressableScale
                  key={node.id}
                  onPress={node.onPress}
                  scaleTo={0.97}
                  hapticKind="medium"
                  style={[
                    styles.desktopMissionCard,
                    isUltraWide && styles.desktopMissionCard3Col,
                    isActive && { borderColor: node.color, backgroundColor: '#FFFFFF' },
                    node.done && { borderColor: '#B8EBD4', backgroundColor: '#F6FDF9' },
                  ]}
                >
                  <View
                    style={[
                      styles.desktopMissionIcon,
                      { backgroundColor: node.done ? THEME.green : isActive ? node.color : node.soft },
                    ]}
                  >
                    <FlatIcon
                      name={node.done ? 'check' : node.icon}
                      size={25}
                      color={node.done || isActive ? '#FFFFFF' : node.color}
                    />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={ui.rowBetween}>
                      <Text style={styles.desktopMissionStep}>{idx < 5 ? `PASO ${idx + 1}` : 'MAPA'}</Text>
                      {node.done ? (
                        <View style={[styles.desktopStatusPill, { backgroundColor: PASTEL.mint }]}>
                          <Text style={[styles.desktopStatusText, { color: THEME.green }]}>Listo</Text>
                        </View>
                      ) : isActive ? (
                        <View style={[styles.desktopStatusPill, { backgroundColor: node.soft }]}>
                          <Text style={[styles.desktopStatusText, { color: node.color }]}>Ahora</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.desktopMissionTitle} numberOfLines={1}>
                      {node.label}
                    </Text>
                    <Text style={styles.desktopMissionSub} numberOfLines={1}>
                      {node.sub}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        ) : (
          <View style={styles.windingPath}>
            {pathNodes.map((node, idx) => {
              const offsetScale = width < 380 ? 0.68 : 1;
              const rawOffset = PATH_OFFSETS[idx % PATH_OFFSETS.length]!;
              const isActive = idx === activeIdx;
              const baseOffset = isActive && rawOffset === 0 ? -56 : rawOffset;
              const offset = Math.round(baseOffset * offsetScale);
              const bakiSide = offset <= 0 ? 'right' : 'left';
              return (
                <WindingPathNode
                  key={node.id}
                  node={node}
                  offsetX={offset}
                  isActive={isActive}
                  showBaki={isActive && !isWideDesktop}
                  bakiSide={bakiSide}
                  petProps={
                    <View style={styles.bakiCompanion}>
                      <BakiSpeechBubble
                        text={HOME_GREETINGS[greetIdx]!}
                        pointer="bottom"
                        style={{ maxWidth: width < 380 ? 116 : 138, marginBottom: 4 }}
                      />
                      <BakiBuddy
                        config={pet}
                        stage={petStage.stage}
                        mood={bakiState === 'greet' ? 'celebrate' : mood}
                        state={bakiState}
                        size={width < 380 ? 76 : 90}
                        showVoiceDots={false}
                        onTap={tapBaki}
                      />
                    </View>
                  }
                />
              );
            })}
          </View>
        )}
      </Reveal>

      {/* En móvil / pantallas sin panel derecho: Bóveda de Errores y Misiones del día compactas */}
      {!isWideDesktop && (mistakes.length > 0 || dailyQuests.some((q) => !q.claimed)) ? (
        <Reveal index={1}>
          <View style={{ gap: 10 }}>
            {mistakes.length > 0 ? (
              <PressableScale
                onPress={() => openScreen({ name: 'mistakes' })}
                scaleTo={0.98}
                hapticKind="select"
                style={styles.vaultBanner}
              >
                <View style={styles.vaultIcon}>
                  <FlatIcon name="shield" size={18} color="#FF7A3D" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.vaultTitle}>Bóveda de Errores</Text>
                  <Text style={styles.vaultSub}>
                    Tienes {mistakes.length} {mistakes.length === 1 ? 'fallo' : 'fallos'} listos para dominar (+XP)
                  </Text>
                </View>
                <FlatIcon name="chevron-right" size={16} color="#D95D22" />
              </PressableScale>
            ) : null}

            <View style={styles.questBox}>
              <View style={ui.rowBetween}>
                <View style={ui.row}>
                  <FlatIcon name="trophy" size={16} color="#6D4AFF" />
                  <Text style={styles.questBoxTitle}>Misiones del día</Text>
                </View>
                <Text style={styles.questBoxCount}>
                  {dailyQuests.filter((q) => q.done).length}/{dailyQuests.length}
                </Text>
              </View>
              {dailyQuests.map((q) => (
                <View key={q.id} style={{ gap: 5 }}>
                  <View style={ui.rowBetween}>
                    <Text style={styles.questLine} numberOfLines={1}>
                      {getUiLanguage() === 'en' ? q.titleEn : q.titleEs}
                    </Text>
                    {q.done && !q.claimed ? (
                      <PressableScale
                        onPress={() => {
                          haptic('success');
                          claimDailyQuest(q.id);
                        }}
                        scaleTo={0.94}
                        style={styles.questClaimBtn}
                      >
                        <Text style={styles.questClaimText}>Cobrar +{q.rewardCoins}</Text>
                      </PressableScale>
                    ) : (
                      <Text style={[styles.questMeta, q.claimed && { color: THEME.green }]}>
                        {q.claimed ? 'Cobrada ✓' : `${q.current}/${q.target}`}
                      </Text>
                    )}
                  </View>
                  <AnimatedBar
                    value={q.target > 0 ? q.current / q.target : 0}
                    colors={q.done ? [THEME.green, THEME.green] : ['#6D4AFF', '#6D4AFF']}
                    height={6}
                    track="#ECEAF3"
                  />
                </View>
              ))}
            </View>
          </View>
        </Reveal>
      ) : null}

      {/* Extras rápidos: cuadrícula limpia con Duelo 1v1, Evento, Liga, Minijuegos y Spanglish */}
      <Reveal index={2}>
        <View style={ui.rowBetween}>
          <Text style={[TYPE.title2, { paddingHorizontal: 2 }]}>Retos extra</Text>
          <PressableScale
            onPress={() => openScreen({ name: 'duel' })}
            scaleTo={0.96}
            hapticKind="select"
            style={[
              styles.duelQuickPill,
              !isDuelUnlockedForLevel(progress.level) && { backgroundColor: '#ECEAF3' },
            ]}
          >
            <FlatIcon
              name={isDuelUnlockedForLevel(progress.level) ? 'bolt' : 'lock'}
              size={14}
              color={isDuelUnlockedForLevel(progress.level) ? '#FFFFFF' : THEME.ink3}
            />
            <Text
              style={[
                styles.duelQuickText,
                !isDuelUnlockedForLevel(progress.level) && { color: THEME.ink2 },
              ]}
            >
              {isDuelUnlockedForLevel(progress.level) ? `Duelo 1v1 · ${progress.level}` : 'Duelo 1v1 · B1+'}
            </Text>
          </PressableScale>
        </View>
      </Reveal>
      <Reveal index={3}>
        <View style={[styles.moreGrid, isDesktopGrid && styles.moreGridDesktop]}>
          <PressableScale
            onPress={() => openScreen({ name: 'event' })}
            scaleTo={0.96}
            style={[styles.extraTile, isDesktopGrid && styles.extraTileDesktop, { backgroundColor: PASTEL.peach }]}
          >
            <View style={styles.extraIcon}>
              <FlatIcon name="sparkle" size={20} color={accent.coral.solid} />
            </View>
            <Text style={styles.extraTitle} numberOfLines={1}>
              {eventState.event.titleEs}
            </Text>
            <View style={styles.liveDots}>
              {eventMissions(eventState.event, eventState.progress).map((m) => (
                <View key={m.id} style={[styles.liveDot, m.done && { backgroundColor: THEME.green }]} />
              ))}
            </View>
          </PressableScale>

          <PressableScale
            onPress={() => openScreen({ name: 'league' })}
            scaleTo={0.96}
            style={[styles.extraTile, isDesktopGrid && styles.extraTileDesktop, { backgroundColor: PASTEL.butter }]}
          >
            <View style={styles.extraIcon}>
              <FlatIcon name="trophy" size={20} color={accent.gold.solid} />
            </View>
            <Text style={styles.extraTitle} numberOfLines={1}>
              Liga {progress.level === 'C1' || progress.level === 'C2' ? 'C1+C2' : progress.level === 'B1' || progress.level === 'B2' ? 'B1+B2' : 'A1+A2'}
            </Text>
            <Text style={styles.extraSub}>{league.weekXp} XP semana</Text>
          </PressableScale>

          <PressableScale
            onPress={() => openScreen({ name: 'minigame' })}
            scaleTo={0.96}
            style={[styles.extraTile, isDesktopGrid && styles.extraTileDesktop, { backgroundColor: PASTEL.violet }]}
          >
            <View style={styles.extraIcon}>
              <FlatIcon name="game" size={20} color="#6D4AFF" />
            </View>
            <Text style={styles.extraTitle}>Minijuegos</Text>
            <Text style={styles.extraSub}>Gana estrellas</Text>
          </PressableScale>

          <PressableScale
            onPress={() => setTrapOpen((v) => !v)}
            scaleTo={0.96}
            style={[
              styles.extraTile,
              isDesktopGrid && styles.extraTileDesktop,
              { backgroundColor: PASTEL.mint },
              trapOpen && { borderWidth: 2, borderColor: THEME.green },
            ]}
          >
            <View style={[styles.extraIcon, spanglishDoneToday && { backgroundColor: THEME.green }]}>
              <FlatIcon name={spanglishDoneToday ? 'check' : 'bolt'} size={20} color={spanglishDoneToday ? '#FFFFFF' : THEME.green} />
            </View>
            <Text style={styles.extraTitle}>Spanglish</Text>
            <Text style={styles.extraSub}>
              {spanglishDoneToday ? 'Hecho hoy ✓' : trapOpen ? 'Cerrar' : `${SPANGLISH_DAILY_COUNT} retos hoy`}
            </Text>
          </PressableScale>
        </View>
      </Reveal>

      {trapOpen ? (
        <Reveal index={0}>
          {spanglishDoneToday ? (
            <View style={[styles.trapCard, { alignItems: 'center', gap: 10, paddingVertical: 20 }]}>
              <BakiReactionStage kind="perfect" pet={pet} stage={petStage.stage} variant="hero" />
              <Badge label="Completado hoy · 5/5" color={THEME.green} bg={PASTEL.mint} icon="checkmark-circle" />
              <Text style={styles.trapTitle}>¡Spanglish de hoy dominado!</Text>
              <Text style={[TYPE.subhead, { textAlign: 'center' }]}>
                Ya completaste tus {SPANGLISH_DAILY_COUNT} retos de Spanglish hoy. Mañana llegan 5 expresiones nuevas.
              </Text>
              <Button label="Cerrar" small variant="secondary" onPress={() => setTrapOpen(false)} />
            </View>
          ) : (
          <View style={styles.trapCard}>
            <View style={styles.trapHead}>
              <View style={styles.trapHeadIcon}>
                <FlatIcon name="bolt" size={20} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.trapTitle}>Cazador de Spanglish</Text>
                <Text style={styles.trapSub}>
                  Reto {Math.min(trapIdx + 1, levelTraps.length)} de {levelTraps.length} · Elige cómo lo diría un nativo
                </Text>
              </View>
              <Badge label={currentTrap.level} bg="#FFFFFF" color="#6D4AFF" />
            </View>

            {/* Barra segmentada estilo Modo Quiz Kahoot×Duolingo */}
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {levelTraps.map((lt, sIdx) => (
                <View
                  key={lt.id}
                  style={{
                    flex: sIdx === trapIdx ? 1.5 : 1,
                    height: sIdx === trapIdx ? 8 : 6,
                    borderRadius: 999,
                    backgroundColor:
                      sIdx < trapIdx ? THEME.green : sIdx === trapIdx ? '#6D4AFF' : '#E9E6F2',
                  }}
                />
              ))}
            </View>

            <View style={styles.trapWrongBox}>
              <View style={styles.trapTagRow}>
                <FlatIcon name="close-circle" size={16} color={THEME.red} />
                <Text style={styles.trapWrongLabel}>Evita decir</Text>
              </View>
              <Text style={styles.trapWrongText}>“{currentTrap.spanglishSentence}”</Text>
            </View>

            <View style={{ gap: 9 }}>
              {currentTrap.options.map((opt, idx) => {
                const isAnswer = idx === currentTrap.answerIndex;
                const state =
                  trapPicked === null
                    ? 'idle'
                    : trapPicked === idx
                      ? isAnswer
                        ? 'right'
                        : 'wrong'
                      : isAnswer
                        ? 'reveal'
                        : 'idle';
                return (
                  <OptionButton
                    key={opt}
                    index={idx}
                    label={opt}
                    state={state}
                    disabled={trapPicked !== null}
                    onPress={() => {
                      setTrapPicked(idx);
                      if (idx === currentTrap.answerIndex) {
                        setTrapRight((c) => c + 1);
                      } else {
                        recordMistake({
                          source: 'spanglish',
                          q: `Spanglish · Evita “${currentTrap.spanglishSentence}”. ¿Cómo lo diría un nativo?`,
                          opts: currentTrap.options,
                          a: currentTrap.answerIndex,
                          why: `${currentTrap.naturalSentence} — ${currentTrap.whyEs}`,
                          speak: currentTrap.naturalSentence,
                        });
                      }
                    }}
                  />
                );
              })}
            </View>

            {trapPicked !== null ? (
              <View style={styles.trapExplainBox}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <BakiReactionStage
                    kind={trapPicked === currentTrap.answerIndex ? 'passed' : 'mistake'}
                    pet={pet}
                    stage={petStage.stage}
                    variant="compact"
                    replayKey={trapIdx * 10 + trapPicked}
                  />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={ui.rowBetween}>
                      <View style={[ui.row, { flex: 1 }]}>
                        <FlatIcon name="check-circle" size={18} color={THEME.green} />
                        <Text style={styles.trapNaturalText}>{currentTrap.naturalSentence}</Text>
                      </View>
                      <PressableScale
                        onPress={() => sayEnglish(currentTrap.naturalSentence, locale)}
                        hapticKind="light"
                        style={styles.listenMiniBtn}
                      >
                        <FlatIcon name="volume" size={15} color={THEME.green} />
                        <Text style={styles.listenMiniText}>Escuchar</Text>
                      </PressableScale>
                    </View>
                    <Text style={TYPE.footnote}>{currentTrap.whyEs}</Text>
                  </View>
                </View>
                <Button
                  label={trapIdx + 1 >= levelTraps.length ? 'Terminar reto de hoy' : 'Siguiente reto'}
                  icon={trapIdx + 1 >= levelTraps.length ? 'checkmark-circle' : 'arrow-right'}
                  small
                  onPress={() => {
                    if (trapIdx + 1 >= levelTraps.length) {
                      const pct = Math.round((trapRight / Math.max(1, levelTraps.length)) * 100);
                      markDoneToday('spanglish:daily');
                      completeActivity({
                        kind: 'daily',
                        title: `Cazador de Spanglish (${levelTraps.length}/${levelTraps.length})`,
                        score: pct,
                      });
                      setTrapPicked(null);
                      setTrapIdx(0);
                      setTrapRight(0);
                    } else {
                      setTrapPicked(null);
                      setTrapIdx((i) => i + 1);
                    }
                  }}
                />
              </View>
            ) : null}
          </View>
          )}
        </Reveal>
      ) : null}

      <PressableScale
        onPress={replayTutorial}
        hapticKind="select"
        style={{ alignSelf: 'center', paddingVertical: 8, paddingHorizontal: 16 }}
      >
        <Text style={{ fontFamily: FONTS.bold, color: THEME.ink3, fontWeight: '700', fontSize: 13.5 }}>
          Ver guía rápida
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  unitBanner: {
    backgroundColor: '#6D4AFF',
    borderRadius: 28,
    padding: 18,
    gap: 14,
  },
  unitBannerDesktop: {
    borderRadius: 32,
    padding: 26,
    gap: 18,
  },
  unitBannerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  unitTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  unitTitleDesktop: {
    fontSize: 31,
    letterSpacing: -0.5,
  },
  unitSub: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.84)',
  },
  unitGuideBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 18,
  },
  unitProgressText: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
  },
  weekCol: { alignItems: 'center', gap: 4 },
  weekLetter: { fontFamily: FONTS.bold, fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.75)' },
  weekLetterToday: { color: '#FFCA3A', fontWeight: '800' },
  weekDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDotLit: { backgroundColor: '#FFCA3A' },
  weekDotToday: { borderWidth: 2, borderColor: '#FFCA3A' },
  windingPath: {
    paddingVertical: 14,
    gap: 22,
  },
  pathRow: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 116,
  },
  nodeAnchor: {
    alignItems: 'center',
    gap: 6,
  },
  beacon: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
    marginBottom: 4,
    ...SHADOW.card,
  },
  beaconText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  beaconArrow: {
    position: 'absolute',
    bottom: -5,
    alignSelf: 'center',
    left: '50%',
    marginLeft: -5,
    width: 10,
    height: 10,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1.5,
    borderBottomWidth: 1.5,
    borderColor: THEME.hairline,
    transform: [{ rotate: '45deg' }],
  },
  nodePressable: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeHalo: {
    width: 92,
    height: 92,
    borderRadius: 46,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  nodeCircle: {
    width: 74,
    height: 74,
    borderRadius: 37,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeCaptionWrap: {
    alignItems: 'center',
    maxWidth: 170,
  },
  nodeTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 14.5,
    fontWeight: '800',
    color: THEME.ink,
    textAlign: 'center',
  },
  nodeSub: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink2,
    textAlign: 'center',
  },
  bakiBeside: {
    position: 'absolute',
    top: 8,
    zIndex: 4,
  },
  bakiCompanion: {
    alignItems: 'center',
  },
  bakiMiniTag: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: THEME.hairline,
    marginTop: -6,
  },
  bakiMiniTagText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    color: THEME.ink,
  },
  moreGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  moreGridDesktop: { flexWrap: 'nowrap', gap: 12 },
  extraTile: {
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: 24,
    padding: 15,
    gap: 6,
  },
  extraTileDesktop: {
    flexBasis: 0,
    flex: 1,
    padding: 20,
    borderRadius: 26,
    gap: 8,
  },
  nextStepBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingVertical: 11,
    paddingHorizontal: 13,
  },
  nextStepBarDesktop: {
    borderRadius: 24,
    paddingVertical: 15,
    paddingHorizontal: 18,
    gap: 15,
  },
  nextStepIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextStepKicker: {
    fontFamily: FONTS.extraBold,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.7,
    color: '#6D4AFF',
  },
  nextStepTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    fontWeight: '700',
    color: THEME.ink,
  },
  nextStepGo: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6D4AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopPathGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  desktopMissionCard: {
    flexBasis: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 19,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  desktopMissionCard3Col: {
    flexBasis: '31.5%',
  },
  desktopMissionIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopMissionStep: {
    fontFamily: FONTS.extraBold,
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: THEME.ink3,
  },
  desktopMissionTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  desktopMissionSub: {
    fontFamily: FONTS.semi,
    fontSize: 13.5,
    color: THEME.ink2,
  },
  desktopStatusPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  desktopStatusText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
  },
  extraIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  extraTitle: { fontFamily: FONTS.displaySemi, fontSize: 15.5, fontWeight: '600', color: THEME.ink },
  extraSub: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: THEME.ink2 },
  liveDots: { flexDirection: 'row', gap: 4, marginTop: 4 },
  liveDot: { flex: 1, height: 6, borderRadius: 3, backgroundColor: 'rgba(24,25,32,0.12)' },
  trapCard: {
    gap: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 18,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  trapHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PASTEL.violet,
    borderRadius: 20,
    padding: 12,
  },
  trapHeadIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    backgroundColor: '#6D4AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trapTitle: { fontFamily: FONTS.displaySemi, fontSize: 17, fontWeight: '600', color: THEME.ink },
  trapSub: { fontFamily: FONTS.semi, fontSize: 12.5, color: THEME.ink2 },
  trapWrongBox: { gap: 4, backgroundColor: PASTEL.blush, padding: 14, borderRadius: 18 },
  trapTagRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  trapWrongLabel: { fontFamily: FONTS.extraBold, fontSize: 11.5, color: THEME.red },
  trapWrongText: { fontFamily: FONTS.bold, fontSize: 16, fontWeight: '700', color: '#A32037', fontStyle: 'italic' },
  trapExplainBox: { gap: 10, padding: 14, borderRadius: 18, backgroundColor: PASTEL.mint },
  trapNaturalText: { flex: 1, fontFamily: FONTS.extraBold, fontSize: 15, fontWeight: '800', color: THEME.green },
  listenMiniBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#FFFFFF', paddingHorizontal: 11, paddingVertical: 6, borderRadius: RADIUS.pill },
  listenMiniText: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: THEME.green },
  vaultBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PASTEL.peach,
    borderRadius: 22,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#FFD8BD',
  },
  vaultIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaultTitle: { fontFamily: FONTS.displayBold, fontSize: 15.5, fontWeight: '700', color: THEME.ink },
  vaultSub: { fontFamily: FONTS.semi, fontSize: 12.5, color: '#9E4315' },
  questBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 15,
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  questBoxTitle: { fontFamily: FONTS.displayBold, fontSize: 15.5, fontWeight: '700', color: THEME.ink },
  questBoxCount: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: '#6D4AFF' },
  questLine: { flex: 1, fontFamily: FONTS.bold, fontSize: 13, color: THEME.ink },
  questMeta: { fontFamily: FONTS.extraBold, fontSize: 12, color: THEME.ink3 },
  questClaimBtn: {
    backgroundColor: THEME.green,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  questClaimText: { fontFamily: FONTS.extraBold, fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' },
  duelQuickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EE428A',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  duelQuickText: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: '#FFFFFF' },
});
