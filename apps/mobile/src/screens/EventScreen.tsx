import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { seededShuffle } from '@lingopulse/shared';
import { getUiLanguage, Text } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy } from '../components/BakiBuddy';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { FlatIcon, type FlatIconName } from '../components/FlatIcons';
import { OptionButton } from '../components/MultipleChoice';
import { AnimatedBar, haptic, PressableScale, Reveal } from '../components/motion';
import { ShareButton } from '../components/ShareCard';
import { Badge, Button, Card, ScreenHeader, ui } from '../components/ui';
import { eventMissions, eventTimeLeft, type EventWord, type WeeklyEvent } from '../game/events';
import { findFurniture } from '../game/pet';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';

const EVENT_THEME: Record<WeeklyEvent['id'], { accent: string; soft: string; icon: FlatIconName }> = {
  pirate: { accent: '#1B6EF3', soft: PASTEL.sky, icon: 'compass' },
  gamer: { accent: '#6D4AFF', soft: PASTEL.violet, icon: 'game' },
  fandom: { accent: '#EE428A', soft: PASTEL.blush, icon: 'heart' },
  traveler: { accent: '#22B07D', soft: PASTEL.mint, icon: 'map' },
};

const MISSION_ICON: Record<string, FlatIconName> = {
  words: 'sparkle',
  minigame: 'bolt',
  speaking: 'mic',
};

/**
 * Evento semanal 100% flat estilo Baki (cero listas interminables):
 * - Cabecera compacta con tu Baki, contador de días y avance global.
 * - Dos vistas limpias con pestañas: "Palabras" (1 tarjeta enfocada + selector compacto de 6)
 *   y "Misiones y premio" (las 3 misiones + cofre semanal).
 */
export function EventScreen() {
  const { goBack, eventState, openScreen, claimEventReward, pet, petStage } = useGame();
  const { event, progress } = eventState;
  const theme = EVENT_THEME[event.id];
  const left = eventTimeLeft();
  const missions = eventMissions(event, progress);
  const reward = findFurniture(event.rewardFurnitureId);
  const allDone = missions.every((m) => m.done);
  const missionsDone = missions.filter((m) => m.done).length;

  const [tab, setTab] = useState<'words' | 'missions'>('words');
  const [activeIdx, setActiveIdx] = useState(() => {
    const firstPending = event.words.findIndex((w) => !progress.learned.includes(w.id));
    return firstPending >= 0 ? firstPending : 0;
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [confettiTick, setConfettiTick] = useState(0);

  useEffect(() => () => stopAllAudio(), []);

  const currentWord = event.words[Math.min(activeIdx, event.words.length - 1)]!;

  const goNextPending = (justLearnedId: string) => {
    const nextLearned = new Set([...progress.learned, justLearnedId]);
    const nextIdx = event.words.findIndex((w) => !nextLearned.has(w.id));
    if (nextIdx >= 0) setActiveIdx(nextIdx);
    else setConfettiTick((t) => t + 1);
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={event.titleEs}
        subtitle={`Quedan ${left.days} d ${left.hours} h`}
        onBack={goBack}
        icon="sparkle"
      />

      {/* Cabecera flat compacta marca Baki */}
      <Reveal index={0}>
        <View style={[styles.heroBanner, { backgroundColor: theme.accent }]}>
          <View style={{ flex: 1, gap: 6 }}>
            <View style={styles.heroPillRow}>
              <View style={styles.heroPill}>
                <FlatIcon name={theme.icon} size={13} color="#FFFFFF" />
                <Text style={styles.heroPillText}>Evento semanal</Text>
              </View>
              <View style={styles.heroPill}>
                <FlatIcon name="check" size={12} color="#FFCA3A" />
                <Text style={styles.heroPillText}>
                  {missionsDone}/{missions.length} misiones
                </Text>
              </View>
            </View>
            <Text style={styles.heroTitle}>{event.titleEs}</Text>
            <Text style={styles.heroSub}>{event.taglineEs}</Text>
          </View>
          <View style={styles.heroBuddyWrap}>
            <BakiBuddy
              config={pet}
              stage={petStage.stage}
              mood={allDone ? 'celebrate' : 'happy'}
              state={allDone ? 'celebrate' : 'idle'}
              size={72}
              showVoiceDots={false}
            />
          </View>
        </View>
      </Reveal>

      {/* Selector limpio de 2 vistas para evitar scroll infinito */}
      <View style={styles.segment}>
        <PressableScale
          onPress={() => {
            stopAllAudio();
            setTab('words');
          }}
          hapticKind="select"
          style={[styles.segBtn, tab === 'words' && styles.segBtnActive]}
        >
          <FlatIcon name="book" size={15} color={tab === 'words' ? THEME.ink : THEME.ink3} />
          <Text style={[styles.segText, tab === 'words' && { color: THEME.ink }]}>
            Palabras ({progress.learned.length}/{event.words.length})
          </Text>
        </PressableScale>

        <PressableScale
          onPress={() => {
            stopAllAudio();
            setTab('missions');
          }}
          hapticKind="select"
          style={[styles.segBtn, tab === 'missions' && styles.segBtnActive]}
        >
          <FlatIcon name="trophy" size={15} color={tab === 'missions' ? THEME.ink : THEME.ink3} />
          <Text style={[styles.segText, tab === 'missions' && { color: THEME.ink }]}>
            Misiones y premio
          </Text>
          {allDone && !progress.claimed ? <View style={styles.readyDot} /> : null}
        </PressableScale>
      </View>

      {tab === 'words' ? (
        <Reveal key="words-view" index={0} style={{ gap: 12 }}>
          {/* Cuadrícula compacta de las 6 palabras del evento (todo visible de un vistazo) */}
          <View style={styles.wordChipGrid}>
            {event.words.map((w, idx) => {
              const learned = progress.learned.includes(w.id);
              const active = idx === activeIdx;
              return (
                <PressableScale
                  key={w.id}
                  onPress={() => {
                    stopAllAudio();
                    setActiveIdx(idx);
                  }}
                  hapticKind="select"
                  scaleTo={0.96}
                  style={[
                    styles.wordChip,
                    active && { backgroundColor: theme.accent, borderColor: theme.accent },
                    learned && !active && { backgroundColor: PASTEL.mint, borderColor: '#B5EAD0' },
                  ]}
                >
                  <Text
                    style={[
                      styles.wordChipText,
                      active && { color: '#FFFFFF' },
                      learned && !active && { color: '#147A52' },
                    ]}
                    numberOfLines={1}
                  >
                    {w.term}
                  </Text>
                  {learned ? (
                    <FlatIcon name="check" size={12} color={active ? '#FFFFFF' : THEME.green} />
                  ) : null}
                </PressableScale>
              );
            })}
          </View>

          {/* Una sola tarjeta enfocada y limpia */}
          <FocusedEventWordCard
            key={currentWord.id}
            word={currentWord}
            accent={theme.accent}
            soft={theme.soft}
            learned={progress.learned.includes(currentWord.id)}
            others={event.words}
            onLearned={() => goNextPending(currentWord.id)}
          />
        </Reveal>
      ) : (
        <Reveal key="missions-view" index={0} style={{ gap: 14 }}>
          <Card style={{ gap: 14 }}>
            <View style={ui.rowBetween}>
              <Text style={TYPE.title2}>Misiones de la semana</Text>
              <Badge label={`${missionsDone}/${missions.length}`} bg={theme.soft} color={theme.accent} />
            </View>
            {missions.map((m) => (
              <View key={m.id} style={styles.missionRow}>
                <View
                  style={[
                    styles.missionIcon,
                    { backgroundColor: m.done ? PASTEL.mint : theme.soft },
                  ]}
                >
                  <FlatIcon
                    name={m.done ? 'check' : MISSION_ICON[m.id] ?? 'sparkle'}
                    size={17}
                    color={m.done ? THEME.green : theme.accent}
                  />
                </View>
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={[styles.missionText, m.done && { color: THEME.green }]}>
                    {m.labelEs}
                  </Text>
                  <AnimatedBar
                    value={m.progress}
                    colors={m.done ? [THEME.green, THEME.green] : [theme.accent, theme.accent]}
                    height={7}
                    track="#ECEAF3"
                  />
                </View>
              </View>
            ))}

            <View style={ui.row}>
              <Button
                label="Carrera del evento"
                icon="bolt"
                variant="primary"
                onPress={() => openScreen({ name: 'minigame', game: 'event-rush' })}
                style={{ flex: 1 }}
              />
              <Button
                label="Speaking"
                icon="mic"
                variant="secondary"
                onPress={() => openScreen({ name: 'speaking' })}
                style={{ flex: 1 }}
              />
            </View>
          </Card>

          <Card tone="gold" style={[styles.rewardCard, { overflow: 'visible' }]}>
            <ConfettiBurst trigger={confettiTick} count={22} />
            <View style={styles.rewardIcon}>
              <FlatIcon name={progress.claimed ? 'check-circle' : 'gift'} size={26} color={THEME.gold} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.rewardKicker}>PREMIO EXCLUSIVO</Text>
              <Text style={styles.rewardTitle}>{reward?.nameEs ?? 'Premio semanal'}</Text>
              <Text style={styles.rewardSub}>+{event.rewardCoins} monedas · solo esta semana</Text>
            </View>
            <Button
              label={progress.claimed ? 'Tuyo' : 'Abrir'}
              icon={progress.claimed ? 'checkmark' : 'gift'}
              variant={allDone && !progress.claimed ? 'gold' : 'secondary'}
              disabled={progress.claimed}
              small
              onPress={() => {
                const res = claimEventReward();
                if (res.ok) {
                  playSfx('fanfare');
                  haptic('success');
                  setConfettiTick((t) => t + 1);
                }
                setNotice(res.ok ? `¡${reward?.nameEs ?? 'Premio'} ya está en tu colección!` : res.reason ?? null);
              }}
            />
          </Card>
          {notice ? <Text style={styles.noticeText}>{notice}</Text> : null}
        </Reveal>
      )}
    </View>
  );
}

function FocusedEventWordCard({
  word,
  accent,
  soft,
  learned,
  others,
  onLearned,
}: {
  word: EventWord;
  accent: string;
  soft: string;
  learned: boolean;
  others: EventWord[];
  onLearned: () => void;
}) {
  const { locale } = useAppState();
  const { learnEventWord } = useGame();
  const [picked, setPicked] = useState<string | null>(null);

  const isEn = getUiLanguage() === 'en';
  const meaningOf = (w: EventWord) => (isEn ? w.definitionEn : w.meaningEs);
  const answerMeaning = meaningOf(word);

  const options = useMemo(() => {
    const distractors = seededShuffle(
      others.filter((o) => o.id !== word.id),
      `ev-opt-${word.id}`,
    )
      .slice(0, 2)
      .map((o) => (isEn ? o.definitionEn : o.meaningEs));
    return seededShuffle([answerMeaning, ...distractors], `ev-mix-${word.id}`);
  }, [word, others, isEn, answerMeaning]);

  return (
    <Card style={{ gap: 14 }}>
      <View style={ui.rowBetween}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.term}>{word.term}</Text>
          <Text style={styles.defEn}>{word.definitionEn}</Text>
        </View>
        <PressableScale
          onPress={() => sayEnglish(word.term, locale)}
          hapticKind="select"
          style={[styles.audioCircle, { backgroundColor: soft }]}
          accessibilityLabel={`Escuchar ${word.term}`}
        >
          <FlatIcon name="volume" size={20} color={accent} />
        </PressableScale>
      </View>

      <PressableScale
        onPress={() => sayEnglish(word.example, locale)}
        hapticKind="light"
        style={styles.exampleBox}
      >
        <FlatIcon name="volume" size={16} color="#6D4AFF" />
        <Text style={styles.exampleText}>“{word.example}”</Text>
      </PressableScale>

      {learned ? (
        <View style={styles.learnedRow}>
          <View style={ui.row}>
            <FlatIcon name="check-circle" size={18} color={THEME.green} />
            <Text style={styles.learnedText}>
              {isEn ? `Mastered · ${word.definitionEn}` : `Dominada · ${word.meaningEs}`}
            </Text>
          </View>
          <ShareButton data={{ kind: 'word', term: word.term, meaningEs: answerMeaning, example: word.example }} />
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <Text style={TYPE.caption}>¿Qué significa “{word.term}”?</Text>
          {options.map((o) => {
            const isAns = o === answerMeaning;
            const state = picked === null ? 'idle' : picked === o ? (isAns ? 'right' : 'wrong') : isAns ? 'reveal' : 'idle';
            return (
              <OptionButton
                key={o}
                label={o}
                state={state}
                disabled={picked !== null}
                onPress={() => {
                  setPicked(o);
                  if (isAns) {
                    setTimeout(() => {
                      learnEventWord(word.id);
                      onLearned();
                    }, 650);
                  } else {
                    setTimeout(() => setPicked(null), 950);
                  }
                }}
              />
            );
          })}
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 48, gap: 14 },
  heroBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
    borderRadius: 28,
  },
  heroPillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  heroPillText: { fontFamily: FONTS.extraBold, fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' },
  heroTitle: { fontFamily: FONTS.displayBold, fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
  heroSub: { fontFamily: FONTS.semi, fontSize: 13.5, lineHeight: 19, color: 'rgba(255,255,255,0.92)' },
  heroBuddyWrap: {
    width: 82,
    height: 82,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segment: {
    flexDirection: 'row',
    backgroundColor: '#ECEAF3',
    borderRadius: 18,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 14,
  },
  segBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  segText: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: THEME.ink3 },
  readyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: THEME.green },
  wordChipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  wordChip: {
    flexBasis: '31%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1.5,
    borderColor: '#E5E2EE',
    borderBottomWidth: 3,
    borderBottomColor: '#D8D3E6',
  },
  wordChipText: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: THEME.ink },
  term: { fontFamily: FONTS.displayBold, fontSize: 25, fontWeight: '700', color: THEME.ink },
  defEn: { fontFamily: FONTS.semi, fontSize: 14, lineHeight: 20, color: THEME.ink2 },
  audioCircle: {
    width: 46,
    height: 46,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exampleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAF9FC',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: '#ECEAF3',
  },
  exampleText: { flex: 1, fontFamily: FONTS.semi, fontSize: 14.5, fontStyle: 'italic', color: THEME.ink },
  learnedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    backgroundColor: PASTEL.mint,
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  learnedText: { fontFamily: FONTS.extraBold, fontSize: 13.5, fontWeight: '800', color: '#147A52' },
  missionRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  missionIcon: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  missionText: { fontFamily: FONTS.bold, fontSize: 14, fontWeight: '700', color: THEME.ink },
  rewardCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rewardIcon: {
    width: 50,
    height: 50,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rewardKicker: { fontFamily: FONTS.extraBold, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7, color: '#9A6B16' },
  rewardTitle: { fontFamily: FONTS.displayBold, fontSize: 17, fontWeight: '700', color: THEME.ink },
  rewardSub: { fontFamily: FONTS.semi, fontSize: 12.5, color: THEME.ink2 },
  noticeText: { fontFamily: FONTS.bold, fontSize: 13, color: '#6D4AFF', textAlign: 'center' },
});
