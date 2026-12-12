import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useAppState } from '../context/AppStateContext';
import { sayEnglish, stopAllAudio } from '../services/neuralTts';
import { FONTS, THEME, TYPE } from '../theme/colors';
import { FlatIcon } from './FlatIcons';
import { OptionButton } from './MultipleChoice';
import { haptic, PressableScale } from './motion';
import { Button, Card, Eyebrow, Muted, ProgressBar, ui, type IconName } from './ui';
import { Text } from '../i18n';

/**
 * Quiz de una pregunta a la vez (opción múltiple Y construir oración con bloques):
 * exige puntaje mínimo aprobatorio (anti-trampa) para desbloquear el siguiente paso.
 */

export interface QuizItem {
  q: string;
  opts: string[];
  a: number;
  why?: string;
  kind?: 'mc' | 'blocks';
  blocks?: string[];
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
  const valid = useMemo(
    () =>
      items.filter((it) =>
        it.kind === 'blocks'
          ? Boolean(it.blocks && it.blocks.length >= 2 && it.opts.length === it.blocks.length)
          : it.opts.length > 1 && it.a >= 0 && it.a < it.opts.length
      ),
    [items]
  );
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | undefined>(undefined);
  const [placedIdx, setPlacedIdx] = useState<number[]>([]);
  const [blockChecked, setBlockChecked] = useState<'idle' | 'right' | 'wrong'>('idle');
  const [results, setResults] = useState<boolean[]>([]);
  const [round, setRound] = useState(0);
  const finished = results.length === valid.length && valid.length > 0;

  if (!valid.length) return null;

  const minNeeded = Math.max(1, Math.ceil(valid.length * minPassRatio));

  if (finished) {
    const correct = results.filter(Boolean).length;
    const passed = correct >= minNeeded;
    const perfect = correct === valid.length;
    return (
      <Card style={styles.card}>
        <Eyebrow icon={icon} color={color}>{title}</Eyebrow>
        <View style={styles.summary}>
          <FlatIcon
            name={perfect ? 'trophy' : passed ? 'check-circle' : 'alert'}
            size={30}
            color={perfect ? THEME.goldBright : passed ? THEME.green : THEME.red}
          />
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryTitle}>
              {correct}/{valid.length} correctas
            </Text>
            <Muted>
              {perfect
                ? '¡Excelente dominio!'
                : passed
                  ? '¡Aprobado! Ya puedes avanzar al siguiente paso.'
                  : `Necesitas al menos ${minNeeded}/${valid.length} para desbloquear el siguiente paso.`}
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
                setResults([]);
              }
            }}
          />
        ) : null}
      </Card>
    );
  }

  const item = valid[idx]!;
  const isBlocks = item.kind === 'blocks' && Boolean(item.blocks?.length);
  const answered = isBlocks ? blockChecked !== 'idle' : picked !== undefined;
  const isRightNow = isBlocks ? blockChecked === 'right' : picked === item.a;
  const isLast = idx === valid.length - 1;

  const checkBlocks = () => {
    if (!item.blocks || placedIdx.length < item.blocks.length) return;
    const built = placedIdx.map((i) => item.opts[i] ?? '').join(' ').trim();
    const expected = item.blocks.join(' ').trim();
    const ok = built.toLowerCase() === expected.toLowerCase();
    haptic(ok ? 'success' : 'error');
    setBlockChecked(ok ? 'right' : 'wrong');
    if (item.speak) sayEnglish(item.speak, locale);
  };

  const next = () => {
    if (!answered) return;
    stopAllAudio();
    const out = [...results, isRightNow];
    setResults(out);
    if (isLast) {
      const totalRight = out.filter(Boolean).length;
      if (totalRight >= minNeeded) {
        onComplete?.(totalRight, valid.length);
      }
      return;
    }
    setIdx(idx + 1);
    setPicked(undefined);
    setPlacedIdx([]);
    setBlockChecked('idle');
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Eyebrow icon={isBlocks ? 'construct' : icon} color={color}>
          {isBlocks ? 'Construye la oración' : title}
        </Eyebrow>
        <Text style={styles.counter}>
          {idx + 1}/{valid.length}
        </Text>
      </View>
      <ProgressBar value={(idx + (answered ? 1 : 0)) / valid.length} color={color} />
      <Text style={styles.q}>{item.q}</Text>

      {isBlocks ? (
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
                      blockChecked === 'right' && { backgroundColor: THEME.green },
                      blockChecked === 'wrong' && { backgroundColor: THEME.red },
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
                onPress={() => setPicked(i)}
              />
            </View>
          ))}
        </View>
      )}

      {answered && item.why ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <FlatIcon name="bulb" size={15} color={THEME.goldBright} />
          <Muted style={{ flex: 1 }}>{item.why}</Muted>
        </View>
      ) : null}
      {answered ? <Button label={isLast ? 'Ver resultado' : 'Siguiente'} icon="arrow-forward" onPress={next} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  counter: { fontSize: 13, fontWeight: '800', color: THEME.ink3 },
  q: { ...TYPE.headline, lineHeight: 22 },
  opts: { gap: 8 },
  optsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optCompact: { minWidth: 92, flexGrow: 1 },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryTitle: { fontSize: 18, fontWeight: '800', color: THEME.ink },
  dots: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  dot: { width: 10, height: 10, borderRadius: 5 },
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
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tilePlacedText: { fontFamily: FONTS.extraBold, fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  tileBank: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#DDD8EC',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  tileUsed: { backgroundColor: '#F0EEF6', borderColor: '#EAE7F2' },
  tileBankText: { fontFamily: FONTS.bold, fontSize: 14, fontWeight: '700', color: THEME.ink },
  correctReveal: {
    backgroundColor: '#EDFBF3',
    borderRadius: 14,
    padding: 11,
    gap: 2,
  },
  correctRevealLabel: { fontFamily: FONTS.extraBold, fontSize: 11.5, color: THEME.green },
  correctRevealText: { fontFamily: FONTS.bold, fontSize: 14.5, color: THEME.ink },
});
