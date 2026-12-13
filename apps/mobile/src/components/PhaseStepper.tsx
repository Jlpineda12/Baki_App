import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import type { LessonPhase } from '@lingopulse/shared';
import { useAppState, type ActiveStep } from '../context/AppStateContext';
import { FONTS, THEME } from '../theme/colors';
import { FlatIcon } from './FlatIcons';
import { PressableScale } from './motion';

const STEPS: Array<{
  key: ActiveStep;
  phase?: LessonPhase;
  number: string;
  label: string;
}> = [
  { key: 'anatomy', phase: 'anatomy', number: '1', label: 'Anatomía' },
  { key: 'input', phase: 'input', number: '2', label: 'Escucha' },
  { key: 'writing', phase: 'writing', number: '3', label: 'Escritura' },
  { key: 'voice', phase: 'voice', number: '4', label: 'Voice Arena' },
  { key: 'scorecard', number: '5', label: 'Scorecard' },
];

export function PhaseStepper() {
  const { activeStep, setActiveStep, completedPhases } = useAppState();

  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {STEPS.map((step) => {
          const isActive = activeStep === step.key;
          const isCompleted = step.phase ? completedPhases.includes(step.phase) : false;

          return (
            <PressableScale
              key={step.key}
              onPress={() => setActiveStep(step.key)}
              hapticKind="select"
              scaleTo={0.96}
              style={[
                styles.stepPill,
                isActive && styles.stepPillActive,
                !isActive && isCompleted && styles.stepPillCompleted,
              ]}
            >
              <View
                style={[
                  styles.stepBadge,
                  isActive && styles.stepBadgeActive,
                  !isActive && isCompleted && styles.stepBadgeCompleted,
                ]}
              >
                {isCompleted ? (
                  <FlatIcon name="check" size={12} color="#FFFFFF" />
                ) : (
                  <Text
                    style={[
                      styles.stepBadgeText,
                      (isActive || isCompleted) && { color: '#FFFFFF' },
                    ]}
                  >
                    {step.number}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  isActive && styles.stepLabelActive,
                  !isActive && isCompleted && { color: '#147A52' },
                ]}
              >
                {step.label}
              </Text>
            </PressableScale>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 4,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  stepPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#E7E4F0',
    borderBottomWidth: 3,
    borderBottomColor: '#DAD6E8',
  },
  stepPillActive: {
    backgroundColor: '#F3EFFF',
    borderColor: '#6D4AFF',
    borderBottomColor: '#5433D6',
  },
  stepPillCompleted: {
    backgroundColor: '#EAFBF2',
    borderColor: '#8EE0B7',
    borderBottomColor: '#58C992',
  },
  stepBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#ECEAF3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadgeActive: {
    backgroundColor: '#6D4AFF',
  },
  stepBadgeCompleted: {
    backgroundColor: '#17A366',
  },
  stepBadgeText: {
    fontSize: 11.5,
    fontWeight: '900',
    color: THEME.ink2,
  },
  stepLabel: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink2,
  },
  stepLabelActive: {
    color: '#502CC8',
  },
});
