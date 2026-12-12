import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { useGame } from '../context/GameContext';
import { BakiBuddy } from './BakiBuddy';
import { FlatIcon } from './FlatIcons';
import { Reveal } from './motion';
import { Button, Card } from './ui';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';

/**
 * Pantalla/tarjeta de bloqueo diario 100% flat marca Baki:
 * Se muestra cuando el estudiante ya completó una práctica diaria o alcanzó el cupo diario de IA.
 */
export function DailyDoneCard({
  title = '¡Práctica diaria completada!',
  subtitle = 'Ya terminaste esta actividad hoy. Tu progreso está guardado; mañana se desbloquea una nueva práctica.',
  badge = 'Hecho hoy',
  score,
  onBack,
  backLabel = 'Volver',
}: {
  title?: string;
  subtitle?: string;
  badge?: string;
  score?: number;
  onBack?: () => void;
  backLabel?: string;
}) {
  const { pet, petStage, goBack } = useGame();
  const handleBack = onBack ?? goBack;

  return (
    <Reveal index={0}>
      <Card style={styles.card}>
        <View style={styles.pill}>
          <FlatIcon name="check" size={13} color="#147A52" />
          <Text style={styles.pillText}>{badge}</Text>
        </View>

        <BakiBuddy
          config={pet}
          stage={petStage.stage}
          mood="celebrate"
          state="celebrate"
          size={92}
          showVoiceDots={false}
        />

        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>

        {typeof score === 'number' ? (
          <View style={styles.scoreBox}>
            <FlatIcon name="trophy" size={16} color="#F2A318" />
            <Text style={styles.scoreText}>Puntaje de hoy: {score}%</Text>
          </View>
        ) : null}

        <View style={styles.nextDayRow}>
          <FlatIcon name="clock" size={14} color="#6D4AFF" />
          <Text style={styles.nextDayText}>Vuelve mañana para una nueva sesión</Text>
        </View>

        <View style={{ width: '100%', marginTop: 4 }}>
          <Button label={backLabel} icon="arrow-left" onPress={handleBack} />
        </View>
      </Card>
    </Reveal>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: '#D6F3E5',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PASTEL.mint,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  pillText: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800', color: '#147A52' },
  title: { ...TYPE.title2, textAlign: 'center', color: THEME.ink },
  subtitle: { ...TYPE.subhead, textAlign: 'center', color: THEME.ink2, maxWidth: 360 },
  scoreBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: PASTEL.butter,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
  },
  scoreText: { fontFamily: FONTS.extraBold, fontSize: 13.5, fontWeight: '800', color: '#8A5B00' },
  nextDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: PASTEL.violet,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  nextDayText: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: '#5134D6' },
});
