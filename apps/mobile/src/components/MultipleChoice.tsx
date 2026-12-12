import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { FlatIcon } from './FlatIcons';
import type { MultipleChoiceQuestion } from '@lingopulse/shared';
import { useOptionalGame } from '../context/GameContext';
import { THEME, TYPE } from '../theme/colors';
import { haptic, PressableScale, usePop, useShake } from './motion';

/** Opción animada: rebota si aciertas, se sacude si fallas y activa la emoción de la mascota. */
export function OptionButton({
  label,
  state,
  onPress,
  disabled,
}: {
  label: string;
  state: 'idle' | 'right' | 'wrong' | 'reveal';
  onPress: () => void;
  disabled?: boolean;
}) {
  const shake = useShake();
  const pop = usePop();
  const game = useOptionalGame();
  const prevState = useRef(state);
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
  const tone =
    state === 'right' || state === 'reveal'
      ? styles.right
      : state === 'wrong'
        ? styles.wrong
        : null;
  return (
    <Animated.View style={[shake.style, pop.style]}>
      <PressableScale disabled={disabled} onPress={onPress} hapticKind={null} style={[styles.opt, tone]}>
        <View style={styles.optRow}>
          <Text style={[styles.optText, (state === 'right' || state === 'reveal') && { color: '#1F7A45' }, state === 'wrong' && { color: THEME.red }]}>
            {label}
          </Text>
          {state === 'right' || state === 'reveal' ? (
            <FlatIcon name="check-circle" size={20} color={THEME.green} />
          ) : state === 'wrong' ? (
            <FlatIcon name="close-circle" size={20} color={THEME.red} />
          ) : null}
        </View>
      </PressableScale>
    </Animated.View>
  );
}

export function MultipleChoice({
  index,
  question,
  picked,
  onPick,
}: {
  index: number;
  question: MultipleChoiceQuestion;
  picked: number | undefined;
  onPick: (option: number) => void;
}) {
  const answered = picked !== undefined;
  return (
    <View style={styles.wrap}>
      <Text style={styles.q}>
        <Text style={{ color: THEME.ink3 }}>{index + 1}  </Text>
        {question.question}
      </Text>
      {question.options.map((opt, i) => {
        const isAnswer = i === question.answerIndex;
        const isPicked = i === picked;
        const state = !answered ? 'idle' : isPicked ? (isAnswer ? 'right' : 'wrong') : isAnswer ? 'reveal' : 'idle';
        return <OptionButton key={opt} label={opt} state={state} disabled={answered} onPress={() => onPick(i)} />;
      })}
      {answered ? <Text style={styles.explain}>{question.explanationEn}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 9, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: THEME.hairline },
  q: { ...TYPE.headline, lineHeight: 22 },
  opt: {
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E2EE',
    borderBottomWidth: 3.5,
    borderBottomColor: '#D6D1E5',
  },
  optRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  right: { backgroundColor: '#E6F9EE', borderColor: '#8ADFB8', borderBottomColor: '#5CC997' },
  wrong: { backgroundColor: '#FFECEF', borderColor: '#F59CAE', borderBottomColor: '#E26C84' },
  optText: { flex: 1, fontSize: 15, fontWeight: '600', color: THEME.ink },
  explain: { fontSize: 13, color: THEME.ink2, fontStyle: 'italic', lineHeight: 18 },
});
