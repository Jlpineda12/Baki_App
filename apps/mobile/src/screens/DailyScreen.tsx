import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text, getUiLanguage } from '../i18n';
import { FlatIcon, resolveFlatIcon } from '../components/FlatIcons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  alignWords,
  DAILY_CATEGORY_META,
  DAILY_ITEMS,
  findDailyItem,
  getDailyDrop,
  getItemsForLevel,
  type AlignmentResult,
  type DailyCategory,
  type PronunciationReport,
  type DailyItem,
  accent,
} from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { AlignmentView } from '../components/FeedbackView';
import { OptionButton } from '../components/MultipleChoice';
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
  const { todayKey, progress, awardDailyQuiz, completeActivity, todayActivities, toggleSavedWord } = useGame();
  const drop = useMemo(() => getDailyDrop(todayKey, progress.level), [todayKey, progress.level]);
  // Se elige por palabra (no por categoría): si un nivel no tiene, p. ej., slang, esa casilla trae otra palabra de su nivel.
  const [selectedId, setSelectedId] = useState<string>(drop.featured.id);
  const [libraryItem, setLibraryItem] = useState<DailyItem | null>(null);
  const [view, setView] = useState<'today' | 'library'>('today');

  useEffect(() => {
    stopAllAudio();
  }, [selectedId, libraryItem, view]);
  const done = progress.dailyQuizDone[todayKey] ?? [];
  const dropDone = drop.items.filter((i) => done.includes(i.id)).length;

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
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
              {drop.items.map((dropItem) => {
                const c = dropItem.category;
                const meta = DAILY_CATEGORY_META[c];
                const st = CATEGORY_STYLE[c];
                const isDone = done.includes(dropItem.id);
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
            saved={progress.savedWordIds.includes(item.id)}
            onToggleSave={() => toggleSavedWord(item.id)}
            quizAlreadyDone={done.includes(item.id)}
            onQuizAnswered={(correct) => awardDailyQuiz(item.id, correct)}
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

function DailyItemCard({
  item,
  saved,
  onToggleSave,
  quizAlreadyDone,
  onQuizAnswered,
}: {
  item: DailyItem;
  saved: boolean;
  onToggleSave: () => void;
  quizAlreadyDone: boolean;
  onQuizAnswered: (correct: boolean) => boolean;
}) {
  const { locale } = useAppState();
  const meta = DAILY_CATEGORY_META[item.category];
  const st = CATEGORY_STYLE[item.category];
  const [picked, setPicked] = useState<string | null>(null);
  const [rewarded, setRewarded] = useState(false);
  const [showSpanish, setShowSpanish] = useState(false);
  const [practicing, setPracticing] = useState(false);
  const [alignment, setAlignment] = useState<AlignmentResult | null>(null);
  const [noTranscript, setNoTranscript] = useState(false);
  const [pron, setPron] = useState<PronunciationReport | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const attemptRef = useRef(0);
  const [step, setStep] = useState<'learn' | 'quiz' | 'speak'>('learn');
  const practiceSentence = item.examples[0] ?? item.term;
  const say = (t: string, slow = false) => sayEnglish(t, locale, { slow });

  return (
    <View style={{ gap: 14 }}>
      <SegmentTabs
        compact
        value={step}
        onChange={setStep}
        items={[
          { id: 'learn', label: 'Aprende', icon: 'learn-lamp' },
          {
            id: 'quiz',
            label: 'Quiz',
            icon: 'quiz-stars',
            done: quizAlreadyDone || picked === item.quiz.answer,
          },
          { id: 'speak', label: 'Dilo', icon: 'say-wave', done: !!alignment },
        ]}
      />

      {step === 'learn' ? (
        <Reveal key="learn" index={0}>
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

              <Text style={styles.term}>{item.term}</Text>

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

              {/* Tarjeta interactiva para revelar significado en español */}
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

              {item.usageEn && item.usageEn.trim() !== item.definitionEn.trim() ? (
                <Block label="Cómo se usa">
                  <Text style={TYPE.callout}>{item.usageEn}</Text>
                </Block>
              ) : null}

              <Block label="Ejemplos en contexto">
                {item.examples.map((ex) => (
                  <PressableScale key={ex} onPress={() => say(ex)} scaleTo={0.98} style={styles.example}>
                    <View style={styles.exampleRow}>
                      <Text style={styles.exampleText}>“{ex}”</Text>
                      <View style={styles.examplePlay}>
                        <FlatIcon name="volume" size={15} color="#6D4AFF" />
                      </View>
                    </View>
                  </PressableScale>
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

              {item.watchOutEs ? (
                <View style={styles.watch}>
                  <View style={styles.watchIcon}>
                    <FlatIcon name="alert" size={15} color={THEME.red} />
                  </View>
                  <Text style={styles.watchText}>{item.watchOutEs}</Text>
                </View>
              ) : null}
            </View>
          </View>
          <Button
            label="Siguiente: quiz"
            icon="arrow-forward"
            onPress={() => setStep('quiz')}
            style={{ marginTop: 12 }}
          />
        </Reveal>
      ) : null}

      {step === 'quiz' ? (
        <Reveal key="quiz" index={0}>
          <Card>
            <Eyebrow icon="help-circle">Quick quiz</Eyebrow>
            <Text style={[TYPE.headline, { fontSize: 18, lineHeight: 25 }]}>{item.quiz.sentence}</Text>
            <View style={{ gap: 8 }}>
              {item.quiz.options.map((opt) => {
                const isAnswer = opt === item.quiz.answer;
                const state =
                  picked === null
                    ? 'idle'
                    : picked === opt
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
                    disabled={picked !== null}
                    onPress={() => {
                      setPicked(opt);
                      const correct = opt === item.quiz.answer;
                      if (correct) say(item.quiz.sentence.replace('___', item.quiz.answer));
                      setRewarded(onQuizAnswered(correct));
                    }}
                  />
                );
              })}
            </View>
            {picked !== null ? (
              <View style={ui.rowBetween}>
                <Text style={[TYPE.footnote, { flex: 1 }]}>
                  {picked === item.quiz.answer ? 'Correcto. ' : `La respuesta es "${item.quiz.answer}". `}
                  {rewarded
                    ? picked === item.quiz.answer
                      ? '+5 XP · +2 monedas'
                      : '+2 XP por intentarlo'
                    : quizAlreadyDone
                      ? 'Ya sumaste XP hoy.'
                      : ''}
                </Text>
                <Button label="Repetir" small variant="secondary" icon="refresh" onPress={() => setPicked(null)} />
              </View>
            ) : null}
            {picked !== null ? (
              <Button label="Siguiente: dilo en voz alta" icon="mic" onPress={() => setStep('speak')} />
            ) : null}
          </Card>
        </Reveal>
      ) : null}

      {step === 'speak' ? (
        <Reveal key="speak" index={0}>
          <Card>
            <Eyebrow icon="mic">Dilo en voz alta</Eyebrow>
            <Text style={[TYPE.headline, { fontSize: 18, lineHeight: 25 }]}>“{practiceSentence}”</Text>
            {!practicing ? (
              <View style={ui.rowWrap}>
                <Button
                  label="Modelo"
                  icon="volume-high"
                  small
                  variant="secondary"
                  onPress={() => say(practiceSentence)}
                />
                <Button label="Practicar pronunciación" icon="mic" small onPress={() => setPracticing(true)} />
              </View>
            ) : (
              <>
                <RecorderPanel
                  locale={locale}
                  hint="Lee la frase en voz alta"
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
                    setNoTranscript(!out.transcript && !out.pronunciation);
                    setAlignment(out.transcript ? alignWords(practiceSentence, out.transcript) : null);
                  }}
                />
                {noTranscript ? (
                  <Text style={TYPE.footnote}>
                    Tu audio se grabó, pero el servidor de IA no está disponible. Revisa la conexión o la configuración
                    del servidor (ver README) para obtener el puntaje.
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
});
