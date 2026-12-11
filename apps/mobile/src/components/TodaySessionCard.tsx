import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { accent, addDaysKey, weekStartKey } from '@lingopulse/shared';
import { Text } from '../i18n';
import { useGame } from '../context/GameContext';
import type { PetConfig, PetMood, PetStage } from '../game/pet';
import { displayPetName, moodMessage } from '../game/pet';
import { BakiBuddy, VoiceDots } from './BakiBuddy';
import { FlatIcon, resolveFlatIcon } from './FlatIcons';
import { PaperTextureOverlay } from './TexturedBackdrop';
import { PressableScale } from './motion';
import { FONTS, PASTEL, RADIUS, SHADOW, THEME } from '../theme/colors';

export interface SessionStep {
  id: string;
  icon: string;
  title: string;
  minutes: number;
  done: boolean;
  onPress: () => void;
}

const STEP_PALETTE = [
  { bg: PASTEL.violet, tagBg: '#FFFFFF', accent: accent.violet.solid, label: 'Vocabulario' },
  { bg: PASTEL.peach, tagBg: '#FFFFFF', accent: accent.coral.solid, label: 'Hablar' },
  { bg: PASTEL.mint, tagBg: '#FFFFFF', accent: accent.green.solid, label: 'Escuchar' },
] as const;

const DAY_LABELS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const DAY_DOT_COLORS = ['#6D4AFF', '#FF7A3D', '#FFCA3A', '#22B07D', '#1B6EF3', '#EE428A', '#0DB39E'];

/**
 * «Sesión de Hoy» — Fusión BitePal + Paired + How We Feel + Headspace:
 * - Escenario superior pastel con textura de puntos, Baki interactivo y globito de diálogo tipo BitePal.
 * - Hoja blanca redondeada superpuesta con tira semanal de 7 puntos (How We Feel / one year).
 * - Riel vertical Paired con tarjetas pastel llenas de vida y botón píldora principal.
 */
export function TodaySessionCard({
  pet,
  mood,
  stage,
  steps,
  onPetTap,
}: {
  pet: PetConfig;
  mood: PetMood;
  stage: PetStage;
  steps: SessionStep[];
  onPetTap: () => void;
}) {
  const { progress, todayKey } = useGame();
  const next = steps.find((s) => !s.done);
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = !next;
  const minutes = steps.reduce((m, s) => m + s.minutes, 0);
  const petName = displayPetName(pet.name);
  const bubbleLine = useMemo(() => {
    if (allDone) return `“${pet.catchphrase ?? 'You nailed it!'}”`;
    if (doneCount > 0) return `“Nice! ${steps.length - doneCount} step${steps.length - doneCount === 1 ? '' : 's'} left!”`;
    return `“${moodMessage(petName, mood, pet.catchphrase).en}”`;
  }, [allDone, doneCount, steps.length, pet.catchphrase, petName, mood]);

  const week = useMemo(() => {
    const monday = weekStartKey(todayKey);
    return DAY_LABELS.map((label, i) => {
      const key = addDaysKey(monday, i);
      const active = (progress.activityLog[key]?.length ?? 0) > 0;
      return { key, label, active, isToday: key === todayKey, color: DAY_DOT_COLORS[i % DAY_DOT_COLORS.length]! };
    });
  }, [progress.activityLog, todayKey]);

  return (
    <View style={styles.shell}>
      {/* Escenario superior pastel con Baki + globo de diálogo (BitePal / Ahead) */}
      <View style={[styles.heroStage, { backgroundColor: allDone ? PASTEL.mint : PASTEL.violet }]}>
        <PaperTextureOverlay variant="dots" tone="light" opacity={0.08} />

        {/* Tira compacta semanal estilo How We Feel */}
        <View style={styles.weekStrip}>
          {week.map((d) => (
            <View key={d.key} style={styles.weekCol}>
              <Text style={[styles.weekLetter, d.isToday && styles.weekLetterToday]}>{d.label}</Text>
              <View
                style={[
                  styles.weekDot,
                  d.active && { backgroundColor: d.color, borderColor: d.color },
                  d.isToday && !d.active && styles.weekDotToday,
                ]}
              >
                {d.active ? <FlatIcon name="check" size={11} color="#FFFFFF" /> : null}
              </View>
            </View>
          ))}
        </View>

        {/* Baki + globito alegre */}
        <View style={styles.heroCenter}>
          <PressableScale onPress={onPetTap} hapticKind="light" style={styles.speechBubble}>
            <Text style={styles.speechText} numberOfLines={2}>
              {bubbleLine}
            </Text>
            <View style={styles.speechTail} />
          </PressableScale>

          <BakiBuddy
            config={pet}
            mood={allDone ? 'celebrate' : mood}
            stage={stage}
            state={allDone ? 'celebrate' : 'idle'}
            size={112}
            onTap={onPetTap}
          />
          <VoiceDots
            mode={allDone ? 'celebrate' : 'idle'}
            color={allDone ? THEME.green : THEME.violet}
            size={6}
            gap={6}
            style={{ marginTop: -8 }}
          />
        </View>
      </View>

      {/* Hoja blanca redondeada superpuesta estilo BitePal */}
      <View style={styles.sheet}>
        <View style={styles.sheetHead}>
          <Text style={styles.title}>
            {allDone ? 'Sesión de hoy lista' : doneCount ? 'Sigue a tu ritmo' : `Tu ruta con ${petName}`}
          </Text>
          <Text style={styles.sub}>
            {allDone
              ? `${petName} celebra tus ${minutes} min de inglés hoy.`
              : `${minutes} min · ${doneCount} de ${steps.length} pasos completados`}
          </Text>
        </View>

        {/* Riel vertical de progreso + tarjetas pastel estilo Paired */}
        <View style={styles.railList}>
          {steps.map((s, i) => {
            const isNext = s === next;
            const isLast = i === steps.length - 1;
            const tone = STEP_PALETTE[i % STEP_PALETTE.length]!;
            return (
              <View key={s.id} style={styles.railRow}>
                <View style={styles.railCol}>
                  <View
                    style={[
                      styles.railDot,
                      s.done && styles.railDotDone,
                      isNext && { backgroundColor: tone.accent, borderColor: tone.accent },
                    ]}
                  >
                    {s.done ? (
                      <FlatIcon name="check" size={13} color="#FFFFFF" />
                    ) : (
                      <Text style={[styles.railDotText, isNext && { color: '#FFFFFF' }]}>{i + 1}</Text>
                    )}
                  </View>
                  {!isLast ? <View style={[styles.railLine, s.done && styles.railLineDone]} /> : null}
                </View>

                <PressableScale
                  onPress={s.onPress}
                  hapticKind="select"
                  scaleTo={0.975}
                  style={[
                    styles.stepCard,
                    { backgroundColor: s.done ? THEME.fill : tone.bg },
                    isNext && { borderWidth: 2, borderColor: tone.accent },
                  ]}
                >
                  <View style={styles.stepTop}>
                    <View style={[styles.stepTag, { backgroundColor: s.done ? THEME.surface : tone.tagBg }]}>
                      <FlatIcon name={resolveFlatIcon(s.icon)} size={13} color={s.done ? THEME.ink3 : tone.accent} />
                      <Text style={[styles.stepTagText, { color: s.done ? THEME.ink3 : tone.accent }]}>
                        {tone.label}
                      </Text>
                    </View>
                    <Text style={styles.stepMin}>{s.minutes} min</Text>
                  </View>
                  <View style={styles.stepBottom}>
                    <Text style={[styles.stepTitle, s.done && styles.stepTitleDone]} numberOfLines={2}>
                      {s.title}
                    </Text>
                    <FlatIcon
                      name={s.done ? 'check-circle' : 'chevron-right'}
                      size={18}
                      color={s.done ? THEME.green : tone.accent}
                    />
                  </View>
                </PressableScale>
              </View>
            );
          })}
        </View>

        {/* Botón píldora táctil principal */}
        <PressableScale
          onPress={() => (next ?? steps[1] ?? steps[0]!).onPress()}
          scaleTo={0.97}
          hapticKind="medium"
          style={[styles.cta, { backgroundColor: allDone ? THEME.green : '#6D4AFF' }]}
          accessibilityRole="button"
        >
          <FlatIcon
            name={allDone ? 'sparkle' : doneCount ? 'play-forward' : 'play'}
            size={18}
            color="#FFFFFF"
          />
          <Text style={styles.ctaText}>
            {allDone
              ? 'Practicar un poco más'
              : doneCount
                ? `Continuar paso ${steps.indexOf(next!) + 1}`
                : 'Empezar sesión · 5 min'}
          </Text>
        </PressableScale>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    ...SHADOW.card,
  },
  heroStage: {
    paddingTop: 16,
    paddingHorizontal: 18,
    paddingBottom: 30,
    gap: 12,
    overflow: 'hidden',
  },
  weekStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.72)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  weekCol: {
    alignItems: 'center',
    gap: 4,
  },
  weekLetter: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.ink3,
  },
  weekLetterToday: {
    color: '#6D4AFF',
    fontWeight: '800',
  },
  weekDot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: THEME.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDotToday: {
    borderColor: '#6D4AFF',
    borderStyle: 'dashed',
  },
  heroCenter: {
    alignItems: 'center',
    gap: 6,
  },
  speechBubble: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    maxWidth: '90%',
    ...SHADOW.card,
  },
  speechText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.ink,
    textAlign: 'center',
  },
  speechTail: {
    position: 'absolute',
    bottom: -6,
    alignSelf: 'center',
    left: '50%',
    marginLeft: -6,
    width: 12,
    height: 12,
    backgroundColor: '#FFFFFF',
    transform: [{ rotate: '45deg' }],
    borderRadius: 2,
  },
  sheet: {
    marginTop: -18,
    backgroundColor: THEME.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    gap: 16,
  },
  sheetHead: {
    gap: 4,
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 23,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.3,
  },
  sub: {
    fontFamily: FONTS.semi,
    fontSize: 14,
    color: THEME.ink2,
    lineHeight: 20,
  },
  railList: {
    gap: 10,
  },
  railRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  railCol: {
    width: 24,
    alignItems: 'center',
    paddingTop: 15,
  },
  railDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: THEME.border,
    backgroundColor: THEME.surface,
  },
  railDotDone: {
    backgroundColor: THEME.green,
    borderColor: THEME.green,
  },
  railDotText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    color: THEME.ink2,
  },
  railLine: {
    flex: 1,
    width: 2,
    marginTop: 6,
    marginBottom: -14,
    borderRadius: 2,
    backgroundColor: THEME.border,
  },
  railLineDone: {
    backgroundColor: THEME.green,
  },
  stepCard: {
    flex: 1,
    borderRadius: 22,
    paddingHorizontal: 15,
    paddingVertical: 13,
    gap: 6,
  },
  stepTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
  },
  stepTagText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
  },
  stepMin: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink3,
  },
  stepBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepTitle: {
    flex: 1,
    fontFamily: FONTS.extraBold,
    fontSize: 15,
    fontWeight: '800',
    color: THEME.ink,
    lineHeight: 20,
  },
  stepTitleDone: {
    color: THEME.ink3,
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    paddingHorizontal: 22,
    overflow: 'hidden',
  },
  ctaText: {
    fontFamily: FONTS.extraBold,
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.1,
    flexShrink: 1,
  },
});
