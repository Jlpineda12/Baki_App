import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { derivePipEnergyState } from '@lingopulse/shared';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiSpeechBubble } from '../components/BakiBuddy';
import { DailyDoneCard } from '../components/DailyDoneCard';
import { FlatIcon } from '../components/FlatIcons';
import { PhaseStepper } from '../components/PhaseStepper';
import { AnimatedBar } from '../components/motion';
import { ScreenHeader } from '../components/ui';
import { displayPetName } from '../game/pet';
import { Phase1AnatomyScreen } from './Phase1AnatomyScreen';
import { Phase2InputScreen } from './Phase2InputScreen';
import { Phase3WritingScreen } from './Phase3WritingScreen';
import { Phase4VoiceArenaScreen } from './Phase4VoiceArenaScreen';
import { ScorecardScreen } from './ScorecardScreen';
import { FONTS, PASTEL, THEME } from '../theme/colors';

/** Ruta guiada Voice Arena (100% flat con tu compañero Baki, cero 3D). */
export function LessonScreen() {
  const { activeStep, syllabus, totalVoicedMsToday, engineSource } = useAppState();
  const { goBack, pet, petStage, isDoneToday } = useGame();
  const energy = derivePipEnergyState(totalVoicedMsToday);
  const petName = displayPetName(pet.name);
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
    <View style={{ paddingBottom: 32, gap: 12 }}>
      <View style={styles.header}>
        <ScreenHeader
          title="Voice Arena"
          subtitle={`Sesión guiada · ${engineSource === 'api' ? 'IA en vivo' : 'Modo local'}`}
          onBack={goBack}
        />

        {/* Compañero Baki flat + medidor de energía de voz */}
        <View style={styles.bakiHero}>
          <BakiBuddy
            config={pet}
            stage={petStage.stage}
            mood={energy.level === 'radiant' ? 'celebrate' : 'happy'}
            state={energy.level === 'radiant' ? 'celebrate' : 'idle'}
            size={76}
            showVoiceDots={false}
          />
          <View style={{ flex: 1, gap: 8 }}>
            <BakiSpeechBubble
              text={
                voicedSec >= 30
                  ? `¡${petName} está al máximo! Excelente práctica de voz`
                  : `Habla ${Math.max(1, 30 - voicedSec)}s más para cargar a ${petName}`
              }
              pointer="left"
            />
            <View style={styles.fuelRow}>
              <Text style={styles.fuelLabel}>Voz válida: {voicedSec}s / 30s</Text>
              <Text style={styles.fuelStatus}>{energy.labelEs}</Text>
            </View>
            <AnimatedBar
              value={Math.min(1, energy.progressPercent / 100)}
              colors={energy.level === 'radiant' ? [THEME.green, THEME.green] : ['#6D4AFF', '#6D4AFF']}
              height={8}
              track="#E5E0F5"
            />
          </View>
        </View>
      </View>

      <PhaseStepper />

      {activeStep === 'anatomy' && <Phase1AnatomyScreen />}
      {activeStep === 'input' && <Phase2InputScreen />}
      {activeStep === 'writing' && <Phase3WritingScreen />}
      {activeStep === 'voice' && <Phase4VoiceArenaScreen />}
      {activeStep === 'scorecard' && <ScorecardScreen />}

      <View style={styles.syllabusCard}>
        <View style={styles.syllabusHeadRow}>
          <FlatIcon name="map" size={16} color="#6D4AFF" />
          <Text style={styles.syllabusHeader}>RUTA DE SESIÓN · 4 PRÁCTICAS + CHECKPOINT</Text>
        </View>
        {syllabus.map((item) => (
          <View key={item.slug} style={styles.syllabusRow}>
            <View
              style={[
                styles.badge,
                item.position === 1 && { backgroundColor: '#6D4AFF' },
                item.isCheckpoint && { backgroundColor: THEME.green },
              ]}
            >
              {item.isCheckpoint ? (
                <FlatIcon name="star" size={13} color="#FFFFFF" />
              ) : (
                <Text style={[styles.badgeText, item.position === 1 && { color: '#FFFFFF' }]}>
                  {item.position}
                </Text>
              )}
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.syllabusTitle}>{item.title}</Text>
              <Text style={styles.syllabusTarget}>
                Objetivo: {item.target} · {item.grammar}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 12, gap: 12 },
  bakiHero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: PASTEL.violet,
    borderRadius: 24,
    padding: 15,
    borderWidth: 1.5,
    borderColor: '#E5DDFF',
  },
  fuelRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  fuelLabel: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800', color: THEME.ink },
  fuelStatus: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: '#6D4AFF' },
  syllabusCard: {
    marginHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 16,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
    gap: 10,
  },
  syllabusHeadRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  syllabusHeader: { fontFamily: FONTS.extraBold, fontSize: 11.5, fontWeight: '800', color: '#6D4AFF', letterSpacing: 0.5 },
  syllabusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: THEME.hairline,
  },
  badge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ECEAF3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800', color: THEME.ink2 },
  syllabusTitle: { fontFamily: FONTS.displayBold, fontSize: 14.5, fontWeight: '700', color: THEME.ink },
  syllabusTarget: { fontFamily: FONTS.semi, fontSize: 12, color: THEME.ink2 },
});
