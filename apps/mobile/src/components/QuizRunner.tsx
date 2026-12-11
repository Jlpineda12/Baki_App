import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FlatIcon } from './FlatIcons';
import { Text } from '../i18n';
import { OptionButton } from './MultipleChoice';
import { Button, Card, Eyebrow, Muted, ProgressBar, type IconName } from './ui';
import { THEME, TYPE } from '../theme/colors';

/**
 * Quiz de una pregunta a la vez: barra de progreso, respuesta y explicación al instante,
 * botón "Siguiente" y un resumen al terminar. Mismo formato en todos los ejercicios de la app,
 * así el estudiante siempre sabe dónde está y qué falta.
 */

export interface QuizItem {
  /** Enunciado. */
  q: string;
  opts: string[];
  /** Índice de la respuesta correcta. */
  a: number;
  /** Explicación corta (se muestra al responder). */
  why?: string;
}

export function QuizRunner({
  title,
  icon = 'flash',
  color = THEME.blue,
  items,
  onComplete,
  compactOptions = false,
}: {
  title: string;
  icon?: IconName;
  color?: string;
  items: QuizItem[];
  /** Se llama una vez al responder la última pregunta. */
  onComplete?: (correct: number, total: number) => void;
  /** Opciones cortas en fila (p. ej. completar con una palabra). */
  compactOptions?: boolean;
}) {
  const valid = useMemo(() => items.filter((it) => it.opts.length > 1 && it.a >= 0 && it.a < it.opts.length), [items]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | undefined>(undefined);
  const [results, setResults] = useState<boolean[]>([]);
  const [round, setRound] = useState(0);
  const finished = results.length === valid.length && valid.length > 0;

  if (!valid.length) return null;

  if (finished) {
    const correct = results.filter(Boolean).length;
    const perfect = correct === valid.length;
    return (
      <Card style={styles.card}>
        <Eyebrow icon={icon} color={color}>{title}</Eyebrow>
        <View style={styles.summary}>
          <FlatIcon name={perfect ? 'trophy' : 'check-circle'} size={30} color={perfect ? THEME.goldBright : THEME.green} />
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryTitle}>
              {correct}/{valid.length} correctas
            </Text>
            <Muted>{perfect ? '¡Perfecto!' : 'Bien. Repite para afianzar lo que falló.'}</Muted>
          </View>
        </View>
        <View style={styles.dots}>
          {results.map((ok, i) => (
            <View key={i} style={[styles.dot, { backgroundColor: ok ? THEME.green : THEME.red }]} />
          ))}
        </View>
        {!perfect ? (
          <Button
            label="Repetir"
            icon="refresh"
            variant="secondary"
            small
            onPress={() => {
              setRound((r) => r + 1);
              setIdx(0);
              setPicked(undefined);
              setResults([]);
            }}
          />
        ) : null}
      </Card>
    );
  }

  const item = valid[idx]!;
  const answered = picked !== undefined;
  const isLast = idx === valid.length - 1;

  const next = () => {
    if (picked === undefined) return;
    const out = [...results, picked === item.a];
    setResults(out);
    if (isLast) {
      onComplete?.(out.filter(Boolean).length, valid.length);
      return;
    }
    setIdx(idx + 1);
    setPicked(undefined);
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Eyebrow icon={icon} color={color}>{title}</Eyebrow>
        <Text style={styles.counter}>
          {idx + 1}/{valid.length}
        </Text>
      </View>
      <ProgressBar value={(idx + (answered ? 1 : 0)) / valid.length} color={color} />
      <Text style={styles.q}>{item.q}</Text>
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
});
