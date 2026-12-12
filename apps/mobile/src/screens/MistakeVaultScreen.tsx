import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiSpeechBubble } from '../components/BakiBuddy';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { FlatIcon } from '../components/FlatIcons';
import { QuizRunner, type QuizItem } from '../components/QuizRunner';
import { Reveal } from '../components/motion';
import { Badge, Button, Card, ScreenHeader, ui } from '../components/ui';
import { displayPetName } from '../game/pet';
import { FONTS, PASTEL, RADIUS, THEME, TYPE } from '../theme/colors';

/**
 * Bóveda de Errores estilo Duolingo (100% flat marca Baki):
 * reúne automáticamente los fallos recientes del estudiante y los convierte en una sesión
 * de repaso con retroalimentación pedagógica + XP y monedas por cada error dominado.
 */
export function MistakeVaultScreen() {
  const { goBack, mistakes, resolveMistake, pet, petStage } = useGame();
  const petName = displayPetName(pet.name);
  const [sessionBatch, setSessionBatch] = useState<QuizItem[]>(() =>
    mistakes.slice(0, 6).map((m) => ({
      id: m.id,
      q: m.q,
      opts: m.opts,
      a: m.a,
      why: m.why,
      kind: m.kind,
      blocks: m.blocks,
      pairs: m.pairs,
      speak: m.speak,
    }))
  );
  const [clearedCount, setClearedCount] = useState(0);
  const [sessionDone, setSessionDone] = useState(false);
  const [sessionKey, setSessionKey] = useState(0);

  const remaining = mistakes.length;
  const hasBatch = sessionBatch.length > 0 && !sessionDone;

  const startNextBatch = () => {
    const next = mistakes.slice(0, 6).map((m) => ({
      id: m.id,
      q: m.q,
      opts: m.opts,
      a: m.a,
      why: m.why,
      kind: m.kind,
      blocks: m.blocks,
      pairs: m.pairs,
      speak: m.speak,
    }));
    setSessionBatch(next);
    setSessionDone(false);
    setClearedCount(0);
    setSessionKey((k) => k + 1);
  };

  const statusLine = useMemo(() => {
    if (remaining === 0) return `¡Increíble! No tienes ningún error pendiente con ${petName}`;
    return `Domina estos ${sessionBatch.length} fallos para ganar +6 XP y +4 monedas por cada uno`;
  }, [remaining, sessionBatch.length, petName]);

  return (
    <View style={ui.screen}>
      <ScreenHeader
        title="Bóveda de Errores"
        subtitle={remaining > 0 ? `${remaining} pendientes por dominar` : 'Todo limpio'}
        onBack={goBack}
        icon="shield"
        gradient="speaking"
      />

      {remaining === 0 && !hasBatch ? (
        <Reveal index={0}>
          <Card tone="green" style={styles.emptyCard}>
            <ConfettiBurst trigger={clearedCount > 0 ? clearedCount : 0} count={22} />
            <BakiBuddy config={pet} stage={petStage.stage} mood="celebrate" state="celebrate" size={118} />
            <BakiSpeechBubble text={statusLine} pointer="none" />
            <Text style={styles.emptyTitle}>¡Bóveda 100% limpia!</Text>
            <Text style={styles.emptySub}>
              Cada vez que falles una pregunta en las islas, Spanglish o Listening, Baki la guardará aquí con su pista pedagógica para que la domines sin repetir errores.
            </Text>
            <Button label="Volver a practicar" icon="arrow-left" onPress={goBack} />
          </Card>
        </Reveal>
      ) : sessionDone ? (
        <Reveal index={0}>
          <Card tone="purple" style={styles.emptyCard}>
            <ConfettiBurst trigger={clearedCount > 0 ? clearedCount : 1} count={22} />
            <BakiBuddy config={pet} stage={petStage.stage} mood="celebrate" state="celebrate" size={110} />
            <Text style={styles.emptyTitle}>
              {clearedCount > 0 ? `¡Dominaste ${clearedCount} ${clearedCount === 1 ? 'error' : 'errores'}!` : 'Buen repaso'}
            </Text>
            <View style={styles.rewardRow}>
              <Badge label={`+${clearedCount * 6} XP`} icon="bolt" bg="#FFFFFF" color="#6D4AFF" />
              <Badge label={`+${clearedCount * 4} monedas`} icon="coin" bg="#FFFFFF" color={THEME.gold} />
            </View>
            <Text style={styles.emptySub}>
              {remaining > 0
                ? `Aún quedan ${remaining} errores en tu bóveda. ¿Vamos por otra ronda rápida?`
                : '¡Terminaste todos tus errores pendientes!'}
            </Text>
            <View style={ui.row}>
              {remaining > 0 ? (
                <View style={{ flex: 1 }}>
                  <Button label="Repasar más" icon="refresh" onPress={startNextBatch} />
                </View>
              ) : null}
              <View style={{ flex: 1 }}>
                <Button label="Volver" variant={remaining > 0 ? 'secondary' : 'primary'} icon="arrow-left" onPress={goBack} />
              </View>
            </View>
          </Card>
        </Reveal>
      ) : (
        <Reveal index={0}>
          <View style={{ gap: 12 }}>
            <View style={styles.banner}>
              <View style={styles.bannerIcon}>
                <FlatIcon name="bulb" size={18} color="#FF7A3D" />
              </View>
              <Text style={styles.bannerText}>{statusLine}</Text>
            </View>

            <QuizRunner
              key={`vault-${sessionKey}`}
              title="Repaso de errores"
              icon="shield"
              color="#FF7A3D"
              items={sessionBatch}
              recordMistakes={false}
              minPassRatio={0.01}
              onItemOutcome={(it, ok) => {
                if (ok && it.id) {
                  resolveMistake(it.id);
                  setClearedCount((c) => c + 1);
                }
              }}
              onComplete={() => setSessionDone(true)}
            />
          </View>
        </Reveal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyCard: {
    alignItems: 'center',
    gap: 14,
    paddingVertical: 26,
    overflow: 'visible',
  },
  emptyTitle: {
    fontFamily: FONTS.displayBold,
    fontSize: 22,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
  },
  emptySub: {
    ...TYPE.subhead,
    textAlign: 'center',
    maxWidth: 420,
    lineHeight: 21,
  },
  rewardRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: PASTEL.peach,
    borderRadius: 18,
    padding: 13,
  },
  bannerIcon: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    lineHeight: 19,
    color: THEME.ink,
  },
});
