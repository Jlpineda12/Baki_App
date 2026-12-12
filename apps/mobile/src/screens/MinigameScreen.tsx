import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import {
  ERROR_HUNT_ITEMS,
  getItemsForLevel,
  localDateKey,
  uiLanguageFor,
  type DailyItem,
  type PracticeLevel,
  type UiLanguage,
} from '@lingopulse/shared';
import { currentEvent } from '../game/events';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiSpeechBubble } from '../components/BakiBuddy';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { FlatIcon, type FlatIconName } from '../components/FlatIcons';
import { OptionButton } from '../components/MultipleChoice';
import { AnimatedBar, haptic, PressableScale, Reveal, usePop, useShake } from '../components/motion';
import { Button } from '../components/ui';
import { displayPetName } from '../game/pet';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';

/**
 * Minijuegos de Baki (100% flat, enfoque a pantalla completa con barra de progreso y reacciones en texto de Baki).
 */

export type GameId = 'word-rush' | 'sharp-ear' | 'sentence-builder' | 'error-hunt' | 'event-rush';

const GAMES: Array<{
  id: GameId;
  title: string;
  desc: string;
  icon: FlatIconName;
  accent: string;
  bg: string;
  rounds: number;
}> = [
  {
    id: 'word-rush',
    title: 'Palabra Veloz',
    desc: 'Elige el significado correcto antes de que acabe el tiempo.',
    icon: 'bolt',
    accent: '#D98200',
    bg: PASTEL.butter,
    rounds: 8,
  },
  {
    id: 'sharp-ear',
    title: 'Oído Fino',
    desc: 'Escucha la palabra en inglés y elige cómo se escribe.',
    icon: 'headphones',
    accent: '#6D4AFF',
    bg: PASTEL.violet,
    rounds: 8,
  },
  {
    id: 'sentence-builder',
    title: 'Arma la Frase',
    desc: 'Ordena las palabras para construir una oración real.',
    icon: 'book',
    accent: THEME.green,
    bg: PASTEL.mint,
    rounds: 5,
  },
  {
    id: 'error-hunt',
    title: 'Encuentra el Error',
    desc: 'Toca la palabra incorrecta en frases con errores típicos.',
    icon: 'alert',
    accent: THEME.red,
    bg: PASTEL.peach,
    rounds: 6,
  },
];

const EVENT_GAME = {
  id: 'event-rush' as const,
  title: 'Carrera del Evento',
  desc: '',
  icon: 'sparkle' as FlatIconName,
  accent: '#6D4AFF',
  bg: PASTEL.violet,
  rounds: 6,
};

function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const shortSpanish = (item: DailyItem) => (item.spanish ?? '').split(/[;(]/)[0]!.trim();
const shortDefinition = (item: DailyItem) => {
  const first = item.definitionEn.split(/(?<=[.;])\s/)[0]!.trim().replace(/;$/, '');
  return first.length > 140 ? `${first.slice(0, 137).trim()}…` : first;
};

export function MinigameScreen({ initialGame }: { initialGame?: GameId }) {
  const { goBack, progress, pet, petStage } = useGame();
  const [game, setGame] = useState<GameId | null>(initialGame ?? null);
  const todayBest = progress.minigameLog?.[localDateKey()] ?? {};

  if (game) {
    if (initialGame && todayBest[game] !== undefined) {
      return (
        <View style={styles.screen}>
          <View style={styles.topBar}>
            <PressableScale onPress={goBack} style={styles.roundBtn} accessibilityLabel="Volver">
              <FlatIcon name="arrow-left" size={19} color={THEME.ink} />
            </PressableScale>
            <Text style={styles.topTitle}>Minijuegos</Text>
            <View style={{ width: 42 }} />
          </View>
          <DailyDoneCard
            title="¡Minijuego completado hoy!"
            subtitle="Ya jugaste este minijuego hoy y guardamos tus estrellas. Mañana se desbloquea una nueva partida."
            badge="Hecho hoy"
            onBack={goBack}
          />
        </View>
      );
    }
    return <GamePlayer gameId={game} onExit={() => (initialGame ? goBack() : setGame(null))} />;
  }

  return (
    <View style={styles.screen}>
      {/* Cabecera limpia de pantalla completa */}
      <View style={styles.topBar}>
        <PressableScale onPress={goBack} style={styles.roundBtn} accessibilityLabel="Volver">
          <FlatIcon name="arrow-left" size={19} color={THEME.ink} />
        </PressableScale>
        <Text style={styles.topTitle}>Minijuegos</Text>
        <View style={styles.starPill}>
          <FlatIcon name="star" size={15} color="#FFCA3A" />
          <Text style={styles.starPillText}>{progress.stars ?? 0}</Text>
        </View>
      </View>

      {/* Banner alegre con Baki invitando a jugar */}
      <Reveal index={0}>
        <View style={styles.hubHero}>
          <BakiBuddy config={pet} stage={petStage.stage} state="greet" mood="happy" size={78} showVoiceDots={false} />
          <View style={{ flex: 1, gap: 4 }}>
            <BakiSpeechBubble text="¡Rondas rápidas de 1 minuto para entrenar!" pointer="left" />
          </View>
        </View>
      </Reveal>

      {/* Tarjetas pastel limpias (1 partida diaria por minijuego para cuidar hábito y API de audio) */}
      <View style={{ gap: 12 }}>
        {GAMES.map((g, i) => {
          const best = todayBest[g.id];
          const doneToday = best !== undefined;
          return (
            <Reveal key={g.id} index={i + 1}>
              <PressableScale
                disabled={doneToday}
                onPress={() => {
                  if (!doneToday) setGame(g.id);
                }}
                scaleTo={doneToday ? 1 : 0.97}
                style={[
                  styles.gameCard,
                  { backgroundColor: doneToday ? '#F6FDF9' : g.bg },
                  doneToday && { borderWidth: 1.5, borderColor: '#B8EBD4', opacity: 0.9 },
                ]}
              >
                <View style={[styles.gameIconTile, doneToday && { backgroundColor: THEME.green }]}>
                  <FlatIcon name={doneToday ? 'check' : g.icon} size={26} color={doneToday ? '#FFFFFF' : g.accent} />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.gameTitle}>{g.title}</Text>
                  <Text style={styles.gameDesc}>
                    {doneToday ? 'Completado hoy · Vuelve mañana por más estrellas.' : g.desc}
                  </Text>
                  <View style={styles.starsRow}>
                    {[1, 2, 3].map((n) => (
                      <FlatIcon
                        key={n}
                        name="star"
                        size={16}
                        color={best !== undefined && best >= n ? '#F2A318' : 'rgba(24,25,32,0.16)'}
                      />
                    ))}
                    <Text style={[styles.bestText, doneToday && { color: THEME.green }]}>
                      {doneToday ? 'Hecho hoy' : `${g.rounds} rondas`}
                    </Text>
                  </View>
                </View>
                {doneToday ? (
                  <FlatIcon name="lock" size={16} color={THEME.green} />
                ) : (
                  <FlatIcon name="chevron-right" size={18} color={g.accent} />
                )}
              </PressableScale>
            </Reveal>
          );
        })}
      </View>
    </View>
  );
}

interface Round {
  explanation?: string;
  wrongIndex?: number;
  prompt: string;
  speak?: string;
  options: string[];
  answer: string;
  words?: string[];
}

/** Historial de sesión para evitar repetir preguntas en minijuegos y Spanglish. */
const recentMinigameKeys = new Set<string>();

function pickFresh<T>(pool: T[], keyOf: (item: T) => string, count: number): T[] {
  const unseen = shuffle(pool.filter((it) => !recentMinigameKeys.has(keyOf(it))));
  const seen = shuffle(pool.filter((it) => recentMinigameKeys.has(keyOf(it))));
  const chosen = [...unseen, ...seen].slice(0, count);
  if (recentMinigameKeys.size > 160) recentMinigameKeys.clear();
  chosen.forEach((it) => recentMinigameKeys.add(keyOf(it)));
  return chosen;
}

function buildRounds(gameId: GameId, level: PracticeLevel, lang: UiLanguage): Round[] {
  if (gameId === 'error-hunt') {
    // Prioriza errores del nivel del estudiante (y niveles vecinos) sin repetir los recién jugados
    const order: PracticeLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const lvlIdx = order.indexOf(level);
    const matching = ERROR_HUNT_ITEMS.filter((it) => {
      if (!it.level) return true;
      return Math.abs(order.indexOf(it.level) - lvlIdx) <= 1;
    });
    const source = matching.length >= 6 ? matching : ERROR_HUNT_ITEMS;
    return pickFresh(source, (it) => `eh:${it.sentence}`, 6).map((it) => ({
      prompt: it.sentence,
      words: it.sentence.split(' '),
      wrongIndex: it.wrongIndex,
      options: [],
      answer: it.correction,
      explanation: lang === 'en' ? it.explanationEn ?? it.explanationEs : it.explanationEs,
    }));
  }
  if (gameId === 'event-rush') {
    const words = currentEvent().event.words;
    if (lang === 'en') {
      return shuffle(words).map((w) => {
        const others = shuffle(words.filter((o) => o.id !== w.id)).slice(0, 3).map((o) => o.term);
        return { prompt: w.definitionEn, options: shuffle([w.term, ...others]), answer: w.term };
      });
    }
    return shuffle(words).map((w) => {
      const others = shuffle(words.filter((o) => o.id !== w.id))
        .slice(0, 3)
        .map((o) => o.meaningEs);
      const ans = w.meaningEs;
      return { prompt: w.term, options: shuffle([ans, ...others]), answer: ans };
    });
  }
  const levelItems = getItemsForLevel(level);
  if (gameId === 'word-rush') {
    if (lang === 'en') {
      return pickFresh(levelItems, (d) => `wr:${d.id}`, 8).map((item) => {
        const others = shuffle(levelItems.filter((d) => d.id !== item.id && d.term !== item.term))
          .slice(0, 3)
          .map((d) => d.term);
        return { prompt: shortDefinition(item), options: shuffle([item.term, ...others]), answer: item.term };
      });
    }
    const withGloss = levelItems.filter((d) => {
      const g = shortSpanish(d);
      return g.length > 0 && g.length <= 45;
    });
    return pickFresh(withGloss, (d) => `wr:${d.id}`, 8).map((item) => {
      const answer = shortSpanish(item);
      const others = shuffle(withGloss.filter((d) => d.id !== item.id && shortSpanish(d) !== answer))
        .slice(0, 3)
        .map(shortSpanish);
      return { prompt: item.term, options: shuffle([answer, ...others]), answer };
    });
  }
  if (gameId === 'sharp-ear') {
    return pickFresh(levelItems, (d) => `se:${d.id}`, 8).map((item) => {
      const sameCat = shuffle(levelItems.filter((d) => d.id !== item.id && d.category === item.category && d.term !== item.term));
      const fallback = shuffle(levelItems.filter((d) => d.id !== item.id && d.term !== item.term));
      const seen = new Set<string>([item.term]);
      const others: string[] = [];
      for (const cand of [...sameCat, ...fallback]) {
        if (!seen.has(cand.term)) {
          seen.add(cand.term);
          others.push(cand.term);
          if (others.length >= 3) break;
        }
      }
      return {
        prompt: lang === 'en' ? 'Listen and choose' : 'Escucha y elige',
        speak: item.term,
        options: shuffle([item.term, ...others]),
        answer: item.term,
      };
    });
  }
  // Arma la Frase: soporta frases cortas y medianas agrupadas en 4–7 bloques limpios (nunca sale ya ordenada)
  const candidates = levelItems
    .map((item) => item.examples[0]!)
    .filter((s) => Boolean(s) && s.split(/\s+/).length >= 4 && s.split(/\s+/).length <= 14);
  return pickFresh(candidates, (s) => `sb:${s}`, 6).map((sentence) => {
    const rawWords = sentence.replace(/[“”"]/g, '').trim().split(/\s+/);
    const chunks: string[] = [];
    if (rawWords.length <= 7) {
      chunks.push(...rawWords);
    } else {
      const step = Math.ceil(rawWords.length / 6);
      for (let k = 0; k < rawWords.length; k += step) {
        chunks.push(rawWords.slice(k, k + step).join(' '));
      }
    }
    let mixed = shuffle(chunks);
    if (mixed.length > 1 && mixed.every((w, i) => w === chunks[i])) {
      mixed = [...mixed.slice(1), mixed[0]!];
    }
    return {
      prompt: lang === 'en' ? 'Put the blocks in order' : 'Ordena los bloques',
      options: [],
      answer: chunks.join(' '),
      words: mixed,
    };
  });
}

function GamePlayer({ gameId, onExit }: { gameId: GameId; onExit: () => void }) {
  const { finishMinigame, pet, petStage, progress } = useGame();
  const { locale } = useAppState();
  const meta = GAMES.find((g) => g.id === gameId) ?? EVENT_GAME;
  const lang = uiLanguageFor(progress.level);
  const rounds = useMemo(() => buildRounds(gameId, progress.level, lang), [gameId, progress.level, lang]);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [lastOutcome, setLastOutcome] = useState<'idle' | 'right' | 'wrong'>('idle');
  const [correct, setCorrect] = useState(0);
  const [combo, setCombo] = useState(0);
  const [timeLeft, setTimeLeft] = useState(gameId === 'word-rush' || gameId === 'event-rush' ? 60 : 0);
  const [result, setResult] = useState<ReturnType<typeof finishMinigame> | null>(null);
  const [built, setBuilt] = useState<string[]>([]);
  const finished = useRef(false);
  const pop = usePop();
  const shake = useShake();
  const round = rounds[index];
  const petName = displayPetName(pet.name);

  const end = (finalCorrect: number) => {
    if (finished.current) return;
    finished.current = true;
    setResult(finishMinigame(gameId, finalCorrect, rounds.length));
  };

  useEffect(() => {
    if ((gameId !== 'word-rush' && gameId !== 'event-rush') || result) return;
    if (timeLeft <= 0) {
      end(correct);
      return;
    }
    const t = setTimeout(() => setTimeLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, gameId, result]);

  useEffect(() => {
    stopAllAudio();
    if (round?.speak) sayEnglish(round.speak, locale);
  }, [round, locale]);

  useEffect(() => () => stopAllAudio(), []);

  const advance = (wasRight: boolean) => {
    const nextCorrect = correct + (wasRight ? 1 : 0);
    setCorrect(nextCorrect);
    setCombo((c) => (wasRight ? c + 1 : 0));
    setLastOutcome(wasRight ? 'right' : 'wrong');
    setTimeout(() => {
      if (index + 1 >= rounds.length) end(nextCorrect);
      else {
        setIndex((i) => i + 1);
        setPicked(null);
        setBuilt([]);
        setLastOutcome('idle');
      }
    }, wasRight ? 600 : 1150);
  };

  if (result) {
    const earnedStars = correct / rounds.length >= 0.9 ? 3 : correct / rounds.length >= 0.6 ? 2 : correct > 0 ? 1 : 0;
    return (
      <View style={styles.screen}>
        <Reveal index={0}>
          <View style={[styles.resultCard, { backgroundColor: meta.bg }]}>
            <BakiBuddy
              config={pet}
              stage={petStage.stage}
              mood={earnedStars >= 1 ? 'celebrate' : 'happy'}
              state={earnedStars >= 1 ? 'celebrate' : 'idle'}
              size={134}
            />
            <Text style={TYPE.largeTitle}>
              {earnedStars >= 2 ? '¡Excelente!' : earnedStars === 1 ? '¡Bien hecho!' : '¡Sigue practicando!'}
            </Text>
            <Text style={TYPE.subhead}>
              {correct} de {rounds.length} correctas
            </Text>
            <View style={styles.starsRow}>
              {[1, 2, 3].map((n) => (
                <FlatIcon
                  key={n}
                  name="star"
                  size={36}
                  color={earnedStars >= n ? '#F2A318' : 'rgba(24,25,32,0.16)'}
                />
              ))}
            </View>
            <View style={styles.rewardRow}>
              <View style={styles.rewardPill}>
                <FlatIcon name="star" size={16} color="#F2A318" />
                <Text style={styles.rewardText}>+{result.stars}</Text>
              </View>
              <View style={styles.rewardPill}>
                <FlatIcon name="coin" size={16} color={THEME.goldBright} />
                <Text style={styles.rewardText}>+{result.coins}</Text>
              </View>
              <View style={styles.rewardPill}>
                <FlatIcon name="bolt" size={16} color="#6D4AFF" />
                <Text style={styles.rewardText}>+{result.xp} XP</Text>
              </View>
            </View>
          </View>
        </Reveal>
        <Button label="Volver a minijuegos" icon="arrow-left" variant="primary" onPress={onExit} />
      </View>
    );
  }

  if (!round) return null;
  const progressRatio = (index + (picked !== null ? 1 : 0)) / rounds.length;
  const bakiLine =
    lastOutcome === 'right'
      ? combo >= 2
        ? `¡Racha x${combo}! Vas volando`
        : '¡Exacto! Muy bien'
      : lastOutcome === 'wrong'
        ? '¡Casi! A la siguiente sale'
        : `Ronda ${index + 1} · ¡Tú puedes!`;

  return (
    <View style={styles.screen}>
      {/* Cabecera a pantalla completa estilo Duolingo con barra de progreso */}
      <View style={styles.topBar}>
        <PressableScale onPress={onExit} style={styles.roundBtn} accessibilityLabel="Salir del minijuego">
          <FlatIcon name="close" size={18} color={THEME.ink} />
        </PressableScale>
        <View style={{ flex: 1 }}>
          <AnimatedBar value={progressRatio} colors={['#22B07D', '#22B07D']} height={11} track="#E7E5EE" />
        </View>
        {gameId === 'word-rush' || gameId === 'event-rush' ? (
          <View style={[styles.timer, timeLeft <= 10 && { backgroundColor: PASTEL.blush }]}>
            <FlatIcon name="clock" size={15} color={timeLeft <= 10 ? THEME.red : THEME.ink2} />
            <Text style={[styles.timerText, timeLeft <= 10 && { color: THEME.red }]}>{timeLeft}s</Text>
          </View>
        ) : (
          <Text style={styles.roundCounter}>
            {index + 1}/{rounds.length}
          </Text>
        )}
      </View>

      {/* Baki animándote con caja de texto reactiva */}
      <View style={styles.bakiRow}>
        <BakiBuddy
          config={pet}
          stage={petStage.stage}
          mood={lastOutcome === 'right' ? 'celebrate' : lastOutcome === 'wrong' ? 'angry' : 'happy'}
          state={lastOutcome === 'right' ? 'celebrate' : 'idle'}
          size={66}
          showVoiceDots={false}
        />
        <View style={{ flex: 1 }}>
          <BakiSpeechBubble text={bakiLine} pointer="left" />
        </View>
      </View>

      {/* Tarjeta principal del reto */}
      <Reveal key={index} index={0}>
        <View style={[styles.promptCard, { backgroundColor: meta.bg }]}>
          {round.speak ? (
            <PressableScale onPress={() => sayEnglish(round.speak!, locale)} style={styles.speakBtn}>
              <View style={styles.speakCircle}>
                <FlatIcon name="volume" size={28} color="#FFFFFF" />
              </View>
              <Text style={styles.speakText}>Toca para escuchar</Text>
            </PressableScale>
          ) : (
            <Text style={[styles.promptText, gameId === 'error-hunt' && { fontSize: 22 }]}>
              {gameId === 'error-hunt' ? 'Encuentra el error' : round.prompt}
            </Text>
          )}
          <Text style={styles.promptHint}>
            {gameId === 'word-rush' || gameId === 'event-rush'
              ? lang === 'en'
                ? '¿Cuál es la palabra?'
                : '¿Qué significa?'
              : gameId === 'sharp-ear'
                ? '¿Qué palabra escuchaste?'
                : gameId === 'error-hunt'
                  ? 'Toca la palabra que está mal escrita o usada'
                  : 'Toca las palabras en orden'}
          </Text>
        </View>
      </Reveal>

      {gameId === 'error-hunt' && round.words ? (
        <Animated.View style={[{ gap: 12 }, shake.style]}>
          <View style={styles.wordBank}>
            {round.words.map((w, i) => {
              const chosen = picked !== null && Number(picked) === i;
              const isWrongWord = i === round.wrongIndex;
              const reveal = picked !== null && isWrongWord;
              return (
                <PressableScale
                  key={`${w}-${i}`}
                  hapticKind="select"
                  disabled={picked !== null}
                  onPress={() => {
                    setPicked(String(i));
                    const right = isWrongWord;
                    if (right) {
                      haptic('success');
                      pop.pop();
                    } else {
                      haptic('error');
                      shake.shake();
                    }
                    advance(right);
                  }}
                  style={[
                    styles.wordChip,
                    reveal && { backgroundColor: PASTEL.blush, borderColor: THEME.red },
                    chosen && !isWrongWord && { backgroundColor: PASTEL.butter, borderColor: '#F2A318' },
                  ]}
                >
                  <Text style={[styles.wordText, reveal && { color: THEME.red, textDecorationLine: 'line-through' }]}>{w}</Text>
                </PressableScale>
              );
            })}
          </View>
          {picked !== null ? (
            <View style={styles.explainPill}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <FlatIcon name="check-circle" size={16} color={THEME.green} />
                <Text style={styles.explainCorrect}>{round.answer}</Text>
              </View>
              {round.explanation ? <Text style={TYPE.footnote}>{round.explanation}</Text> : null}
            </View>
          ) : null}
        </Animated.View>
      ) : gameId === 'sentence-builder' && round.words ? (
        <Animated.View style={[{ gap: 12 }, shake.style]}>
          <View style={styles.builtArea}>
            {built.length === 0 ? <Text style={TYPE.footnote}>Tu frase aparecerá aquí…</Text> : null}
            {built.map((w, i) => (
              <PressableScale
                key={`${w}-${i}`}
                hapticKind="select"
                onPress={() => picked === null && setBuilt((b) => b.filter((_, k) => k !== i))}
                style={styles.wordChipPlaced}
              >
                <Text style={[styles.wordText, { color: '#6D4AFF' }]}>{w}</Text>
              </PressableScale>
            ))}
          </View>
          <View style={styles.wordBank}>
            {round.words.map((w, i) => {
              const usedCount = built.filter((b) => b === w).length;
              const occurrence = round.words!.slice(0, i).filter((x) => x === w).length;
              const used = usedCount > occurrence;
              return (
                <PressableScale
                  key={`${w}-${i}`}
                  hapticKind="select"
                  disabled={used || picked !== null}
                  onPress={() => setBuilt((b) => [...b, w])}
                  style={[styles.wordChip, used && { opacity: 0.25 }]}
                >
                  <Text style={styles.wordText}>{w}</Text>
                </PressableScale>
              );
            })}
          </View>
          {picked !== null ? (
            <Text style={[TYPE.headline, { color: picked === round.answer ? THEME.green : THEME.red, textAlign: 'center' }]}>
              {picked === round.answer ? '¡Perfecto!' : `Forma natural: “${round.answer}”`}
            </Text>
          ) : (
            <Button
              label="Comprobar"
              icon="check"
              variant="success"
              disabled={built.length !== round.words.length}
              onPress={() => {
                const attempt = built.join(' ');
                const right = attempt === round.answer;
                setPicked(attempt);
                if (right) {
                  haptic('success');
                  pop.pop();
                  sayEnglish(round.answer, locale);
                } else {
                  haptic('error');
                  shake.shake();
                }
                advance(right);
              }}
            />
          )}
        </Animated.View>
      ) : (
        <View style={{ gap: 10 }}>
          {round.options.map((opt) => {
            const isAnswer = opt === round.answer;
            const state = picked === null ? 'idle' : picked === opt ? (isAnswer ? 'right' : 'wrong') : isAnswer ? 'reveal' : 'idle';
            return (
              <OptionButton
                key={opt}
                label={opt}
                state={state}
                disabled={picked !== null}
                onPress={() => {
                  setPicked(opt);
                  if (isAnswer) pop.pop();
                  advance(isAnswer);
                }}
              />
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 40, gap: 16 },
  topBar: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { flex: 1, fontFamily: FONTS.displayBold, fontSize: 22, fontWeight: '700', color: THEME.ink, textAlign: 'center' },
  starPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PASTEL.butter,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  starPillText: { fontFamily: FONTS.extraBold, fontSize: 14, color: THEME.ink },
  roundCounter: { fontFamily: FONTS.extraBold, fontSize: 13.5, color: THEME.ink2, minWidth: 36, textAlign: 'right' },
  hubHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PASTEL.violet,
    borderRadius: 26,
    padding: 14,
  },
  gameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 26,
  },
  gameIconTile: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gameTitle: { fontFamily: FONTS.displaySemi, fontSize: 18, fontWeight: '600', color: THEME.ink },
  gameDesc: { fontFamily: FONTS.regular, fontSize: 13.5, color: THEME.ink2, lineHeight: 19 },
  starsRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  bestText: { fontFamily: FONTS.bold, fontSize: 12, color: THEME.ink2, marginLeft: 4 },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  timerText: { fontFamily: FONTS.extraBold, fontSize: 13.5, color: THEME.ink },
  bakiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  promptCard: {
    borderRadius: 28,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  promptText: { fontFamily: FONTS.displayBold, fontSize: 30, fontWeight: '700', color: THEME.ink, textAlign: 'center' },
  promptHint: { fontFamily: FONTS.bold, fontSize: 13.5, color: THEME.ink2, textAlign: 'center' },
  speakBtn: { alignItems: 'center', gap: 10 },
  speakCircle: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#6D4AFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  speakText: { fontFamily: FONTS.extraBold, fontSize: 14, color: '#6D4AFF' },
  builtArea: {
    minHeight: 62,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: THEME.hairline,
    padding: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    alignItems: 'center',
  },
  wordBank: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  wordChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: THEME.hairline,
  },
  wordChipPlaced: {
    backgroundColor: PASTEL.violet,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
  },
  wordText: { fontFamily: FONTS.extraBold, fontSize: 15, color: THEME.ink },
  explainPill: {
    backgroundColor: PASTEL.mint,
    borderRadius: 20,
    padding: 14,
    gap: 6,
  },
  explainCorrect: { fontFamily: FONTS.extraBold, fontSize: 15, color: THEME.green },
  resultCard: { borderRadius: 32, padding: 26, alignItems: 'center', gap: 10 },
  rewardRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  rewardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  rewardText: { fontFamily: FONTS.extraBold, fontSize: 14, color: THEME.ink },
});
