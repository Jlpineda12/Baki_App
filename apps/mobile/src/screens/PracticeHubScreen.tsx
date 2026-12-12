import React, { useMemo, useState } from 'react';
import { Modal, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { getUiLanguage, Text } from '../i18n';
import { FlatIcon, resolveFlatIcon, type FlatIconName } from '../components/FlatIcons';
import { BakiBuddy, BakiSpeechBubble } from '../components/BakiBuddy';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { LinearGradient } from 'expo-linear-gradient';
import {
  CEFR_LEVEL_META,
  CEFR_LEVELS,
  completedIslandToday,
  LISTENING_TRACKS,
  PLACEMENT_QUESTIONS,
  QUICK_ROLEPLAY_MISSIONS,
  READING_PASSAGES,
  scorePlacementTest,
  SPEAKING_TOPICS,
  UNIT_STEPS,
  unitLockState,
  unitsForLevel,
  unitStars,
  WRITING_PROMPTS,
  type PlacementResult,
  type PracticeLevel,
  type QuickRoleplayMission,
} from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { SCENE_META, unitSceneTheme } from '../game/unitScenes';
import { useGame, type ActivityKind, type Screen } from '../context/GameContext';
import {
  BIOME_PALETTES,
  FloatingIslandQuestNode,
  IslandSkyBackdrop,
  SkyBridgeConnector,
  WorldBiomeHeader,
  type IslandBiomeKey,
} from '../components/GameIslands';
import { OptionButton } from '../components/MultipleChoice';
import { AnimatedBar, PressableScale, Reveal } from '../components/motion';
import {
  Badge,
  Button,
  Card,
  Chip,
  Eyebrow,
  LargeTitle,
  Title,
  ui,
} from '../components/ui';
import { playSfx } from '../services/sfx';
import { sayEnglish } from '../services/neuralTts';
import { RoleplayChat } from '../components/RoleplayChat';
import { FONTS, GRADIENTS, PASTEL, RADIUS, SHADOW, THEME, TYPE } from '../theme/colors';

const ISLAND_OFFSETS = [0, -56, -70, -14, 52, 68, 16, -48, -66, -12, 50, 0] as const;
const ISLAND_COLORS = [
  { solid: '#22B07D', soft: PASTEL.mint },
  { solid: '#6D4AFF', soft: PASTEL.violet },
  { solid: '#FF7A3D', soft: PASTEL.peach },
  { solid: '#1B6EF3', soft: PASTEL.sky },
  { solid: '#EE428A', soft: PASTEL.blush },
  { solid: '#F2A318', soft: PASTEL.butter },
] as const;
const ISLAND_ICONS: readonly FlatIconName[] = [
  'sparkle',
  'heart',
  'home',
  'sun',
  'compass',
  'cup',
  'chest',
  'moon',
  'game',
  'map',
  'bolt',
  'trophy',
];

const LEVEL_FILTERS: readonly PracticeLevel[] = CEFR_LEVELS;

type HubCategory =
  | 'topics'
  | 'speaking'
  | 'listening'
  | 'reading'
  | 'writing'
  | 'roleplay'
  | 'placement';

const HUB_WORLDS: Array<{
  id: HubCategory;
  label: string;
  biome: IslandBiomeKey;
  mcIcon: string;
}> = [
  { id: 'topics', label: 'Islas Tema', biome: 'topics', mcIcon: 'island' },
  { id: 'speaking', label: 'Isla Voz', biome: 'speaking', mcIcon: 'microphone-variant' },
  { id: 'listening', label: 'Isla Oído', biome: 'listening', mcIcon: 'headphones-settings' },
  { id: 'reading', label: 'Isla Lectura', biome: 'reading', mcIcon: 'book-open-page-variant' },
  { id: 'writing', label: 'Isla Pluma', biome: 'writing', mcIcon: 'fountain-pen-tip' },
  { id: 'roleplay', label: 'Roleplay IA', biome: 'roleplay', mcIcon: 'drama-masks' },
];

interface IslandItem {
  id: string;
  emoji: string;
  title: string;
  level: PracticeLevel;
  sub: string;
  xpReward: number;
  screen: Screen;
}

export function PracticeHubScreen() {
  const { width } = useWindowDimensions();
  const isDesktopGrid = width >= 820;
  const { locale } = useAppState();
  const {
    progress,
    setLevel,
    openScreen,
    completeActivity,
    todayKey,
    pet,
    petStage,
    isDoneToday,
    markDoneToday,
    countDoneToday,
  } = useGame();
  const [activeTab, setActiveTab] = useState<HubCategory>('topics');
  const [lockedHint, setLockedHint] = useState<string | null>(null);
  const [levelPickerOpen, setLevelPickerOpen] = useState(false);
  const [guideChapterIdx, setGuideChapterIdx] = useState<number | null>(null);

  const completedTitles = useMemo(() => {
    const set = new Set<string>();
    for (const entries of Object.values(progress.activityLog ?? {})) {
      for (const e of entries) set.add(e.title.toLowerCase());
    }
    return set;
  }, [progress.activityLog]);

  // Estado para Misiones de Roleplay Rápidas
  const [selectedMission, setSelectedMission] = useState<QuickRoleplayMission | null>(null);
  const [missionStage, setMissionStage] = useState<0 | 1 | 2>(0);

  // Estado para Examen de Nivelación desde el Hub
  const [examIdx, setExamIdx] = useState(0);
  const [examAnswers, setExamAnswers] = useState<Record<string, number>>({});
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const [examResult, setExamResult] = useState<PlacementResult | null>(null);

  const sections: Record<
    'speaking' | 'listening' | 'reading' | 'writing',
    { kind: ActivityKind; desc: string; islands: IslandItem[] }
  > = {
    speaking: {
      kind: 'speaking',
      desc: 'Conquista cada isla grabando tu voz. Analizamos fluidez, ritmo, gramática y palabras clave.',
      islands: SPEAKING_TOPICS.map((t) => ({
        id: t.id,
        emoji: t.emoji,
        title: t.title,
        level: t.level,
        sub: `Habla ${t.suggestedSeconds}s · Clave: ${t.targetWords.slice(0, 3).join(', ')}`,
        xpReward: 30,
        screen: { name: 'speaking', topicId: t.id },
      })),
    },
    listening: {
      kind: 'listening',
      desc: 'Navega por diálogos nativos, pódcasts y conferencias a velocidad normal o lenta + dictado.',
      islands: LISTENING_TRACKS.map((t) => ({
        id: t.id,
        emoji: t.emoji,
        title: t.title,
        level: t.level,
        sub: `${t.questions.length} retos de oído · ${t.dictation.length} dictados`,
        xpReward: 30,
        screen: { name: 'listening', trackId: t.id },
      })),
    },
    reading: {
      kind: 'reading',
      desc: 'Explora historias y artículos de tu nivel con glosario interactivo y retos de comprensión.',
      islands: READING_PASSAGES.map((p) => ({
        id: p.id,
        emoji: p.emoji,
        title: p.title,
        level: p.level,
        sub: `${p.paragraphs.join(' ').split(/\s+/).length} palabras · ${p.questions.length} preguntas`,
        xpReward: 35,
        screen: { name: 'reading', passageId: p.id },
      })),
    },
    writing: {
      kind: 'writing',
      desc: 'Domina mensajes, correos ejecutivos, reseñas y ensayos con corrección instantánea.',
      islands: WRITING_PROMPTS.map((w) => ({
        id: w.id,
        emoji: w.emoji,
        title: w.title,
        level: w.level,
        sub: `${w.type.toUpperCase()} · mín. ${w.minWords} palabras`,
        xpReward: 35,
        screen: { name: 'writing', promptId: w.id },
      })),
    },
  };

  const levelMeta = CEFR_LEVEL_META[progress.level];

  const renderSkillArchipelago = (
    catKey: 'speaking' | 'listening' | 'reading' | 'writing'
  ) => {
    const section = sections[catKey];
    // Mostrar únicamente las islas del nivel elegido por el usuario
    const filteredIslands = section.islands.filter(
      (r) => r.level === progress.level
    );

    const firstPendingIdx = filteredIslands.findIndex((it) => !completedTitles.has(it.title.toLowerCase()));
    const activeSkillIdx = firstPendingIdx >= 0 ? firstPendingIdx : 0;
    const doneTodayCount = countDoneToday(`${catKey}:`);

    return (
      <View style={{ gap: 14 }}>
        <Reveal index={2}>
          <WorldBiomeHeader
            biomeKey={catKey}
            description={`${section.desc} (Cupo diario: ${Math.min(2, doneTodayCount)}/2)`}
            totalCount={filteredIslands.length}
          />
        </Reveal>

        {isDesktopGrid ? (
          <View style={styles.desktopGrid}>
            {filteredIslands.map((item, idx) => {
              const doneToday = isDoneToday(`${catKey}:${item.id}`);
              const isDone = doneToday || completedTitles.has(item.title.toLowerCase());
              const isCurrent = idx === activeSkillIdx;
              const palette = BIOME_PALETTES[catKey];
              return (
                <PressableScale
                  key={item.id}
                  onPress={() => openScreen(item.screen)}
                  scaleTo={0.97}
                  hapticKind="select"
                  style={[
                    styles.desktopSkillCard,
                    isCurrent && { borderColor: palette.accent },
                    isDone && { borderColor: '#B8EBD4', backgroundColor: '#F6FDF9' },
                  ]}
                >
                  <View style={ui.rowBetween}>
                    <View
                      style={[
                        styles.desktopSkillBadge,
                        { backgroundColor: isDone ? PASTEL.mint : `${palette.accent}1A` },
                      ]}
                    >
                      <FlatIcon
                        name={isDone ? 'check' : resolveFlatIcon(HUB_WORLDS.find((w) => w.id === catKey)?.mcIcon ?? 'compass')}
                        size={16}
                        color={isDone ? THEME.green : palette.accent}
                      />
                    </View>
                    <View style={[styles.desktopMiniTag, { backgroundColor: isDone ? PASTEL.mint : PASTEL.violet }]}>
                      <Text style={[styles.desktopMiniTagText, { color: isDone ? THEME.green : '#6D4AFF' }]}>
                        {doneToday ? 'Hecho hoy' : isDone ? 'Completada' : `+${item.xpReward} XP`}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.desktopCardTitle} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={styles.desktopCardSub} numberOfLines={2}>
                    {item.sub}
                  </Text>
                </PressableScale>
              );
            })}
          </View>
        ) : (
          <IslandSkyBackdrop>
            {filteredIslands.map((item, idx) => {
              const isCurrent = idx === activeSkillIdx;
              const isLast = idx === filteredIslands.length - 1;
              return (
                <Reveal key={item.id} index={3 + Math.min(idx, 8)}>
                  <FloatingIslandQuestNode
                    index={idx}
                    biomeKey={catKey}
                    stepLabel={`ISLA ${idx + 1} · ${item.level}`}
                    title={item.title}
                    level={item.level}
                    xpReward={item.xpReward}
                    active={isCurrent}
                    showCompanion={isCurrent}
                    onPress={() => openScreen(item.screen)}
                  />
                  {!isLast ? (
                    <SkyBridgeConnector fromLeft={idx % 2 === 0} />
                  ) : null}
                </Reveal>
              );
            })}
          </IslandSkyBackdrop>
        )}
      </View>
    );
  };

  /** Islas por tema: mapa serpenteante alegre y colorido con Baki saludando junto a tu isla activa. */
  const renderTopicsArchipelago = () => {
    const units = unitsForLevel(progress.level);
    const all = progress.units ?? {};
    const currentIdx = Math.max(0, units.findIndex((u) => unitStars(all[u.id]) === 0));
    const conquered = units.filter((u) => unitStars(all[u.id]) > 0).length;
    const totalStars = units.reduce((a, u) => a + unitStars(all[u.id]), 0);
    const CHAPTERS = [
      { id: 'c1', label: 'SECCIÓN 1', title: 'Bases y vocabulario clave', color: '#6D4AFF', soft: PASTEL.violet, start: 0, end: 4 },
      { id: 'c2', label: 'SECCIÓN 2', title: 'Conversación y situaciones reales', color: '#22B07D', soft: PASTEL.mint, start: 4, end: 8 },
      { id: 'c3', label: 'SECCIÓN 3', title: 'Fluidez y dominio del nivel', color: '#FF7A3D', soft: PASTEL.peach, start: 8, end: 12 },
    ] as const;

    const currentUnit = units[currentIdx] ?? units[0];
    const currentUnitOpen = currentUnit ? unitLockState(units, currentUnit.id, all, todayKey) === 'open' : false;
    const islandDoneTodayId = completedIslandToday(all, todayKey);
    return (
      <View style={{ gap: 18 }}>
        {/* Banner vibrante de mapa (estilo Duolingo × Headspace) */}
        <Reveal index={2}>
          <View style={styles.islandBanner}>
            <View style={{ flex: 1, gap: 5 }}>
              <Text style={styles.islandBannerTitle}>Mapa de islas · {progress.level}</Text>
              <Text style={styles.islandBannerSub}>
                {islandDoneTodayId
                  ? `¡Isla del día conquistada! Mañana se abre la siguiente · ${conquered}/${units.length}`
                  : `Continúa tu camino (1 isla al día) · ${conquered}/${units.length} completadas`}
              </Text>
              <View style={styles.islandStatRow}>
                <View style={styles.islandStatPill}>
                  <FlatIcon name="star" size={13} color="#FFCA3A" />
                  <Text style={styles.islandStatText}>{totalStars} estrellas</Text>
                </View>
                <View style={styles.islandStatPill}>
                  <FlatIcon name="compass" size={13} color="#FFFFFF" />
                  <Text style={styles.islandStatText}>{units.length} paradas</Text>
                </View>
                {currentUnit && currentUnitOpen ? (
                  <PressableScale
                    onPress={() => openScreen({ name: 'unit', unitId: currentUnit.id })}
                    scaleTo={0.96}
                    style={styles.islandBannerCta}
                  >
                    <FlatIcon name="play" size={12} color="#22B07D" />
                    <Text style={styles.islandBannerCtaText}>Continuar Isla {currentUnit.n}</Text>
                  </PressableScale>
                ) : null}
              </View>
            </View>
            {!isDesktopGrid ? <BakiBuddy config={pet} stage={petStage.stage} size={74} showVoiceDots={false} /> : null}
          </View>
        </Reveal>

        {islandDoneTodayId ? (
          <View style={[styles.lockedBanner, { backgroundColor: '#EAFBF1', borderColor: '#B5EAD0' }]}>
            <FlatIcon name="check-circle" size={17} color={THEME.green} />
            <Text style={[styles.lockedBannerText, { color: '#147A52' }]}>
              ¡Ya completaste tu isla de hoy! Tu siguiente isla se desbloquea mañana; hoy puedes repasar islas abiertas o el Cofre Diario.
            </Text>
          </View>
        ) : null}

        {lockedHint ? (
          <View style={styles.lockedBanner}>
            <FlatIcon name="lock" size={16} color="#9A6B16" />
            <Text style={styles.lockedBannerText}>{lockedHint}</Text>
          </View>
        ) : null}

        {units.length === 0 ? (
          <Card>
            <Text style={TYPE.callout}>Pronto habrá islas para este nivel.</Text>
          </Card>
        ) : null}

        {/* Curso dividido en 3 secciones claras (estilo Duolingo) */}
        {CHAPTERS.map((chap) => {
          const slice = units.slice(chap.start, chap.end);
          if (!slice.length) return null;
          const chapDone = slice.filter((u) => unitStars(all[u.id]) > 0).length;
          return (
            <View key={chap.id} style={{ gap: 14 }}>
              <View style={[styles.chapterHeader, { backgroundColor: chap.soft, borderColor: `${chap.color}2E` }]}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.chapterKicker, { color: chap.color }]}>{chap.label}</Text>
                  <Text style={styles.chapterTitle}>{chap.title}</Text>
                </View>
                <View style={styles.chapterProgressBox}>
                  <View style={ui.row}>
                    <Text style={[styles.chapterCount, { color: chap.color }]}>
                      {chapDone}/{slice.length}
                    </Text>
                    <PressableScale
                      onPress={() => setGuideChapterIdx(CHAPTERS.indexOf(chap))}
                      hapticKind="select"
                      scaleTo={0.94}
                      style={[styles.guidePill, { borderColor: `${chap.color}40` }]}
                    >
                      <FlatIcon name="book" size={13} color={chap.color} />
                      <Text style={[styles.guidePillText, { color: chap.color }]}>Guía</Text>
                    </PressableScale>
                  </View>
                  <View style={{ width: 92 }}>
                    <AnimatedBar
                      value={slice.length > 0 ? chapDone / slice.length : 0}
                      colors={[chap.color, chap.color]}
                      height={6}
                      track="rgba(24,25,32,0.1)"
                    />
                  </View>
                </View>
              </View>

              {isDesktopGrid ? (
                <View style={styles.desktopGrid}>
                  {slice.map((u, localIdx) => {
                    const idx = chap.start + localIdx;
                    const up = all[u.id];
                    const stepsDone = up?.done?.length ?? 0;
                    const stars = unitStars(up);
                    const lock = unitLockState(units, u.id, all, todayKey);
                    const unlocked = lock === 'open';
                    const isCurrent = idx === currentIdx && unlocked;
                    const tone = ISLAND_COLORS[idx % ISLAND_COLORS.length]!;
                    const iconName = ISLAND_ICONS[idx % ISLAND_ICONS.length]!;
                    const badgeBg = stars > 0 ? THEME.green : isCurrent ? chap.color : unlocked ? chap.soft : '#ECEAE4';
                    const iconColor = stars > 0 || isCurrent ? '#FFFFFF' : unlocked ? chap.color : THEME.ink3;
                    const statusText =
                      stars > 0
                        ? `${stars}/3 estrellas`
                        : isCurrent
                          ? stepsDone > 0
                            ? `${stepsDone}/${UNIT_STEPS.length} pasos`
                            : 'Isla actual'
                          : unlocked
                            ? 'Disponible'
                            : lock === 'tomorrow'
                              ? 'Abre mañana'
                              : 'Bloqueada';
                    return (
                      <PressableScale
                        key={u.id}
                        scaleTo={0.97}
                        hapticKind={unlocked ? 'medium' : 'light'}
                        onPress={() => {
                          if (!unlocked) {
                            setLockedHint(
                              lock === 'tomorrow'
                                ? `“${u.title}” abre mañana. Hoy puedes repasar en Práctica extra o el Cofre Diario.`
                                : `“${u.title}” se abre cuando conquistes la isla ${u.n - 1}.`,
                            );
                            playSfx('wrong');
                            return;
                          }
                          setLockedHint(null);
                          openScreen({ name: 'unit', unitId: u.id });
                        }}
                        style={[
                          styles.desktopIslandCard,
                          isCurrent && { borderColor: chap.color, borderBottomColor: chap.color, backgroundColor: '#FFFFFF' },
                          stars > 0 && { borderColor: '#B8EBD4', borderBottomColor: '#91DFBC', backgroundColor: '#F6FDF9' },
                          !unlocked && { opacity: 0.68 },
                        ]}
                      >
                        <View style={[styles.desktopIslandIcon, { backgroundColor: badgeBg }]}>
                          <FlatIcon name={stars > 0 ? 'check' : unlocked ? iconName : 'lock'} size={22} color={iconColor} />
                        </View>
                        <View style={{ flex: 1, gap: 4 }}>
                          <View style={ui.rowBetween}>
                            <Text style={styles.desktopIslandNum}>ISLA {u.n}</Text>
                            <View
                              style={[
                                styles.desktopMiniTag,
                                {
                                  backgroundColor:
                                    stars > 0 ? PASTEL.mint : isCurrent ? chap.soft : '#F2F0F7',
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.desktopMiniTagText,
                                  { color: stars > 0 ? THEME.green : isCurrent ? chap.color : THEME.ink3 },
                                ]}
                              >
                                {statusText}
                              </Text>
                            </View>
                          </View>
                          <Text style={styles.desktopCardTitle} numberOfLines={1}>
                            {u.title}
                          </Text>
                          <Text style={styles.desktopCardSub} numberOfLines={1}>
                            {getUiLanguage() === 'es' ? u.titleEs : u.grammar.title}
                          </Text>
                          {stepsDone > 0 && stars === 0 ? (
                            <AnimatedBar
                              value={stepsDone / UNIT_STEPS.length}
                              colors={[chap.color, chap.color]}
                              height={5}
                              track="#ECEAF3"
                            />
                          ) : (
                            <View style={styles.desktopStarRow}>
                              {[1, 2, 3].map((s) => (
                                <FlatIcon
                                  key={s}
                                  name="star"
                                  size={14}
                                  color={s <= stars ? '#F2A318' : '#E3E0EC'}
                                />
                              ))}
                            </View>
                          )}
                        </View>
                      </PressableScale>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.islandPath}>
                  {slice.map((u, localIdx) => {
                    const idx = chap.start + localIdx;
                    const up = all[u.id];
                    const stepsDone = up?.done?.length ?? 0;
                    const stars = unitStars(up);
                    const lock = unitLockState(units, u.id, all, todayKey);
                    const unlocked = lock === 'open';
                    const isCurrent = idx === currentIdx && unlocked;
                    const rawOffset = ISLAND_OFFSETS[idx % ISLAND_OFFSETS.length]!;
                    const offset = isCurrent && rawOffset === 0 ? -56 : rawOffset;
                    const iconName = ISLAND_ICONS[idx % ISLAND_ICONS.length]!;
                    const bakiSide = offset <= 0 ? 'right' : 'left';
                    const badgeBg = stars > 0 ? THEME.green : isCurrent ? chap.color : unlocked ? chap.soft : '#ECEAE4';
                    const iconColor = stars > 0 || isCurrent ? '#FFFFFF' : unlocked ? chap.color : THEME.ink3;

                    return (
                      <Reveal key={u.id} index={3 + Math.min(localIdx, 4)}>
                        <View style={styles.islandPathRow}>
                          {isCurrent ? (
                            <View style={[styles.islandBakiSide, bakiSide === 'left' ? { left: 4 } : { right: 4 }]}>
                              <BakiSpeechBubble text="¡Vamos por esta!" pointer="bottom" style={{ maxWidth: 132, marginBottom: 2 }} />
                              <BakiBuddy config={pet} stage={petStage.stage} state="greet" mood="happy" size={82} showVoiceDots={false} />
                            </View>
                          ) : null}

                          <View style={[styles.islandNodeAnchor, { transform: [{ translateX: offset }] }]}>
                            {isCurrent ? (
                              <View style={styles.islandBeacon}>
                                <Text style={[styles.islandBeaconText, { color: chap.color }]}>
                                  {stepsDone > 0 ? `${stepsDone}/${UNIT_STEPS.length} PASOS` : `ISLA ${u.n}`}
                                </Text>
                              </View>
                            ) : null}

                            <PressableScale
                              scaleTo={0.92}
                              hapticKind={unlocked ? 'medium' : 'light'}
                              onPress={() => {
                                if (!unlocked) {
                                  setLockedHint(
                                    lock === 'tomorrow'
                                      ? `“${u.title}” abre mañana. Hoy puedes repasar en Práctica extra o el Cofre Diario.`
                                      : `“${u.title}” se abre cuando conquistes la isla ${u.n - 1}.`,
                                  );
                                  playSfx('wrong');
                                  return;
                                }
                                setLockedHint(null);
                                openScreen({ name: 'unit', unitId: u.id });
                              }}
                            >
                              <View
                                style={[
                                  styles.islandMedallionRing,
                                  isCurrent && { borderColor: chap.color, borderWidth: 3.5, backgroundColor: chap.soft },
                                  stars > 0 && { borderColor: '#B8EBD4', borderWidth: 2.5, backgroundColor: PASTEL.mint },
                                ]}
                              >
                                <View style={[styles.islandMedallion, { backgroundColor: badgeBg }]}>
                                  <FlatIcon name={stars > 0 ? 'check' : unlocked ? iconName : 'lock'} size={28} color={iconColor} />
                                </View>
                              </View>
                            </PressableScale>

                            <View style={styles.islandLabelWrap}>
                              <Text style={[styles.islandNodeTitle, isCurrent && { color: chap.color }]} numberOfLines={1}>
                                {u.title}
                              </Text>
                              <Text style={styles.islandNodeSub} numberOfLines={1}>
                                {stars > 0
                                  ? `${stars}/3 estrellas`
                                  : unlocked
                                    ? getUiLanguage() === 'es'
                                      ? u.titleEs
                                      : u.grammar.title
                                    : lock === 'tomorrow'
                                      ? 'Abre mañana'
                                      : `Isla ${u.n}`}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </Reveal>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}

        {/* Guía de Sección estilo Duolingo Guidebook (frases clave con audio + reglas + errores típicos) */}
        <Modal
          visible={guideChapterIdx !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setGuideChapterIdx(null)}
        >
          <View style={styles.guideBackdrop}>
            <View style={styles.guideModal}>
              {guideChapterIdx !== null && CHAPTERS[guideChapterIdx] ? (() => {
                const chap = CHAPTERS[guideChapterIdx]!;
                const slice = units.slice(chap.start, chap.end);
                return (
                  <>
                    <View style={ui.rowBetween}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={[styles.chapterKicker, { color: chap.color }]}>
                          GUÍA · {chap.label} ({progress.level})
                        </Text>
                        <Text style={styles.guideModalTitle}>{chap.title}</Text>
                      </View>
                      <PressableScale
                        onPress={() => setGuideChapterIdx(null)}
                        style={styles.guideCloseBtn}
                        accessibilityLabel="Cerrar guía"
                      >
                        <FlatIcon name="close" size={18} color={THEME.ink} />
                      </PressableScale>
                    </View>

                    <ScrollView style={{ maxHeight: 460 }} contentContainerStyle={{ gap: 12 }} showsVerticalScrollIndicator={false}>
                      {slice.map((u) => {
                        const keyPhrase = u.lessons?.[0]?.phrases?.[0];
                        return (
                          <View key={u.id} style={styles.guideUnitBox}>
                            <View style={ui.rowBetween}>
                              <Text style={[styles.guideUnitTag, { color: chap.color }]}>ISLA {u.n} · {u.title}</Text>
                              {getUiLanguage() === 'es' ? <Text style={styles.guideUnitEs}>{u.titleEs}</Text> : null}
                            </View>
                            <View style={styles.guideGrammarRow}>
                              <FlatIcon name="bulb" size={14} color="#6D4AFF" />
                              <Text style={styles.guideGrammarText}>
                                <Text style={{ fontWeight: '800' }}>{u.grammar.title}: </Text>
                                {u.grammar.explain[0]}
                              </Text>
                            </View>
                            {u.grammar.watchOut ? (
                              <View style={styles.guideWarnBox}>
                                <FlatIcon name="alert" size={13} color={THEME.red} />
                                <Text style={styles.guideWarnText}>{u.grammar.watchOut}</Text>
                              </View>
                            ) : null}
                            {keyPhrase ? (
                              <PressableScale
                                onPress={() => sayEnglish(keyPhrase.en, locale)}
                                hapticKind="light"
                                style={styles.guidePhraseBtn}
                              >
                                <FlatIcon name="volume" size={15} color="#6D4AFF" />
                                <View style={{ flex: 1 }}>
                                  <Text style={styles.guidePhraseEn}>{keyPhrase.en}</Text>
                                  {getUiLanguage() === 'es' ? (
                                    <Text style={styles.guidePhraseEs}>{keyPhrase.es}</Text>
                                  ) : keyPhrase.note ? (
                                    <Text style={styles.guidePhraseEs}>{keyPhrase.note}</Text>
                                  ) : null}
                                </View>
                              </PressableScale>
                            ) : null}
                          </View>
                        );
                      })}
                    </ScrollView>

                    <Button label="¡Entendido!" icon="checkmark-circle" onPress={() => setGuideChapterIdx(null)} />
                  </>
                );
              })() : null}
            </View>
          </View>
        </Modal>
      </View>
    );
  };

  const renderRoleplayArchipelago = () => {
    const missions = QUICK_ROLEPLAY_MISSIONS.filter(
      (m) => m.level === progress.level
    );
    const roleplayDoneToday = isDoneToday('roleplay:daily');
    const arenaDoneToday = isDoneToday('arena:daily');

    if (selectedMission) {
      // Conversación real con IA (o el guion si no hay conexión): ya no se "supera" con un botón.
      return (
        <Reveal index={2}>
          <RoleplayChat
            key={selectedMission.id}
            mission={selectedMission}
            locale={locale}
            onExit={() => {
              setSelectedMission(null);
              setMissionStage(0);
            }}
            onFinish={({ score, speakingSec }) => {
              setMissionStage(2);
              markDoneToday('roleplay:daily');
              markDoneToday(`roleplay:${selectedMission.id}`);
              completeActivity({
                kind: 'speaking',
                title: `Roleplay: ${selectedMission.title}`,
                score,
                speakingSec,
              });
            }}
          />
        </Reveal>
      );
    }

    return (
      <View style={{ gap: 14 }}>
        <Reveal index={2}>
          <PressableScale
            onPress={() => openScreen({ name: 'lesson' })}
            scaleTo={0.98}
            hapticKind="select"
          >
            <LinearGradient
              colors={GRADIENTS.lesson}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.arenaHero, SHADOW.float]}
            >
              <View style={ui.rowBetween}>
                <Badge
                  label={arenaDoneToday ? 'HECHO HOY ✓ · 1/1' : 'ISLA JEFE · SCORECARD EN VIVO'}
                  bg="rgba(255, 255, 255, 0.22)"
                  color="#FFFFFF"
                  icon="sparkles"
                />
                <FlatIcon name={arenaDoneToday ? 'check' : 'arrow-right'} size={24} color="#FFCA3A" />
              </View>
              <Text style={styles.arenaTitle}> Santuario Voice Arena</Text>
              <Text style={styles.arenaSub}>
                {arenaDoneToday
                  ? 'Ya completaste tu sesión diaria de Voice Arena hoy. Mañana se desbloquea una nueva.'
                  : 'Anatomía léxica + Input + Writing + Roleplay de voz en tiempo real con métricas WPM y pronunciación.'}
              </Text>
            </LinearGradient>
          </PressableScale>
        </Reveal>

        {roleplayDoneToday ? (
          <DailyDoneCard
            title="¡Roleplay IA completado hoy!"
            subtitle="Ya completaste tu conversación diaria con IA hoy. Mañana se desbloquea una nueva misión."
            badge="1/1 hoy"
            onBack={() => setActiveTab('topics')}
            backLabel="Ir a Islas Tema"
          />
        ) : (
        <IslandSkyBackdrop>
          {missions.map((m, idx) => {
            const firstUserIdx = missions.findIndex(
              (item) => item.level === progress.level
            );
            const companionIdx = firstUserIdx >= 0 ? firstUserIdx : 0;
            const isCurrent = idx === companionIdx;
            const isLast = idx === missions.length - 1;
            return (
              <Reveal key={m.id} index={3 + idx}>
                <FloatingIslandQuestNode
                  index={idx}
                  biomeKey="roleplay"
                  stepLabel={`SIMULACIÓN · ${m.level}`}
                  title={m.title}
                  level={m.level}
                  xpReward={40}
                  active={isCurrent}
                  showCompanion={isCurrent}
                  onPress={() => {
                    setSelectedMission(m);
                    setMissionStage(0);
                  }}
                />
                {!isLast ? (
                  <SkyBridgeConnector fromLeft={idx % 2 === 0} />
                ) : null}
              </Reveal>
            );
          })}
        </IslandSkyBackdrop>
        )}
      </View>
    );
  };

  const renderPlacementTab = () => {
    const q = PLACEMENT_QUESTIONS[examIdx]!;

    if (examResult) {
      return (
        <Reveal index={2}>
          <Card tone="gold" style={{ gap: 12 }}>
            <Badge
              label={`Diagnóstico Oficial · ${examResult.scorePercent}%`}
              bg="#FFFFFF"
              color={THEME.gold}
              icon="trophy"
            />
            <Title>
              Tu rango desbloqueado: {CEFR_LEVEL_META[examResult.deducedLevel].titleEs}
            </Title>
            <Text style={TYPE.body}>{examResult.summaryEs}</Text>
            <View style={{ gap: 6 }}>
              <Text style={TYPE.caption}>Fortalezas de tu perfil:</Text>
              {examResult.strengthsEs.map((s) => (
                <Text key={s} style={TYPE.subhead}>
                  ✓ {s}
                </Text>
              ))}
            </View>
            <View style={ui.row}>
              <Button
                label="Repetir prueba"
                variant="secondary"
                icon="refresh"
                onPress={() => {
                  setExamIdx(0);
                  setExamAnswers({});
                  setPickedOption(null);
                  setExamResult(null);
                }}
              />
              <Button
                label={`Explorar Islas ${examResult.deducedLevel}`}
                variant="gold"
                icon="arrow-forward"
                style={{ flex: 1 }}
                onPress={() => {
                  setLevel(examResult.deducedLevel);
                  setActiveTab('speaking');
                }}
              />
            </View>
          </Card>
        </Reveal>
      );
    }

    return (
      <View style={{ gap: 14 }}>
        <Reveal index={2}>
          <WorldBiomeHeader
            biomeKey="placement"
            description="Supera las 12 pruebas del Oráculo (A1 a C2) para calibrar automáticamente la dificultad de tus islas."
            totalCount={PLACEMENT_QUESTIONS.length}
          />
        </Reveal>

        <Reveal index={3}>
          <Card style={{ gap: 14 }}>
            <View style={ui.rowBetween}>
              <Eyebrow icon="compass" color={THEME.gold}>
                Prueba {examIdx + 1} de {PLACEMENT_QUESTIONS.length}
              </Eyebrow>
              <Badge label={`Nivel ${q.level}`} bg="#FFF6E0" color={THEME.gold} />
            </View>
            <Text style={TYPE.subhead}>{q.promptEs}</Text>

            {q.audioTextEn ? (
              <Button
                label="Escuchar pista de audio"
                variant="blue"
                small
                onPress={() => sayEnglish(q.audioTextEn!, locale)}
              />
            ) : null}

            <View style={styles.examBanner}>
              <Text style={styles.examBannerText}>{q.questionEn}</Text>
            </View>

            <View style={{ gap: 8 }}>
              {q.options.map((opt, idx) => {
                const isAnswer = idx === q.answerIndex;
                const state =
                  pickedOption === null
                    ? 'idle'
                    : pickedOption === idx
                      ? isAnswer
                        ? 'right'
                        : 'wrong'
                      : isAnswer
                        ? 'reveal'
                        : 'idle';
                return (
                  <OptionButton
                    key={opt}
                    label={opt}
                    state={state}
                    disabled={pickedOption !== null}
                    onPress={() => {
                      // OptionButton reproduce automáticamente el sonido de acierto o error estilo Duolingo
                      setPickedOption(idx);
                      setExamAnswers((prev) => ({ ...prev, [q.id]: idx }));
                    }}
                  />
                );
              })}
            </View>

            {pickedOption !== null && (
              <View style={{ gap: 10 }}>
                <Text style={TYPE.footnote}>{q.explanationEs}</Text>
                <Button
                  label={
                    examIdx >= PLACEMENT_QUESTIONS.length - 1
                      ? 'Revelar mi rango CEFR'
                      : 'Siguiente isla de prueba'
                  }
                  icon="arrow-forward"
                  variant="gold"
                  onPress={() => {
                    if (examIdx >= PLACEMENT_QUESTIONS.length - 1) {
                      const res = scorePlacementTest(examAnswers);
                      playSfx('fanfare');
                      setExamResult(res);
                      setLevel(res.deducedLevel);
                    } else {
                      setExamIdx((i) => i + 1);
                      setPickedOption(null);
                    }
                  }}
                />
              </View>
            )}
          </Card>
        </Reveal>
      </View>
    );
  };

  return (
    <View style={ui.screen}>
      {/* Cabecera limpia con insignia de nivel fija (no se cambia libremente de nivel) */}
      <Reveal index={0}>
        <View style={ui.rowBetween}>
          <View style={{ flex: 1 }}>
            <LargeTitle subtitle={activeTab === 'topics' ? 'Avanza isla por isla' : 'Refuerza tus habilidades'}>
              Islas
            </LargeTitle>
          </View>
          <View style={[styles.rankPill, { backgroundColor: PASTEL.mint }]}>
            <FlatIcon name="crown" size={14} color={THEME.green} />
            <Text style={[styles.rankPillText, { color: THEME.green }]}>Nivel {progress.level}</Text>
          </View>
        </View>
      </Reveal>

      {/* La ruta de unidades es el camino principal; las islas por habilidad son práctica extra. */}
      <Reveal index={1}>
        <View style={styles.segment}>
          {(['route', 'extra'] as const).map((sec) => {
            const active = sec === 'route' ? activeTab === 'topics' : activeTab !== 'topics';
            return (
              <PressableScale
                key={sec}
                hapticKind="select"
                onPress={() => setActiveTab(sec === 'route' ? 'topics' : activeTab === 'topics' ? 'speaking' : activeTab)}
                style={[styles.segmentItem, active && styles.segmentItemActive]}
              >
                <FlatIcon name={sec === 'route' ? 'map' : 'bolt'} size={15} color={active ? THEME.ink : THEME.ink2} />
                <Text style={[styles.segmentText, active && { color: THEME.ink }]}>
                  {sec === 'route' ? 'Mi ruta' : 'Práctica extra'}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </Reveal>

      {activeTab !== 'topics' ? (
      <Reveal index={1}>
        <View style={styles.worldGrid}>
          {HUB_WORLDS.filter((w) => w.id !== 'topics').map((w) => {
            const active = activeTab === w.id;
            const palette = BIOME_PALETTES[w.biome];
            return (
              <PressableScale
                key={w.id}
                hapticKind="select"
                onPress={() => setActiveTab(w.id)}
                style={[
                  styles.worldTile,
                  { backgroundColor: active ? palette.accent : '#FFFFFF' },
                  active && { borderColor: palette.accent },
                ]}
              >
                <View style={[styles.worldTileIcon, { backgroundColor: active ? 'rgba(255,255,255,0.22)' : `${palette.accent}1A` }]}>
                  <FlatIcon name={resolveFlatIcon(w.mcIcon)} size={20} color={active ? '#FFFFFF' : palette.accent} />
                </View>
                <Text style={[styles.worldTileText, active && { color: '#FFFFFF' }]} numberOfLines={1}>
                  {w.label}
                </Text>
              </PressableScale>
            );
          })}
        </View>
      </Reveal>
      ) : null}

      {/* Mapa de Islas Flotantes del Mundo Activo */}
      {(activeTab === 'speaking' ||
        activeTab === 'listening' ||
        activeTab === 'reading' ||
        activeTab === 'writing') &&
        renderSkillArchipelago(activeTab)}

      {activeTab === 'topics' && renderTopicsArchipelago()}

      {activeTab === 'roleplay' && renderRoleplayArchipelago()}

      {activeTab === 'placement' && renderPlacementTab()}
    </View>
  );
}

const styles = StyleSheet.create({
  rankPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  rankPillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  islandBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#22B07D',
    borderRadius: 28,
    padding: 18,
  },
  islandBannerTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  islandBannerSub: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: 'rgba(255,255,255,0.88)',
  },
  islandStatRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  islandStatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  islandStatText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  lockedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PASTEL.butter,
    borderRadius: 18,
    padding: 13,
  },
  lockedBannerText: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: '#7A5B1E',
    lineHeight: 19,
  },
  islandPath: {
    paddingVertical: 10,
    gap: 22,
  },
  islandPathRow: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 122,
  },
  islandBakiSide: {
    position: 'absolute',
    top: 2,
    alignItems: 'center',
    zIndex: 4,
  },
  islandNodeAnchor: {
    alignItems: 'center',
    gap: 6,
  },
  islandBeacon: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  islandBeaconText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  islandMedallionRing: {
    width: 90,
    height: 90,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  islandMedallion: {
    width: 74,
    height: 74,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  islandLabelWrap: {
    alignItems: 'center',
    maxWidth: 180,
  },
  islandNodeTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 14.5,
    fontWeight: '800',
    color: THEME.ink,
    textAlign: 'center',
  },
  islandNodeSub: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink2,
    textAlign: 'center',
  },
  worldGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segment: {
    flexDirection: 'row',
    backgroundColor: THEME.fill,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 11,
  },
  segmentItemActive: { backgroundColor: '#FFFFFF', ...SHADOW.card },
  segmentText: { fontSize: 14, fontWeight: '800', color: THEME.ink2 },
  worldTile: {
    width: '31.6%',
    flexGrow: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#E2E9F5',
    borderBottomWidth: 4,
    borderBottomColor: '#CBD6EC',
  },
  worldTileIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  worldTileText: { fontSize: 12, fontWeight: '800', color: THEME.ink },
  levelGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  arenaHero: {
    borderRadius: 26,
    padding: 20,
    gap: 8,
    borderBottomWidth: 5,
    borderBottomColor: '#3E1DB8',
  },
  arenaTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  arenaSub: {
    fontSize: 14,
    lineHeight: 20,
    color: 'rgba(255,255,255,0.9)',
  },
  npcBubble: {
    backgroundColor: '#EBF4FF',
    padding: 16,
    borderRadius: 18,
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#C5DFFF',
  },
  npcSpeakerLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: THEME.blue,
  },
  speakerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  speakerPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.blue,
  },
  npcBubbleText: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '700',
    color: THEME.ink,
  },
  roleplaySuccessBox: {
    backgroundColor: '#E9FAF0',
    padding: 16,
    borderRadius: 18,
    gap: 10,
    alignItems: 'center',
  },
  roleplaySuccessTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#176B3A',
  },
  examBanner: {
    padding: 15,
    borderRadius: 16,
    backgroundColor: '#FFF9EB',
    borderWidth: 1.5,
    borderColor: '#F7E3A8',
  },
  examBannerText: {
    fontSize: 17,
    lineHeight: 24,
    fontWeight: '800',
    color: THEME.ink,
  },
  islandBannerCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  islandBannerCtaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#198A60',
  },
  desktopGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  desktopIslandCard: {
    flexBasis: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 15,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
    borderBottomWidth: 3.5,
    borderBottomColor: '#DFDBE9',
  },
  chapterHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderWidth: 1.5,
  },
  chapterKicker: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.7,
  },
  chapterTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    fontWeight: '700',
    color: THEME.ink,
  },
  chapterProgressBox: {
    alignItems: 'flex-end',
    gap: 4,
  },
  chapterCount: {
    fontFamily: FONTS.extraBold,
    fontSize: 13,
    fontWeight: '800',
  },
  guidePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  guidePillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
  },
  guideBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,25,32,0.48)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  guideModal: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    padding: 20,
    gap: 14,
  },
  guideModalTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 20,
    fontWeight: '700',
    color: THEME.ink,
  },
  guideCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: THEME.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideUnitBox: {
    backgroundColor: '#FAF9FC',
    borderRadius: 18,
    padding: 13,
    gap: 8,
    borderWidth: 1,
    borderColor: '#ECEAF3',
  },
  guideUnitTag: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
  },
  guideUnitEs: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink3,
  },
  guideGrammarRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  guideGrammarText: {
    flex: 1,
    fontFamily: FONTS.semi,
    fontSize: 13,
    lineHeight: 18,
    color: THEME.ink,
  },
  guideWarnBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    backgroundColor: PASTEL.blush,
    borderRadius: 12,
    padding: 9,
  },
  guideWarnText: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 12,
    lineHeight: 17,
    color: '#A32037',
  },
  guidePhraseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 9,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: '#E8E4F4',
  },
  guidePhraseEn: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  guidePhraseEs: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink2,
  },
  desktopIslandIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopIslandNum: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: THEME.ink3,
  },
  desktopCardTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    fontWeight: '700',
    color: THEME.ink,
  },
  desktopCardSub: {
    fontFamily: FONTS.semi,
    fontSize: 12.5,
    lineHeight: 17,
    color: THEME.ink2,
  },
  desktopStarRow: {
    flexDirection: 'row',
    gap: 3,
    marginTop: 2,
  },
  desktopMiniTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  desktopMiniTagText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
  },
  desktopSkillCard: {
    flexBasis: '48%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 15,
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  desktopSkillBadge: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
