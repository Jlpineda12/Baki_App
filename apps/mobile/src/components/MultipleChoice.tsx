import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { FlatIcon } from './FlatIcons';
import type { MultipleChoiceQuestion } from '@lingopulse/shared';
import { useOptionalGame } from '../context/GameContext';
import { THEME, TYPE } from '../theme/colors';
import { haptic, PressableScale, usePop, useShake } from './motion';

const CHOICE_PALETTE = [
  { letter: 'A', border: '#DDD4FF', lip: '#C5B5FF', badge: '#6D4AFF' },
  { letter: 'B', border: '#CBE0FF', lip: '#A9CBFF', badge: '#1B6EF3' },
  { letter: 'C', border: '#BCECD5', lip: '#93DFBC', badge: '#18A86B' },
  { letter: 'D', border: '#FBE0AD', lip: '#F3CB81', badge: '#E6920E' },
] as const;

/** Opción animada estilo Kahoot × Baki: rebota si aciertas, se sacude si fallas y activa la emoción de la mascota. */
export function OptionButton({
  label,
  state,
  onPress,
  disabled,
  index,
}: {
  label: string;
  state: 'idle' | 'right' | 'wrong' | 'reveal';
  onPress: () => void;
  disabled?: boolean;
  index?: number;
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
  const accent = typeof index === 'number' ? CHOICE_PALETTE[index % CHOICE_PALETTE.length] : null;
  const isRight = state === 'right' || state === 'reveal';
  const isWrong = state === 'wrong';
  const tone = isRight ? styles.right : isWrong ? styles.wrong : accent ? { borderColor: accent.border, borderBottomColor: accent.lip } : null;
  return (
    <Animated.View style={[shake.style, pop.style]}>
      <PressableScale disabled={disabled} onPress={onPress} hapticKind={null} scaleTo={0.97} style={[styles.opt, tone]}>
        <View style={styles.optRow}>
          {accent ? (
            <View
              style={[
                styles.letterBadge,
                { backgroundColor: isRight ? THEME.green : isWrong ? THEME.red : accent.badge },
              ]}
            >
              {isRight ? (
                <FlatIcon name="check" size={14} color="#FFFFFF" />
              ) : isWrong ? (
                <FlatIcon name="close" size={14} color="#FFFFFF" />
              ) : (
                <Text style={styles.letterBadgeText}>{accent.letter}</Text>
              )}
            </View>
          ) : null}
          <Text style={[styles.optText, isRight && { color: '#147A52', fontWeight: '800' }, isWrong && { color: '#B81F3D', fontWeight: '800' }]}>
            {label}
          </Text>
          {!accent && isRight ? (
            <FlatIcon name="check-circle" size={20} color={THEME.green} />
          ) : !accent && isWrong ? (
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
        return <OptionButton key={opt} index={i} label={opt} state={state} disabled={answered} onPress={() => onPick(i)} />;
      })}
      {answered && question.explanationEn ? (
        <View style={styles.explainBox}>
          <FlatIcon name="bulb" size={15} color="#6D4AFF" />
          <Text style={styles.explain}>{question.explanationEn}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, paddingTop: 14, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: THEME.hairline },
  q: { ...TYPE.headline, fontSize: 17, lineHeight: 24 },
  opt: {
    borderRadius: 18,
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E5E2EE',
    borderBottomWidth: 4,
    borderBottomColor: '#D6D1E5',
  },
  optRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 11 },
  letterBadge: {
    width: 28,
    height: 28,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBadgeText: { fontSize: 13, fontWeight: '900', color: '#FFFFFF' },
  right: { backgroundColor: '#E6F9EE', borderColor: '#5CC997', borderBottomColor: '#18A86B' },
  wrong: { backgroundColor: '#FFECEF', borderColor: '#F0758E', borderBottomColor: '#D9385A' },
  optText: { flex: 1, fontSize: 15.5, lineHeight: 21, fontWeight: '700', color: THEME.ink },
  explainBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#F5F2FF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  explain: { flex: 1, fontSize: 13.5, color: THEME.ink, fontWeight: '600', lineHeight: 19 },
});
