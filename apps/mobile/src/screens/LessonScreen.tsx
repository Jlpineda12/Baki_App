import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { derivePipEnergyState } from '@lingopulse/shared';
import { useAppState, type ActiveStep } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { FlatIcon } from '../components/FlatIcons';
import { FocusTopBar } from '../components/FocusStage';
import { PhaseStepper } from '../components/PhaseStepper';
import { ScreenHeader } from '../components/ui';
import { Phase1AnatomyScreen } from './Phase1AnatomyScreen';
import { Phase2InputScreen } from './Phase2InputScreen';
import { Phase3WritingScreen } from './Phase3WritingScreen';
import { Phase4VoiceArenaScreen } from './Phase4VoiceArenaScreen';
import { ScorecardScreen } from './ScorecardScreen';
import { FONTS, THEME } from '../theme/colors';

const STEP_PROGRESS: Record<ActiveStep, number> = {
  anatomy: 0.2,
  input: 0.4,
  writing: 0.6,
  voice: 0.85,
  scorecard: 1,
};

/** Ruta guiada Voice Arena con interfaz limpia a pantalla completa estilo Duolingo × Baki. */
export function LessonScreen() {
  const { activeStep, totalVoicedMsToday } = useAppState();
  const { goBack, isDoneToday } = useGame();
  const energy = derivePipEnergyState(totalVoicedMsToday);
  const voicedSec = Math.round(totalVoicedMsToday / 1000);

  if (isDoneToday('arena:daily') && activeStep !== 'scorecard') {
    return (
      <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 32, gap: 14 }}>
        <ScreenHeader title="Voice Arena" subtitle="Práctica diaria con IA" onBack={goBack} />
        <DailyDoneCard
          title="¡Voice Arena completada hoy!"
          subtitle="Ya completaste tu sesión guiada con IA hoy. Tu progreso quedó guardado; mañana se desbloquea una nueva sesión."
          badge="1/1 hoy"
        />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      {/* Cabecera limpia de pantalla completa (sin corazones ni tarjetas pesadas) */}
      <FocusTopBar
        progress={STEP_PROGRESS[activeStep]}
        onClose={goBack}
        accentColor={energy.level === 'radiant' ? '#17A366' : '#6D4AFF'}
        rightSlot={
          <View style={[styles.fuelPill, energy.level === 'radiant' && styles.fuelPillFull]}>
            <FlatIcon
              name="mic"
              size={13}
              color={energy.level === 'radiant' ? '#147A52' : '#6D4AFF'}
            />
            <Text style={[styles.fuelPillText, energy.level === 'radiant' && { color: '#147A52' }]}>
              {voicedSec}s / 30s
            </Text>
          </View>
        }
      />

      <PhaseStepper />

      <View style={styles.stageWrap}>
        {activeStep === 'anatomy' && <Phase1AnatomyScreen />}
        {activeStep === 'input' && <Phase2InputScreen />}
        {activeStep === 'writing' && <Phase3WritingScreen />}
        {activeStep === 'voice' && <Phase4VoiceArenaScreen />}
        {activeStep === 'scorecard' && <ScorecardScreen />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    width: '100%',
    paddingBottom: 36,
    gap: 10,
    backgroundColor: '#FFFFFF',
  },
  stageWrap: {
    width: '100%',
    paddingTop: 4,
  },
  fuelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F2EEFF',
  },
  fuelPillFull: {
    backgroundColor: '#E4F8EE',
  },
  fuelPillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    color: '#6D4AFF',
    fontVariant: ['tabular-nums'],
  },
});
