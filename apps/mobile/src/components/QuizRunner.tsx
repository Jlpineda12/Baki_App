import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { enrichQuestionFeedback, seededShuffle } from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useOptionalGame } from '../context/GameContext';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { FONTS, PASTEL, THEME } from '../theme/colors';
import { BakiReactionStage, type BakiReactionKind } from './BakiReactionStage';
import { ConfettiBurst } from './ConfettiBurst';
import { FlatIcon } from './FlatIcons';
import { FocusBakiPrompt, FocusBottomBar, KahootChoiceGrid } from './FocusStage';
import { AnimatedBar, haptic, PressableScale } from './motion';
import { Button, ui, type IconName } from './ui';
import { Text } from '../i18n';

const NATIVE = Platform.OS !== 'web';

/**
 * Quiz limpio en Modo Enfoque (mezcla Duolingo × Kahoot × Baki, sin corazones):
 * - Lienzo despejado sin cajas anidadas.
 * - Barra superior limpia con progreso suave + racha opcional.
 * - Baki + burbuja blanca limpia con la pregunta o audio.
 * - Opciones 2×2 vibrantes estilo Kahoot (▲ ◆ ● ■) y bloques/parejas táctiles estilo Duolingo.
 * - Banner inferior de retroalimentación verde/coral a todo el ancho con botón CONTINUAR.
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
  icon: _icon = 'flash',
  color = '#18A86B',
  items,
  onComplete,
  onRetryFresh,
  onItemOutcome,
  recordMistakes = true,
  compactOptions = false,
  minPassRatio = 0.65,
  hideInternalProgress = false,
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
  /** Oculta la barra de progreso propia cuando un contenedor externo ya la muestra. */
  hideInternalProgress?: boolean;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = Platform.OS === 'web' && width >= 960;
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

  useEffect(() => {
    questionAnim.setValue(0);
    Animated.timing(questionAnim, {
      toValue: 1,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start();
  }, [idx, round, questionAnim]);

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
      <View style={styles.finishStage}>
        <ConfettiBurst trigger={passed ? confettiTick + 1 : 0} count={perfect ? 26 : 16} />

        <View style={styles.finishCenter}>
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
              size={58}
              color={perfect ? THEME.goldBright : passed ? THEME.green : THEME.red}
            />
          )}

          <Text style={styles.finishTitle}>{finishHeadline}</Text>
          <Text style={styles.finishSub}>{finishSub}</Text>
        </View>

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

        {!perfect ? (
          <View style={{ width: '100%', maxWidth: 360, alignSelf: 'center' }}>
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
          </View>
        ) : null}
      </View>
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

  const instructionText = isAudioBlocks
    ? 'Escucha y arma la oración'
    : isMatch
      ? 'Une cada pareja'
      : isBlocks
        ? 'Construye la oración'
        : title;

  const progressRatio = (results.length + (answered ? 1 : 0.15)) / Math.max(1, valid.length);

  return (
    <View style={styles.stageRoot}>
      <ConfettiBurst trigger={confettiTick} count={16} />

      {/* Barra limpia superior sin corazones ni ruido */}
      {!hideInternalProgress ? (
        <View style={styles.cleanProgressRow}>
          <View style={{ flex: 1 }}>
            <AnimatedBar
              value={progressRatio}
              colors={[combo >= 3 ? '#FF7A3D' : color, combo >= 3 ? '#FF7A3D' : color]}
              height={12}
              track="#EAE7F2"
            />
          </View>
          {combo >= 2 ? (
            <View style={[styles.comboPill, combo >= 3 && styles.comboPillHot]}>
              <FlatIcon name="flame" size={13} color={combo >= 3 ? '#FFFFFF' : '#D95D22'} />
              <Text style={[styles.comboText, combo >= 3 && { color: '#FFFFFF' }]}>x{combo}</Text>
            </View>
          ) : null}
          <Text style={styles.cleanCounter}>
            {idx + 1} / {valid.length}
          </Text>
        </View>
      ) : null}

      {/* Cuerpo limpio: Baki + burbuja blanca + zona de respuesta Kahoot/Duolingo */}
      <Animated.View
        style={{
          gap: 22,
          opacity: questionAnim,
          transform: [
            {
              translateY: questionAnim.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }),
            },
          ],
        }}
      >
        <FocusBakiPrompt
          instruction={instructionText}
          prompt={item.q}
          reactionKind={activeReactionKind}
          reactionKey={reactionTick}
          onSpeak={item.speak ? () => sayEnglish(item.speak!, locale) : undefined}
          onSpeakSlow={isAudioBlocks && item.speak ? () => sayEnglish(item.speak!, locale, { slow: true }) : undefined}
        />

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
                        selected && { color: '#1D6EF2' },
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
                        selected && { color: '#1D6EF2' },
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
          <View style={{ gap: 16 }}>
            <View
              style={[
                styles.tray,
                blockChecked === 'right' && { borderColor: THEME.green, backgroundColor: '#EDFBF3' },
                blockChecked === 'wrong' && { borderColor: THEME.red, backgroundColor: '#FFF3F5' },
              ]}
            >
              {placedIdx.length === 0 ? (
                <Text style={styles.trayHint}>Toca los bloques en orden para armar la oración…</Text>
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

            <View style={[ui.rowWrap, { justifyContent: 'center' }]}>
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

            {answered && blockChecked === 'wrong' && item.blocks ? (
              <View style={styles.correctReveal}>
                <Text style={styles.correctRevealLabel}>Orden correcto:</Text>
                <Text style={styles.correctRevealText}>{item.blocks.join(' ')}</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <KahootChoiceGrid
            options={item.opts}
            picked={picked}
            answerIndex={item.a}
            compact={compactOptions}
            onPick={(i) => {
              setPicked(i);
              registerOutcome(i === item.a, item.opts[i]);
            }}
          />
        )}
      </Animated.View>

      {/* Barra inferior limpia estilo Duolingo (Comprobar o Feedback + Continuar) */}
      <View style={styles.bottomDock}>
        {answered && enriched ? (
          <FocusBottomBar
            status={isRightNow ? 'right' : 'wrong'}
            title={
              isRightNow
                ? combo >= 3
                  ? `¡Excelente! Racha x${combo}`
                  : '¡Excelente!'
                : enriched.headline
            }
            detail={enriched.explanation}
            tip={enriched.tip}
            actionLabel={isLast ? 'Ver resultado' : isDesktop ? 'Continuar (Enter)' : 'Continuar'}
            onAction={next}
          />
        ) : isBlocks ? (
          <FocusBottomBar
            status="idle"
            secondaryLabel={placedIdx.length > 0 ? 'Limpiar' : undefined}
            onSecondary={() => setPlacedIdx([])}
            actionLabel="Comprobar"
            actionDisabled={placedIdx.length < (item.blocks?.length ?? 0)}
            onAction={checkBlocks}
          />
        ) : (
          <FocusBottomBar
            status="idle"
            title={
              isMatch
                ? 'Une todas las parejas para continuar'
                : isDesktop
                  ? `Elige una respuesta o usa las teclas 1–${item.opts.length}`
                  : 'Elige una respuesta'
            }
            actionLabel="Comprobar"
            actionDisabled
            onAction={() => undefined}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stageRoot: {
    width: '100%',
    gap: 22,
    paddingTop: 4,
  },
  cleanProgressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cleanCounter: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6E6B7B',
    fontVariant: ['tabular-nums'],
  },
  comboPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: '#FFF0DA',
  },
  comboPillHot: {
    backgroundColor: '#FF7A3D',
  },
  comboText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#D95D22',
  },
  matchGrid: {
    flexDirection: 'row',
    gap: 14,
  },
  matchCol: {
    flex: 1,
    gap: 10,
  },
  matchTile: {
    minHeight: 58,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E5E2EE',
    borderBottomWidth: 4,
    borderBottomColor: '#D5D0E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchTileSelected: {
    backgroundColor: '#EAF3FF',
    borderColor: '#1D6EF2',
    borderBottomColor: '#1355C4',
  },
  matchTileDone: {
    backgroundColor: '#E9FBF2',
    borderColor: '#75D9A8',
    borderBottomColor: '#4BC78B',
    opacity: 0.65,
  },
  matchTileWrong: {
    backgroundColor: '#FFEBEF',
    borderColor: '#E63956',
    borderBottomColor: '#B81F3D',
  },
  matchTileText: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    color: THEME.ink,
    textAlign: 'center',
  },
  tray: {
    minHeight: 74,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#D6D2E4',
    backgroundColor: '#FAF9FC',
    padding: 14,
    justifyContent: 'center',
  },
  trayHint: {
    fontSize: 14.5,
    color: THEME.ink3,
    textAlign: 'center',
    fontWeight: '700',
  },
  tilePlaced: {
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#1D6EF2',
    borderBottomWidth: 3.5,
    borderBottomColor: '#1354BF',
  },
  tilePlacedText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tileBank: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#E4E1EE',
    borderBottomWidth: 4,
    borderBottomColor: '#D2CDE0',
  },
  tileUsed: {
    backgroundColor: '#F3F1F8',
    borderColor: '#ECE9F4',
    borderBottomColor: '#E5E2EE',
  },
  tileBankText: {
    fontSize: 15.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  correctReveal: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#E9FBF2',
    borderWidth: 1.5,
    borderColor: '#A8E8C8',
    gap: 3,
  },
  correctRevealLabel: {
    fontSize: 12,
    fontWeight: '800',
    color: '#147A52',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  correctRevealText: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.ink,
  },
  bottomDock: {
    marginTop: 8,
    marginHorizontal: -16,
  },

  /* Pantalla de cierre limpia */
  finishStage: {
    width: '100%',
    gap: 20,
    paddingVertical: 18,
    alignItems: 'center',
  },
  finishCenter: {
    alignItems: 'center',
    gap: 8,
  },
  finishTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 28,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
  },
  finishSub: {
    fontSize: 15.5,
    lineHeight: 22,
    color: THEME.ink2,
    fontWeight: '600',
    textAlign: 'center',
    maxWidth: 420,
  },
  finishStatsRow: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    gap: 10,
  },
  finishStat: {
    flex: 1,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 4,
  },
  finishStatLabel: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 0.6,
  },
  finishStatVal: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    fontWeight: '700',
  },
});
