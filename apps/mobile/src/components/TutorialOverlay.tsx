import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text } from '../i18n';
import { useGame, type TabId } from '../context/GameContext';
import { unitsForLevel } from '@lingopulse/shared';
import { displayPetName } from '../game/pet';
import { playSfx } from '../services/sfx';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';
import { BakiBuddy } from './BakiBuddy';
import { haptic } from './motion';
import {
  measureTutorialTarget,
  subscribeTutorialTargets,
  type TargetRect,
  type TutorialTargetId,
} from './tutorialTargets';

const NATIVE = Platform.OS !== 'web';

interface TourStep {
  title: string;
  body: string;
  tab?: TabId;
  spotLabel?: string;
  quiz?: { q: string; options: string[]; answer: number; praise: string };
  cta?: string;
}

const STEPS: TourStep[] = [
  {
    title: '¡Hola! Soy Baki',
    body: 'Cada actividad de inglés que completes me da energía y me hace crecer contigo etapa por etapa.',
  },
  {
    title: 'Tu ruta diaria',
    body: 'Aquí ves tu sesión de 5 minutos, tu semana de racha y tus monedas. Practica un poco cada día para mantenerla encendida.',
    tab: 'home',
    spotLabel: 'Hoy',
  },
  {
    title: 'Una isla por día',
    body: 'Cada isla reúne vocabulario, listening, reading, speaking y un reto final. La siguiente abre mañana para avanzar sin saturarte.',
    tab: 'practice',
    spotLabel: 'Islas',
  },
  {
    title: 'Mini reto rápido',
    body: 'Así se sienten las islas. Elige la respuesta más natural:',
    quiz: {
      q: 'Someone says "Nice to meet you!". You answer…',
      options: ['Nice to meet you too!', 'I am fine, thank you.', 'See you tomorrow.'],
      answer: 0,
      praise: '¡Perfecto! En cada isla verás explicación y pronunciación real.',
    },
  },
  {
    title: 'Habla y te escucho',
    body: 'Dentro de cada isla toca el micrófono y habla en inglés. Recibirás puntuación de pronunciación, fluidez y consejos claros para mejorar.',
    tab: 'practice',
    spotLabel: 'Islas',
  },
  {
    title: 'El Cofre Diario',
    body: 'Cada día llegan palabras y expresiones nuevas con su quiz y práctica de voz. Guarda tus favoritas en tu álbum.',
    tab: 'daily',
    spotLabel: 'Cofre',
  },
  {
    title: 'Tu estudio Baki',
    body: 'Personaliza los colores de tu compañero y desbloquea accesorios conforme crece de etapa en etapa con tu práctica.',
    tab: 'pet',
  },
  {
    title: '¡Listo para empezar!',
    body: 'Abre ahora tu primera isla y completemos juntos tu primer paso de hoy.',
    cta: 'Ir a mi primera isla',
  },
];

/**
 * Guía interactiva de Baki con medición real de coordenadas de cada botón
 * (se alinea con precisión en cualquier tamaño de teléfono, tablet o navegador).
 */
export function TutorialOverlay() {
  const { progress, finishTutorial, setTab, openScreen, pet, petStage } = useGame();
  const { width, height } = useWindowDimensions();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const enter = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const visible = progress.onboarded && progress.tutorialDone === false;
  const step = STEPS[i]!;
  const petName = displayPetName(pet.name);

  // Reinicia al primer paso cada vez que se vuelve a abrir "Ver guía rápida".
  useEffect(() => {
    if (visible) {
      setI(0);
      setPicked(null);
    }
  }, [visible]);

  const refreshTarget = useCallback(async () => {
    if (!visible || !step.tab) {
      setTargetRect(null);
      return;
    }
    const rect = await measureTutorialTarget(`tab:${step.tab}` as TutorialTargetId);
    setTargetRect(rect);
  }, [visible, step.tab]);

  useEffect(() => {
    if (!visible) return;
    enter.setValue(0);
    Animated.spring(enter, { toValue: 1, useNativeDriver: NATIVE, speed: 14, bounciness: 8 }).start();
    if (step.tab) setTab(step.tab);
    void refreshTarget();
    const t1 = setTimeout(() => void refreshTarget(), 90);
    const t2 = setTimeout(() => void refreshTarget(), 260);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [i, visible, step.tab, width, height, refreshTarget]);

  useEffect(() => {
    if (!visible) return;
    return subscribeTutorialTargets(() => {
      void refreshTarget();
    });
  }, [visible, refreshTarget]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(pulse, { toValue: 0, duration: 700, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  if (!visible) return null;

  const last = i === STEPS.length - 1;
  const quizDone = !step.quiz || picked === step.quiz.answer;
  const next = () => {
    haptic('select');
    playSfx('tap');
    setPicked(null);
    if (last) {
      finishTutorial();
      setTab('practice');
      const first = unitsForLevel(progress.level)[0];
      if (first) openScreen({ name: 'unit', unitId: first.id });
      return;
    }
    setI((n) => n + 1);
  };
  const skip = () => {
    haptic('select');
    finishTutorial();
  };

  // Reserva espacio exacto arriba del botón señalado para que la tarjeta nunca lo tape.
  const spotCenterX = targetRect ? targetRect.x + targetRect.width / 2 : 0;
  const badgeW = 92;
  const badgeLeft = targetRect ? Math.max(12, Math.min(width - badgeW - 12, spotCenterX - badgeW / 2)) : 0;
  const cardBottomPad = targetRect ? Math.max(116, Math.round(height - targetRect.y + 44)) : 48;
  const spotLabel = step.tab === 'pet' ? petName : step.spotLabel;

  return (
    <Modal transparent visible animationType="fade" onRequestClose={skip}>
      <View style={[styles.backdrop, { paddingBottom: cardBottomPad }]}>
        {targetRect ? (
          <>
            {/* Etiqueta flotante con flecha exacta sobre el botón real */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.pointerWrap,
                {
                  left: badgeLeft,
                  top: Math.max(8, targetRect.y - 38),
                  width: badgeW,
                  transform: [
                    {
                      translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }),
                    },
                  ],
                },
              ]}
            >
              <View style={styles.pointerPill}>
                <Text style={styles.pointerText} numberOfLines={1}>
                  {spotLabel}
                </Text>
              </View>
              <View
                style={[
                  styles.pointerCaret,
                  {
                    marginLeft: Math.max(12, Math.min(badgeW - 22, spotCenterX - badgeLeft - 6)),
                  },
                ]}
              />
            </Animated.View>

            {/* Anillo exacto alrededor del botón medido en pantalla */}
            <Animated.View
              pointerEvents="none"
              style={[
                styles.spot,
                {
                  left: targetRect.x - 4,
                  top: targetRect.y - 3,
                  width: targetRect.width + 8,
                  height: targetRect.height + 6,
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.04] }) }],
                },
              ]}
            />
          </>
        ) : null}

        <Animated.View
          style={[
            styles.card,
            {
              opacity: enter,
              transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }],
            },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.petBubble}>
              <BakiBuddy
                config={pet}
                stage={petStage.stage}
                mood={picked !== null && step.quiz && picked === step.quiz.answer ? 'celebrate' : 'happy'}
                state={picked !== null && step.quiz && picked === step.quiz.answer ? 'celebrate' : 'idle'}
                size={76}
                showVoiceDots={false}
              />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.title}>{i === 0 ? `¡Hola! Soy ${petName}` : step.title}</Text>
              <Text style={styles.stepSub}>
                Paso {i + 1} de {STEPS.length}
              </Text>
            </View>
          </View>
          <Text style={styles.body}>{step.body}</Text>

          {step.quiz ? (
            <View style={{ gap: 8 }}>
              <Text style={styles.quizQ}>{step.quiz.q}</Text>
              {step.quiz.options.map((o, k) => {
                const isPicked = picked === k;
                const right = k === step.quiz!.answer;
                return (
                  <Pressable
                    key={o}
                    onPress={() => {
                      setPicked(k);
                      haptic(right ? 'success' : 'error');
                      playSfx(right ? 'correct' : 'wrong');
                    }}
                    style={[styles.option, isPicked && (right ? styles.optionRight : styles.optionWrong)]}
                    accessibilityRole="button"
                  >
                    <Text style={[styles.optionText, isPicked && { color: '#FFFFFF' }]}>{o}</Text>
                  </Pressable>
                );
              })}
              {picked !== null ? (
                <Text style={[styles.feedback, { color: picked === step.quiz.answer ? THEME.green : THEME.red }]}>
                  {picked === step.quiz.answer ? step.quiz.praise : 'Casi. Piensa: te dijeron "encantado de conocerte". Inténtalo otra vez.'}
                </Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.dots}>
            {STEPS.map((_, k) => (
              <View key={k} style={[styles.dot, k === i && styles.dotOn, k < i && styles.dotDone]} />
            ))}
          </View>

          <View style={styles.actions}>
            {!last ? (
              <Pressable onPress={skip} style={styles.skip} accessibilityRole="button">
                <Text style={styles.skipText}>Saltar</Text>
              </Pressable>
            ) : (
              <View />
            )}
            <Pressable
              onPress={next}
              disabled={!quizDone}
              style={[styles.cta, !quizDone && { opacity: 0.4 }]}
              accessibilityRole="button"
            >
              <Text style={styles.ctaText}>{step.cta ?? (last ? '¡Vamos!' : 'Siguiente')}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,25,32,0.52)',
    justifyContent: 'flex-end',
    alignItems: 'center',
    padding: 16,
  },
  pointerWrap: {
    position: 'absolute',
    alignItems: 'flex-start',
  },
  pointerPill: {
    width: '100%',
    backgroundColor: '#FFCA3A',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
  },
  pointerText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    color: '#181920',
  },
  pointerCaret: {
    width: 0,
    height: 0,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderTopWidth: 7,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#FFCA3A',
    marginTop: -1,
  },
  spot: {
    position: 'absolute',
    borderRadius: 20,
    borderWidth: 3.5,
    borderColor: '#FFCA3A',
    backgroundColor: 'rgba(255,202,58,0.16)',
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    padding: 20,
    gap: 13,
    shadowColor: '#181920',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  petBubble: {
    width: 88,
    height: 88,
    borderRadius: 26,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PASTEL.violet,
  },
  title: { fontFamily: FONTS.displayBold, fontSize: 22, fontWeight: '700', color: THEME.ink, letterSpacing: -0.3 },
  stepSub: { fontFamily: FONTS.bold, fontSize: 12.5, fontWeight: '700', color: THEME.ink3 },
  body: { fontFamily: FONTS.regular, fontSize: 15, lineHeight: 22, color: THEME.ink2 },
  quizQ: { fontFamily: FONTS.extraBold, fontSize: 15, fontWeight: '800', color: THEME.ink },
  option: { borderRadius: 16, paddingVertical: 12, paddingHorizontal: 14, backgroundColor: THEME.fill },
  optionRight: { backgroundColor: THEME.green },
  optionWrong: { backgroundColor: THEME.red },
  optionText: { fontFamily: FONTS.bold, fontSize: 15, fontWeight: '700', color: THEME.ink },
  feedback: { fontFamily: FONTS.bold, fontSize: 13.5, fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center' },
  dot: { width: 7, height: 7, borderRadius: 99, backgroundColor: THEME.border },
  dotOn: { width: 22, backgroundColor: '#6D4AFF' },
  dotDone: { backgroundColor: '#C3B2FF' },
  actions: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skip: { paddingHorizontal: 12, paddingVertical: 10 },
  skipText: { fontFamily: FONTS.bold, fontSize: 15, fontWeight: '700', color: THEME.ink3 },
  cta: { backgroundColor: '#6D4AFF', borderRadius: RADIUS.pill, paddingHorizontal: 26, paddingVertical: 13 },
  ctaText: { fontFamily: FONTS.extraBold, color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
});
