import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { resolveBakiShape } from '@lingopulse/shared';
import { Text, TextInput } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiSpeechBubble, VoiceDots, type BakiState } from '../components/BakiBuddy';
import { BakiCustomizer } from '../components/BakiCustomizer';
import { RiveCareOverlay, type RiveCareKind } from '../components/BakiReactionStage';
import { BakiRoomBackdrop } from '../components/BakiRoomBackdrop';
import { FlatIcon, type FlatIconName } from '../components/FlatIcons';
import { StreakSurpriseGiftsSection } from '../components/GameVfx';
import { AnimatedBar, PressableScale, Reveal } from '../components/motion';
import { Badge, Card, ui } from '../components/ui';
import {
  displayPetName,
  FOODS,
  MOOD_META,
  PET_STAGES,
  resolveBakiRoom,
  stageCopyForShape,
  STREAK_SURPRISE_GIFTS,
  type PetStage,
} from '../game/pet';
import { FONTS, PASTEL, RADIUS, SHADOW, THEME, TYPE } from '../theme/colors';

type PetSection = 'care' | 'style' | 'gifts';

const SECTIONS: Array<{ id: PetSection; label: string; icon: FlatIconName }> = [
  { id: 'care', label: 'Cuidar', icon: 'heart' },
  { id: 'style', label: 'Estilo', icon: 'palette' },
  { id: 'gifts', label: 'Premios', icon: 'gift' },
];

const PET_LINES_EN = [
  'Hehe, that tickles! Let’s learn!',
  'Best study buddy ever!',
  'Yay! Ready for 5 minutes of English?',
  'So cozy! Thank you!',
];

const FEED_LINES_EN = [
  'Yum! That tasted amazing!',
  'Nom nom! Energy restored!',
  'Delicious! Ready to practice!',
];

const CLEAN_LINES_EN = [
  'So fresh and sparkling clean!',
  'Bubbles! I feel brand new!',
  'Zero crumbs! Looking sharp!',
];

/**
 * Cuarto interactivo estilo Pou × Finch de tu compañero Baki:
 * - Cuidados simples en 1 toque con animaciones Rive 60fps: Alimentar, Acariciar, Limpiar y Dormir.
 * - Crecimiento orgánico y duradero en 5 etapas (0 → 150 → 900 → 2800 → 7500 XP).
 * - Tienda de estilo con 20 skins, 24 accesorios (geek, gamer, street, cute, adultos) y 8 cuartos.
 */
export function PetScreen() {
  const { width } = useWindowDimensions();
  const isDesktopSplit = width >= 820;
  const {
    pet,
    stats,
    mood,
    progress,
    playerLevel,
    updatePet,
    feedPet,
    playWithPet,
    petThePet,
    cleanPet,
    toggleSleepPet,
    buyOrEquipBakiItem,
    petStage,
  } = useGame();
  const { speakWithPip, pipIsSpeaking } = useAppState();

  const [section, setSection] = useState<PetSection>('care');
  const [editing, setEditing] = useState(false);
  const [reactiveState, setReactiveState] = useState<BakiState>('greet');
  const [careVfx, setCareVfx] = useState<RiveCareKind | null>(null);
  const [previewStage, setPreviewStage] = useState<PetStage | null>(null);
  const vfxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reactTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isSleeping = Boolean(stats.sleeping);
  const cleanliness = typeof stats.cleanliness === 'number' ? stats.cleanliness : 92;
  const isDirty = cleanliness < 72;
  const room = resolveBakiRoom(pet.room);
  const isDarkStage = Boolean(room.dark || isSleeping);

  const [bubbleText, setBubbleText] = useState<string>(() =>
    isSleeping
      ? 'Zzz… Recharging energy for our next lesson!'
      : 'Hi! Tap me or pick a care action below!',
  );
  const [notice, setNotice] = useState<string | null>(null);

  const displayedStage: PetStage = previewStage ?? petStage.stage;
  const displayedStageCopy = stageCopyForShape(displayedStage, pet.bakiShape);
  const actualStageCopy = stageCopyForShape(petStage.stage, pet.bakiShape);
  const isPreviewing = previewStage !== null && previewStage !== petStage.stage;

  useEffect(() => {
    const t = setTimeout(() => setReactiveState('idle'), 1300);
    return () => {
      clearTimeout(t);
      if (vfxTimerRef.current) clearTimeout(vfxTimerRef.current);
      if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
    };
  }, []);

  const name = displayPetName(pet.name);
  const shape = resolveBakiShape(pet.bakiShape);
  const moodInfo = MOOD_META[mood] ?? MOOD_META.happy;

  const hasGiftReady = STREAK_SURPRISE_GIFTS.some(
    (g) => !(progress.claimedGifts ?? []).includes(g.id) && progress.streak >= g.minStreak,
  );

  const triggerReaction = (next: BakiState, ms = 1400) => {
    if (reactTimerRef.current) clearTimeout(reactTimerRef.current);
    setReactiveState(next);
    reactTimerRef.current = setTimeout(() => setReactiveState('idle'), ms);
  };

  const triggerCareVfx = (kind: RiveCareKind, ms = 2200) => {
    if (vfxTimerRef.current) clearTimeout(vfxTimerRef.current);
    setCareVfx(kind);
    vfxTimerRef.current = setTimeout(() => setCareVfx(null), ms);
  };

  const handlePetAction = () => {
    if (isPreviewing) {
      setPreviewStage(null);
      return;
    }
    petThePet();
    triggerReaction('greet', 1400);
    triggerCareVfx('pet', 2100);
    const line = PET_LINES_EN[Math.floor(Math.random() * PET_LINES_EN.length)]!;
    setBubbleText(line);
    setNotice(`Acariciaste a ${name} · +Ánimo`);
  };

  const handleCleanAction = () => {
    const res = cleanPet();
    triggerReaction('celebrate', 1500);
    triggerCareVfx('clean', 2400);
    const line = CLEAN_LINES_EN[Math.floor(Math.random() * CLEAN_LINES_EN.length)]!;
    setBubbleText(line);
    setNotice(res.alreadyClean ? `${name} ya brilla de limpio.` : `¡Baño de burbujas listo! ${name} está reluciente.`);
  };

  const handleSleepToggle = () => {
    const { sleeping } = toggleSleepPet();
    if (sleeping) {
      setCareVfx(null);
      setReactiveState('idle');
      setBubbleText('Time to recharge… Zzz');
      setNotice(`${name} está descansando y recargando energía.`);
    } else {
      triggerReaction('greet', 1300);
      setBubbleText('Good morning! Ready for 5 minutes of English?');
      setNotice(`¡${name} despertó con energía!`);
    }
  };

  const handleFeed = (foodId: string, foodName: string) => {
    const res = feedPet(foodId);
    if (res.ok) {
      triggerReaction('celebrate', 1500);
      triggerCareVfx('feed', 2300);
      const line = FEED_LINES_EN[Math.floor(Math.random() * FEED_LINES_EN.length)]!;
      setBubbleText(line);
      setNotice(`${name} disfrutó ${foodName}.`);
    } else {
      setNotice(res.reason ?? null);
    }
  };

  const handleBuyOrEquip = (
    kind: 'skin' | 'accessory' | 'room',
    id: string,
    cost: number,
    label: string,
  ) => {
    const res = buyOrEquipBakiItem(kind, id, cost);
    if (res.ok) {
      triggerReaction('celebrate', 1100);
      if (res.unlockedNow) {
        triggerCareVfx('pet', 1900);
        setBubbleText(`Whoa! I love my new ${label}!`);
        setNotice(`¡Desbloqueaste ${label}!`);
      } else {
        setBubbleText(`Looking fresh with ${label}!`);
        setNotice(null);
      }
    } else {
      setNotice(res.reason ?? null);
    }
  };

  const activeRiveOverlay: RiveCareKind | null = careVfx ?? (isSleeping ? 'sleep' : null);

  return (
    <View style={ui.screen}>
      {/* Cabecera limpia con nombre editable y monedas */}
      <Reveal index={0}>
        <View style={ui.rowBetween}>
          <View style={{ flex: 1, gap: 2 }}>
            {editing ? (
              <TextInput
                value={pet.name}
                autoFocus
                onChangeText={(n) => updatePet({ name: n.slice(0, 14), customNamed: true })}
                onBlur={() => setEditing(false)}
                style={[TYPE.largeTitle, styles.nameInput]}
                accessibilityLabel="Nombre de tu compañero"
              />
            ) : (
              <PressableScale onPress={() => setEditing(true)} hapticKind="select" style={{ alignSelf: 'flex-start' }}>
                <View style={ui.row}>
                  <Text style={TYPE.largeTitle}>{name}</Text>
                  <FlatIcon name="pencil" size={16} color={THEME.ink3} />
                </View>
              </PressableScale>
            )}
            <Text style={TYPE.subhead}>
              {shape.label} · {actualStageCopy.label} · {room.label}
            </Text>
          </View>
          <View style={styles.headerBadges}>
            <View style={styles.headerCoinPill}>
              <FlatIcon name="coin" size={14} color="#D97706" />
              <Text style={styles.headerCoinText}>{progress.coins}</Text>
            </View>
            <Badge label={`Nivel ${playerLevel}`} color="#6D4AFF" bg={PASTEL.violet} />
          </View>
        </View>
      </Reveal>

      {/* En escritorio: estudio dividido en 2 columnas (Cuarto Baki a la izquierda, controles & tienda a la derecha) */}
      <View style={isDesktopSplit ? styles.desktopSplit : styles.mobileStack}>
        <View style={isDesktopSplit ? styles.desktopLeftCol : undefined}>
          {/* Cuarto interactivo estilo Pou × Finch con animaciones Rive 60fps */}
          <Reveal index={1}>
            <View style={[styles.stage, SHADOW.card]}>
              <BakiRoomBackdrop roomId={room.id} sleeping={isSleeping} />

              <View style={styles.stageTop}>
                <View style={[styles.statusPill, isDarkStage && styles.pillDark]}>
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: isSleeping ? '#A78BFA' : isDirty ? '#F59E0B' : THEME.green },
                    ]}
                  />
                  <Text style={[styles.statusText, isDarkStage && { color: '#FFFFFF' }]}>
                    {isSleeping ? 'Descansando' : isDirty ? 'Con miguitas' : moodInfo.labelEs}
                  </Text>
                </View>

                <PressableScale
                  onPress={() => {
                    triggerReaction('speaking', 1900);
                    speakWithPip(bubbleText || `Hi! I'm ${name}. Let's practice English together!`);
                  }}
                  hapticKind="light"
                  style={[styles.voiceBtn, isDarkStage && styles.pillDark]}
                  accessibilityLabel={`Escuchar a ${name}`}
                >
                  <FlatIcon name="volume" size={15} color={isDarkStage ? '#C4B5FD' : '#6D4AFF'} />
                  <Text style={[styles.statusText, { color: isDarkStage ? '#FFFFFF' : '#6D4AFF' }]}>Escuchar</Text>
                </PressableScale>
              </View>

              <View style={styles.stageCenter}>
                {isPreviewing ? (
                  <PressableScale
                    onPress={() => setPreviewStage(null)}
                    hapticKind="select"
                    style={styles.previewPill}
                  >
                    <FlatIcon name="eye" size={14} color="#6D4AFF" />
                    <Text style={styles.previewPillText}>
                      Vista previa · {displayedStageCopy.label} · Volver
                    </Text>
                  </PressableScale>
                ) : (
                  <BakiSpeechBubble text={bubbleText} pointer="bottom" style={{ maxWidth: '88%', marginBottom: 4 }} />
                )}

                <View style={styles.bakiHeroWrap}>
                  <RiveCareOverlay kind={activeRiveOverlay} size={234} />
                  <BakiBuddy
                    config={pet}
                    mood={reactiveState === 'celebrate' || reactiveState === 'greet' ? 'celebrate' : mood}
                    stage={displayedStage}
                    state={pipIsSpeaking ? 'speaking' : reactiveState}
                    size={164}
                    dirty={isDirty}
                    sleeping={isSleeping}
                    onTap={handlePetAction}
                  />
                </View>

                <VoiceDots
                  mode={pipIsSpeaking ? 'speaking' : reactiveState === 'greet' ? 'celebrate' : reactiveState}
                  color={isDarkStage ? '#C4B5FD' : '#6D4AFF'}
                  size={7}
                  gap={7}
                />
              </View>

              {/* Barra táctil de 4 acciones rápidas estilo Pou */}
              <View style={[styles.careDock, isDarkStage && styles.careDockDark]}>
                <PressableScale
                  onPress={() => {
                    setSection('care');
                    const firstAffordable = FOODS.find((f) => progress.coins >= f.cost) ?? FOODS[0]!;
                    handleFeed(firstAffordable.id, firstAffordable.name);
                  }}
                  scaleTo={0.93}
                  style={styles.careBtn}
                >
                  <View style={[styles.careIconWrap, { backgroundColor: '#FFF0E6' }]}>
                    <FlatIcon name="cookie" size={18} color="#F25C19" />
                  </View>
                  <Text style={[styles.careBtnText, isDarkStage && { color: '#F8FAFC' }]}>Comer</Text>
                </PressableScale>

                <PressableScale onPress={handlePetAction} scaleTo={0.93} style={styles.careBtn}>
                  <View style={[styles.careIconWrap, { backgroundColor: '#FCE7F3' }]}>
                    <FlatIcon name="heart" size={18} color="#EC4899" />
                  </View>
                  <Text style={[styles.careBtnText, isDarkStage && { color: '#F8FAFC' }]}>Mimar</Text>
                </PressableScale>

                <PressableScale onPress={handleCleanAction} scaleTo={0.93} style={styles.careBtn}>
                  <View style={[styles.careIconWrap, { backgroundColor: '#E0F7FA' }]}>
                    <FlatIcon name="drop" size={18} color="#0EA5E9" />
                    {isDirty ? <View style={styles.careAlertDot} /> : null}
                  </View>
                  <Text style={[styles.careBtnText, isDarkStage && { color: '#F8FAFC' }]}>Limpiar</Text>
                </PressableScale>

                <PressableScale onPress={handleSleepToggle} scaleTo={0.93} style={styles.careBtn}>
                  <View
                    style={[
                      styles.careIconWrap,
                      { backgroundColor: isSleeping ? '#6D4AFF' : '#EDE9FE' },
                    ]}
                  >
                    <FlatIcon name="moon" size={18} color={isSleeping ? '#FFFFFF' : '#6D4AFF'} />
                  </View>
                  <Text style={[styles.careBtnText, isDarkStage && { color: '#F8FAFC' }]}>
                    {isSleeping ? 'Despertar' : 'Dormir'}
                  </Text>
                </PressableScale>
              </View>

              {/* Progreso evolutivo real (0 → 150 → 900 → 2800 → 7500 XP) */}
              <View style={styles.growthBar}>
                <View style={styles.growthRow}>
                  {PET_STAGES.map((st, i) => {
                    const isActual = i === petStage.index;
                    const isSelected = displayedStage === st.id;
                    const stCopy = stageCopyForShape(st.id, pet.bakiShape);
                    return (
                      <PressableScale
                        key={st.id}
                        onPress={() => setPreviewStage(st.id === petStage.stage ? null : st.id)}
                        hapticKind="select"
                        scaleTo={0.94}
                        style={[styles.growthStep, isSelected && styles.growthStepSelected]}
                      >
                        <View
                          style={[
                            styles.growthDot,
                            i < petStage.index && { backgroundColor: THEME.green },
                            isActual && { backgroundColor: '#6D4AFF', transform: [{ scale: 1.25 }] },
                            isSelected && !isActual && { backgroundColor: '#FF7A3D', transform: [{ scale: 1.2 }] },
                          ]}
                        />
                        <Text
                          style={[
                            styles.growthLabel,
                            isActual && { color: '#6D4AFF', fontWeight: '800' },
                            isSelected && !isActual && { color: THEME.ink, fontWeight: '800' },
                          ]}
                        >
                          {stCopy.label}
                        </Text>
                      </PressableScale>
                    );
                  })}
                </View>
                <View style={styles.growthTrack}>
                  <View style={[styles.growthFill, { width: `${Math.round(petStage.progress * 100)}%` }]} />
                </View>
                <View style={styles.growthFooter}>
                  <Text style={styles.growthHint}>{displayedStageCopy.descEs}</Text>
                  {petStage.next ? (
                    <Text style={styles.growthXpPill}>
                      {progress.xp} / {petStage.next.minXp} XP
                    </Text>
                  ) : (
                    <Text style={styles.growthXpPill}>Etapa máxima</Text>
                  )}
                </View>
              </View>
            </View>
          </Reveal>

          {notice ? (
            <View style={styles.noticePill}>
              <Text style={styles.noticeText}>{notice}</Text>
            </View>
          ) : null}
        </View>

        <View style={isDesktopSplit ? styles.desktopRightCol : styles.mobileStack}>
          {/* Selector limpio de 3 pestañas */}
          <View style={styles.sectionBar}>
            {SECTIONS.map((s) => {
              const active = section === s.id;
              return (
                <PressableScale
                  key={s.id}
                  onPress={() => setSection(s.id)}
                  hapticKind="select"
                  scaleTo={0.96}
                  style={[styles.sectionPill, active && styles.sectionPillActive]}
                >
                  <FlatIcon name={s.icon} size={16} color={active ? '#FFFFFF' : THEME.ink2} />
                  <Text style={[styles.sectionText, active && styles.sectionTextActive]}>{s.label}</Text>
                  {s.id === 'gifts' && hasGiftReady ? <View style={styles.redDot} /> : null}
                </PressableScale>
              );
            })}
          </View>

          {section === 'care' ? (
            <Reveal key="care" index={0}>
              <View style={{ gap: 14 }}>
                <Card>
                  <Text style={TYPE.title2}>Bienestar</Text>
                  <View style={{ gap: 12 }}>
                    <View style={styles.statRow}>
                      <View style={ui.rowBetween}>
                        <View style={ui.row}>
                          <FlatIcon name="bolt" size={18} color="#22B07D" />
                          <Text style={styles.statLabel}>Energía</Text>
                        </View>
                        <Text style={styles.statVal}>{Math.round(stats.energy)}%</Text>
                      </View>
                      <AnimatedBar value={stats.energy / 100} colors={['#22B07D', '#22B07D']} height={8} />
                    </View>
                    <View style={styles.statRow}>
                      <View style={ui.rowBetween}>
                        <View style={ui.row}>
                          <FlatIcon name="heart" size={18} color="#6D4AFF" />
                          <Text style={styles.statLabel}>Ánimo</Text>
                        </View>
                        <Text style={styles.statVal}>{Math.round(stats.happiness)}%</Text>
                      </View>
                      <AnimatedBar value={stats.happiness / 100} colors={['#6D4AFF', '#6D4AFF']} height={8} />
                    </View>
                    <View style={styles.statRow}>
                      <View style={ui.rowBetween}>
                        <View style={ui.row}>
                          <FlatIcon name="cookie" size={18} color="#FF7A3D" />
                          <Text style={styles.statLabel}>Saciedad</Text>
                        </View>
                        <Text style={styles.statVal}>{Math.round(stats.fullness)}%</Text>
                      </View>
                      <AnimatedBar value={stats.fullness / 100} colors={['#FF7A3D', '#FF7A3D']} height={8} />
                    </View>
                    <View style={styles.statRow}>
                      <View style={ui.rowBetween}>
                        <View style={ui.row}>
                          <FlatIcon name="drop" size={18} color="#0EA5E9" />
                          <Text style={styles.statLabel}>Limpieza</Text>
                        </View>
                        <Text style={styles.statVal}>{Math.round(cleanliness)}%</Text>
                      </View>
                      <AnimatedBar value={cleanliness / 100} colors={['#0EA5E9', '#0EA5E9']} height={8} />
                    </View>
                  </View>
                </Card>

                <Card>
                  <View style={ui.rowBetween}>
                    <Text style={TYPE.title2}>Snacks de panadería</Text>
                    <Text style={styles.snackHint}>Gana monedas estudiando</Text>
                  </View>
                  <View style={styles.foodGrid}>
                    {FOODS.map((f, idx) => {
                      const iconNames: FlatIconName[] = ['berry', 'cup', 'cookie', 'cake', 'star', 'crown'];
                      const iconColors = ['#EE428A', '#0D9488', '#F2A318', '#F25C19', '#6D4AFF', '#CA8A04'];
                      const tileBgs = [PASTEL.blush, PASTEL.mint, PASTEL.butter, PASTEL.peach, PASTEL.violet, '#FEF9C3'];
                      return (
                        <PressableScale
                          key={f.id}
                          onPress={() => handleFeed(f.id, f.name)}
                          scaleTo={0.96}
                          style={[styles.foodTile, { backgroundColor: tileBgs[idx % tileBgs.length] }]}
                        >
                          <View style={styles.foodIconWrap}>
                            <FlatIcon
                              name={iconNames[idx % iconNames.length]!}
                              size={22}
                              color={iconColors[idx % iconColors.length]!}
                            />
                          </View>
                          <Text style={styles.foodName}>{f.name}</Text>
                          <Text style={styles.foodMeta}>{f.cost} monedas</Text>
                        </PressableScale>
                      );
                    })}
                  </View>
                  <PressableScale
                    onPress={() => {
                      const res = playWithPet();
                      if (res.ok) {
                        triggerReaction('celebrate', 1400);
                        triggerCareVfx('pet', 2000);
                        setBubbleText('Woohoo! That was super fun!');
                        setNotice(`¡Jugaste con ${name}! +Ánimo`);
                      } else {
                        setNotice(res.reason ?? null);
                      }
                    }}
                    scaleTo={0.97}
                    style={styles.playBtn}
                  >
                    <FlatIcon name="sparkle" size={18} color="#FFFFFF" accent="#FFCA3A" />
                    <Text style={styles.playBtnText}>Jugar con {name}</Text>
                  </PressableScale>
                </Card>
              </View>
            </Reveal>
          ) : null}

          {section === 'style' ? (
            <Reveal key="style" index={0}>
              <Card>
                <Text style={TYPE.title2}>Estudio & Tienda de {name}</Text>
                <Text style={TYPE.subhead}>
                  Personaliza skins, accesorios geek, street o cute y cambia su cuarto con las monedas que ganas practicando.
                </Text>
                <BakiCustomizer
                  pet={pet}
                  stage={petStage.stage}
                  xp={progress.xp}
                  coins={progress.coins}
                  unlockedItems={progress.unlockedBakiItems ?? []}
                  allowShapeChange={false}
                  onChange={(patch) => {
                    updatePet(patch);
                    triggerReaction('celebrate', 850);
                    setBubbleText('Looking awesome!');
                  }}
                  onBuyOrEquip={handleBuyOrEquip}
                />
              </Card>
            </Reveal>
          ) : null}

          {section === 'gifts' ? (
            <Reveal key="gifts" index={0}>
              <Card>
                <StreakSurpriseGiftsSection
                  onNotice={(m) => {
                    triggerReaction('celebrate', 1300);
                    setNotice(m);
                  }}
                />
              </Card>
            </Reveal>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  nameInput: {
    borderBottomWidth: 1.5,
    borderBottomColor: '#6D4AFF',
    paddingVertical: 0,
    minWidth: 140,
  },
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerCoinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: PASTEL.butter,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  headerCoinText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13,
    fontWeight: '800',
    color: '#92400E',
  },
  stage: {
    borderRadius: 30,
    padding: 18,
    gap: 12,
    backgroundColor: PASTEL.violet,
    overflow: 'hidden',
    position: 'relative',
  },
  stageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  pillDark: {
    backgroundColor: 'rgba(24,25,44,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.16)',
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  voiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.92)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  stageCenter: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
    zIndex: 2,
  },
  bakiHeroWrap: {
    width: 234,
    height: 204,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  careDock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.92)',
    borderRadius: 22,
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 6,
    zIndex: 2,
  },
  careDockDark: {
    backgroundColor: 'rgba(20,23,42,0.82)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  careBtn: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  careIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  careAlertDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  careBtnText: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  growthBar: {
    backgroundColor: 'rgba(255,255,255,0.94)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
    zIndex: 2,
  },
  growthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  growthStep: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 12,
  },
  growthStepSelected: {
    backgroundColor: PASTEL.violet,
  },
  growthFooter: {
    alignItems: 'center',
    gap: 4,
  },
  growthHint: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink2,
    textAlign: 'center',
    lineHeight: 16,
  },
  growthXpPill: {
    fontFamily: FONTS.extraBold,
    fontSize: 11.5,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  previewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    marginBottom: 4,
  },
  previewPillText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: '#6D4AFF',
  },
  growthDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: THEME.border,
  },
  growthLabel: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    fontWeight: '700',
    color: THEME.ink3,
  },
  growthTrack: {
    height: 6,
    borderRadius: 99,
    backgroundColor: THEME.fill2,
    overflow: 'hidden',
  },
  growthFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: '#6D4AFF',
  },
  noticePill: {
    backgroundColor: PASTEL.mint,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    marginTop: 10,
  },
  noticeText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.green,
    textAlign: 'center',
  },
  sectionBar: {
    flexDirection: 'row',
    gap: 8,
  },
  sectionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  sectionPillActive: {
    backgroundColor: '#181920',
    borderColor: '#181920',
  },
  sectionText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  sectionTextActive: {
    color: '#FFFFFF',
  },
  redDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#FF4B4B',
  },
  statRow: {
    gap: 6,
  },
  statLabel: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.ink,
  },
  statVal: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink2,
  },
  snackHint: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink3,
  },
  foodGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  foodTile: {
    width: '47%',
    flexGrow: 1,
    borderRadius: 20,
    padding: 13,
    alignItems: 'center',
    gap: 5,
  },
  foodIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  foodName: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    fontWeight: '800',
    color: THEME.ink,
  },
  foodMeta: {
    fontFamily: FONTS.bold,
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#6D4AFF',
    borderRadius: RADIUS.pill,
    paddingVertical: 14,
    marginTop: 4,
  },
  playBtnText: {
    fontFamily: FONTS.extraBold,
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  desktopSplit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  desktopLeftCol: {
    flex: 1,
    maxWidth: 480,
  },
  desktopRightCol: {
    flex: 1.15,
    gap: 14,
  },
  mobileStack: {
    gap: 14,
  },
});
