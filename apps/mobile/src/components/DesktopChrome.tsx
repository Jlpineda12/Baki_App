import React, { useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { open186 } from '../services/brand186';
import { accent } from '@lingopulse/shared';
import { getUiLanguage, Text } from '../i18n';
import { useGame, type TabId } from '../context/GameContext';
import { displayPetName, levelFromXp } from '../game/pet';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';
import { BakiBuddy, BakiMiniShape } from './BakiBuddy';
import { BrandWordmark } from './BrandMark';
import { AnimatedMiniFlame } from './FireStreakCard';
import { FlatIcon, type FlatIconName } from './FlatIcons';
import { AnimatedBar, AnimatedNumber, haptic, PressableScale } from './motion';
import {
  measureNodeInWindow,
  notifyTutorialTargetsChanged,
  registerTutorialTarget,
  type TutorialTargetId,
} from './tutorialTargets';

const DESKTOP_TABS: Array<{
  id: TabId;
  icon: FlatIconName;
  label: string;
  activeColor: string;
  activeBg: string;
}> = [
  { id: 'home', icon: 'home', label: 'Hoy', activeColor: accent.blue.solid, activeBg: accent.blue.soft },
  { id: 'practice', icon: 'compass', label: 'Islas', activeColor: accent.green.solid, activeBg: accent.green.soft },
  { id: 'daily', icon: 'chest', label: 'Cofre Diario', activeColor: accent.gold.solid, activeBg: accent.gold.soft },
  { id: 'compete', icon: 'trophy', label: 'Compite', activeColor: '#EE428A', activeBg: '#FFEBF3' },
  { id: 'pet', icon: 'cake', label: 'Tu Baki', activeColor: accent.violet.solid, activeBg: accent.violet.soft },
];

/**
 * Barra lateral persistente para escritorio (width >= 960px) al estilo Duolingo Web / Headspace.
 * Registra cada botón en `tutorialTargets` para que la guía interactiva señale con precisión en PC.
 */
export function DesktopSidebar() {
  const { width } = useWindowDimensions();
  const compactStats = width < 1220;
  const isUltraWide = width >= 1440;
  const { tab, setTab, screen, pet, progress, streakView, currentAccount, openScreen, replayTutorial, logout } = useGame();
  const petName = displayPetName(pet.name);
  const tabRefs = useRef<Partial<Record<TabId, View | null>>>({});

  useEffect(() => {
    const cleanups = DESKTOP_TABS.map((t) =>
      registerTutorialTarget(`tab:${t.id}` as TutorialTargetId, () => measureNodeInWindow(tabRefs.current[t.id])),
    );
    notifyTutorialTargetsChanged();
    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  return (
    <View style={[styles.sidebar, isUltraWide && styles.sidebarWide]} onLayout={() => notifyTutorialTargetsChanged()}>
      <View style={styles.brandRow}>
        <BrandWordmark size={34} />
        <View style={styles.levelBadge}>
          <FlatIcon name="crown" size={12} color="#6D4AFF" />
          <Text style={styles.levelBadgeText}>{progress.level}</Text>
        </View>
      </View>

      {/* En laptops medianas (960–1219px) el panel derecho se oculta: mostramos racha y monedas aquí */}
      {compactStats ? (
        <View style={styles.compactStatsRow}>
          <View style={[styles.compactStatPill, streakView.activeToday && styles.statFireOn]}>
            <AnimatedMiniFlame lit={streakView.activeToday} size={20} tier={streakView.tier} />
            <AnimatedNumber
              value={streakView.streak}
              style={[styles.compactStatVal, streakView.activeToday && { color: '#C84B00' }]}
            />
          </View>
          <View style={styles.compactStatPill}>
            <FlatIcon name="coin" size={17} color={THEME.goldBright} />
            <AnimatedNumber value={progress.coins} style={styles.compactStatVal} />
          </View>
        </View>
      ) : null}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 6 }} showsVerticalScrollIndicator={false}>
        {DESKTOP_TABS.map((t) => {
          const active = screen.name === 'tabs' && tab === t.id;
          return (
            <View
              key={t.id}
              ref={(node) => {
                tabRefs.current[t.id] = node;
              }}
              collapsable={false}
            >
              <PressableScale
                accessibilityRole="tab"
                accessibilityLabel={t.label}
                hapticKind="select"
                scaleTo={0.97}
                onPress={() => setTab(t.id)}
                style={[
                  styles.navItem,
                  active && {
                    backgroundColor: t.activeBg,
                    borderColor: `${t.activeColor}35`,
                  },
                ]}
              >
                <View style={styles.navIconWrap}>
                  {t.id === 'pet' ? (
                    <BakiMiniShape
                      shapeId={pet.bakiShape ?? 'chocoramo'}
                      color={pet.bodyColor}
                      accessory={pet.accessory}
                      eyeStyle={pet.eyeStyle}
                      eyeColor={pet.eyeColor}
                      size={28}
                    />
                  ) : (
                    <FlatIcon name={t.icon} size={21} color={active ? t.activeColor : THEME.ink2} />
                  )}
                </View>
                <Text
                  style={[
                    styles.navLabel,
                    active && { color: t.activeColor, fontFamily: FONTS.extraBold, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                >
                  {t.id === 'pet' ? petName : t.label}
                </Text>
              </PressableScale>
            </View>
          );
        })}

        <View style={styles.divider} />

        <PressableScale onPress={() => openScreen({ name: 'settings' })} style={styles.utilItem} hapticKind="select">
          <FlatIcon name="settings" size={18} color={THEME.ink2} />
          <Text style={styles.utilLabel}>Ajustes</Text>
        </PressableScale>

        <PressableScale
          onPress={() => {
            replayTutorial();
            setTab('home');
          }}
          style={styles.utilItem}
          hapticKind="select"
        >
          <FlatIcon name="bulb" size={18} color={THEME.ink2} />
          <Text style={styles.utilLabel}>Ver guía rápida</Text>
        </PressableScale>

        <PressableScale onPress={() => openScreen({ name: 'privacy' })} style={styles.utilItem} hapticKind="select">
          <FlatIcon name="shield" size={18} color={THEME.ink2} />
          <Text style={styles.utilLabel}>Privacidad</Text>
        </PressableScale>

        {currentAccount ? (
          <PressableScale onPress={logout} style={styles.utilItem} hapticKind="select">
            <FlatIcon name="user" size={18} color={THEME.ink2} />
            <Text style={styles.utilLabel}>Cambiar de perfil</Text>
          </PressableScale>
        ) : null}
      </ScrollView>

      {currentAccount ? (
        <View style={styles.accountFoot}>
          <View style={styles.syncDot} />
          <View style={{ flex: 1 }}>
            <Text style={styles.accountFootName} numberOfLines={1}>
              {currentAccount.playerName}
            </Text>
            <Text style={styles.accountFootHandle} numberOfLines={1}>
              {currentAccount.handle} · Sincronizado
            </Text>
          </View>
        </View>
      ) : null}

      <PressableScale
        onPress={open186}
        style={styles.footer186}
        accessibilityRole="link"
        accessibilityLabel="Hecho por 186. Abrir la página de 186"
      >
        <Text style={styles.footer186Text}>Hecho por</Text>
        <View style={styles.badge186}>
          <Text style={styles.badge186Num}>186</Text>
          <View style={styles.badge186Bar} />
        </View>
      </PressableScale>
    </View>
  );
}

/**
 * Panel lateral derecho para pantallas anchas (width >= 1220px):
 * muestra tu compañero Baki vivo (tocarlo lo acaricia), racha animada, monedas y acceso directo.
 */
export function DesktopRightRail() {
  const { width } = useWindowDimensions();
  const isUltraWide = width >= 1440;
  const {
    progress,
    currentAccount,
    pet,
    petStage,
    streakView,
    todayActivities,
    dailyGoal,
    dailyQuests,
    claimDailyQuest,
    mistakes,
    tab,
    setTab,
    openScreen,
    petThePet,
  } = useGame();
  const activeToday = streakView.activeToday;
  const petName = displayPetName(pet.name);
  const playerLvl = levelFromXp(progress.xp);
  const goalDone = Math.min(dailyGoal, todayActivities.length);
  const goalPct = dailyGoal > 0 ? Math.min(1, goalDone / dailyGoal) : 1;

  return (
    <View style={[styles.rightRail, isUltraWide && styles.rightRailWide]}>
      <ScrollView contentContainerStyle={{ gap: 14 }} showsVerticalScrollIndicator={false}>
        {/* Racha y monedas en vivo */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, activeToday ? styles.statFireOn : styles.statFireOff]}>
            <AnimatedMiniFlame lit={activeToday} size={26} tier={streakView.tier} />
            <View>
              <AnimatedNumber
                value={streakView.streak}
                style={[styles.statValue, activeToday && { color: '#C84B00' }]}
              />
              <Text style={styles.statSub}>Racha</Text>
            </View>
          </View>

          <View style={styles.statCard}>
            <FlatIcon name="coin" size={22} color={THEME.goldBright} />
            <View>
              <AnimatedNumber value={progress.coins} style={styles.statValue} />
              <Text style={styles.statSub}>Monedas</Text>
            </View>
          </View>
        </View>

        {/* Meta diaria clara para no perder el rumbo */}
        <View style={styles.goalCard}>
          <View style={styles.goalTop}>
            <Text style={styles.goalTitle}>Meta de hoy</Text>
            <Text style={[styles.goalCount, goalDone >= dailyGoal && { color: THEME.green }]}>
              {goalDone}/{dailyGoal}
            </Text>
          </View>
          <AnimatedBar
            value={goalPct}
            colors={goalDone >= dailyGoal ? [THEME.green, THEME.green] : ['#6D4AFF', '#6D4AFF']}
            height={8}
            track="#ECEAF3"
          />
          <Text style={styles.goalHint}>
            {goalDone >= dailyGoal
              ? '¡Meta cumplida! Sigue practicando para ganar más XP.'
              : `Te ${dailyGoal - goalDone === 1 ? 'falta 1 actividad' : `faltan ${dailyGoal - goalDone} actividades`} hoy.`}
          </Text>
        </View>

        {/* Tarjeta viva de tu compañero Baki */}
        <View style={styles.companionCard}>
          <View style={styles.companionTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.playerName} numberOfLines={1}>
                {currentAccount?.playerName ?? 'Estudiante'}
              </Text>
              <Text style={styles.playerMeta}>
                {petName} · Nivel {progress.level} · Nv. {playerLvl}
              </Text>
            </View>
            <View style={styles.stageTag}>
              <Text style={styles.stageTagText}>{petStage.current.label}</Text>
            </View>
          </View>

          <PressableScale
            onPress={() => {
              haptic('light');
              petThePet();
            }}
            style={styles.buddyStage}
            accessibilityLabel={`Acariciar a ${petName}`}
          >
            <BakiBuddy
              config={pet}
              stage={petStage.stage}
              mood={activeToday ? 'happy' : 'sad'}
              state="idle"
              size={104}
              showVoiceDots={false}
            />
          </PressableScale>

          <Text style={styles.buddyCaption}>
            {activeToday
              ? `¡${petName} está feliz con tu práctica de hoy!`
              : `Completa 1 actividad hoy para encender la racha con ${petName}.`}
          </Text>

          {tab !== 'practice' ? (
            <PressableScale
              onPress={() => setTab('practice')}
              style={styles.railCta}
              hapticKind="select"
            >
              <FlatIcon name="compass" size={16} color="#FFFFFF" />
              <Text style={styles.railCtaText}>Ir a mis islas</Text>
            </PressableScale>
          ) : null}
        </View>

        {/* Acceso rápido a Bóveda de Errores si hay fallos pendientes */}
        {mistakes.length > 0 ? (
          <PressableScale
            onPress={() => openScreen({ name: 'mistakes' })}
            style={styles.mistakeRailCard}
            hapticKind="select"
          >
            <View style={[styles.miniIcon, { backgroundColor: '#FFFFFF' }]}>
              <FlatIcon name="shield" size={18} color="#FF7A3D" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.miniTitle}>Repasa tus errores</Text>
              <Text style={[styles.miniSub, { color: '#C84B00' }]}>
                {mistakes.length} {mistakes.length === 1 ? 'pendiente' : 'pendientes'} · +XP
              </Text>
            </View>
            <FlatIcon name="chevron-right" size={15} color="#D95D22" />
          </PressableScale>
        ) : null}

        {/* Misiones diarias competitivas (3 cofres reclamables) */}
        <View style={styles.goalCard}>
          <View style={styles.goalTop}>
            <Text style={styles.goalTitle}>Misiones del día</Text>
            <Text style={styles.goalCount}>
              {dailyQuests.filter((q) => q.done).length}/{dailyQuests.length}
            </Text>
          </View>
          <View style={{ gap: 10 }}>
            {dailyQuests.map((q) => (
              <View key={q.id} style={{ gap: 5 }}>
                <View style={styles.questRowTop}>
                  <Text style={styles.questTitle} numberOfLines={1}>
                    {getUiLanguage() === 'en' ? q.titleEn : q.titleEs}
                  </Text>
                  {q.done && !q.claimed ? (
                    <PressableScale
                      onPress={() => {
                        haptic('success');
                        claimDailyQuest(q.id);
                      }}
                      scaleTo={0.94}
                      style={styles.claimPill}
                    >
                      <Text style={styles.claimPillText}>+{q.rewardCoins}</Text>
                    </PressableScale>
                  ) : (
                    <Text style={[styles.questNum, q.claimed && { color: THEME.green }]}>
                      {q.claimed ? 'Listo' : `${q.current}/${q.target}`}
                    </Text>
                  )}
                </View>
                <AnimatedBar
                  value={q.target > 0 ? q.current / q.target : 0}
                  colors={q.done ? [THEME.green, THEME.green] : ['#FF7A3D', '#FF7A3D']}
                  height={6}
                  track="#ECEAF3"
                />
              </View>
            ))}
          </View>
        </View>

        {/* Acceso rápido contextual (sin duplicar la pestaña actual) */}
        {tab !== 'pet' ? (
          <PressableScale onPress={() => setTab('pet')} style={styles.miniCard} hapticKind="select">
            <View style={[styles.miniIcon, { backgroundColor: PASTEL.violet }]}>
              <FlatIcon name="sparkle" size={18} color="#6D4AFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.miniTitle}>Estudio de {petName}</Text>
              <Text style={styles.miniSub}>Colores, accesorios y evolución</Text>
            </View>
            <FlatIcon name="chevron-right" size={15} color={THEME.ink3} />
          </PressableScale>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 248,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1.5,
    borderRightColor: '#ECEAF3',
    paddingHorizontal: 16,
    paddingTop: 22,
    paddingBottom: 18,
    gap: 18,
  },
  sidebarWide: {
    width: 276,
    paddingHorizontal: 20,
    paddingTop: 26,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PASTEL.violet,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  levelBadgeText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  compactStatsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  compactStatPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FAF9F6',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  compactStatVal: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    fontWeight: '700',
    color: THEME.ink,
    fontVariant: ['tabular-nums'],
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  navIconWrap: {
    width: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    fontFamily: FONTS.bold,
    fontSize: 15,
    fontWeight: '700',
    color: THEME.ink2,
    flex: 1,
  },
  divider: {
    height: 1,
    backgroundColor: '#EFEDF5',
    marginVertical: 10,
    marginHorizontal: 8,
  },
  utilItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
  },
  utilLabel: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.ink2,
  },
  footer186: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F2F0F7',
  },
  footer186Text: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink3,
  },
  badge186: {
    backgroundColor: '#0b0b0b',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingTop: 3,
    paddingBottom: 4,
    alignItems: 'center',
  },
  badge186Num: {
    fontSize: 12,
    fontWeight: '900',
    color: '#efede6',
    letterSpacing: -0.5,
  },
  badge186Bar: {
    width: '100%',
    height: 2.5,
    backgroundColor: '#d4ff3a',
    borderRadius: 2,
    marginTop: 1.5,
  },
  rightRail: {
    width: 300,
    backgroundColor: THEME.bg,
    borderLeftWidth: 1.5,
    borderLeftColor: '#ECEAF3',
    paddingHorizontal: 18,
    paddingVertical: 22,
  },
  rightRailWide: {
    width: 340,
    paddingHorizontal: 22,
    paddingVertical: 26,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  statFireOn: {
    backgroundColor: '#FFF4EB',
    borderColor: '#FFD8BD',
  },
  statFireOff: {
    backgroundColor: '#FFFFFF',
  },
  statValue: {
    fontFamily: FONTS.displayBold,
    fontSize: 18,
    fontWeight: '700',
    color: THEME.ink,
  },
  statSub: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink3,
  },
  companionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    padding: 18,
    gap: 12,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  companionTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  playerName: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    fontWeight: '700',
    color: THEME.ink,
  },
  playerMeta: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink3,
  },
  stageTag: {
    backgroundColor: PASTEL.peach,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stageTagText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    color: '#D95D22',
  },
  buddyStage: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF8F5',
    borderRadius: 22,
    paddingVertical: 14,
  },
  buddyCaption: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 19,
    color: THEME.ink2,
    textAlign: 'center',
  },
  railCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#6D4AFF',
    borderRadius: RADIUS.pill,
    paddingVertical: 12,
  },
  railCtaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  miniCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 14,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  miniIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    fontWeight: '800',
    color: THEME.ink,
  },
  miniSub: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: THEME.ink3,
  },
  accountFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FAF9FC',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#ECEAF3',
  },
  syncDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: THEME.green,
  },
  accountFootName: {
    fontFamily: FONTS.extraBold,
    fontSize: 13,
    fontWeight: '800',
    color: THEME.ink,
  },
  accountFootHandle: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    color: THEME.ink3,
  },
  goalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 15,
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#ECEAF3',
  },
  goalTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  goalTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 14,
    fontWeight: '800',
    color: THEME.ink,
  },
  goalCount: {
    fontFamily: FONTS.displayBold,
    fontSize: 15,
    fontWeight: '700',
    color: '#6D4AFF',
  },
  goalHint: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    lineHeight: 17,
    color: THEME.ink2,
  },
  mistakeRailCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PASTEL.peach,
    borderRadius: 22,
    padding: 13,
    borderWidth: 1.5,
    borderColor: '#FFD8BD',
  },
  questRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  questTitle: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    color: THEME.ink,
  },
  questNum: {
    fontFamily: FONTS.extraBold,
    fontSize: 11.5,
    color: THEME.ink3,
  },
  claimPill: {
    backgroundColor: THEME.green,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  claimPillText: {
    fontFamily: FONTS.extraBold,
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
