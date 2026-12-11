import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { displayPetName } from '../game/pet';
import { SHADOW, THEME, TYPE } from '../theme/colors';
import { BakiBuddy } from './BakiBuddy';
import { FlatIcon } from './FlatIcons';
import { PressableScale } from './motion';

const PET_MESSAGES_ES = [
  'Recuerda: con pronombres decimos "put it off".',
  'Cada segundo que hablas en inglés activa tus dots de voz.',
  'Cambia entre US y UK en Ajustes para practicar ambos acentos.',
];

/** Compañero Baki de la ruta guiada: flat, limpio y reactivo al toque y la voz. */
export function PipMascot3D() {
  const { locale, pipMessage, setPipMessage, pipIsSpeaking, speakWithPip, lesson } = useAppState();
  const { pet, mood, petThePet } = useGame();
  const [count, setCount] = useState(0);
  const isUK = locale === 'en-GB';
  const name = displayPetName(pet.name);

  return (
    <View style={styles.wrapper}>
      <View style={styles.card}>
        <BakiBuddy
          config={pet}
          mood={mood}
          state={pipIsSpeaking ? 'speaking' : 'idle'}
          size={92}
          onTap={() => {
            petThePet();
            setPipMessage(PET_MESSAGES_ES[count % PET_MESSAGES_ES.length]!);
            setCount((c) => c + 1);
          }}
        />
        <PressableScale onPress={() => speakWithPip(lesson.publicContent.anatomy.modelSentence)} style={styles.bubble}>
          <View style={styles.bubbleHeader}>
            <Text style={styles.name}>
              {name} · {isUK ? 'London' : 'New York'}
            </Text>
            <FlatIcon name="volume" size={15} color={THEME.violet} />
          </View>
          <Text style={styles.message}>{pipMessage}</Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 4 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.surface,
    borderRadius: 24,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: THEME.hairline,
    ...SHADOW.card,
  },
  bubble: { flex: 1, backgroundColor: THEME.fill, borderRadius: 16, padding: 12, gap: 6 },
  bubbleHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 12, fontWeight: '700', color: THEME.ink2 },
  message: { ...TYPE.callout, fontWeight: '500' },
});
