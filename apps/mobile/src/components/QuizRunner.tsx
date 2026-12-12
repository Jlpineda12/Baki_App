import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { seededShuffle } from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useOptionalGame } from '../context/GameContext';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';
import { BakiBuddy, BakiSpeechBubble } from './BakiBuddy';
import { ConfettiBurst } from './ConfettiBurst';
import { FlatIcon } from './FlatIcons';
import { OptionButton } from './MultipleChoice';
import { haptic, PressableScale } from './motion';
import { Button, Card, Eyebrow, Muted, ProgressBar, ui, type IconName } from './ui';
import { Text } from '../i18n';

const NATIVE = Platform.OS !== 'web';

/**
 * Quiz AAA estilo Duolingo × Baki:
 * - 3 formatos interactivos reales: opción múltiple (`mc`), bloques (`blocks`) y unir pares (`match`).
 * - Compañero Baki vivo reaccionando con caja de texto + racha de aciertos + confeti flat.
 * - Banner animado de retroalimentación (verde / coral) al comprobar cada respuesta.
 * - Exige puntaje mínimo aprobatorio (anti-trampa) para desbloquear el siguiente paso.
 */

export interface QuizItem {
  q: string;
  opts: string[];
  a: number;
  why?: string;
  kind?: 'mc' | 'blocks' | 'match';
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
  compactOptions?: boolean;
  /** Porcentaje mínimo para aprobar el paso (evita avanzar tocando al azar). */
  minPassRatio?: number;
}) {
  const { locale } = useAppState();
  const game = useOptionalGame();
  const valid = useMemo(
    () =>
      items.filter((it) =>
        it.kind === 'match'
          ? Boolean(it.pairs && it.pairs.length >= 3)
          : it.kind === 'blocks'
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
  const [confettiTick, setConfettiTick] = useState(0);
  const [round, setRound] = useState(0);
  const drawerAnim = useRef(new Animated.Value(0)).current;

  const finished = results.length === valid.length && valid.length > 0;
  const item = valid[Math.min(idx, Math.max(0, valid.length - 1))];
  const isBlocks = item?.kind === 'blocks' && Boolean(item.blocks?.length);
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
    if (answered) {
      drawerAnim.setValue(0);
      Animated.spring(drawerAnim, {
        toValue: 1,
        friction: 8,
        tension: 90,
        useNativeDriver: NATIVE,
      }).start();
    } else {
      drawerAnim.setValue(0);
    }
  }, [answered, drawerAnim]);

  if (!valid.length || !item) return null;

  const minNeeded = Math.max(1, Math.ceil(valid.length * minPassRatio));

  if (finished) {
    const correct = results.filter(Boolean).length;
    const passed = correct >= minNeeded;
    const perfect = correct === valid.length;
    return (
      <Card style={[styles.card, { overflow: 'visible' }]}>
        <ConfettiBurst trigger={passed ? confettiTick + 1 : 0} />
        <Eyebrow icon={icon} color={color}>
          {title}
        </Eyebrow>
        <View style={styles.summary}>
          {game ? (
            <BakiBuddy
              config={game.pet}
              stage={game.petStage.stage}
              mood={passed ? 'celebrate' : 'oops'}
              state={passed ? 'celebrate' : 'idle'}
              size={68}
              showVoiceDots={false}
            />
          ) : (
            <FlatIcon
              name={perfect ? 'trophy' : passed ? 'check-circle' : 'alert'}
              size={34}
              color={perfect ? THEME.goldBright : passed ? THEME.green : THEME.red}
            />
          )}
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.summaryTitle}>
              {correct}/{valid.length} correctas
            </Text>
            <Muted>
              {perfect
                ? '¡Dominio impecable! Sigue así.'
                : passed
                  ? '¡Aprobado! Ya desbloqueaste el siguiente paso.'
                  : `Necesitas al menos ${minNeeded}/${valid.length} para avanzar.`}
            </Muted>
          </View>
        </View>
        <View style={styles.dots}>
          {results.map((ok, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: ok ? THEME.green : THEME.red }]} />
          ))}
        </View>
        {!perfect ? (
          <Button
            label={passed ? 'Practicar otra ronda' : 'Intentar con nuevas preguntas'}
            icon="refresh"
            variant={passed ? 'secondary' : 'primary'}
            small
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
              }
            }}
          />
        ) : null}
      </Card>
    );
  }

  const isLast = idx === valid.length - 1;

  const registerOutcome = (ok: boolean) => {
    if (ok) {
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      if (nextCombo >= 3) setConfettiTick((t) => t + 1);
    } else {
      setCombo(0);
    }
  };

  const checkBlocks = () => {
    if (!item.blocks || placedIdx.length < item.blocks.length) return;
    const built = placedIdx.map((i) => item.opts[i] ?? '').join(' ').trim();
    const expected = item.blocks.join(' ').trim();
    const ok = built.toLowerCase() === expected.toLowerCase();
    haptic(ok ? 'success' : 'error');
    playSfx(ok ? 'correct' : 'wrong');
    setBlockChecked(ok ? 'right' : 'wrong');
    registerOutcome(ok);
    game?.recordQuizOutcome(ok);
    if (item.speak) sayEnglish(item.speak, locale);
  };

  const tryMatch = (l: number, rOrig: number) => {
    if (!item.pairs) return;
    if (l === rOrig) {
      haptic('success');
      playSfx('correct');
      const pair = item.pairs[l];
      if (pair) sayEnglish(pair.left, locale);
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
      playSfx('wrong');
      setMatchErrors((e) => e + 1);
      setWrongPair({ l, r: rOrig });
      setTimeout(() => {
        setWrongPair(null);
        setSelLeft(null);
        setSelRight(null);
      }, 480);
    }
  };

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

  const bakiLine = answered
    ? isRightNow
      ? combo >= 3
        ? `¡Racha x${combo}! Estás imparable`
        : '¡Exacto! Muy bien hecho'
      : '¡Casi! Revisa la pista y sigue'
    : isMatch
      ? 'Une cada pareja en inglés y español'
      : isBlocks
        ? 'Toca los bloques en el orden correcto'
        : combo >= 2
          ? `¡Llevas ${combo} seguidas! Tú puedes`
          : 'Elige la mejor opción';

  return (
    <Card style={[styles.card, { overflow: 'visible' }]}>
      <ConfettiBurst trigger={confettiTick} count={14} />

      <View style={styles.header}>
        <Eyebrow icon={isMatch ? 'link' : isBlocks ? 'construct' : icon} color={color}>
          {isMatch ? 'Une los pares' : isBlocks ? 'Construye la oración' : title}
        </Eyebrow>
        <View style={ui.row}>
          {combo >= 2 ? (
            <View style={styles.comboPill}>
              <FlatIcon name="flame" size={12} color="#D95D22" />
              <Text style={styles.comboText}>x{combo}</Text>
            </View>
          ) : null}
          <Text style={styles.counter}>
            {idx + 1}/{valid.length}
          </Text>
        </View>
      </View>

      <ProgressBar value={(idx + (answered ? 1 : 0)) / valid.length} color={combo >= 3 ? THEME.goldBright : color} />

      {game ? (
        <View style={styles.bakiRow}>
          <BakiBuddy
            config={game.pet}
            stage={game.petStage.stage}
            mood={answered ? (isRightNow ? 'celebrate' : 'oops') : 'happy'}
            state={answered && isRightNow ? 'celebrate' : 'idle'}
            size={52}
            showVoiceDots={false}
          />
          <View style={{ flex: 1 }}>
            <BakiSpeechBubble text={bakiLine} pointer="left" />
          </View>
        </View>
      ) : null}

      <Text style={styles.q}>{item.q}</Text>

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
                    sayEnglish(p.left, locale);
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
        <View style={compactOptions ? styles.optsRow : styles.opts}>
          {item.opts.map((opt, i) => (
            <View key={`${round}-${idx}-${i}`} style={compactOptions ? styles.optCompact : undefined}>
              <OptionButton
                label={opt}
                disabled={answered}
                state={!answered ? 'idle' : i === item.a ? (i === picked ? 'right' : 'reveal') : i === picked ? 'wrong' : 'idle'}
                onPress={() => {
                  setPicked(i);
                  registerOutcome(i === item.a);
                }}
              />
            </View>
          ))}
        </View>
      )}

      {/* Banner animado estilo Duolingo al responder */}
      {answered ? (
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
          <View style={styles.feedbackHead}>
            <FlatIcon
              name={isRightNow ? 'check-circle' : 'close-circle'}
              size={20}
              color={isRightNow ? THEME.green : THEME.red}
            />
            <Text style={[styles.feedbackTitle, { color: isRightNow ? '#147A52' : '#B81F3D' }]}>
              {isRightNow ? (combo >= 3 ? `¡Excelente! Racha x${combo}` : '¡Excelente!') : 'Buen intento · Toma nota'}
            </Text>
          </View>
          {item.why ? <Text style={styles.feedbackWhy}>{item.why}</Text> : null}
          <Button
            label={isLast ? 'Ver resultado' : 'Continuar'}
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
  card: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  counter: { fontSize: 13, fontWeight: '800', color: THEME.ink3 },
  comboPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: PASTEL.peach,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  comboText: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800', color: '#D95D22' },
  bakiRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  q: { ...TYPE.headline, lineHeight: 22 },
  opts: { gap: 9 },
  optsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optCompact: { minWidth: 92, flexGrow: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryTitle: { fontSize: 19, fontWeight: '800', color: THEME.ink },
  dots: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  dot: { width: 10, height: 10, borderRadius: 5 },
  matchGrid: { flexDirection: 'row', gap: 10 },
  matchCol: { flex: 1, gap: 8 },
  matchTile: {
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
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
    minHeight: 58,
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
    borderBottomWidth: 3,
    borderBottomColor: '#4E2ED4',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tilePlacedText: { fontFamily: FONTS.extraBold, fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  tileBank: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#DDD8EC',
    borderBottomWidth: 3.5,
    borderBottomColor: '#CFC8E3',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tileUsed: { backgroundColor: '#F0EEF6', borderColor: '#EAE7F2', borderBottomColor: '#EAE7F2' },
  tileBankText: { fontFamily: FONTS.bold, fontSize: 14, fontWeight: '700', color: THEME.ink },
  correctReveal: {
    backgroundColor: '#EDFBF3',
    borderRadius: 14,
    padding: 11,
    gap: 2,
  },
  correctRevealLabel: { fontFamily: FONTS.extraBold, fontSize: 11.5, color: THEME.green },
  correctRevealText: { fontFamily: FONTS.bold, fontSize: 14.5, color: THEME.ink },
  feedbackDrawer: {
    borderRadius: 20,
    padding: 14,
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
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 16,
    fontWeight: '700',
  },
  feedbackWhy: {
    fontFamily: FONTS.semi,
    fontSize: 13.5,
    lineHeight: 19,
    color: THEME.ink2,
  },
});
