import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { enrichQuestionFeedback, seededShuffle } from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useOptionalGame } from '../context/GameContext';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';
import { BakiBuddy, BakiSpeechBubble } from './BakiBuddy';
import { BakiReactionStage, type BakiReactionKind } from './BakiReactionStage';
import { ConfettiBurst } from './ConfettiBurst';
import { FlatIcon } from './FlatIcons';
import { haptic, PressableScale, usePop, useShake } from './motion';
import { Button, Card, Eyebrow, ui, type IconName } from './ui';
import { Text } from '../i18n';

const NATIVE = Platform.OS !== 'web';

/** Paleta ergonómica estilo Kahoot × Baki (alto contraste, accesible y armónica con la marca). */
const KAHOOT_ACCENTS = [
  { letter: 'A', bg: '#F4F0FF', border: '#DDD4FF', lip: '#C5B5FF', badge: '#6D4AFF' },
  { letter: 'B', bg: '#EDF5FF', border: '#CBE0FF', lip: '#A9CBFF', badge: '#1B6EF3' },
  { letter: 'C', bg: '#EAFBF3', border: '#BCECD5', lip: '#93DFBC', badge: '#18A86B' },
  { letter: 'D', bg: '#FFF7E8', border: '#FBE0AD', lip: '#F3CB81', badge: '#E6920E' },
] as const;

/**
 * Ficha ergonómica estilo Kahoot × Baki con borde 3D táctil, insignia de color A/B/C/D,
 * atajo numérico en escritorio, rebote al acertar y sacudida suave al fallar.
 */
function KahootOptionTile({
  index,
  label,
  state,
  dimmed,
  showKeyHint,
  disabled,
  onPress,
}: {
  index: number;
  label: string;
  state: 'idle' | 'right' | 'wrong' | 'reveal';
  dimmed: boolean;
  showKeyHint: boolean;
  disabled: boolean;
  onPress: () => void;
}) {
  const shake = useShake();
  const pop = usePop();
  const game = useOptionalGame();
  const prevState = useRef(state);
  const accent = KAHOOT_ACCENTS[index % KAHOOT_ACCENTS.length]!;

  useEffect(() => {
    if (prevState.current === state) return;
    prevState.current = state;
    if (state === 'wrong') {
      shake.shake();
      haptic('error');
      game?.recordQuizOutcome(false);
    }
    if (state === 'right') {
      pop.pop();
      haptic('success');
      game?.recordQuizOutcome(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const isSuccess = state === 'right' || state === 'reveal';
  const isWrong = state === 'wrong';

  return (
    <Animated.View style={[shake.style, pop.style, dimmed && { opacity: 0.45 }]}>
      <PressableScale
        disabled={disabled}
        onPress={onPress}
        hapticKind={null}
        scaleTo={0.97}
        style={[
          styles.kahootTile,
          {
            backgroundColor: isSuccess ? '#E6F9EE' : isWrong ? '#FFECEF' : '#FFFFFF',
            borderColor: isSuccess ? '#5CC997' : isWrong ? '#F0758E' : accent.border,
            borderBottomColor: isSuccess ? '#18A86B' : isWrong ? '#D9385A' : accent.lip,
          },
        ]}
      >
        <View
          style={[
            styles.kahootBadge,
            {
              backgroundColor: isSuccess ? THEME.green : isWrong ? THEME.red : accent.badge,
            },
          ]}
        >
          {isSuccess ? (
            <FlatIcon name="check" size={16} color="#FFFFFF" />
          ) : isWrong ? (
            <FlatIcon name="close" size={16} color="#FFFFFF" />
          ) : (
            <Text style={styles.kahootBadgeText}>{showKeyHint ? `${index + 1}` : accent.letter}</Text>
          )}
        </View>

        <Text
          style={[
            styles.kahootLabel,
            isSuccess && { color: '#147A52', fontWeight: '800' },
            isWrong && { color: '#B81F3D', fontWeight: '800' },
          ]}
        >
          {label}
        </Text>
      </PressableScale>
    </Animated.View>
  );
}

/**
 * Quiz AAA en Modo Enfoque (Duolingo × Kahoot × Baki):
 * - Barra segmentada por pregunta con estado en vivo (verde/coral/activa), racha y precisión.
 * - Opciones ergonómicas 2×2 estilo Kahoot en escritorio/tablet y tarjetas táctiles con badges A–D en celular.
 * - Reacciones Rive (.riv a 60fps) + el Baki personalizado del estudiante al acertar, hacer combo, fallar o terminar la ronda.
 * - 4 formatos interactivos (`mc`, `blocks`, `audio-blocks`, `match`) + atajos 1–4 / Enter / Espacio.
 */

export interface QuizItem {
  id?: string;
  q: string;
  opts: string[];
  a: number;
  why?: string;
  kind?: 'mc' | 'blocks' | 'audio-blocks' | 'match';
  blocks?: string[];
  pairs?: Array<{ left: string; right: string }>;
  speak?: string;
}

export function QuizRunner({
  title,
  icon = 'flash',
  color = THEME.blue,
  items,
  onComplete,
  onRetryFresh,
  onItemOutcome,
  recordMistakes = true,
  compactOptions = false,
  minPassRatio = 0.65,
}: {
  title: string;
  icon?: IconName;
  color?: string;
  items: QuizItem[];
  onComplete?: (correct: number, total: number) => void;
  /** Opcional: pide un nuevo lote de preguntas variadas al reintentar. */
  onRetryFresh?: () => void;
  /** Callback por cada pregunta respondida (útil para Bóveda de Errores). */
  onItemOutcome?: (item: QuizItem, correct: boolean) => void;
  /** Guarda automáticamente los fallos en la Bóveda de Errores del estudiante. */
  recordMistakes?: boolean;
  compactOptions?: boolean;
  /** Porcentaje mínimo para aprobar el paso (evita avanzar tocando al azar). */
  minPassRatio?: number;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 960;
  const useTwoColGrid = width >= 540;
  const { locale } = useAppState();
  const game = useOptionalGame();
  const valid = useMemo(
    () =>
      items.filter((it) =>
        it.kind === 'match'
          ? Boolean(it.pairs && it.pairs.length >= 3)
          : it.kind === 'blocks' || it.kind === 'audio-blocks'
            ? Boolean(it.blocks && it.blocks.length >= 2 && it.opts.length === it.blocks.length)
            : it.opts.length > 1 && it.a >= 0 && it.a < it.opts.length
      ),
    [items]
  );

  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | undefined>(undefined);
  const [placedIdx, setPlacedIdx] = useState<number[]>([]);
  const [blockChecked, setBlockChecked] = useState<'idle' | 'right' | 'wrong'>('idle');
  // Estado para `kind === 'match'`
  const [selLeft, setSelLeft] = useState<number | null>(null);
  const [selRight, setSelRight] = useState<number | null>(null);
  const [matchedLeft, setMatchedLeft] = useState<number[]>([]);
  const [matchErrors, setMatchErrors] = useState(0);
  const [wrongPair, setWrongPair] = useState<{ l: number; r: number } | null>(null);

  const [results, setResults] = useState<boolean[]>([]);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [reactionTick, setReactionTick] = useState(0);
  const [confettiTick, setConfettiTick] = useState(0);
  const [round, setRound] = useState(0);
  const drawerAnim = useRef(new Animated.Value(0)).current;
  const questionAnim = useRef(new Animated.Value(1)).current;

  const finished = results.length === valid.length && valid.length > 0;
  const item = valid[Math.min(idx, Math.max(0, valid.length - 1))];
  const isAudioBlocks = item?.kind === 'audio-blocks' && Boolean(item.blocks?.length);
  const isBlocks = (item?.kind === 'blocks' || isAudioBlocks) && Boolean(item?.blocks?.length);
  const isMatch = item?.kind === 'match' && Boolean(item.pairs?.length);

  const shuffledRight = useMemo(() => {
    if (!isMatch || !item?.pairs) return [];
    const indexed = item.pairs.map((p, i) => ({ origIdx: i, text: p.right }));
    let mixed = seededShuffle(indexed, `match-${round}-${idx}-${item.pairs[0]?.left ?? ''}`);
    if (mixed.every((m, i) => m.origIdx === i) && mixed.length > 1) {
      mixed = [...mixed.slice(1), mixed[0]!];
    }
    return mixed;
  }, [isMatch, item, round, idx]);

  const matchFinished = isMatch && Boolean(item?.pairs && matchedLeft.length === item.pairs.length);
  const answered = isMatch ? matchFinished : isBlocks ? blockChecked !== 'idle' : picked !== undefined;
  const isRightNow = isMatch ? matchErrors <= 1 : isBlocks ? blockChecked === 'right' : picked === item?.a;

  // Transición suave de entrada al pasar a la siguiente pregunta
  useEffect(() => {
    questionAnim.setValue(0);
    Animated.timing(questionAnim, {
      toValue: 1,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start();
  }, [idx, round, questionAnim]);

  useEffect(() => {
    if (answered) {
      drawerAnim.setValue(0);
      Animated.spring(drawerAnim, {
        toValue: 1,
        friction: 8,
        tension: 92,
        useNativeDriver: NATIVE,
      }).start();
    } else {
      drawerAnim.setValue(0);
    }
  }, [answered, drawerAnim]);

  const registerOutcome = (ok: boolean, wrongText?: string) => {
    setReactionTick((t) => t + 1);
    if (ok) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setBestCombo((b) => Math.max(b, nextCombo));
      if (nextCombo >= 3) setConfettiTick((t) => t + 1);
    } else {
      setCombo(0);
      if (recordMistakes && item && game) {
        const answerText = isBlocks && item.blocks ? item.blocks.join(' ') : item.opts[item.a] ?? '';
        const enriched = enrichQuestionFeedback({
          q: item.q,
          answer: answerText,
          wrongChosen: wrongText,
          why: item.why,
          kind: item.kind ?? 'mc',
          level: game.progress.level,
        });
        game.recordMistake({
          source: 'quiz',
          q: item.q,
          opts: item.opts,
          a: item.a,
          why: enriched.tip ? `${enriched.explanation} ${enriched.tip}` : enriched.explanation,
          kind: item.kind,
          blocks: item.blocks,
          pairs: item.pairs,
          speak: item.speak,
        });
      }
    }
    if (item) onItemOutcome?.(item, ok);
  };

  const checkBlocks = () => {
    if (!item?.blocks || placedIdx.length < item.blocks.length) return;
    const built = placedIdx.map((i) => item.opts[i] ?? '').join(' ').trim();
    const expected = item.blocks.join(' ').trim();
    const ok = built.toLowerCase() === expected.toLowerCase();
    haptic(ok ? 'success' : 'error');
    setBlockChecked(ok ? 'right' : 'wrong');
    registerOutcome(ok, ok ? undefined : built);
    game?.recordQuizOutcome(ok);
  };

  const isLast = idx === valid.length - 1;
  const minNeeded = Math.max(1, Math.ceil(valid.length * minPassRatio));

  const next = () => {
    if (!answered) return;
    stopAllAudio();
    const out = [...results, isRightNow];
    setResults(out);
    if (isLast) {
      const totalRight = out.filter(Boolean).length;
      if (totalRight >= minNeeded) {
        playSfx('fanfare');
        setConfettiTick((t) => t + 1);
        onComplete?.(totalRight, valid.length);
      } else {
        playSfx('wrong');
      }
      return;
    }
    setIdx(idx + 1);
    setPicked(undefined);
    setPlacedIdx([]);
    setBlockChecked('idle');
    setSelLeft(null);
    setSelRight(null);
    setMatchedLeft([]);
    setMatchErrors(0);
    setWrongPair(null);
  };

  // Atajos de teclado en escritorio web (1-4 eligen opción, Enter comprueba/continúa, Espacio repite audio)
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || finished || !item) return;
    const onKey = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (ev.key === 'Enter') {
        if (answered) {
          ev.preventDefault();
          next();
        } else if (isBlocks && item.blocks && placedIdx.length === item.blocks.length) {
          ev.preventDefault();
          checkBlocks();
        }
        return;
      }
      if (ev.code === 'Space' && item.speak) {
        ev.preventDefault();
        sayEnglish(item.speak, locale);
        return;
      }
      if (!answered && !isBlocks && !isMatch) {
        const n = Number(ev.key);
        if (n >= 1 && n <= item.opts.length) {
          ev.preventDefault();
          const chosen = n - 1;
          setPicked(chosen);
          registerOutcome(chosen === item.a, item.opts[chosen]);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!valid.length || !item) return null;

  // Pantalla de cierre de ronda estilo Duolingo con animación Rive + Baki personalizado
  if (finished) {
    const correct = results.filter(Boolean).length;
    const passed = correct >= minNeeded;
    const perfect = correct === valid.length;
    const accuracy = Math.round((correct / valid.length) * 100);
    const finishKind: BakiReactionKind = perfect ? 'perfect' : passed ? 'passed' : 'retry';
    const finishHeadline = perfect
      ? '¡Ronda perfecta!'
      : passed
        ? '¡Ronda superada!'
        : '¡Casi lo logras!';
    const finishSub = perfect
      ? 'Dominio impecable. Tu Baki está orgulloso de ti.'
      : passed
        ? '¡Muy bien! Ya desbloqueaste el siguiente paso.'
        : `Necesitas al menos ${minNeeded}/${valid.length} para avanzar. ¡Tú puedes!`;

    return (
      <Card style={[styles.finishCard, { overflow: 'visible' }]}>
        <ConfettiBurst trigger={passed ? confettiTick + 1 : 0} count={perfect ? 26 : 16} />

        <View style={styles.finishCenter}>
          <View
            style={[
              styles.finishBadge,
              {
                backgroundColor: perfect ? '#FFF4D4' : passed ? PASTEL.mint : PASTEL.blush,
              },
            ]}
          >
            <FlatIcon
              name={perfect ? 'trophy' : passed ? 'check-circle' : 'bolt'}
              size={14}
              color={perfect ? '#C88400' : passed ? THEME.green : THEME.red}
            />
            <Text
              style={[
                styles.finishBadgeText,
                { color: perfect ? '#9E6600' : passed ? '#147A52' : '#B81F3D' },
              ]}
            >
              {title}
            </Text>
          </View>

          {game ? (
            <BakiReactionStage
              kind={finishKind}
              pet={game.pet}
              stage={game.petStage.stage}
              variant="hero"
              replayKey={round}
            />
          ) : (
            <FlatIcon
              name={perfect ? 'trophy' : passed ? 'check-circle' : 'alert'}
              size={54}
              color={perfect ? THEME.goldBright : passed ? THEME.green : THEME.red}
            />
          )}

          <Text style={styles.finishTitle}>{finishHeadline}</Text>
          <Text style={styles.finishSub}>{finishSub}</Text>
        </View>

        {/* 3 tarjetas estadísticas estilo Duolingo */}
        <View style={styles.finishStatsRow}>
          <View style={[styles.finishStat, { backgroundColor: PASTEL.violet }]}>
            <Text style={[styles.finishStatLabel, { color: '#6D4AFF' }]}>PRECISIÓN</Text>
            <Text style={[styles.finishStatVal, { color: '#502CC8' }]}>{accuracy}%</Text>
          </View>
          <View style={[styles.finishStat, { backgroundColor: passed ? PASTEL.mint : PASTEL.blush }]}>
            <Text style={[styles.finishStatLabel, { color: passed ? THEME.green : THEME.red }]}>ACIERTOS</Text>
            <Text style={[styles.finishStatVal, { color: passed ? '#147A52' : '#B81F3D' }]}>
              {correct}/{valid.length}
            </Text>
          </View>
          <View style={[styles.finishStat, { backgroundColor: PASTEL.peach }]}>
            <Text style={[styles.finishStatLabel, { color: '#D95D22' }]}>MEJOR RACHA</Text>
            <Text style={[styles.finishStatVal, { color: '#B94A0D' }]}>x{Math.max(1, bestCombo)}</Text>
          </View>
        </View>

        <View style={styles.finishDotsRow}>
          {results.map((ok, i) => (
            <View
              key={i}
              style={[
                styles.finishSegDot,
                { backgroundColor: ok ? THEME.green : '#F06A82' },
              ]}
            />
          ))}
        </View>

        {!perfect ? (
          <Button
            label={passed ? 'Practicar otra ronda' : 'Intentar con nuevas preguntas'}
            icon="refresh"
            variant={passed ? 'secondary' : 'primary'}
            onPress={() => {
              stopAllAudio();
              if (onRetryFresh) {
                onRetryFresh();
              } else {
                setRound((r) => r + 1);
                setIdx(0);
                setPicked(undefined);
                setPlacedIdx([]);
                setBlockChecked('idle');
                setSelLeft(null);
                setSelRight(null);
                setMatchedLeft([]);
                setMatchErrors(0);
                setWrongPair(null);
                setResults([]);
                setCombo(0);
                setBestCombo(0);
              }
            }}
          />
        ) : null}
      </Card>
    );
  }

  const tryMatch = (l: number, rOrig: number) => {
    if (!item.pairs) return;
    if (l === rOrig) {
      haptic('success');
      const nextMatched = [...matchedLeft, l];
      setMatchedLeft(nextMatched);
      setSelLeft(null);
      setSelRight(null);
      if (nextMatched.length === item.pairs.length) {
        const cleanRun = matchErrors <= 1;
        registerOutcome(cleanRun);
        game?.recordQuizOutcome(cleanRun);
      }
    } else {
      haptic('error');
      setMatchErrors((e) => e + 1);
      setWrongPair({ l, r: rOrig });
      setTimeout(() => {
        setWrongPair(null);
        setSelLeft(null);
        setSelRight(null);
      }, 480);
    }
  };

  const answerText = isBlocks && item.blocks ? item.blocks.join(' ') : item.opts[item.a] ?? '';
  const enriched = answered
    ? enrichQuestionFeedback({
        q: item.q,
        answer: answerText,
        wrongChosen: !isRightNow && picked !== undefined ? item.opts[picked] : undefined,
        why: item.why,
        kind: item.kind ?? 'mc',
        level: game?.progress.level,
      })
    : null;

  const activeReactionKind: BakiReactionKind | null = answered
    ? isRightNow
      ? combo >= 3
        ? 'combo'
        : 'passed'
      : 'mistake'
    : combo >= 3
      ? 'combo'
      : null;

  const bakiLine = answered
    ? isRightNow
      ? combo >= 3
        ? `¡Racha x${combo}! Estás imparable`
        : '¡Exacto! Muy bien hecho'
      : 'Guardé este error en tu Bóveda para practicarlo'
    : isAudioBlocks
      ? 'Escucha con atención y arma la frase'
      : isMatch
        ? 'Une cada pareja correctamente'
        : isBlocks
          ? 'Toca los bloques en el orden correcto'
          : combo >= 2
            ? `¡Llevas ${combo} seguidas! Tú puedes`
            : isDesktop
              ? `Elige o presiona teclas 1–${item.opts.length}`
              : 'Elige la mejor opción';

  const modeLabel = isAudioBlocks
    ? 'Escucha y arma'
    : isMatch
      ? 'Une los pares'
      : isBlocks
        ? 'Construye la oración'
        : title;

  const useKahootGrid = !isBlocks && !isMatch && !compactOptions && useTwoColGrid && item.opts.length <= 4;

  return (
    <Card style={[styles.arenaCard, { overflow: 'visible' }]}>
      <ConfettiBurst trigger={confettiTick} count={16} />

      {/* Cabecera Modo Quiz (HUD estilo Duolingo × Kahoot) */}
      <View style={styles.hudTop}>
        <Eyebrow icon={isAudioBlocks ? 'volume-high' : isMatch ? 'link' : isBlocks ? 'construct' : icon} color={color}>
          {modeLabel}
        </Eyebrow>
        <View style={ui.row}>
          {combo >= 2 ? (
            <View style={[styles.comboPill, combo >= 3 && styles.comboPillHot]}>
              <FlatIcon name="flame" size={13} color={combo >= 3 ? '#FFFFFF' : '#D95D22'} />
              <Text style={[styles.comboText, combo >= 3 && { color: '#FFFFFF' }]}>x{combo}</Text>
            </View>
          ) : null}
          <View style={styles.counterPill}>
            <Text style={styles.counter}>
              {idx + 1} / {valid.length}
            </Text>
          </View>
        </View>
      </View>

      {/* Barra de progreso segmentada por pregunta */}
      <View style={styles.segTrack}>
        {valid.map((_, sIdx) => {
          const pastRes = results[sIdx];
          const isCurrent = sIdx === idx;
          const bg =
            pastRes !== undefined
              ? pastRes
                ? THEME.green
                : '#F06A82'
              : isCurrent
                ? answered
                  ? isRightNow
                    ? THEME.green
                    : '#F06A82'
                  : combo >= 3
                    ? '#FF7A3D'
                    : color
                : '#E9E6F2';
          return (
            <View
              key={sIdx}
              style={[
                styles.segBar,
                isCurrent && styles.segBarActive,
                { backgroundColor: bg },
              ]}
            />
          );
        })}
      </View>

      {/* Cuerpo animado de la pregunta actual */}
      <Animated.View
        style={{
          gap: 14,
          opacity: questionAnim,
          transform: [
            {
              translateY: questionAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }),
            },
          ],
        }}
      >
        {/* Escenario compacto del Baki del estudiante con Rive al acertar/fallar/hacer combo */}
        {game ? (
          <View style={styles.bakiRow}>
            {activeReactionKind ? (
              <BakiReactionStage
                kind={activeReactionKind}
                pet={game.pet}
                stage={game.petStage.stage}
                variant="compact"
                replayKey={reactionTick}
              />
            ) : (
              <View style={styles.bakiIdleHalo}>
                <BakiBuddy
                  config={game.pet}
                  stage={game.petStage.stage}
                  mood="happy"
                  state="idle"
                  size={54}
                  showVoiceDots={false}
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <BakiSpeechBubble text={bakiLine} pointer="left" />
            </View>
          </View>
        ) : null}

        {/* Tarjeta limpia de pregunta con alto foco visual */}
        <View style={styles.questionBox}>
          <Text style={[styles.q, isDesktop && styles.qDesktop]}>{item.q}</Text>
          {!isAudioBlocks && item.speak ? (
            <PressableScale
              onPress={() => sayEnglish(item.speak!, locale)}
              hapticKind="light"
              style={styles.speakChip}
            >
              <FlatIcon name="volume" size={14} color="#6D4AFF" />
              <Text style={styles.speakChipText}>Escuchar</Text>
            </PressableScale>
          ) : null}
        </View>

        {isAudioBlocks && item.speak ? (
          <View style={styles.audioBar}>
            <PressableScale
              onPress={() => sayEnglish(item.speak!, locale)}
              hapticKind="select"
              style={styles.audioMainBtn}
            >
              <FlatIcon name="volume" size={20} color="#FFFFFF" />
              <Text style={styles.audioMainText}>Escuchar frase</Text>
            </PressableScale>
            <PressableScale
              onPress={() => sayEnglish(item.speak!, locale, { slow: true })}
              hapticKind="select"
              style={styles.audioSlowBtn}
            >
              <FlatIcon name="clock" size={16} color="#6D4AFF" />
              <Text style={styles.audioSlowText}>Lento</Text>
            </PressableScale>
          </View>
        ) : null}

        {isMatch && item.pairs ? (
          <View style={styles.matchGrid}>
            <View style={styles.matchCol}>
              {item.pairs.map((p, lIdx) => {
                const done = matchedLeft.includes(lIdx);
                const selected = selLeft === lIdx;
                const wrong = wrongPair?.l === lIdx;
                return (
                  <PressableScale
                    key={`ml-${lIdx}`}
                    disabled={done || wrongPair !== null}
                    hapticKind="select"
                    scaleTo={0.96}
                    onPress={() => {
                      if (selRight !== null) tryMatch(lIdx, selRight);
                      else setSelLeft(selected ? null : lIdx);
                    }}
                    style={[
                      styles.matchTile,
                      selected && styles.matchTileSelected,
                      done && styles.matchTileDone,
                      wrong && styles.matchTileWrong,
                    ]}
                  >
                    <Text
                      style={[
                        styles.matchTileText,
                        selected && { color: '#6D4AFF' },
                        done && { color: THEME.green },
                        wrong && { color: THEME.red },
                      ]}
                      numberOfLines={2}
                    >
                      {p.left}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>

            <View style={styles.matchCol}>
              {shuffledRight.map((rItem) => {
                const done = matchedLeft.includes(rItem.origIdx);
                const selected = selRight === rItem.origIdx;
                const wrong = wrongPair?.r === rItem.origIdx;
                return (
                  <PressableScale
                    key={`mr-${rItem.origIdx}`}
                    disabled={done || wrongPair !== null}
                    hapticKind="select"
                    scaleTo={0.96}
                    onPress={() => {
                      if (selLeft !== null) tryMatch(selLeft, rItem.origIdx);
                      else setSelRight(selected ? null : rItem.origIdx);
                    }}
                    style={[
                      styles.matchTile,
                      selected && styles.matchTileSelected,
                      done && styles.matchTileDone,
                      wrong && styles.matchTileWrong,
                    ]}
                  >
                    <Text
                      style={[
                        styles.matchTileText,
                        selected && { color: '#6D4AFF' },
                        done && { color: THEME.green },
                        wrong && { color: THEME.red },
                      ]}
                      numberOfLines={2}
                    >
                      {rItem.text}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          </View>
        ) : isBlocks ? (
          <View style={{ gap: 10 }}>
            <View
              style={[
                styles.tray,
                blockChecked === 'right' && { borderColor: THEME.green, backgroundColor: '#EDFBF3' },
                blockChecked === 'wrong' && { borderColor: THEME.red, backgroundColor: '#FFF3F5' },
              ]}
            >
              {placedIdx.length === 0 ? (
                <Text style={styles.trayHint}>Toca los bloques en orden para armar la frase…</Text>
              ) : (
                <View style={ui.rowWrap}>
                  {placedIdx.map((optIdx) => (
                    <PressableScale
                      key={`p-${optIdx}`}
                      disabled={answered}
                      hapticKind="light"
                      onPress={() => setPlacedIdx((prev) => prev.filter((x) => x !== optIdx))}
                      style={[
                        styles.tilePlaced,
                        blockChecked === 'right' && { backgroundColor: THEME.green, borderBottomColor: '#157A54' },
                        blockChecked === 'wrong' && { backgroundColor: THEME.red, borderBottomColor: '#B81F3D' },
                      ]}
                    >
                      <Text style={styles.tilePlacedText}>{item.opts[optIdx]}</Text>
                    </PressableScale>
                  ))}
                </View>
              )}
            </View>

            <View style={ui.rowWrap}>
              {item.opts.map((tok, optIdx) => {
                const used = placedIdx.includes(optIdx);
                return (
                  <PressableScale
                    key={`b-${round}-${idx}-${optIdx}`}
                    disabled={used || answered}
                    hapticKind="light"
                    onPress={() => setPlacedIdx((prev) => [...prev, optIdx])}
                    style={[styles.tileBank, used && styles.tileUsed]}
                  >
                    <Text style={[styles.tileBankText, used && { opacity: 0 }]}>{tok}</Text>
                  </PressableScale>
                );
              })}
            </View>

            {!answered ? (
              <View style={ui.row}>
                <Button
                  label="Limpiar"
                  small
                  variant="secondary"
                  disabled={placedIdx.length === 0}
                  onPress={() => setPlacedIdx([])}
                />
                <View style={{ flex: 1 }}>
                  <Button
                    label="Comprobar"
                    icon="checkmark-circle"
                    disabled={placedIdx.length < (item.blocks?.length ?? 0)}
                    onPress={checkBlocks}
                  />
                </View>
              </View>
            ) : blockChecked === 'wrong' && item.blocks ? (
              <View style={styles.correctReveal}>
                <Text style={styles.correctRevealLabel}>Orden correcto:</Text>
                <Text style={styles.correctRevealText}>{item.blocks.join(' ')}</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={useKahootGrid ? styles.kahootGrid : compactOptions ? styles.optsRow : styles.opts}>
            {item.opts.map((opt, i) => {
              const tileState = !answered
                ? 'idle'
                : i === item.a
                  ? i === picked
                    ? 'right'
                    : 'reveal'
                  : i === picked
                    ? 'wrong'
                    : 'idle';
              const dimmed = answered && tileState === 'idle';
              return (
                <View
                  key={`${round}-${idx}-${i}`}
                  style={useKahootGrid ? styles.kahootCell : compactOptions ? styles.optCompact : undefined}
                >
                  <KahootOptionTile
                    index={i}
                    label={opt}
                    state={tileState}
                    dimmed={dimmed}
                    showKeyHint={isDesktop}
                    disabled={answered}
                    onPress={() => {
                      setPicked(i);
                      registerOutcome(i === item.a, item.opts[i]);
                    }}
                  />
                </View>
              );
            })}
          </View>
        )}
      </Animated.View>

      {/* Cajón animado estilo Duolingo con retroalimentación pedagógica enriquecida */}
      {answered && enriched ? (
        <Animated.View
          style={[
            styles.feedbackDrawer,
            isRightNow ? styles.feedbackRight : styles.feedbackWrong,
            {
              opacity: drawerAnim,
              transform: [
                {
                  translateY: drawerAnim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }),
                },
              ],
            },
          ]}
        >
          <View style={styles.feedbackHeadRow}>
            <View style={styles.feedbackHead}>
              <FlatIcon
                name={isRightNow ? 'check-circle' : 'close-circle'}
                size={21}
                color={isRightNow ? THEME.green : THEME.red}
              />
              <Text style={[styles.feedbackTitle, { color: isRightNow ? '#147A52' : '#B81F3D' }]}>
                {isRightNow ? (combo >= 3 ? `¡Excelente! Racha x${combo}` : '¡Excelente!') : enriched.headline}
              </Text>
            </View>
            <View style={[styles.feedbackTag, { backgroundColor: isRightNow ? '#FFFFFF' : '#FFE0E6' }]}>
              <Text style={[styles.feedbackTagText, { color: isRightNow ? '#147A52' : '#B81F3D' }]}>
                {enriched.tag}
              </Text>
            </View>
          </View>
          <Text style={styles.feedbackWhy}>{enriched.explanation}</Text>
          {enriched.tip ? (
            <View style={styles.tipPill}>
              <FlatIcon name="bulb" size={14} color="#D98200" />
              <Text style={styles.tipText}>{enriched.tip}</Text>
            </View>
          ) : null}
          <Button
            label={isLast ? 'Ver resultado' : isDesktop ? 'Continuar (Enter)' : 'Continuar'}
            icon="arrow-forward"
            variant={isRightNow ? 'success' : 'danger'}
            onPress={next}
          />
        </Animated.View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  arenaCard: {
    gap: 14,
    borderRadius: 28,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  hudTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  counterPill: {
    backgroundColor: '#F3F1F8',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  counter: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: THEME.ink2 },
  comboPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PASTEL.peach,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  comboPillHot: {
    backgroundColor: '#FF6B2B',
  },
  comboText: { fontFamily: FONTS.extraBold, fontSize: 12.5, fontWeight: '800', color: '#D95D22' },
  segTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  segBar: {
    flex: 1,
    height: 7,
    borderRadius: 999,
  },
  segBarActive: {
    flex: 1.5,
    height: 9,
  },
  bakiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bakiIdleHalo: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F6F4FC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  questionBox: {
    backgroundColor: '#FAF9FD',
    borderRadius: 22,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderWidth: 1.5,
    borderColor: '#ECE9F6',
    gap: 10,
  },
  q: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    lineHeight: 25,
    fontWeight: '700',
    color: THEME.ink,
  },
  qDesktop: {
    fontSize: 20.5,
    lineHeight: 28,
  },
  speakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E1DAF7',
  },
  speakChipText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  kahootGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 11,
  },
  kahootCell: {
    flexBasis: '48%',
    flexGrow: 1,
  },
  kahootTile: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    paddingVertical: 13,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderBottomWidth: 4,
  },
  kahootBadge: {
    width: 32,
    height: 32,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kahootBadgeText: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  kahootLabel: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 15.5,
    lineHeight: 21,
    fontWeight: '700',
    color: THEME.ink,
  },
  audioBar: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  audioMainBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#6D4AFF',
    borderBottomWidth: 3.5,
    borderBottomColor: '#4E2ED4',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  audioMainText: { fontFamily: FONTS.extraBold, fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  audioSlowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PASTEL.violet,
    borderWidth: 1.5,
    borderColor: '#DDD3FF',
    borderBottomWidth: 3.5,
    borderBottomColor: '#CBBDFB',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  audioSlowText: { fontFamily: FONTS.extraBold, fontSize: 13.5, fontWeight: '800', color: '#6D4AFF' },
  opts: { gap: 10 },
  optsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  optCompact: { minWidth: 112, flexGrow: 1 },
  // Pantalla de cierre de ronda (Rive + Baki + stats)
  finishCard: {
    gap: 18,
    borderRadius: 30,
    padding: 22,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  finishCenter: {
    alignItems: 'center',
    gap: 6,
  },
  finishBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  finishBadgeText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
  },
  finishTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  finishSub: {
    fontFamily: FONTS.semi,
    fontSize: 14.5,
    lineHeight: 20,
    color: THEME.ink2,
    textAlign: 'center',
    maxWidth: 360,
  },
  finishStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  finishStat: {
    flex: 1,
    borderRadius: 20,
    paddingVertical: 13,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 3,
  },
  finishStatLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  finishStatVal: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  finishDotsRow: {
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
  },
  finishSegDot: {
    flex: 1,
    maxWidth: 34,
    height: 7,
    borderRadius: 999,
  },
  matchGrid: { flexDirection: 'row', gap: 10 },
  matchCol: { flex: 1, gap: 8 },
  matchTile: {
    minHeight: 54,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E1DDF0',
    borderBottomWidth: 3.5,
    borderBottomColor: '#D4CEE8',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  matchTileSelected: {
    backgroundColor: PASTEL.violet,
    borderColor: '#6D4AFF',
    borderBottomColor: '#5232DB',
  },
  matchTileDone: {
    backgroundColor: '#EAFBF1',
    borderColor: '#8EE0B9',
    borderBottomColor: '#64CFA0',
    opacity: 0.65,
  },
  matchTileWrong: {
    backgroundColor: '#FFECEF',
    borderColor: THEME.red,
    borderBottomColor: '#B81F3D',
  },
  matchTileText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
  },
  tray: {
    minHeight: 62,
    borderRadius: 18,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D6D0EC',
    backgroundColor: '#FAF9FD',
    padding: 10,
    justifyContent: 'center',
  },
  trayHint: { fontFamily: FONTS.bold, fontSize: 13, color: THEME.ink3, textAlign: 'center' },
  tilePlaced: {
    backgroundColor: '#6D4AFF',
    borderBottomWidth: 3.5,
    borderBottomColor: '#4E2ED4',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  tilePlacedText: { fontFamily: FONTS.extraBold, fontSize: 14.5, fontWeight: '800', color: '#FFFFFF' },
  tileBank: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#DDD8EC',
    borderBottomWidth: 3.5,
    borderBottomColor: '#CFC8E3',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  tileUsed: { backgroundColor: '#F0EEF6', borderColor: '#EAE7F2', borderBottomColor: '#EAE7F2' },
  tileBankText: { fontFamily: FONTS.bold, fontSize: 14.5, fontWeight: '700', color: THEME.ink },
  correctReveal: {
    backgroundColor: '#EDFBF3',
    borderRadius: 14,
    padding: 11,
    gap: 2,
  },
  correctRevealLabel: { fontFamily: FONTS.extraBold, fontSize: 11.5, color: THEME.green },
  correctRevealText: { fontFamily: FONTS.bold, fontSize: 14.5, color: THEME.ink },
  feedbackDrawer: {
    borderRadius: 22,
    padding: 15,
    gap: 10,
    borderWidth: 1.5,
  },
  feedbackRight: {
    backgroundColor: '#EAFBF1',
    borderColor: '#B5EAD0',
  },
  feedbackWrong: {
    backgroundColor: '#FFF1F3',
    borderColor: '#F9C5CE',
  },
  feedbackHeadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16.5,
    fontWeight: '700',
  },
  feedbackTag: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  feedbackTagText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
  },
  feedbackWhy: {
    fontFamily: FONTS.semi,
    fontSize: 13.5,
    lineHeight: 19,
    color: THEME.ink,
  },
  tipPill: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderRadius: 13,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  tipText: {
    flex: 1,
    fontFamily: FONTS.semi,
    fontSize: 12.5,
    lineHeight: 18,
    color: THEME.ink2,
  },
});
