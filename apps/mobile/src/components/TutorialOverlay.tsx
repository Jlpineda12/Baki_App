import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../i18n';
import { useGame, type TabId } from '../context/GameContext';
import { unitsForLevel } from '@lingopulse/shared';
import { displayPetName } from '../game/pet';
import { stopAllAudio } from '../services/neuralTts';
import { playSfx } from '../services/sfx';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';
import { BakiBuddy } from './BakiBuddy';
import { FlatIcon } from './FlatIcons';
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
  accent: string;
  tint: string;
  quiz?: { q: string; options: string[]; answer: number; praise: string };
  cta?: string;
}

const STEPS: TourStep[] = [
  {
    title: '¡Hola! Soy Baki',
    body: 'Cada actividad de inglés que completes me da energía y me hace crecer contigo etapa por etapa.',
    accent: '#6D4AFF',
    tint: PASTEL.violet,
  },
  {
    title: 'Tu ruta diaria',
    body: 'Aquí ves tu sesión de 5 minutos, tu racha semanal y tus monedas. Practica un poco cada día para mantenerla viva.',
    tab: 'home',
    spotLabel: 'Hoy',
    accent: '#18A86B',
    tint: PASTEL.mint,
  },
  {
    title: 'Una isla por día',
    body: 'Cada isla une vocabulario, gramática, situaciones reales, audio, voz y quiz final en pantallas limpias.',
    tab: 'practice',
    spotLabel: 'Islas',
    accent: '#1B6EF3',
    tint: PASTEL.sky,
  },
  {
    title: 'Mini reto rápido',
    body: 'Así se sienten las prácticas en Baki. Elige la respuesta más natural:',
    accent: '#6D4AFF',
    tint: PASTEL.violet,
    quiz: {
      q: 'Someone says "Nice to meet you!". You answer…',
      options: ['Nice to meet you too!', 'I am fine, thank you.', 'See you tomorrow.'],
      answer: 0,
      praise: '¡Perfecto! Siempre recibirás explicación clara y audio real.',
    },
  },
  {
    title: 'Habla y te escucho',
    body: 'Dentro de cada isla toca el micrófono y habla en inglés. Evaluamos tu pronunciación por sonidos y te damos consejos claros.',
    tab: 'practice',
    spotLabel: 'Islas',
    accent: '#FF375F',
    tint: PASTEL.peach,
  },
  {
    title: 'El Cofre Diario',
    body: 'Cada día llegan expresiones y palabras nuevas con quiz y práctica de voz. Guarda tus favoritas en tu álbum.',
    tab: 'daily',
    spotLabel: 'Cofre',
    accent: '#FF7A3D',
    tint: PASTEL.peach,
  },
  {
    title: 'Compite en vivo',
    body: 'Sube en tu liga semanal real con compañeros de tu nivel y, desde B1, reta a duelos 1v1 para ganar +30 pts en el ranking.',
    tab: 'compete',
    spotLabel: 'Compite',
    accent: '#EE428A',
    tint: PASTEL.blush,
  },
  {
    title: 'Tu estudio Baki',
    body: 'Personaliza los colores de tu compañero y desbloquea accesorios mientras evoluciona con tu constancia.',
    tab: 'pet',
    accent: '#0EA5A0',
    tint: PASTEL.mint,
  },
  {
    title: '¡Listo para empezar!',
    body: 'Abre tu primera isla ahora mismo y demos juntos tu primer paso de hoy.',
    accent: '#18A86B',
    tint: PASTEL.mint,
    cta: 'Ir a mi primera isla',
  },
];

/**
 * Guía interactiva 100% responsive para cualquier resolución (celulares compactos,
 * pantallas grandes, tablets y navegador), con spotlight medido en tiempo real.
 */
export function TutorialOverlay() {
  const { progress, finishTutorial, setTab, openScreen, pet, petStage } = useGame();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const enter = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0)).current;
  const setTabRef = useRef(setTab);
  setTabRef.current = setTab;
  const visible = progress.onboarded && progress.tutorialDone === false;
  const step = STEPS[i]!;
  const petName = displayPetName(pet.name);

  const compactH = height < 700;
  const compactW = width < 380;
  const horizontalPad = compactW ? 12 : 18;

  useEffect(() => {
    if (visible) {
      stopAllAudio();
      setI(0);
      setPicked(null);
    }
  }, [visible]);

  const refreshTarget = useCallback(async () => {
    if (!visible || !step.tab) {
      setTargetRect((prev) => (prev === null ? prev : null));
      return;
    }
    const rect = await measureTutorialTarget(`tab:${step.tab}` as TutorialTargetId);
    if (rect && rect.width > 12 && rect.height > 12 && rect.y >= 0 && rect.y < height) {
      setTargetRect((prev) =>
        prev &&
        Math.abs(prev.x - rect.x) < 1 &&
        Math.abs(prev.y - rect.y) < 1 &&
        Math.abs(prev.width - rect.width) < 1 &&
        Math.abs(prev.height - rect.height) < 1
          ? prev
          : rect,
      );
    } else {
      setTargetRect((prev) => (prev === null ? prev : null));
    }
  }, [visible, step.tab, height]);

  // Efecto de cambio de paso: solo corre cuando cambia `i` o `visible` (nunca entra en bucle).
  useEffect(() => {
    if (!visible) return;
    stopAllAudio();
    enter.setValue(0);
    Animated.spring(enter, { toValue: 1, useNativeDriver: NATIVE, speed: 16, bounciness: 6 }).start();
    if (step.tab) setTabRef.current(step.tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i, visible]);

  // Efecto separado para medir coordenadas del spotlight al abrir, cambiar de paso o redimensionar.
  useEffect(() => {
    if (!visible) return;
    void refreshTarget();
    const t1 = setTimeout(() => void refreshTarget(), 100);
    const t2 = setTimeout(() => void refreshTarget(), 280);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [i, visible, width, height, refreshTarget]);

  useEffect(() => {
    if (!visible) return;
    return subscribeTutorialTargets(() => {
      void refreshTarget();
    });
  }, [visible, refreshTarget]);

  useEffect(() => {
    if (!visible) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(pulse, { toValue: 0, duration: 700, easing: Easing.in(Easing.quad), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, visible]);

  if (!visible) return null;

  const first = i === 0;
  const last = i === STEPS.length - 1;
  const quizDone = !step.quiz || picked === step.quiz.answer;

  const next = () => {
    haptic('select');
    playSfx('tap');
    stopAllAudio();
    setPicked(null);
    if (last) {
      finishTutorial();
      setTab('practice');
      const firstUnit = unitsForLevel(progress.level)[0];
      if (firstUnit) openScreen({ name: 'unit', unitId: firstUnit.id });
      return;
    }
    setI((n) => Math.min(STEPS.length - 1, n + 1));
  };

  const prev = () => {
    if (first) return;
    haptic('select');
    playSfx('tap');
    stopAllAudio();
    setPicked(null);
    setI((n) => Math.max(0, n - 1));
  };

  const skip = () => {
    haptic('select');
    stopAllAudio();
    finishTutorial();
  };

  // Detecta si el botón señalado vive en la barra lateral de escritorio o en la barra inferior móvil.
  const isSidebarTarget = Boolean(targetRect && width >= 960 && targetRect.x < 300 && targetRect.y < height * 0.78);
  const spotCenterX = targetRect ? targetRect.x + targetRect.width / 2 : 0;
  const badgeW = Math.min(116, Math.max(82, Math.round(width * 0.24)));
  const badgeLeft = targetRect ? Math.max(12, Math.min(width - badgeW - 12, spotCenterX - badgeW / 2)) : 0;

  // Espacio seguro arriba y abajo para que la tarjeta NUNCA se recorte en ningún dispositivo ni tape el botón señalado.
  const topSafe = Math.max(14, insets.top + 10);
  const bottomSafe =
    targetRect && !isSidebarTarget
      ? Math.max(insets.bottom + 84, Math.min(height * 0.36, Math.round(height - targetRect.y + 44)))
      : Math.max(24, insets.bottom + 18);
  const maxCardHeight = Math.max(220, height - topSafe - bottomSafe - 8);
  const spotLabel = step.tab === 'pet' ? petName : step.spotLabel;
  const buddySize = compactH || compactW ? 56 : 70;
  const bubbleBox = compactH || compactW ? 68 : 82;

  const overlayContent = (
    <View
      style={[
        styles.backdrop,
        Platform.OS === 'web' && styles.webFixedBackdrop,
        {
          paddingTop: topSafe,
          paddingBottom: bottomSafe,
          paddingLeft: isSidebarTarget ? Math.min(280, Math.round(targetRect!.x + targetRect!.width + 24)) : horizontalPad,
          paddingRight: horizontalPad,
          justifyContent: targetRect && !isSidebarTarget ? 'flex-end' : 'center',
        },
      ]}
    >
        {targetRect ? (
          <>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.pointerWrap,
                {
                  left: badgeLeft,
                  top: Math.max(topSafe, targetRect.y - 36),
                  width: badgeW,
                  transform: [
                    {
                      translateY: pulse.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }),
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

            <Animated.View
              pointerEvents="none"
              style={[
                styles.spot,
                {
                  left: Math.max(2, targetRect.x - 4),
                  top: Math.max(2, targetRect.y - 3),
                  width: Math.min(width - 4, targetRect.width + 8),
                  height: targetRect.height + 6,
                  opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.72, 1] }),
                  transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1.03] }) }],
                },
              ]}
            />
          </>
        ) : null}

        <Animated.View
          style={[
            styles.card,
            {
              maxHeight: maxCardHeight,
              padding: compactH || compactW ? 16 : 20,
              opacity: enter,
              transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }],
            },
          ]}
        >
          {/* Barra de progreso segmentada superior + botón Saltar limpio */}
          <View style={styles.topMeta}>
            <View style={styles.progressSegments}>
              {STEPS.map((s, k) => (
                <View
                  key={s.title}
                  style={[
                    styles.seg,
                    k < i && { backgroundColor: '#C9BAFF' },
                    k === i && { backgroundColor: step.accent, flex: 1.8 },
                  ]}
                />
              ))}
            </View>
            {!last ? (
              <Pressable onPress={skip} hitSlop={10} accessibilityRole="button" style={styles.topSkip}>
                <Text style={styles.topSkipText}>Saltar</Text>
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            style={styles.cardScroll}
            contentContainerStyle={{ gap: compactH ? 10 : 13 }}
            showsVerticalScrollIndicator={false}
            bounces={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <View
                style={[
                  styles.petBubble,
                  {
                    width: bubbleBox,
                    height: bubbleBox,
                    borderRadius: compactH ? 22 : 26,
                    backgroundColor: step.tint,
                  },
                ]}
              >
                <BakiBuddy
                  config={pet}
                  stage={petStage.stage}
                  mood={picked !== null && step.quiz && picked === step.quiz.answer ? 'celebrate' : 'happy'}
                  state={picked !== null && step.quiz && picked === step.quiz.answer ? 'celebrate' : 'idle'}
                  size={buddySize}
                  showVoiceDots={false}
                />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <View style={[styles.stepPill, { backgroundColor: step.tint }]}>
                  <Text style={[styles.stepPillText, { color: step.accent }]}>
                    {i + 1} / {STEPS.length}
                  </Text>
                </View>
                <Text style={[styles.title, compactW && { fontSize: 19 }]}>
                  {i === 0 ? `¡Hola! Soy ${petName}` : step.title}
                </Text>
              </View>
            </View>

            <Text style={[styles.body, compactH && { fontSize: 14, lineHeight: 20 }]}>{step.body}</Text>

            {step.quiz ? (
              <View style={styles.quizWrap}>
                <Text style={[styles.quizQ, compactH && { fontSize: 14 }]}>{step.quiz.q}</Text>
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
                      style={[
                        styles.option,
                        compactH && { paddingVertical: 10, paddingHorizontal: 12 },
                        isPicked && (right ? styles.optionRight : styles.optionWrong),
                      ]}
                      accessibilityRole="button"
                    >
                      <Text style={[styles.optionText, compactH && { fontSize: 14 }, isPicked && { color: '#FFFFFF' }]}>
                        {o}
                      </Text>
                    </Pressable>
                  );
                })}
                {picked !== null ? (
                  <Text style={[styles.feedback, { color: picked === step.quiz.answer ? THEME.green : THEME.red }]}>
                    {picked === step.quiz.answer
                      ? step.quiz.praise
                      : 'Casi. Te dijeron "encantado de conocerte". Inténtalo otra vez.'}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </ScrollView>

          <View style={styles.actions}>
            {!first ? (
              <Pressable onPress={prev} style={styles.backBtn} accessibilityRole="button" hitSlop={8}>
                <FlatIcon name="arrow-left" size={16} color={THEME.ink2} />
                <Text style={styles.backBtnText}>Atrás</Text>
              </Pressable>
            ) : (
              <View />
            )}
            <Pressable
              onPress={next}
              disabled={!quizDone}
              style={[
                styles.cta,
                { backgroundColor: step.accent },
                compactW && { paddingHorizontal: 20, paddingVertical: 11 },
                !quizDone && { opacity: 0.4 },
              ]}
              accessibilityRole="button"
            >
              <Text style={[styles.ctaText, compactW && { fontSize: 15 }]}>
                {step.cta ?? (last ? '¡Vamos!' : 'Siguiente')}
              </Text>
              <FlatIcon name="arrow-right" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </Animated.View>
      </View>
  );

  if (Platform.OS === 'web') return overlayContent;

  return (
    <Modal transparent visible animationType="fade" statusBarTranslucent onRequestClose={skip}>
      {overlayContent}
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24,25,32,0.56)',
    alignItems: 'center',
  },
  webFixedBackdrop: {
    position: 'fixed' as unknown as 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
  },
  pointerWrap: {
    position: 'absolute',
    alignItems: 'flex-start',
    zIndex: 20,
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
    zIndex: 15,
  },
  card: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#FFFFFF',
    borderRadius: 30,
    gap: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(24,25,32,0.06)',
    shadowColor: '#181920',
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 14,
  },
  topMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressSegments: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  seg: {
    flex: 1,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#EAE7F2',
  },
  topSkip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  topSkipText: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink3,
  },
  cardScroll: {
    flexGrow: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  petBubble: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 2.5,
  },
  stepPillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11.5,
    fontWeight: '800',
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 21,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.3,
  },
  body: {
    fontFamily: FONTS.regular,
    fontSize: 15,
    lineHeight: 22,
    color: THEME.ink2,
  },
  quizWrap: {
    gap: 8,
    backgroundColor: '#FAF9FC',
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ECE9F5',
  },
  quizQ: {
    fontFamily: FONTS.extraBold,
    fontSize: 14.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  option: {
    borderRadius: 14,
    paddingVertical: 11,
    paddingHorizontal: 13,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E8E5EF',
  },
  optionRight: {
    backgroundColor: THEME.green,
    borderColor: THEME.green,
  },
  optionWrong: {
    backgroundColor: THEME.red,
    borderColor: THEME.red,
  },
  optionText: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  feedback: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: THEME.fill,
  },
  backBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.ink2,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  ctaText: {
    fontFamily: FONTS.extraBold,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15.5,
  },
});
