import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../i18n';
import Svg, { Path } from 'react-native-svg';
import {
  addDaysKey,
  flameTier,
  localDateKey,
  nextMilestone,
  STREAK_MILESTONES,
  weekStartKey,
  type FlameTier,
} from '@lingopulse/shared';
import { useGame } from '../context/GameContext';
import { displayPetName } from '../game/pet';
import { REMINDERS_SUPPORTED, scheduleReminders } from '../services/reminders';
import { FONTS, PASTEL, RADIUS, SHADOW, THEME, TYPE } from '../theme/colors';
import { FlatIcon } from './FlatIcons';
import { PaperTextureOverlay } from './TexturedBackdrop';
import { AnimatedBar, AnimatedNumber, haptic, PressableScale } from './motion';
import { ShareSheet } from './ShareCard';

const NATIVE = Platform.OS !== 'web';
const DAY_LABELS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

function useLoop(duration: number, delay = 0) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(v, { toValue: 0, duration, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration, delay]);
  return v;
}

function Ember({ size, color, delay, x }: { size: number; color: string; delay: number; x: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(v, { toValue: 1, duration: 1450, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }),
        Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, delay]);
  const d = Math.max(3, size * 0.085);
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: size * 0.45,
        left: size / 2 + x * size - d / 2,
        width: d,
        height: d,
        borderRadius: d,
        backgroundColor: color,
        opacity: v.interpolate({ inputRange: [0, 0.18, 1], outputRange: [0, 0.9, 0] }),
        transform: [
          { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.72] }) },
          { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.35] }) },
        ],
      }}
    />
  );
}

const OUTER = 'M24 4 C30 13 39 18 38 30 C37 38.5 31 44 24 44 C16.5 44 10 38.5 10 30 C10 22.5 15 19.5 17.5 13 C19.5 16.5 21 18 23 18 C21.5 12.5 22 7.5 24 4 Z';
const CORE = 'M24 22 C27 26.5 30.5 29.5 30 34.5 C29.4 38.5 27 40.5 24 40.5 C20.8 40.5 18.2 38.2 18.2 34.5 C18.2 30 21.8 27 24 22 Z';

/**
 * Llama flat limpia y orgánica (sin bordes negros ni degradados plásticos) coherente con el estilo Baki.
 */
export function AnimatedMiniFlame({
  lit,
  size = 36,
  streak,
  tier: tierProp,
}: {
  lit: boolean;
  size?: number;
  streak?: number;
  tier?: FlameTier;
}) {
  const tier = tierProp ?? flameTier(streak ?? 0);
  const outerColor = lit ? tier.colors[1] : '#C8C5D4';
  const coreColor = lit ? tier.colors[2] : '#ECEAE4';
  const a = useLoop(lit ? 540 : 1800);
  const b = useLoop(lit ? 380 : 2000, 110);
  const big = size >= 58;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              { scaleY: a.interpolate({ inputRange: [0, 1], outputRange: [0.96, lit ? 1.08 : 1.01] }) },
              { scaleX: a.interpolate({ inputRange: [0, 1], outputRange: [1.03, lit ? 0.95 : 1] }) },
            ],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d={OUTER} fill={outerColor} />
        </Svg>
      </Animated.View>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              { scaleY: b.interpolate({ inputRange: [0, 1], outputRange: [0.94, lit ? 1.12 : 1.02] }) },
            ],
          },
        ]}
      >
        <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
          <Path d={CORE} fill={coreColor} />
        </Svg>
      </Animated.View>
      {lit ? (
        <>
          <Ember size={size} color={outerColor} delay={0} x={-0.14} />
          <Ember size={size} color={coreColor} delay={550} x={0.14} />
          {big ? <Ember size={size} color={tier.colors[0]} delay={950} x={0.02} /> : null}
        </>
      ) : null}
    </View>
  );
}

export function MiniFireStreakBadge({ onPress }: { onPress?: () => void }) {
  const { streakView } = useGame();
  const atRisk = !streakView.activeToday && streakView.streak > 0;
  return (
    <PressableScale onPress={onPress} scaleTo={0.95} hapticKind="select" accessibilityLabel="Estado de tu racha diaria">
      <View
        style={[
          styles.miniBadge,
          streakView.activeToday ? styles.miniLit : atRisk ? styles.miniRisk : styles.miniOff,
        ]}
      >
        <AnimatedMiniFlame lit={streakView.activeToday} size={30} tier={streakView.tier} />
        <View>
          <Text style={[styles.miniDays, { color: streakView.activeToday ? '#C84B00' : atRisk ? '#B45309' : THEME.ink2 }]}>
            {streakView.streak} {streakView.streak === 1 ? 'día' : 'días'}
          </Text>
          <Text style={styles.miniSub}>
            {streakView.activeToday ? 'Encendida hoy' : atRisk ? 'Sálvala hoy' : 'Enciéndela'}
          </Text>
        </View>
        {streakView.shields > 0 ? (
          <View style={styles.miniShield}>
            <FlatIcon name="shield" size={14} color={THEME.blue} />
            <Text style={styles.miniShieldText}>{streakView.shields}</Text>
          </View>
        ) : null}
      </View>
    </PressableScale>
  );
}

export function FireStreakCard({ compact = false, onPressAction }: { compact?: boolean; onPressAction?: () => void }) {
  const { progress, todayKey, streakView, setReminders, pet } = useGame();
  const [shareOpen, setShareOpen] = useState(false);
  const [reminderMsg, setReminderMsg] = useState<string | null>(null);
  const tier = streakView.tier;
  const milestone = nextMilestone(streakView.streak);
  const prevMilestoneDays = [...STREAK_MILESTONES].reverse().find((m) => m.days <= streakView.streak)?.days ?? 0;
  const reminders = progress.reminders ?? { enabled: false, hour: 19 };
  const petName = displayPetName(pet.name);

  const week = useMemo(() => {
    const monday = weekStartKey(todayKey);
    return DAY_LABELS.map((label, i) => {
      const key = addDaysKey(monday, i);
      const active = (progress.activityLog[key]?.length ?? 0) > 0;
      const shielded = (progress.protectedDays ?? []).includes(key);
      return { key, label, active, shielded, isToday: key === todayKey, future: key > todayKey };
    });
  }, [progress.activityLog, progress.protectedDays, todayKey]);

  const toggleReminders = async (enabled: boolean, hour = reminders.hour) => {
    setReminders({ enabled, hour });
    const res = await scheduleReminders({
      enabled,
      hour,
      petName,
      streak: streakView.streak,
      practicedToday: streakView.activeToday,
    });
    setReminderMsg(
      res.ok ? (enabled ? `Listo: ${petName} te avisará a las ${hour}:00.` : 'Recordatorios desactivados.') : res.reason ?? null,
    );
  };

  return (
    <View style={[styles.card, { backgroundColor: streakView.activeToday ? PASTEL.peach : PASTEL.cream }]}>
      <PaperTextureOverlay variant="dots" tone="light" opacity={0.06} />
      <View style={styles.head}>
        <AnimatedMiniFlame lit={streakView.activeToday} size={74} tier={tier} />
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            <AnimatedNumber value={streakView.streak} style={styles.bigNumber} />
            <Text style={styles.bigLabel}>{streakView.streak === 1 ? 'día' : 'días'}</Text>
          </View>
          <Text style={TYPE.footnote}>
            {streakView.lost
              ? 'Tu racha se apagó. Empieza una nueva hoy.'
              : streakView.activeToday
                ? `${tier.labelEs} · récord ${Math.max(progress.bestStreak, streakView.streak)} días`
                : streakView.shieldsNeeded > 0
                  ? `Faltaste ${streakView.shieldsNeeded} día(s): tus escudos te protegen hoy.`
                  : 'Completa 1 actividad hoy para encenderla.'}
          </Text>
        </View>
      </View>

      <View style={styles.weekRow}>
        {week.map((d) => (
          <View key={d.key} style={styles.dayCol}>
            <Text style={[styles.dayLabel, d.isToday && { color: THEME.orange }]}>{d.label}</Text>
            <View
              style={[
                styles.dayDot,
                d.active && styles.dayDotLit,
                d.shielded && styles.dayDotShield,
                d.isToday && !d.active && styles.dayDotToday,
                d.future && { opacity: 0.45 },
              ]}
            >
              {d.active ? (
                <FlatIcon name="flame" size={18} color="#FFFFFF" />
              ) : d.shielded ? (
                <FlatIcon name="shield" size={16} color={THEME.blue} />
              ) : null}
            </View>
          </View>
        ))}
      </View>

      <View style={styles.row}>
        <View style={styles.shieldBox}>
          <Text style={styles.milestoneTitle}>Escudos</Text>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            {[0, 1].map((i) => (
              <View
                key={i}
                style={[
                  styles.shieldPill,
                  { backgroundColor: i < streakView.shields ? PASTEL.sky : THEME.fill },
                ]}
              >
                <FlatIcon name="shield" size={18} color={i < streakView.shields ? THEME.blue : THEME.ink4} />
              </View>
            ))}
          </View>
          <Text style={styles.smallNote}>+1 cada semana</Text>
        </View>
        <View style={styles.milestoneBox}>
          <Text style={styles.milestoneTitle}>
            {milestone ? `${milestone.days} días · ${milestone.titleEs}` : 'Todos los hitos listos'}
          </Text>
          {milestone ? (
            <>
              <AnimatedBar
                value={(streakView.streak - prevMilestoneDays) / (milestone.days - prevMilestoneDays)}
                colors={[tier.colors[0], tier.colors[1]]}
                height={8}
              />
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <FlatIcon name="coin" size={14} color={THEME.goldBright} />
                <Text style={styles.smallNote}>+{milestone.coins} monedas</Text>
              </View>
            </>
          ) : null}
        </View>
      </View>

      {!compact ? (
        <View style={styles.reminderBox}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <View style={styles.bellBadge}>
              <FlatIcon name="bell" size={18} color={THEME.violet} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.milestoneTitle}>Recordatorio de {petName}</Text>
              <Text style={styles.smallNote}>
                {REMINDERS_SUPPORTED ? 'Un aviso cálido a la hora que elijas.' : 'Disponible en iOS y Android.'}
              </Text>
            </View>
            <PressableScale
              disabled={!REMINDERS_SUPPORTED}
              onPress={() => toggleReminders(!reminders.enabled)}
              style={[styles.toggle, reminders.enabled && styles.toggleOn, !REMINDERS_SUPPORTED && { opacity: 0.4 }]}
            >
              <View style={[styles.knob, reminders.enabled && { transform: [{ translateX: 20 }] }]} />
            </PressableScale>
          </View>
          {reminders.enabled ? (
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              {[8, 13, 17, 19, 21].map((h) => (
                <PressableScale
                  key={h}
                  hapticKind="select"
                  onPress={() => toggleReminders(true, h)}
                  style={[styles.hourChip, reminders.hour === h && styles.hourChipOn]}
                >
                  <Text style={[styles.hourText, reminders.hour === h && { color: '#FFFFFF' }]}>{h}:00</Text>
                </PressableScale>
              ))}
            </View>
          ) : null}
          {reminderMsg ? <Text style={[styles.smallNote, { color: THEME.green }]}>{reminderMsg}</Text> : null}
        </View>
      ) : null}

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {streakView.streak > 0 ? (
          <PressableScale onPress={() => setShareOpen(true)} style={[styles.action, { backgroundColor: '#FFFFFF' }]}>
            <View style={styles.actionInner}>
              <FlatIcon name="share" size={16} color={THEME.ink} />
              <Text style={[styles.actionText, { color: THEME.ink }]}>Compartir</Text>
            </View>
          </PressableScale>
        ) : null}
        {onPressAction && !streakView.activeToday ? (
          <PressableScale onPress={onPressAction} style={[styles.action, { backgroundColor: '#FF7A3D' }]}>
            <View style={styles.actionInner}>
              <FlatIcon name="flame" size={16} color="#FFFFFF" />
              <Text style={styles.actionText}>Encender hoy</Text>
            </View>
          </PressableScale>
        ) : null}
      </View>
      <ShareSheet data={shareOpen ? { kind: 'streak', days: streakView.streak } : null} onClose={() => setShareOpen(false)} />
    </View>
  );
}

function BurstParticle({ angle, color, run }: { angle: number; color: string; run: Animated.Value }) {
  const dist = 120 + (Math.round(angle * 10) % 3) * 26;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        width: 11,
        height: 11,
        borderRadius: 6,
        backgroundColor: color,
        opacity: run.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 1, 0] }),
        transform: [
          { translateX: run.interpolate({ inputRange: [0, 1], outputRange: [0, Math.cos(angle) * dist] }) },
          { translateY: run.interpolate({ inputRange: [0, 1], outputRange: [0, Math.sin(angle) * dist - 26] }) },
          { scale: run.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1.1] }) },
        ],
      }}
    />
  );
}

export function StreakCelebration() {
  const { streakCelebration, dismissStreakCelebration, pet } = useGame();
  const [shareOpen, setShareOpen] = useState(false);
  const flame = useRef(new Animated.Value(0)).current;
  const burst = useRef(new Animated.Value(0)).current;
  const text = useRef(new Animated.Value(0)).current;
  const [lit, setLit] = useState(0);
  const to = streakCelebration?.streakTo ?? 0;
  const from = streakCelebration?.streakFrom ?? 0;
  const tier = flameTier(to);
  const petName = displayPetName(pet.name);

  useEffect(() => {
    if (!streakCelebration) return;
    haptic('success');
    flame.setValue(0);
    burst.setValue(0);
    text.setValue(0);
    setLit(0);
    Animated.sequence([
      Animated.spring(flame, { toValue: 1, useNativeDriver: NATIVE, speed: 6, bounciness: 14 }),
      Animated.parallel([
        Animated.timing(burst, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: NATIVE }),
        Animated.timing(text, { toValue: 1, duration: 480, useNativeDriver: NATIVE }),
      ]),
    ]).start();
    const timers = Array.from({ length: 7 }).map((_, i) => setTimeout(() => setLit(i + 1), 650 + i * 100));
    return () => timers.forEach(clearTimeout);
  }, [streakCelebration, flame, burst, text]);

  if (!streakCelebration) return null;
  const today = localDateKey();
  const monday = weekStartKey(today);
  const todayIdx = DAY_LABELS.findIndex((_, i) => addDaysKey(monday, i) === today);
  const backdrop = tier.id === 'azure' ? '#1E3A8A' : tier.id === 'cosmic' ? '#312594' : '#261C38';

  return (
    <Modal transparent visible animationType="fade" onRequestClose={dismissStreakCelebration}>
      <Pressable style={[styles.celebrateBackdrop, { backgroundColor: backdrop }]} onPress={dismissStreakCelebration}>
        <PaperTextureOverlay variant="dots" tone="dark" opacity={0.1} />
        <View style={styles.celebrateCenter}>
          {Array.from({ length: 12 }).map((_, i) => (
            <BurstParticle key={i} angle={(i / 12) * Math.PI * 2} color={i % 2 ? tier.colors[0] : '#FFCA3A'} run={burst} />
          ))}
          <Animated.View
            style={{
              transform: [
                { scale: flame.interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) },
                { rotate: flame.interpolate({ inputRange: [0, 0.6, 1], outputRange: ['-16deg', '6deg', '0deg'] }) },
              ],
            }}
          >
            <AnimatedMiniFlame lit size={172} tier={tier} />
          </Animated.View>
        </View>
        <Animated.View
          style={{
            alignItems: 'center',
            gap: 8,
            opacity: text,
            transform: [{ translateY: text.interpolate({ inputRange: [0, 1], outputRange: [20, 0] }) }],
          }}
        >
          <AnimatedNumber value={to} duration={850} style={styles.celebrateNumber} />
          <Text style={styles.celebrateTitle}>{to === 1 ? '¡Racha encendida!' : `¡${to} días seguidos!`}</Text>
          <Text style={styles.celebrateSub}>
            {from > 0 && to > from ? `${petName} celebra contigo: de ${from} a ${to} días.` : `${petName} encendió tu chispa hoy.`}
          </Text>
          <View style={styles.celebrateWeek}>
            {DAY_LABELS.map((d, i) => {
              const on = i < lit && i <= todayIdx;
              return (
                <View key={i} style={[styles.celebrateDay, on && { backgroundColor: '#FFCA3A' }]}>
                  <Text style={[styles.celebrateDayText, on && { color: '#181920' }]}>{d}</Text>
                </View>
              );
            })}
          </View>
          {streakCelebration.shieldsUsed ? (
            <View style={styles.celebratePill}>
              <FlatIcon name="shield" size={16} color={THEME.blue} />
              <Text style={styles.celebratePillText}>
                Tu escudo protegió tu racha ({streakCelebration.shieldsUsed} día{streakCelebration.shieldsUsed > 1 ? 's' : ''})
              </Text>
            </View>
          ) : null}
          {streakCelebration.milestone ? (
            <View style={[styles.celebratePill, { backgroundColor: '#FFCA3A' }]}>
              <FlatIcon name="trophy" size={16} color="#181920" />
              <Text style={styles.celebratePillText}>
                Hito “{streakCelebration.milestone.titleEs}” · +{streakCelebration.milestone.coins} monedas
              </Text>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 8, alignSelf: 'stretch' }}>
            <PressableScale onPress={() => setShareOpen(true)} style={[styles.action, { backgroundColor: '#FFFFFF' }]}>
              <View style={styles.actionInner}>
                <FlatIcon name="share" size={16} color={THEME.ink} />
                <Text style={[styles.actionText, { color: THEME.ink }]}>Compartir</Text>
              </View>
            </PressableScale>
            <PressableScale onPress={dismissStreakCelebration} style={[styles.action, { backgroundColor: '#FF7A3D' }]}>
              <View style={styles.actionInner}>
                <Text style={styles.actionText}>¡Seguir!</Text>
              </View>
            </PressableScale>
          </View>
        </Animated.View>
      </Pressable>
      <ShareSheet data={shareOpen ? { kind: 'streak', days: to } : null} onClose={() => setShareOpen(false)} />
    </Modal>
  );
}

const styles = StyleSheet.create({
  miniBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingLeft: 8,
    paddingRight: 12,
    borderRadius: RADIUS.pill,
  },
  miniLit: { backgroundColor: PASTEL.peach },
  miniRisk: { backgroundColor: PASTEL.butter },
  miniOff: { backgroundColor: THEME.fill },
  miniDays: { fontFamily: FONTS.extraBold, fontSize: 15, fontWeight: '800' },
  miniSub: { fontFamily: FONTS.bold, fontSize: 10.5, fontWeight: '700', color: THEME.ink2 },
  miniShield: { flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: 4 },
  miniShieldText: { fontFamily: FONTS.extraBold, fontSize: 11, fontWeight: '800', color: THEME.blue },
  card: {
    borderRadius: 28,
    padding: 18,
    gap: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: THEME.hairline,
    ...SHADOW.card,
  },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  bigNumber: { fontFamily: FONTS.displayBold, fontSize: 44, fontWeight: '700', color: THEME.ink, lineHeight: 48 },
  bigLabel: { fontFamily: FONTS.displaySemi, fontSize: 18, fontWeight: '600', color: THEME.ink2, marginBottom: 6 },
  weekRow: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCol: { alignItems: 'center', gap: 6 },
  dayLabel: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: THEME.ink3 },
  dayDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: THEME.border,
  },
  dayDotLit: { backgroundColor: '#FF7A3D', borderColor: '#FF7A3D' },
  dayDotShield: { backgroundColor: PASTEL.sky, borderColor: THEME.blue },
  dayDotToday: { borderColor: '#FF7A3D', borderStyle: 'dashed' },
  row: { flexDirection: 'row', gap: 10 },
  shieldBox: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 12, gap: 6 },
  shieldPill: { width: 32, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  milestoneBox: { flex: 1.4, backgroundColor: '#FFFFFF', borderRadius: 20, padding: 12, gap: 6 },
  milestoneTitle: { fontFamily: FONTS.extraBold, fontSize: 13.5, fontWeight: '800', color: THEME.ink },
  smallNote: { fontFamily: FONTS.semi, fontSize: 11.5, color: THEME.ink2 },
  reminderBox: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 12, gap: 8 },
  bellBadge: {
    width: 36,
    height: 36,
    borderRadius: 13,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggle: { width: 50, height: 30, borderRadius: 15, backgroundColor: THEME.fill2, padding: 3 },
  toggleOn: { backgroundColor: THEME.green },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: '#FFFFFF' },
  hourChip: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: RADIUS.pill, backgroundColor: THEME.fill },
  hourChipOn: { backgroundColor: '#6D4AFF' },
  hourText: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: THEME.ink2 },
  action: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: RADIUS.pill,
  },
  actionInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  actionText: { fontFamily: FONTS.extraBold, fontSize: 15, fontWeight: '800', color: '#FFFFFF' },
  celebrateBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 10 },
  celebrateCenter: { width: 220, height: 220, alignItems: 'center', justifyContent: 'center' },
  celebrateNumber: { fontFamily: FONTS.displayBold, fontSize: 70, fontWeight: '700', color: '#FFFFFF', lineHeight: 74 },
  celebrateTitle: { fontFamily: FONTS.displayBold, fontSize: 26, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  celebrateSub: { fontFamily: FONTS.semi, fontSize: 15, color: 'rgba(255,255,255,0.88)', textAlign: 'center' },
  celebrateWeek: { flexDirection: 'row', gap: 7, marginTop: 6 },
  celebrateDay: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  celebrateDayText: { fontFamily: FONTS.extraBold, fontSize: 12, fontWeight: '800', color: 'rgba(255,255,255,0.75)' },
  celebratePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  celebratePillText: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: THEME.ink },
});
