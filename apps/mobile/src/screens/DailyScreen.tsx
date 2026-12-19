import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, getUiLanguage } from '../i18n';
import { VocabIcon } from '../components/vocab/VocabIcon';
import { FlatIcon, resolveFlatIcon } from '../components/FlatIcons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  alignWords,
  buildDailyChestQuiz,
  DAILY_CATEGORY_META,
  DAILY_ITEMS,
  findDailyItem,
  getDailyDrop,
  getItemsForLevel,
  isDailyChestQuizDoneToday,
  type AlignmentResult,
  type DailyCategory,
  type PronunciationReport,
  type DailyItem,
  accent,
} from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { AlignmentView } from '../components/FeedbackView';
import { BakiReactionStage } from '../components/BakiReactionStage';
import { FocusBakiPrompt, FocusBottomBar, FocusModal, KahootChoiceGrid } from '../components/FocusStage';
import { InteractiveSentence } from '../components/InteractiveSentence';
import { PronunciationReportView } from '../components/PronunciationReportView';
import { RecorderPanel } from '../components/RecorderPanel';
import { SegmentTabs } from '../components/SegmentTabs';
import { PressableScale, Reveal, ScoreRing } from '../components/motion';
import {
  Badge,
  Button,
  Card,
  Eyebrow,
  IconTile,
  LargeTitle,
  SectionHeader,
  ui,
  type IconName,
} from '../components/ui';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { applyReview } from '../services/transcribe';
import { collectedDates, WordAlbum } from '../components/WordAlbum';
import { FONTS, PASTEL, RADIUS, SHADOW, THEME, TYPE, type GradientKey } from '../theme/colors';

export const CATEGORY_STYLE: Record<
  DailyCategory,
  /** solid: color plano de la tarjeta (texto blanco encima ≥ 4.5:1). */
  { icon: IconName; gradient: GradientKey; colors: readonly [string, string]; solid: string }
> = {
  phrasal_verb: {
    icon: 'extension-puzzle',
    gradient: 'daily',
    colors: ['#6CB8FF', '#007AFF'],
    solid: accent.blue.solid,
  },
  verb: {
    icon: 'flash',
    gradient: 'listening',
    colors: ['#A48BFF', '#6A4DFF'],
    solid: accent.violet.solid,
  },
  slang: {
    icon: 'chatbubbles',
    gradient: 'speaking',
    colors: ['#FF7A8A', '#FF375F'],
    solid: accent.coral.solid,
  },
  adjective: {
    icon: 'color-palette',
    gradient: 'writing',
    colors: ['#FFC15A', '#FF8A1F'],
    solid: accent.amber.solid,
  },
  idiom: {
    icon: 'sparkles',
    gradient: 'reading',
    colors: ['#4FD8A8', '#1FA87A'],
    solid: accent.green.solid,
  },
  vocabulary: {
    icon: 'book',
    gradient: 'gold',
    colors: ['#EED9A4', '#B8924A'],
    solid: accent.gold.solid,
  },
};

export function DailyScreen() {
  const { width } = useWindowDimensions();
  const isDesktopGrid = width >= 820;
  const { todayKey, progress, awardDailyQuiz, completeActivity, todayActivities, toggleSavedWord } = useGame();
  const drop = useMemo(() => getDailyDrop(todayKey, progress.level), [todayKey, progress.level]);
  // Se elige por palabra (no por categoría): si un nivel no tiene, p. ej., slang, esa casilla trae otra palabra de su nivel.
  const [selectedId, setSelectedId] = useState<string>(drop.featured.id);
  const [libraryItem, setLibraryItem] = useState<DailyItem | null>(null);
  const [view, setView] = useState<'today' | 'library'>('today');

  useEffect(() => {
    setSelectedId(drop.featured.id);
    setLibraryItem(null);
  }, [drop.dateKey, drop.featured.id]);

  useEffect(() => {
    stopAllAudio();
  }, [selectedId, libraryItem, view]);
  const done = progress.dailyQuizDone[todayKey] ?? [];
  const dropDone = drop.items.filter((i) =>
    isDailyChestQuizDoneToday(i.id, todayKey, progress.dailyQuizDone, progress.dailyCompleted)
  ).length;

  // Completar los 6 quizzes del día cuenta como actividad (una vez por día).
  useEffect(() => {
    if (dropDone === drop.items.length && !todayActivities.some((a) => a.kind === 'daily')) {
      completeActivity({
        kind: 'daily',
        title: 'Daily Drop completo (6/6)',
        score: 100,
      });
    }
  }, [dropDone, drop.items.length, todayActivities, completeActivity]);

  const item = libraryItem ?? drop.items.find((i) => i.id === selectedId) ?? drop.featured;
  const savedItems = progress.savedWordIds.map(findDailyItem).filter(Boolean) as DailyItem[];
  // El álbum: las palabras del nivel del estudiante + las guardadas de otros niveles (al final).
  const levelItems = useMemo(() => getItemsForLevel(progress.level), [progress.level]);
  const albumItems = useMemo(
    () => [...levelItems, ...savedItems.filter((s) => !levelItems.some((l) => l.id === s.id))],
    [levelItems, savedItems]
  );
  const collected = useMemo(() => collectedDates(progress.dailyQuizDone), [progress.dailyQuizDone]);
  const albumOwned = albumItems.filter((i) => collected.has(i.id) || progress.savedWordIds.includes(i.id)).length;

  return (
    <View style={ui.screen}>
      <Reveal index={0}>
        <View style={ui.rowBetween}>
          <LargeTitle
            subtitle={new Date().toLocaleDateString(getUiLanguage() === 'en' ? 'en-US' : 'es', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          >
            Cofre Diario
          </LargeTitle>
          <ScoreRing
            score={Math.round((dropDone / drop.items.length) * 100)}
            size={56}
            stroke={6}
            label={`${dropDone}/${drop.items.length}`}
          />
        </View>
      </Reveal>

      <SegmentTabs
        compact
        value={view}
        onChange={setView}
        items={[
          {
            id: 'today',
            label: 'Hoy',
            icon: 'today-sun',
            dot: dropDone < drop.items.length,
          },
          {
            id: 'library',
            label: `Mi álbum · ${albumOwned}`,
            icon: 'album-cards',
          },
        ]}
      />

      {view === 'today' ? (
        <>
          <Reveal index={1}>
            {isDesktopGrid ? (
              <View style={styles.catGridDesktop}>
                {drop.items.map((dropItem) => {
                  const c = dropItem.category;
                  const meta = DAILY_CATEGORY_META[c];
                  const st = CATEGORY_STYLE[c];
                  const isDone = isDailyChestQuizDoneToday(dropItem.id, todayKey, progress.dailyQuizDone, progress.dailyCompleted);
                  const active = !libraryItem && item.id === dropItem.id;
                  return (
                    <PressableScale
                      key={dropItem.id}
                      hapticKind="select"
                      onPress={() => {
                        setLibraryItem(null);
                        setSelectedId(dropItem.id);
                      }}
                      style={[
                        styles.cat,
                        styles.catDesktop,
                        active && {
                          backgroundColor: st.solid,
                          borderColor: st.solid,
                        },
                      ]}
                    >
                      <View style={[styles.catIconDot, { backgroundColor: active ? 'rgba(255,255,255,0.22)' : `${st.solid}1A` }]}>
                        <FlatIcon name={resolveFlatIcon(st.icon)} size={14} color={active ? '#FFFFFF' : st.solid} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[styles.catLabel, active && { color: '#FFFFFF', fontWeight: '800' }]}
                          numberOfLines={1}
                        >
                          {getUiLanguage() === 'es' ? meta.labelEs : meta.labelEn}
                        </Text>
                        <Text
                          style={[styles.catWordPreview, active && { color: 'rgba(255,255,255,0.88)' }]}
                          numberOfLines={1}
                        >
                          {dropItem.term}
                        </Text>
                      </View>
                      {isDone ? (
                        <View style={styles.catDone}>
                          <FlatIcon name="check" size={10} color="#FFFFFF" />
                        </View>
                      ) : null}
                    </PressableScale>
                  );
                })}
              </View>
            ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
              {drop.items.map((dropItem) => {
                const c = dropItem.category;
                const meta = DAILY_CATEGORY_META[c];
                const st = CATEGORY_STYLE[c];
                const isDone = isDailyChestQuizDoneToday(dropItem.id, todayKey, progress.dailyQuizDone, progress.dailyCompleted);
                const active = !libraryItem && item.id === dropItem.id;
                return (
                  <PressableScale
                    key={dropItem.id}
                    hapticKind="select"
                    onPress={() => {
                      setLibraryItem(null);
                      setSelectedId(dropItem.id);
                    }}
                    style={[
                      styles.cat,
                      active && {
                        backgroundColor: st.solid,
                        borderColor: st.solid,
                      },
                    ]}
                  >
                    <View style={[styles.catIconDot, { backgroundColor: active ? 'rgba(255,255,255,0.22)' : `${st.solid}1A` }]}>
                      <FlatIcon name={resolveFlatIcon(st.icon)} size={14} color={active ? '#FFFFFF' : st.solid} />
                    </View>
                    <Text
                      style={[styles.catLabel, active && { color: '#FFFFFF', fontWeight: '800' }]}
                      numberOfLines={1}
                    >
                      {getUiLanguage() === 'es' ? meta.labelEs : meta.labelEn}
                    </Text>
                    {isDone ? (
                      <View style={styles.catDone}>
                        <FlatIcon name="check" size={10} color="#FFFFFF" />
                      </View>
                    ) : null}
                  </PressableScale>
                );
              })}
            </ScrollView>
            )}
          </Reveal>

          {libraryItem ? (
            <PressableScale onPress={() => setLibraryItem(null)} style={{ alignSelf: 'flex-start' }}>
              <View style={ui.row}>
                <FlatIcon name="chevron-left" size={16} color={THEME.violet} />
                <Text style={{ color: THEME.blue, fontSize: 15 }}>Volver al cofre de hoy</Text>
              </View>
            </PressableScale>
          ) : null}

          <DailyItemCard
            key={item.id}
            item={item}
            levelPool={levelItems}
            dateKey={todayKey}
            saved={progress.savedWordIds.includes(item.id)}
            onToggleSave={() => toggleSavedWord(item.id)}
            isAlbumReview={Boolean(libraryItem)}
            quizAlreadyDone={isDailyChestQuizDoneToday(item.id, todayKey, progress.dailyQuizDone, progress.dailyCompleted)}
            onQuizAnswered={(correct) => awardDailyQuiz(item.id, correct)}
            onNextPending={() => {
              const next = drop.items.find(
                (d) => d.id !== item.id && !isDailyChestQuizDoneToday(d.id, todayKey, progress.dailyQuizDone, progress.dailyCompleted)
              );
              if (next) {
                setLibraryItem(null);
                setSelectedId(next.id);
              }
            }}
            hasNextPending={
              !libraryItem &&
              drop.items.some(
                (d) => d.id !== item.id && !isDailyChestQuizDoneToday(d.id, todayKey, progress.dailyQuizDone, progress.dailyCompleted)
              )
            }
          />
        </>
      ) : (
        <WordAlbum
          items={albumItems}
          collected={collected}
          savedIds={progress.savedWordIds}
          styleFor={(c) => CATEGORY_STYLE[c]}
          onOpen={(i) => {
            setLibraryItem(i);
            setView('today');
          }}
        />
      )}
    </View>
  );
}

const MAX_DAILY_SPEAK_ATTEMPTS = 3;
const MAX_BUILDER_ATTEMPTS = 2;

function DailyItemCard({
  item,
  levelPool,
  dateKey,
  saved,
  onToggleSave,
  isAlbumReview = false,
  quizAlreadyDone,
  onQuizAnswered,
  onNextPending,
  hasNextPending,
}: {
  item: DailyItem;
  levelPool: DailyItem[];
  dateKey: string;
  saved: boolean;
  onToggleSave: () => void;
  isAlbumReview?: boolean;
  quizAlreadyDone: boolean;
  onQuizAnswered: (correct: boolean) => boolean;
  onNextPending?: () => void;
  hasNextPending?: boolean;
}) {
  const { locale } = useAppState();
  const { isDoneToday, markDoneToday, countDoneToday, pet, petStage } = useGame();
  const persistedSpeakTries = countDoneToday(`daily:speak:try:${item.id}:`);
  const persistedBuilderTries = countDoneToday(`daily:quiz:r2:${item.id}:`);
  const part1AlreadyDone = isDoneToday(`daily:quiz:p1:${item.id}`);
  const part1PersistedOk = isDoneToday(`daily:quiz:p1ok:${item.id}`);
  const meta = DAILY_CATEGORY_META[item.category];
  const st = CATEGORY_STYLE[item.category];
  // Quiz inteligente sin respuestas obvias: Reto 1 (significado en contexto) + Reto 2 (armar oración con ficha trampa)
  const smartQuiz = useMemo(() => buildDailyChestQuiz(item, levelPool, dateKey), [item, levelPool, dateKey]);
  const meaning = smartQuiz.meaning;
  const builder = smartQuiz.builder;

  const [quizPart, setQuizPart] = useState<1 | 2>(part1AlreadyDone ? 2 : 1);
  const [pickedIdx, setPickedIdx] = useState<number | null>(null);
  const [placedIds, setPlacedIds] = useState<number[]>([]);
  const [builderTries, setBuilderTries] = useState(persistedBuilderTries);
  const [builderStatus, setBuilderStatus] = useState<'idle' | 'right' | 'wrong'>('idle');
  const [quizFinishedNow, setQuizFinishedNow] = useState(false);
  const [quizPassedAll, setQuizPassedAll] = useState(false);
  const [rewarded, setRewarded] = useState(false);

  const [showSpanish, setShowSpanish] = useState(false);
  const [practicing, setPracticing] = useState(false);
  const [alignment, setAlignment] = useState<AlignmentResult | null>(null);
  const [noTranscript, setNoTranscript] = useState(false);
  const [pron, setPron] = useState<PronunciationReport | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [speakTries, setSpeakTries] = useState(persistedSpeakTries);
  const [speakBest, setSpeakBest] = useState<number | null>(null);
  const attemptRef = useRef(0);
  const [step, setStep] = useState<'learn' | 'quiz' | 'speak'>('learn');
  const practiceSentence = builder.sentence;
  const say = (t: string, slow = false) => sayEnglish(t, locale, { slow });

  useEffect(() => {
    stopAllAudio();
  }, [step]);

  const quizInEnglish = !['A1', 'A2'].includes(item.level ?? 'B1');
  const effectiveSpeakTries = Math.min(MAX_DAILY_SPEAK_ATTEMPTS, Math.max(speakTries, persistedSpeakTries));
  const effectiveBuilderTries = Math.min(MAX_BUILDER_ATTEMPTS, Math.max(builderTries, persistedBuilderTries));
  const speakLockedToday =
    isAlbumReview || isDoneToday(`daily:speak:${item.id}`) || effectiveSpeakTries >= MAX_DAILY_SPEAK_ATTEMPTS;
  const quizLocked = isAlbumReview || quizAlreadyDone || quizFinishedNow;
  const part1Correct = pickedIdx !== null ? pickedIdx === meaning.answerIndex : part1PersistedOk;

  const handleStepChange = (next: 'learn' | 'quiz' | 'speak') => {
    if (next === 'quiz' && quizLocked) return;
    if (next === 'speak' && speakLockedToday) return;
    setStep(next);
  };

  const checkBuilder = () => {
    const usedTrap = placedIds.some((id) => builder.shuffled.find((t) => t.id === id)?.isTrap);
    const built = placedIds
      .map((id) => builder.shuffled.find((t) => t.id === id)?.text ?? '')
      .join(' ')
      .trim();
    const expected = builder.target.join(' ').trim();
    const ok = !usedTrap && built.toLowerCase() === expected.toLowerCase();
    const nextTries = effectiveBuilderTries + 1;
    setBuilderTries(nextTries);
    markDoneToday(`daily:quiz:r2:${item.id}:${nextTries}`);
    setBuilderStatus(ok ? 'right' : 'wrong');
    playSfx(ok ? 'correct' : 'wrong');
    if (ok || nextTries >= MAX_BUILDER_ATTEMPTS) {
      const fullPass = ok && part1Correct;
      setQuizPassedAll(fullPass);
      setQuizFinishedNow(true);
      setRewarded(onQuizAnswered(fullPass));
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <SegmentTabs
        compact
        value={step}
        onChange={handleStepChange}
        items={[
          { id: 'learn', label: 'Aprende', icon: 'learn-lamp' },
          {
            id: 'quiz',
            label: 'Quiz',
            icon: 'quiz-stars',
            done: quizLocked,
            disabled: quizLocked && step !== 'quiz',
          },
          {
            id: 'speak',
            label: 'Dilo',
            icon: 'say-wave',
            done: speakLockedToday,
            disabled: speakLockedToday && step !== 'speak',
          },
        ]}
      />

      {step === 'learn' ? (
        <Reveal key="learn" index={0}>
          {!isAlbumReview && quizLocked && speakLockedToday ? (
            <View style={styles.doneBanner}>
              <FlatIcon name="check-circle" size={16} color={THEME.green} />
              <Text style={styles.doneBannerText}>
                Completado hoy · Solo puedes ver este inicio para repasar (Quiz y Dilo cerrados por hoy).
              </Text>
            </View>
          ) : null}
          <View style={[styles.hero, SHADOW.card]}>
            {/* Tarjeta editorial táctil de palabra: banda de color + hoja blanca superpuesta */}
            <View style={[styles.heroBand, { backgroundColor: st.solid }]}>
              <View style={ui.rowBetween}>
                <View style={styles.catBadge}>
                  <FlatIcon name={resolveFlatIcon(st.icon)} size={14} color="#FFFFFF" />
                  <Text style={styles.heroCaption}>{getUiLanguage() === 'es' ? meta.labelEs : meta.labelEn}</Text>
                </View>
                <PressableScale
                  onPress={onToggleSave}
                  accessibilityLabel={saved ? 'Quitar de guardadas' : 'Guardar'}
                  hapticKind="medium"
                  style={styles.bookmarkBtn}
                >
                  <FlatIcon name="bookmark" size={18} color={saved ? '#FFCA3A' : '#FFFFFF'} />
                </PressableScale>
              </View>

              <View style={styles.termRow}>
                <Text style={[styles.term, { flex: 1 }]}>{item.term}</Text>
                <VocabIcon key={item.term} term={item.term} kind={item.partOfSpeech} size={84} idle />
              </View>

              <View style={ui.rowWrap}>
                {item.ipa ? <Text style={styles.ipa}>{item.ipa}</Text> : null}
                <View style={styles.heroPill}>
                  <Text style={styles.heroPillText}>{item.partOfSpeech}</Text>
                </View>
                <View style={styles.heroPill}>
                  <Text style={styles.heroPillText}>{item.register}</Text>
                </View>
                {item.region && item.region !== 'Global' ? (
                  <View style={styles.heroPill}>
                    <Text style={styles.heroPillText}>{item.region}</Text>
                  </View>
                ) : null}
              </View>

              <View style={[ui.row, { marginTop: 4 }]}>
                <PressableScale onPress={() => say(item.term)} style={styles.audioBtn}>
                  <View style={ui.row}>
                    <FlatIcon name="volume" size={16} color={st.solid} />
                    <Text style={[styles.audioText, { color: st.solid }]}>Escuchar</Text>
                  </View>
                </PressableScale>
                <PressableScale onPress={() => say(item.term, true)} style={[styles.audioBtn, styles.audioBtnGhost]}>
                  <View style={ui.row}>
                    <FlatIcon name="speed" size={15} color="#FFFFFF" />
                    <Text style={[styles.audioText, { color: '#FFFFFF' }]}>Lento</Text>
                  </View>
                </PressableScale>
              </View>
            </View>

            <View style={styles.heroBody}>
              {/* Definición con barra lateral de acento */}
              <View style={styles.defRow}>
                <View style={[styles.defAccent, { backgroundColor: st.solid }]} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.blockLabel}>Definición</Text>
                  <Text style={styles.defCopy}>{item.definitionEn}</Text>
                </View>
              </View>

              {/* Tarjeta interactiva para revelar significado en español (solo A1–B1; B2–C2 inmersión 100% inglés) */}
              {getUiLanguage() === 'es' ? (
                <PressableScale
                  onPress={() => setShowSpanish((v) => !v)}
                  scaleTo={0.98}
                  style={[styles.spanish, showSpanish && styles.spanishOpen]}
                >
                  <View style={[styles.spanishIcon, showSpanish && { backgroundColor: '#FFFFFF' }]}>
                    <FlatIcon name={showSpanish ? 'check' : 'eye'} size={15} color={showSpanish ? '#6D4AFF' : '#9A6B16'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.spanishKicker, showSpanish && { color: '#6D4AFF' }]}>
                      {showSpanish ? 'En español' : 'Toca para ver en español'}
                    </Text>
                    <Text style={[styles.spanishText, showSpanish && styles.spanishTextOpen]}>
                      {showSpanish ? item.spanish : 'Intenta entenderlo primero en inglés'}
                    </Text>
                  </View>
                </PressableScale>
              ) : null}

              {item.usageEn && item.usageEn.trim() !== item.definitionEn.trim() ? (
                <Block label="Cómo se usa">
                  <Text style={TYPE.callout}>{item.usageEn}</Text>
                </Block>
              ) : null}

              <Block label="Ejemplos en contexto (toca cualquier palabra para escucharla)">
                {item.examples.map((ex) => (
                  <InteractiveSentence
                    key={ex}
                    sentence={ex}
                    targetTerm={item.term}
                    meaningHint={
                      quizInEnglish
                        ? `${item.term} — ${item.definitionEn}`
                        : `${item.term} = ${item.spanish}`
                    }
                    usageHint={item.usageEn}
                    locale={locale}
                  />
                ))}
              </Block>

              {item.synonyms?.length ? (
                <Block label="Palabras parecidas">
                  <View style={ui.rowWrap}>
                    {item.synonyms.map((sy) => (
                      <Badge key={sy} label={sy} color="#1B6EF3" bg={PASTEL.sky} />
                    ))}
                  </View>
                </Block>
              ) : null}

              {item.watchOutEs && getUiLanguage() === 'es' ? (
                <View style={styles.watch}>
                  <View style={styles.watchIcon}>
                    <FlatIcon name="alert" size={15} color={THEME.red} />
                  </View>
                  <Text style={styles.watchText}>{item.watchOutEs}</Text>
                </View>
              ) : null}
            </View>
          </View>
          {isAlbumReview ? (
            <Button
              label="Escuchar oración de repaso"
              icon="volume-high"
              variant="secondary"
              onPress={() => say(practiceSentence)}
              style={{ marginTop: 12 }}
            />
          ) : quizLocked ? (
            <View style={[ui.row, { marginTop: 12 }]}>
              {!speakLockedToday ? (
                <Button
                  label="Practicar voz (Dilo)"
                  icon="mic"
                  variant="secondary"
                  onPress={() => setStep('speak')}
                  style={{ flex: 1 }}
                />
              ) : null}
              {hasNextPending && onNextPending ? (
                <Button
                  label="Siguiente del cofre →"
                  icon="arrow-forward"
                  onPress={onNextPending}
                  style={{ flex: 1 }}
                />
              ) : (
                <Button
                  label="¡Completado hoy!"
                  icon="checkmark-circle"
                  variant="success"
                  disabled
                  onPress={() => {}}
                  style={{ flex: 1 }}
                />
              )}
            </View>
          ) : (
            <Button
              label="Siguiente: quiz"
              icon="arrow-forward"
              onPress={() => setStep('quiz')}
              style={{ marginTop: 12 }}
            />
          )}
        </Reveal>
      ) : null}

      {step === 'quiz' ? (
        <Reveal key="quiz" index={0}>
          {quizLocked ? (
            <Card tone="green" style={{ gap: 12 }}>
              <View style={ui.rowBetween}>
                <Badge label="Completado hoy" color={THEME.green} bg="#FFFFFF" icon="checkmark-circle" />
                {rewarded ? (
                  <Badge
                    label={quizPassedAll ? '+5 XP · +2 monedas' : '+2 XP por completarlo'}
                    color="#6D4AFF"
                    bg="#FFFFFF"
                    icon="sparkle"
                  />
                ) : null}
              </View>
              {!isAlbumReview ? (
                <View style={{ alignItems: 'center' }}>
                  <BakiReactionStage
                    kind={quizPassedAll ? 'perfect' : 'passed'}
                    pet={pet}
                    stage={petStage.stage}
                    variant="hero"
                  />
                </View>
              ) : null}
              <Text style={[TYPE.headline, { fontSize: 19, color: THEME.ink, textAlign: isAlbumReview ? 'left' : 'center' }]}>
                {isAlbumReview ? `Modo repaso · “${item.term}”` : `¡Ya dominaste “${item.term}” hoy!`}
              </Text>
              <Text style={TYPE.footnote}>
                {isAlbumReview
                  ? 'Las palabras del álbum son para repasar y escuchar cuando quieras. Los retos diarios con XP están en la pestaña «Hoy» del Cofre.'
                  : 'Cada categoría del Cofre Diario (slang, phrasal verb, verbo, adjetivo, expresión y vocabulario) se completa una sola vez al día. Mañana llegan expresiones nuevas.'}
              </Text>
              <View style={styles.example}>
                <PressableScale onPress={() => say(practiceSentence)} scaleTo={0.98}>
                  <View style={styles.exampleRow}>
                    <Text style={styles.exampleText}>“{practiceSentence}”</Text>
                    <View style={styles.examplePlay}>
                      <FlatIcon name="volume" size={15} color="#6D4AFF" />
                    </View>
                  </View>
                </PressableScale>
              </View>
              <View style={ui.row}>
                {!speakLockedToday ? (
                  <Button label="Practicar voz (3 intentos)" icon="mic" small variant="secondary" onPress={() => setStep('speak')} style={{ flex: 1 }} />
                ) : (
                  <Button label="Volver al inicio" icon="arrow-left" small variant="secondary" onPress={() => setStep('learn')} style={{ flex: 1 }} />
                )}
                {hasNextPending && onNextPending ? (
                  <Button label="Siguiente del cofre" icon="arrow-forward" small onPress={onNextPending} style={{ flex: 1 }} />
                ) : null}
              </View>
            </Card>
          ) : (
            <FocusModal
              visible={step === 'quiz' && !quizLocked}
              onClose={() => {
                stopAllAudio();
                setStep('learn');
              }}
              progress={quizPart === 1 ? (pickedIdx !== null ? 0.5 : 0.25) : 0.85}
              stepLabel={`${quizPart} / 2`}
              accentColor={st.solid}
              footer={
                quizPart === 1 ? (
                  pickedIdx !== null ? (
                    <FocusBottomBar
                      status={part1Correct ? 'right' : 'wrong'}
                      title={
                        part1Correct
                          ? quizInEnglish
                            ? 'Spot-on!'
                            : '¡Exacto!'
                          : quizInEnglish
                            ? 'Good catch to remember'
                            : 'Buena pista para recordar'
                      }
                      detail={meaning.explanation}
                      actionLabel={quizInEnglish ? 'Continue' : 'Continuar'}
                      onAction={() => {
                        stopAllAudio();
                        setQuizPart(2);
                      }}
                    />
                  ) : (
                    <FocusBottomBar
                      status="idle"
                      title={quizInEnglish ? 'Pick the closest meaning' : 'Elige la mejor opción'}
                      actionLabel={quizInEnglish ? 'Check' : 'Comprobar'}
                      actionDisabled
                      onAction={() => undefined}
                    />
                  )
                ) : (
                  <FocusBottomBar
                    status={builderStatus === 'wrong' ? 'wrong' : 'idle'}
                    title={
                      builderStatus === 'wrong'
                        ? quizInEnglish
                          ? `Close! ${Math.max(0, MAX_BUILDER_ATTEMPTS - effectiveBuilderTries)} try left`
                          : `Casi — te queda ${Math.max(0, MAX_BUILDER_ATTEMPTS - effectiveBuilderTries)} intento`
                        : quizInEnglish
                          ? `Attempt ${Math.min(MAX_BUILDER_ATTEMPTS, effectiveBuilderTries + 1)}/${MAX_BUILDER_ATTEMPTS}`
                          : `Intento ${Math.min(MAX_BUILDER_ATTEMPTS, effectiveBuilderTries + 1)}/${MAX_BUILDER_ATTEMPTS}`
                    }
                    detail={
                      builderStatus === 'wrong'
                        ? quizInEnglish
                          ? 'Listen to the audio hint above and leave out the 1 trap tile.'
                          : 'Escucha el audio arriba y deja por fuera la 1 ficha trampa.'
                        : undefined
                    }
                    secondaryLabel={placedIds.length > 0 ? (quizInEnglish ? 'Clear' : 'Limpiar') : undefined}
                    onSecondary={() => {
                      setPlacedIds([]);
                      setBuilderStatus('idle');
                    }}
                    actionLabel={quizInEnglish ? 'Check' : 'Comprobar'}
                    actionDisabled={placedIds.length < builder.target.length}
                    onAction={checkBuilder}
                  />
                )
              }
            >
              {quizPart === 1 ? (
                <View style={{ gap: 22 }}>
                  <FocusBakiPrompt
                    eyebrow={quizInEnglish ? `${meta.labelEn} · Meaning in context` : `${meta.labelEs} · Significado en contexto`}
                    instruction={meaning.prompt}
                    prompt={`“${meaning.contextSentence}”`}
                    reactionKind={pickedIdx === null ? null : part1Correct ? 'passed' : 'mistake'}
                    reactionKey={pickedIdx ?? 0}
                    onSpeak={() => say(meaning.contextSentence)}
                  />
                  <KahootChoiceGrid
                    options={meaning.options}
                    picked={pickedIdx}
                    answerIndex={meaning.answerIndex}
                    onPick={(idx) => {
                      setPickedIdx(idx);
                      markDoneToday(`daily:quiz:p1:${item.id}`);
                      if (idx === meaning.answerIndex) markDoneToday(`daily:quiz:p1ok:${item.id}`);
                    }}
                  />
                </View>
              ) : (
                <View style={{ gap: 22 }}>
                  <FocusBakiPrompt
                    eyebrow={
                      quizInEnglish
                        ? `Challenge 2 of 2 · Attempt ${Math.min(MAX_BUILDER_ATTEMPTS, effectiveBuilderTries + 1)}/${MAX_BUILDER_ATTEMPTS}`
                        : `Reto 2 de 2 · Intento ${Math.min(MAX_BUILDER_ATTEMPTS, effectiveBuilderTries + 1)}/${MAX_BUILDER_ATTEMPTS}`
                    }
                    instruction={
                      quizInEnglish
                        ? `Build the sentence with «${item.term}»`
                        : `Construye la oración con «${item.term}»`
                    }
                    prompt={
                      builder.trapText
                        ? quizInEnglish
                          ? 'Tap the tiles in order and leave out the 1 trap tile that does not belong.'
                          : 'Toca las fichas en orden y deja por fuera 1 ficha trampa que no pertenece.'
                        : quizInEnglish
                          ? 'Tap the tiles in order to build the natural sentence.'
                          : 'Toca las fichas en orden para formar la oración natural.'
                    }
                    reactionKind={builderStatus === 'wrong' ? 'mistake' : null}
                    reactionKey={effectiveBuilderTries}
                    onSpeak={() => say(practiceSentence)}
                  />

                  <View
                    style={[
                      styles.builderTray,
                      { minHeight: 74, borderRadius: 20, padding: 14 },
                      builderStatus === 'wrong' && { borderColor: THEME.red, backgroundColor: '#FFF5F7' },
                    ]}
                  >
                    {placedIds.length === 0 ? (
                      <Text style={styles.builderPlaceholder}>
                        {quizInEnglish ? 'Tap the tiles below in order…' : 'Toca las fichas de abajo en orden…'}
                      </Text>
                    ) : (
                      <View style={ui.rowWrap}>
                        {placedIds.map((id) => {
                          const tile = builder.shuffled.find((t) => t.id === id);
                          if (!tile) return null;
                          return (
                            <PressableScale
                              key={`placed-${id}`}
                              hapticKind="light"
                              onPress={() => {
                                setBuilderStatus('idle');
                                setPlacedIds((prev) => prev.filter((x) => x !== id));
                              }}
                              style={styles.tilePlaced}
                            >
                              <Text style={styles.tilePlacedText}>{tile.text}</Text>
                            </PressableScale>
                          );
                        })}
                      </View>
                    )}
                  </View>

                  <View style={[ui.rowWrap, { justifyContent: 'center' }]}>
                    {builder.shuffled.map((tile) => {
                      const used = placedIds.includes(tile.id);
                      return (
                        <PressableScale
                          key={`bank-${tile.id}`}
                          disabled={used}
                          hapticKind="light"
                          onPress={() => {
                            setBuilderStatus('idle');
                            setPlacedIds((prev) => [...prev, tile.id]);
                          }}
                          style={[styles.tileBank, used && styles.tileUsed]}
                        >
                          <Text style={[styles.tileBankText, used && { opacity: 0 }]}>{tile.text}</Text>
                        </PressableScale>
                      );
                    })}
                  </View>
                </View>
              )}
            </FocusModal>
          )}
        </Reveal>
      ) : null}

      {step === 'speak' ? (
        <Reveal key="speak" index={0}>
          <Card>
            <View style={ui.rowBetween}>
              <Eyebrow icon="mic">Dilo en voz alta</Eyebrow>
              <Badge
                label={
                  speakBest !== null
                    ? `Mejor: ${speakBest}% · ${effectiveSpeakTries}/${MAX_DAILY_SPEAK_ATTEMPTS}`
                    : `${effectiveSpeakTries}/${MAX_DAILY_SPEAK_ATTEMPTS} intentos`
                }
                color={speakBest !== null ? THEME.green : THEME.violet}
                bg={speakBest !== null ? '#EAF8EF' : PASTEL.violet}
              />
            </View>
            <Text style={[TYPE.headline, { fontSize: 18, lineHeight: 25 }]}>“{practiceSentence}”</Text>
            {speakLockedToday ? (
              <View style={{ gap: 12, paddingVertical: 6 }}>
                <View style={{ alignItems: 'center', gap: 8 }}>
                  <Badge
                    label={
                      effectiveSpeakTries >= MAX_DAILY_SPEAK_ATTEMPTS
                        ? '3/3 intentos usados · Cerrado hoy'
                        : 'Pronunciación completada hoy'
                    }
                    color={THEME.green}
                    bg="#EAF8EF"
                    icon="checkmark-circle"
                  />
                  <Text style={[TYPE.footnote, { textAlign: 'center' }]}>
                    {speakBest !== null
                      ? `Tu mejor puntaje hoy fue ${speakBest}%. Solo se permiten ${MAX_DAILY_SPEAK_ATTEMPTS} intentos por expresión al día.`
                      : 'Ya completaste tus intentos de pronunciación para esta expresión hoy. Puedes seguir repasándola en «Aprende».'}
                  </Text>
                </View>
                {pron ? (
                  <PronunciationReportView report={pron} locale={locale} reviewing={reviewing} />
                ) : alignment ? (
                  <AlignmentView result={alignment} />
                ) : null}
                <View style={ui.row}>
                  <Button label="Volver al inicio" icon="arrow-left" small variant="secondary" onPress={() => setStep('learn')} style={{ flex: 1 }} />
                  {hasNextPending && onNextPending ? (
                    <Button label="Siguiente del cofre →" icon="arrow-forward" small onPress={onNextPending} style={{ flex: 1 }} />
                  ) : null}
                </View>
              </View>
            ) : !practicing ? (
              <View style={ui.rowWrap}>
                <Button
                  label="Modelo"
                  icon="volume-high"
                  small
                  variant="secondary"
                  onPress={() => say(practiceSentence)}
                />
                <Button
                  label={`Practicar (${MAX_DAILY_SPEAK_ATTEMPTS - effectiveSpeakTries} restantes)`}
                  icon="mic"
                  small
                  onPress={() => setPracticing(true)}
                />
              </View>
            ) : (
              <>
                <RecorderPanel
                  key={`daily-rec-${item.id}-${effectiveSpeakTries}`}
                  locale={locale}
                  maxSeconds={25}
                  hint={`Lee la frase en voz alta (intento ${effectiveSpeakTries + 1} de ${MAX_DAILY_SPEAK_ATTEMPTS})`}
                  referenceText={practiceSentence}
                  onResult={(out) => {
                    const attempt = ++attemptRef.current;
                    setPron(out.pronunciation);
                    setReviewing(!!out.review);
                    out.review?.then((review) => {
                      if (attempt !== attemptRef.current) return;
                      setReviewing(false);
                      setPron((prev) => applyReview(prev, review));
                    });
                    const failed = !out.transcript && !out.pronunciation;
                    setNoTranscript(failed);
                    const al = out.transcript ? alignWords(practiceSentence, out.transcript) : null;
                    setAlignment(al);
                    if (!failed) {
                      const score = out.pronunciation ? out.pronunciation.pronScore : al?.accuracy ?? 0;
                      const nextTries = effectiveSpeakTries + 1;
                      setSpeakBest((prev) => (prev === null ? score : Math.max(prev, score)));
                      setSpeakTries(nextTries);
                      markDoneToday(`daily:speak:try:${item.id}:${nextTries}`);
                      if (score >= 70 || nextTries >= MAX_DAILY_SPEAK_ATTEMPTS) {
                        markDoneToday(`daily:speak:${item.id}`);
                      }
                    }
                  }}
                />
                {noTranscript ? (
                  <Text style={TYPE.footnote}>
                    Tu audio se grabó, pero el servicio de evaluación está temporalmente ocupado. Inténtalo de nuevo en unos segundos.
                  </Text>
                ) : null}
                {pron ? (
                  <PronunciationReportView report={pron} locale={locale} reviewing={reviewing} />
                ) : alignment ? (
                  <View style={{ gap: 10 }}>
                    <View style={[ui.row, { gap: 14 }]}>
                      <ScoreRing score={alignment.accuracy} size={64} stroke={7} />
                      <Text style={[TYPE.subhead, { flex: 1 }]}>
                        Palabras reconocidas. Las rojas o grises son las que conviene repetir despacio.
                      </Text>
                    </View>
                    <AlignmentView result={alignment} />
                  </View>
                ) : null}
              </>
            )}
          </Card>
        </Reveal>
      ) : null}
    </View>
  );
}

function Block({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={TYPE.caption}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  catRow: { gap: 8, paddingVertical: 4, paddingHorizontal: 2 },
  cat: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingLeft: 7,
    paddingRight: 13,
    gap: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: THEME.hairline,
    backgroundColor: THEME.surface,
  },
  catIconDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catActive: { backgroundColor: THEME.ink },
  catLabel: { fontFamily: FONTS.bold, fontSize: 13, fontWeight: '700', color: THEME.ink },
  catDone: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: THEME.green,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: {
    borderRadius: 30,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    overflow: 'hidden',
    marginBottom: 4,
  },
  heroBand: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 34, gap: 10 },
  catBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  bookmarkBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCaption: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800', color: '#FFFFFF' },
  termRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  term: {
    fontFamily: FONTS.displayBold,
    fontSize: 38,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.6,
  },
  ipa: {
    fontFamily: FONTS.semi,
    fontSize: 15,
    color: 'rgba(255,255,255,0.92)',
    marginRight: 4,
  },
  heroPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  heroPillText: { fontFamily: FONTS.bold, fontSize: 12, color: '#FFFFFF', fontWeight: '700' },
  audioBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  audioBtnGhost: { backgroundColor: 'rgba(255,255,255,0.22)' },
  audioText: { fontFamily: FONTS.extraBold, fontSize: 14, fontWeight: '800', color: THEME.ink },
  heroBody: {
    marginTop: -18,
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    backgroundColor: THEME.surface,
    padding: 20,
    gap: 16,
  },
  defRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'stretch',
  },
  defAccent: {
    width: 4,
    borderRadius: 2,
  },
  blockLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    color: THEME.ink3,
  },
  defCopy: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    lineHeight: 23,
    color: THEME.ink,
  },
  example: { backgroundColor: THEME.bg, borderRadius: 18, padding: 14 },
  exampleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  examplePlay: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exampleText: {
    flex: 1,
    fontFamily: FONTS.semi,
    fontSize: 15.5,
    lineHeight: 22,
    color: THEME.ink,
    fontStyle: 'italic',
  },
  spanish: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PASTEL.butter,
    borderRadius: 20,
    padding: 13,
  },
  spanishOpen: {
    backgroundColor: PASTEL.violet,
  },
  spanishIcon: {
    width: 34,
    height: 34,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  spanishKicker: {
    fontFamily: FONTS.extraBold,
    fontSize: 11.5,
    color: '#9A6B16',
  },
  spanishText: { fontFamily: FONTS.bold, fontSize: 14, color: '#7A5B1E' },
  spanishTextOpen: { fontFamily: FONTS.extraBold, fontSize: 16, color: THEME.ink },
  watch: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: PASTEL.peach,
    borderRadius: 18,
    padding: 13,
  },
  watchIcon: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchText: { flex: 1, fontFamily: FONTS.semi, fontSize: 14, color: '#A32037', lineHeight: 20 },
  builderTray: {
    minHeight: 62,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D6D0EC',
    backgroundColor: '#FAF9FD',
    padding: 12,
    justifyContent: 'center',
  },
  builderPlaceholder: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: THEME.ink3,
    textAlign: 'center',
  },
  tilePlaced: {
    backgroundColor: '#6D4AFF',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  tilePlacedText: {
    fontFamily: FONTS.extraBold,
    fontSize: 14.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tileBank: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#DDD8EC',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  tileUsed: {
    backgroundColor: '#F0EEF6',
    borderColor: '#EAE7F2',
  },
  tileBankText: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  catGridDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  catDesktop: {
    flexBasis: '31.5%',
    flexGrow: 1,
    borderRadius: 18,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  catWordPreview: {
    fontFamily: FONTS.semi,
    fontSize: 11.5,
    color: THEME.ink3,
  },
  doneBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EAFBF1',
    borderWidth: 1.5,
    borderColor: '#B5EAD0',
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 10,
    marginBottom: 10,
  },
  doneBannerText: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: '#147A52',
    lineHeight: 18,
  },
  contextQuoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F7F5FC',
    borderWidth: 1.5,
    borderColor: '#E6E1F5',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  contextQuoteText: {
    flex: 1,
    fontFamily: FONTS.semi,
    fontSize: 15.5,
    lineHeight: 22,
    color: THEME.ink,
  },
});
