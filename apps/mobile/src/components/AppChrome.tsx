import React, { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { open186 } from '../services/brand186';
import { Text } from '../i18n';
import { useGame, type TabId } from '../context/GameContext';
import { playSfx } from '../services/sfx';
import { usePwaInstall } from '../services/pwaInstall';
import { accent } from '@lingopulse/shared';
import { displayPetName, levelFromXp } from '../game/pet';
import { FONTS, PASTEL, RADIUS, SHADOW, THEME } from '../theme/colors';
import { AnimatedMiniFlame, FireStreakCard } from './FireStreakCard';
import { BakiBuddy, BakiMiniShape } from './BakiBuddy';
import { BrandWordmark } from './BrandMark';
import { FlatIcon, type FlatIconName } from './FlatIcons';
import { AnimatedNumber, haptic, PressableScale } from './motion';
import {
  measureNodeInWindow,
  notifyTutorialTargetsChanged,
  registerTutorialTarget,
  type TutorialTargetId,
} from './tutorialTargets';

function DrawerRow({
  icon,
  iconBg,
  iconColor,
  label,
  sub,
  onPress,
}: {
  icon: FlatIconName;
  iconBg: string;
  iconColor: string;
  label: string;
  sub?: string;
  onPress: () => void;
}) {
  return (
    <PressableScale onPress={onPress} hapticKind="select" style={styles.drawerRow}>
      <View style={[styles.drawerRowIcon, { backgroundColor: iconBg }]}>
        <FlatIcon name={icon} size={18} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.drawerRowLabel}>{label}</Text>
        {sub ? <Text style={styles.drawerRowSub}>{sub}</Text> : null}
      </View>
      <FlatIcon name="chevron-right" size={15} color={THEME.ink3} />
    </PressableScale>
  );
}

/**
 * Barra superior limpia (sin el logo arriba a la izquierda):
 * - Botón de menú lateral [☰] + etiqueta de nivel CEFR a la izquierda.
 * - Racha y monedas a la derecha.
 * - Al tocar [☰], se abre el menú lateral con el logotipo "baki", tu perfil, ajustes y accesos rápidos.
 */
export function TopBar() {
  const { progress, currentAccount, pet, petStage, setTab, streakView, openScreen, replayTutorial, logout } = useGame();
  const [showStreakPopover, setShowStreakPopover] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showInstallHelp, setShowInstallHelp] = useState(false);
  const pwa = usePwaInstall();
  const slideX = useRef(new Animated.Value(-300)).current;
  const activeToday = streakView.activeToday;
  const petName = displayPetName(pet.name);
  const playerLvl = levelFromXp(progress.xp);

  const openMenu = () => {
    haptic('select');
    setShowStreakPopover(false);
    setMenuOpen(true);
    slideX.setValue(-300);
    Animated.spring(slideX, {
      toValue: 0,
      friction: 9,
      tension: 82,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  };

  const closeMenu = () => {
    Animated.timing(slideX, {
      toValue: -310,
      duration: 210,
      useNativeDriver: Platform.OS !== 'web',
    }).start(() => setMenuOpen(false));
  };

  const runAndClose = (fn: () => void) => {
    setMenuOpen(false);
    fn();
  };

  return (
    <View style={styles.topWrapper}>
      <View style={styles.top}>
        <View style={styles.brand}>
          <PressableScale
            onPress={openMenu}
            accessibilityLabel="Abrir menú lateral"
            style={styles.menuBtn}
          >
            <FlatIcon name="menu" size={19} color={THEME.ink} />
          </PressableScale>
          <View style={styles.levelTag}>
            <FlatIcon name="crown" size={12} color="#6D4AFF" />
            <Text style={styles.levelTagText}>{progress.level}</Text>
          </View>
        </View>

        <View style={styles.pills}>
          {/* Racha compacta */}
          <PressableScale
            onPress={() => {
              haptic('select');
              setShowStreakPopover((v) => !v);
            }}
            accessibilityLabel="Ver estado de tu racha"
            style={[styles.pill, activeToday ? styles.firePillLit : styles.firePillOff]}
          >
            <View style={styles.pillInner}>
              <AnimatedMiniFlame lit={activeToday} size={22} tier={streakView.tier} />
              <AnimatedNumber
                value={streakView.streak}
                style={[
                  styles.pillText,
                  activeToday ? { color: '#C84B00', fontWeight: '900' } : { color: THEME.ink2, fontWeight: '700' },
                ]}
              />
            </View>
          </PressableScale>

          {/* Monedas */}
          <View style={styles.pill}>
            <FlatIcon name="coin" size={16} color={THEME.goldBright} />
            <AnimatedNumber value={progress.coins} style={styles.pillText} />
          </View>
        </View>
      </View>

      {/* Desplegable de racha */}
      {showStreakPopover ? (
        <View style={styles.popoverWrap}>
          <FireStreakCard
            onPressAction={() => {
              setShowStreakPopover(false);
              setTab('practice');
            }}
          />
        </View>
      ) : null}

      {/* Menú lateral deslizable con el logo baki, perfil y configuraciones */}
      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={closeMenu}>
        <View style={styles.drawerBackdrop}>
          <Animated.View style={[styles.drawerSheet, { transform: [{ translateX: slideX }] }]}>
            <View style={styles.drawerHeader}>
              <BrandWordmark size={34} />
              <PressableScale onPress={closeMenu} style={styles.drawerClose} accessibilityLabel="Cerrar menú">
                <FlatIcon name="close" size={17} color={THEME.ink2} />
              </PressableScale>
            </View>

            {/* Perfil del jugador con tu personaje y nivel */}
            <PressableScale
              onPress={() => runAndClose(() => setTab('pet'))}
              style={styles.drawerProfile}
            >
              <View style={styles.drawerAvatar}>
                <BakiBuddy config={pet} stage={petStage.stage} size={56} showVoiceDots={false} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={styles.drawerPlayerName} numberOfLines={1}>
                  {currentAccount?.playerName ?? 'Estudiante'}
                </Text>
                <Text style={styles.drawerPlayerMeta}>
                  {petName} · Nivel {progress.level} · Nv. {playerLvl}
                </Text>
              </View>
            </PressableScale>

            {/* Cuadrito grande con animación de flama de racha + reacción emocional de tu Baki */}
            <PressableScale
              onPress={() => runAndClose(() => setTab('home'))}
              style={[
                styles.drawerStreakCard,
                { backgroundColor: activeToday ? PASTEL.peach : '#EFEFF4' },
              ]}
            >
              <View style={styles.drawerStreakTop}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[styles.drawerStreakTitle, !activeToday && { color: THEME.ink2 }]}>
                    {activeToday
                      ? `${streakView.streak} ${streakView.streak === 1 ? 'día' : 'días'} de racha`
                      : streakView.streak > 0
                        ? `¡Salva tu racha de ${streakView.streak}d!`
                        : 'Racha apagada'}
                  </Text>
                  <Text style={styles.drawerStreakSub}>
                    {activeToday
                      ? `${petName} está feliz, ¡llama encendida hoy!`
                      : `${petName} está triste… practica 1 paso hoy`}
                  </Text>
                </View>
                <AnimatedMiniFlame lit={activeToday} size={46} tier={streakView.tier} />
              </View>

              <View style={styles.drawerStreakStage}>
                <BakiBuddy
                  config={pet}
                  stage={petStage.stage}
                  mood={activeToday ? 'celebrate' : 'sad'}
                  state={activeToday ? 'celebrate' : 'idle'}
                  size={84}
                  showVoiceDots={false}
                />
                <View style={[styles.drawerStreakChip, activeToday ? { backgroundColor: '#FF7A3D' } : { backgroundColor: '#181920' }]}>
                  <FlatIcon name={activeToday ? 'flame' : 'play'} size={13} color="#FFFFFF" />
                  <Text style={styles.drawerStreakChipText}>
                    {activeToday ? 'Encendida hoy' : 'Encender ahora'}
                  </Text>
                </View>
              </View>
            </PressableScale>

            {/* Solo utilidades (sin duplicar las pestañas de la barra inferior) */}
            <View style={styles.drawerSection}>
              <DrawerRow
                icon="settings"
                iconBg={PASTEL.violet}
                iconColor="#6D4AFF"
                label="Ajustes"
                sub="Voz, acento, sonidos y cuenta"
                onPress={() => runAndClose(() => openScreen({ name: 'settings' }))}
              />
              <DrawerRow
                icon="bulb"
                iconBg={PASTEL.sky}
                iconColor={THEME.blue}
                label="Ver guía rápida"
                onPress={() =>
                  runAndClose(() => {
                    replayTutorial();
                    setTab('home');
                  })
                }
              />
              <DrawerRow
                icon="shield"
                iconBg={PASTEL.mint}
                iconColor={THEME.green}
                label="Privacidad"
                onPress={() => runAndClose(() => openScreen({ name: 'privacy' }))}
              />
              {pwa.visible ? (
                <DrawerRow
                  icon="sparkle"
                  iconBg={PASTEL.peach}
                  iconColor={accent.coral.solid}
                  label="Instalar en tu celular"
                  sub={pwa.canNativePrompt ? 'Agregar ícono Baki sin tienda' : 'Cómo guardarla en pantalla de inicio'}
                  onPress={() => {
                    if (pwa.canNativePrompt) {
                      void pwa.install();
                    } else {
                      setShowInstallHelp((v) => !v);
                    }
                  }}
                />
              ) : null}
              {showInstallHelp ? (
                <View style={styles.installHelpBox}>
                  <Text style={styles.installHelpText}>
                    {pwa.isIos
                      ? 'En Safari: toca el botón Compartir abajo y elige “Agregar a pantalla de inicio”. Queda con el ícono de Baki y no vence nunca.'
                      : 'En Chrome: abre el menú (⋮) arriba a la derecha y toca “Instalar aplicación” o “Agregar a pantalla principal”.'}
                  </Text>
                </View>
              ) : null}
            </View>

            {currentAccount ? (
              <PressableScale onPress={() => runAndClose(logout)} style={styles.drawerLogout}>
                <FlatIcon name="user" size={16} color={THEME.ink2} />
                <Text style={styles.drawerLogoutText}>Cambiar de perfil</Text>
              </PressableScale>
            ) : null}
            <PressableScale
              onPress={() => runAndClose(open186)}
              accessibilityRole="link"
              accessibilityLabel="Hecho por 186. Abrir la página de 186"
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 8 }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: THEME.ink3 }}>Hecho por</Text>
              <View style={{ backgroundColor: '#0b0b0b', borderRadius: 8, paddingHorizontal: 8, paddingTop: 3, paddingBottom: 4, alignItems: 'center' }}>
                <Text style={{ fontSize: 12, fontWeight: '900', color: '#efede6', letterSpacing: -0.5 }}>186</Text>
                <View style={{ width: '100%', height: 2.5, backgroundColor: '#d4ff3a', borderRadius: 2, marginTop: 1.5 }} />
              </View>
            </PressableScale>
          </Animated.View>
          <Pressable style={{ flex: 1 }} onPress={closeMenu} />
        </View>
      </Modal>
    </View>
  );
}

import { MOOD_META } from '../game/pet';
import { Glyph } from './Glyph';

/**
 * Compañero Baki viajero: acompaña durante las prácticas y reacciona al ánimo en vivo.
 */
export function CompanionTraveler() {
  const { screen, tab, pet, mood, stats, petThePet, setTab, lastReward, petStage } = useGame();
  // Por defecto va recogido en una píldora para no tapar el contenido; se asoma unos segundos
  // cuando hay algo que celebrar y el jugador puede abrirlo cuando quiera.
  const [minimized, setMinimized] = useState(true);
  const [reactKey, setReactKey] = useState(0);

  useEffect(() => {
    if (lastReward || mood === 'celebrate' || mood === 'love') {
      setReactKey((k) => k + 1);
      setMinimized(false);
      const t = setTimeout(() => setMinimized(true), 3500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [lastReward, mood]);

  // En el Santuario de Mascota ('pet') o en la Ruta Principal ('home') ya se muestra en grande,
  // y en las islas la mascota ya actúa dentro del diorama de la unidad.
  if ((screen.name === 'tabs' && (tab === 'pet' || tab === 'home')) || ['unit', 'settings', 'privacy', 'roleplay'].includes(screen.name)) {
    return null;
  }

  // En el mapa de Islas ('practice') ya está posado junto a la isla activa, salvo si estamos dentro de una pantalla de actividad
  if (screen.name === 'tabs' && tab === 'practice') {
    return null;
  }

  const moodInfo = MOOD_META[mood] ?? MOOD_META.happy;

  const companionLine =
    mood === 'rage'
      ? `¡OTRO ERROR! "${pet.catchphrase ?? 'Focus!'}"`
      : mood === 'angry'
        ? '¡Ups! Lee bien antes de elegir'
        : mood === 'celebrate'
          ? `"${pet.catchphrase ?? 'Awesome!'}" ¡Genial!`
          : mood === 'love'
            ? '¡Gracias por las caricias!'
            : mood === 'eating'
              ? '¡Qué rico snack! +Energía'
              : mood === 'sleepy'
                ? 'Zzz... ¡Tócame para despertar!'
                : screen.name === 'speaking'
                  ? '¡Habla con confianza!'
                  : screen.name === 'listening'
                    ? '¡Afina el oído!'
                    : screen.name === 'reading'
                      ? '¡Toca cualquier palabra!'
                      : screen.name === 'writing'
                        ? '¡Escribe tus ideas!'
                        : screen.name === 'lesson'
                          ? '¡A vencer la Arena!'
                          : '¡Exploremos el cofre!';

  if (minimized) {
    return (
      <View style={styles.travelerMinimizedWrap} pointerEvents="box-none">
        <PressableScale
          onPress={() => setMinimized(false)}
          hapticKind="light"
          style={[styles.travelerMiniPill, SHADOW.float]}
        >
          <Glyph name={moodInfo.glyph} size={24} />
          <Text style={styles.travelerMiniPillText}>{pet.name}</Text>
        </PressableScale>
      </View>
    );
  }

  return (
    <View style={styles.travelerWrap} pointerEvents="box-none">
      <View
        style={[
          styles.travelerDock,
          SHADOW.float,
          (mood === 'angry' || mood === 'rage') && {
            borderColor: moodInfo.badgeColor,
            backgroundColor: moodInfo.badgeBg,
          },
          mood === 'celebrate' && {
            borderColor: '#FF9F0A',
            backgroundColor: '#FFFBEB',
          },
          mood === 'love' && {
            borderColor: '#FF375F',
            backgroundColor: '#FFF0F5',
          },
        ]}
      >
        <View style={styles.travelerHeaderRow}>
          <PressableScale
            onPress={() => setTab('pet')}
            hapticKind="select"
            style={[
              styles.travelerNameChip,
              { backgroundColor: moodInfo.badgeBg },
            ]}
          >
            <Glyph name={moodInfo.glyph} size={19} />
            <Text style={[styles.travelerNameText, { color: moodInfo.badgeColor }]}>
              {pet.name}
            </Text>
          </PressableScale>
          <PressableScale
            onPress={() => setMinimized(true)}
            hapticKind="light"
            style={styles.travelerCloseBtn}
          >
            <FlatIcon name="chevron-down" size={13} color={THEME.ink2} />
          </PressableScale>
        </View>

        <PressableScale
          onPress={() => {
            petThePet();
            setReactKey((k) => k + 1);
          }}
          scaleTo={0.95}
          hapticKind="light"
          style={styles.travelerStage}
        >
          <BakiBuddy
            config={pet}
            mood={mood}
            state={mood === 'celebrate' ? 'celebrate' : 'idle'}
            size={68}
            showVoiceDots={false}
            onTap={() => {
              petThePet();
              setReactKey((k) => k + 1);
            }}
          />
        </PressableScale>

        <Text
          style={[
            styles.travelerTipText,
            (mood === 'angry' || mood === 'rage') && { color: moodInfo.badgeColor },
          ]}
          numberOfLines={2}
        >
          {companionLine}
        </Text>
      </View>
    </View>
  );
}

const TABS: Array<{
  id: TabId;
  icon: FlatIconName;
  label: string;
  activeColor: string;
  activeBg: string;
}> = [
  {
    id: 'home',
    icon: 'home',
    label: 'Hoy',
    activeColor: accent.blue.solid,
    activeBg: accent.blue.soft,
  },
  {
    id: 'practice',
    icon: 'compass',
    label: 'Islas',
    activeColor: accent.green.solid,
    activeBg: accent.green.soft,
  },
  {
    id: 'daily',
    icon: 'chest',
    label: 'Cofre',
    activeColor: accent.gold.solid,
    activeBg: accent.gold.soft,
  },
  {
    id: 'compete',
    icon: 'trophy',
    label: 'Compite',
    activeColor: '#EE428A',
    activeBg: '#FFEBF3',
  },
  {
    id: 'pet',
    icon: 'cake',
    label: 'Baki',
    activeColor: accent.violet.solid,
    activeBg: accent.violet.soft,
  },
];

export function TabBar() {
  const { tab, setTab, screen, pet } = useGame();
  const [width, setWidth] = useState(0);
  const tabRefs = useRef<Partial<Record<TabId, View | null>>>({});
  const activeIndex = screen.name === 'tabs' ? TABS.findIndex((t) => t.id === tab) : -1;
  const activeTabMeta = TABS[activeIndex] ?? TABS[0]!;
  const x = useRef(new Animated.Value(0)).current;
  const itemW = width / TABS.length;
  const isCompactBar = width > 0 && width < 370;

  useEffect(() => {
    const cleanups = TABS.map((t) =>
      registerTutorialTarget(`tab:${t.id}` as TutorialTargetId, () => measureNodeInWindow(tabRefs.current[t.id])),
    );
    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, []);

  useEffect(() => {
    if (activeIndex < 0 || !itemW) return;
    Animated.spring(x, {
      toValue: activeIndex * itemW,
      useNativeDriver: Platform.OS !== 'web',
      speed: 18,
      bounciness: 8,
    }).start();
  }, [activeIndex, itemW, x]);

  const content = (
    <View
      style={styles.tabRow}
      onLayout={(e) => {
        setWidth(e.nativeEvent.layout.width);
        notifyTutorialTargetsChanged();
      }}
    >
      {itemW > 0 && activeIndex >= 0 ? (
        <Animated.View
          style={[
            styles.indicator,
            {
              width: itemW - 12,
              backgroundColor: activeTabMeta.activeBg,
              transform: [{ translateX: x }],
            },
          ]}
        />
      ) : null}
      {TABS.map((t) => {
        const active = screen.name === 'tabs' && tab === t.id;
        return (
          <View
            key={t.id}
            ref={(node) => {
              tabRefs.current[t.id] = node;
            }}
            collapsable={false}
            style={styles.tab}
          >
            <PressableScale
              accessibilityRole="tab"
              accessibilityLabel={t.label}
              hapticKind="select"
              scaleTo={0.9}
              onPress={() => setTab(t.id)}
              style={styles.tabPressable}
            >
              <View style={styles.tabInner}>
                {t.id === 'pet' ? (
                  <BakiMiniShape
                    shapeId={pet.bakiShape ?? 'chocoramo'}
                    color={active ? pet.bodyColor : THEME.ink3}
                    accessory={pet.accessory}
                    eyeStyle={pet.eyeStyle}
                    eyeColor={pet.eyeColor}
                    size={28}
                  />
                ) : (
                  <FlatIcon
                    name={t.icon}
                    size={23}
                    color={active ? t.activeColor : THEME.ink3}
                  />
                )}
                <Text
                  style={[
                    styles.tabLabel,
                    isCompactBar && { fontSize: 10 },
                    active && { color: t.activeColor, fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                >
                  {t.id === 'pet' ? displayPetName(pet.name) : t.label}
                </Text>
              </View>
            </PressableScale>
          </View>
        );
      })}
    </View>
  );

  return (
    <View style={styles.tabWrap}>
      <View style={styles.tabShell}>{content}</View>
    </View>
  );
}

export function RewardToast() {
  const { lastReward, dismissReward, pet } = useGame();
  const y = useRef(new Animated.Value(140)).current;
  const native = Platform.OS !== 'web';

  useEffect(() => {
    if (!lastReward) return;
    playSfx('fanfare');
    y.setValue(140);
    Animated.spring(y, {
      toValue: 0,
      useNativeDriver: native,
      speed: 12,
      bounciness: 10,
    }).start();
    const t = setTimeout(() => {
      Animated.timing(y, {
        toValue: 160,
        duration: 260,
        useNativeDriver: native,
      }).start(() => dismissReward());
    }, 3600);
    return () => clearTimeout(t);
  }, [lastReward, dismissReward, y, native]);

  if (!lastReward) return null;
  return (
    <Animated.View style={[styles.toastWrap, { transform: [{ translateY: y }] }]}>
      <PressableScale onPress={dismissReward} style={[styles.toast, SHADOW.float]}>
        <View style={styles.toastRow}>
          <View style={[styles.toastIcon, { backgroundColor: THEME.goldBright }]}>
            <FlatIcon
              name={lastReward.leveledUp ? 'trophy' : 'flame'}
              size={22}
              color="#FFFFFF"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.toastTitle}>
              {lastReward.leveledUp
                ? `¡Nivel ${lastReward.newLevel} desbloqueado!`
                : lastReward.streakIncreased
                  ? '¡Fueguito de racha encendido!'
                  : '¡Isla superada con éxito!'}
            </Text>
            <Text style={styles.toastText}>
              +{lastReward.xp} XP · +{lastReward.coins} monedas
              {lastReward.streakIncreased ? ' · racha +1' : ''}
              {lastReward.goalReached ? ' · meta diaria cumplida' : ''}
            </Text>
            <Text style={styles.toastSub}>
              {pet.name} recibió energía gracias a tu práctica
            </Text>
          </View>
        </View>
      </PressableScale>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  topWrapper: {
    backgroundColor: THEME.bg,
    zIndex: 20,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 10,
    backgroundColor: THEME.bg,
  },
  popoverWrap: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  menuBtn: {
    width: 40,
    height: 40,
    borderRadius: 15,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: PASTEL.violet,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  levelTagText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  drawerBackdrop: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(24,25,32,0.42)',
  },
  drawerSheet: {
    width: 296,
    maxWidth: '82%',
    backgroundColor: '#FAF9F6',
    paddingTop: Platform.OS === 'ios' ? 54 : 26,
    paddingBottom: 26,
    paddingHorizontal: 18,
    gap: 16,
    borderTopRightRadius: 30,
    borderBottomRightRadius: 30,
    ...SHADOW.float,
  },
  drawerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
  },
  drawerClose: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: THEME.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerProfile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: PASTEL.violet,
    borderRadius: 22,
    padding: 12,
  },
  drawerAvatar: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerPlayerName: {
    fontFamily: FONTS.displayBold,
    fontSize: 17,
    fontWeight: '700',
    color: THEME.ink,
  },
  drawerPlayerMeta: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    color: THEME.ink2,
  },
  drawerStreakCard: {
    borderRadius: 24,
    padding: 14,
    gap: 10,
  },
  drawerStreakTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  drawerStreakTitle: {
    fontFamily: FONTS.displaySemi,
    fontSize: 17,
    fontWeight: '600',
    color: THEME.ink,
  },
  drawerStreakSub: {
    fontFamily: FONTS.semi,
    fontSize: 12.5,
    color: THEME.ink2,
    lineHeight: 17,
  },
  drawerStreakStage: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  drawerStreakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  drawerStreakChipText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12,
    color: '#FFFFFF',
  },
  drawerSection: { gap: 4 },
  drawerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 16,
  },
  drawerRowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerRowLabel: {
    fontFamily: FONTS.extraBold,
    fontSize: 15,
    fontWeight: '800',
    color: THEME.ink,
  },
  drawerRowSub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: THEME.ink3,
  },
  drawerDivider: {
    height: 1,
    backgroundColor: THEME.hairline,
    marginVertical: 2,
  },
  drawerLogout: {
    marginTop: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: THEME.fill,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
  },
  installHelpBox: {
    backgroundColor: PASTEL.peach,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 2,
  },
  installHelpText: {
    fontFamily: FONTS.semi,
    fontSize: 12.5,
    lineHeight: 18,
    color: THEME.ink,
  },
  drawerLogoutText: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.ink2,
  },
  playerSub: {
    fontSize: 11,
    fontWeight: '500',
    color: THEME.ink2,
    marginTop: -2,
  },
  pills: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    ...SHADOW.card,
    shadowOpacity: 0.04,
  },
  firePillLit: {
    backgroundColor: accent.amber.soft,
    borderWidth: 1,
    borderColor: '#F5D08A',
  },
  firePillOff: {
    backgroundColor: THEME.fill,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  fireStateMicro: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  pillInner: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink,
    fontVariant: ['tabular-nums'],
  },
  coin: { width: 13, height: 13, borderRadius: 7 },
  travelerWrap: {
    position: 'absolute',
    right: 14,
    bottom: 88,
    zIndex: 18,
  },
  travelerDock: {
    backgroundColor: 'rgba(255, 255, 255, 0.96)',
    borderRadius: 24,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.hairline,
    width: 124,
  },
  travelerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: -4,
    zIndex: 5,
  },
  travelerNameChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#EBF4FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  travelerNameText: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.blue,
  },
  travelerCloseBtn: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F1F5FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  travelerStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: -4,
  },
  travelerTipText: {
    fontSize: 10,
    fontWeight: '800',
    color: THEME.ink,
    textAlign: 'center',
    marginTop: -2,
  },
  travelerMinimizedWrap: {
    position: 'absolute',
    right: 16,
    bottom: 92,
    zIndex: 18,
  },
  travelerMiniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: THEME.violet,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  travelerMiniPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  tabWrap: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: THEME.hairline,
    paddingBottom: Platform.OS === 'ios' ? 8 : 6,
    paddingTop: 6,
    alignItems: 'center',
  },
  tabShell: {
    width: '100%',
    maxWidth: 520,
    paddingHorizontal: 10,
  },
  blur: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  tabRow: { flexDirection: 'row', paddingVertical: 2 },
  indicator: {
    position: 'absolute',
    left: 6,
    top: 2,
    bottom: 2,
    borderRadius: 18,
  },
  tab: { flex: 1 },
  tabPressable: { width: '100%' },
  tabInner: { alignItems: 'center', gap: 3, paddingVertical: 7 },
  tabLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.ink3,
  },
  toastWrap: { position: 'absolute', left: 16, right: 16, bottom: 96, zIndex: 30 },
  toast: {
    backgroundColor: '#FFFDF7',
    borderRadius: 24,
    padding: 15,
    borderWidth: 2,
    borderColor: '#F5D488',
  },
  toastRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  toastIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toastTitle: { color: THEME.ink, fontSize: 15, fontWeight: '800' },
  toastText: {
    color: '#8A5E00',
    fontSize: 13,
    fontWeight: '800',
    marginTop: 1,
  },
  toastSub: { color: THEME.ink2, fontSize: 12, marginTop: 1, fontWeight: '500' },
});
