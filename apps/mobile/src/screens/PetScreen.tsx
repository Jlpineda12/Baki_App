import React, { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { resolveBakiShape } from '@lingopulse/shared';
import { Text, TextInput } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiSpeechBubble, canUseAccessories, VoiceDots, type BakiState } from '../components/BakiBuddy';
import { BakiCustomizer } from '../components/BakiCustomizer';
import { FlatIcon, type FlatIconName } from '../components/FlatIcons';
import { StreakSurpriseGiftsSection } from '../components/GameVfx';
import { AnimatedBar, PressableScale, Reveal } from '../components/motion';
import { Badge, Card, ui } from '../components/ui';
import {
  displayPetName,
  FOODS,
  MOOD_META,
  PET_STAGES,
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

/**
 * Estudio limpio de tu compañero Baki:
 * - Tu compañero elegido en el registro es definitivo y crece contigo en 5 etapas.
 * - Reacciona naturalmente al tocarlo, alimentarlo, jugar o desbloquear premios (sin botones manuales de prueba).
 * - Personalización limpia de color, ojos y accesorios (sin selector de fondo).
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
    petStage,
  } = useGame();
  const { speakWithPip, babbleWithPip, pipIsSpeaking } = useAppState();

  const [section, setSection] = useState<PetSection>('care');
  const [editing, setEditing] = useState(false);
  const [reactiveState, setReactiveState] = useState<BakiState>('greet');
  const [previewStage, setPreviewStage] = useState<PetStage | null>(null);
  const isTinto = pet.bakiShape === 'tinto';
  const [bubbleText, setBubbleText] = useState<string>(() =>
    petStage.stage === 'egg'
      ? isTinto
        ? '¡Recién colado! Practica para ayudarme a crecer'
        : '¡Recién horneado! Practica para ayudarme a crecer'
      : petStage.stage === 'baby'
        ? isTinto
          ? '¡Todavía soy un sorbito! Practiquemos juntos'
          : '¡Todavía soy un bocadito! Practiquemos juntos'
        : '¡Hola! Qué bueno verte por aquí',
  );
  const [notice, setNotice] = useState<string | null>(null);

  const displayedStage: PetStage = previewStage ?? petStage.stage;
  const displayedStageCopy = stageCopyForShape(displayedStage, pet.bakiShape);
  const actualStageCopy = stageCopyForShape(petStage.stage, pet.bakiShape);
  const isPreviewing = previewStage !== null && previewStage !== petStage.stage;
  const accessoriesUnlocked = canUseAccessories(petStage.stage);

  useEffect(() => {
    const t = setTimeout(() => setReactiveState('idle'), 1300);
    return () => clearTimeout(t);
  }, []);

  const name = displayPetName(pet.name);
  const shape = resolveBakiShape(pet.bakiShape);
  const moodInfo = MOOD_META[mood] ?? MOOD_META.happy;

  const hasGiftReady = STREAK_SURPRISE_GIFTS.some(
    (g) => !(progress.claimedGifts ?? []).includes(g.id) && progress.streak >= g.minStreak,
  );

  const triggerReaction = (next: BakiState, ms = 1400) => {
    setReactiveState(next);
    setTimeout(() => setReactiveState('idle'), ms);
  };

  const act = (res: { ok: boolean; reason?: string }, okMsg: string, reactionLine = '¡Me encanta!') => {
    if (res.ok) {
      triggerReaction('celebrate', 1400);
      setBubbleText(reactionLine);
      setNotice(okMsg);
    } else {
      setNotice(res.reason ?? null);
    }
  };

  return (
    <View style={ui.screen}>
      {/* Cabecera limpia */}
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
              {shape.label} · {actualStageCopy.label} · {moodInfo.labelEs}
            </Text>
          </View>
          <Badge label={`Nivel ${playerLevel}`} color="#6D4AFF" bg={PASTEL.violet} />
        </View>
      </Reveal>

      {/* En escritorio: estudio dividido en 2 columnas (Baki a la izquierda, controles a la derecha) */}
      <View style={isDesktopSplit ? styles.desktopSplit : styles.mobileStack}>
        <View style={isDesktopSplit ? styles.desktopLeftCol : undefined}>
          {/* Escenario limpio flat sin puntos */}
          <Reveal index={1}>
            <View style={[styles.stage, SHADOW.card]}>
          <View style={styles.stageTop}>
            <View style={styles.statusPill}>
              <View style={[styles.statusDot, { backgroundColor: THEME.green }]} />
              <Text style={styles.statusText}>{moodInfo.labelEs}</Text>
            </View>
            <PressableScale
              onPress={() => {
                triggerReaction('speaking', 1900);
                speakWithPip(`Hi! I'm ${name}. Let's practice English together!`);
              }}
              hapticKind="light"
              style={styles.voiceBtn}
              accessibilityLabel={`Escuchar a ${name}`}
            >
              <FlatIcon name="volume" size={15} color="#6D4AFF" />
              <Text style={[styles.statusText, { color: '#6D4AFF' }]}>Escuchar</Text>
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
            <BakiBuddy
              config={pet}
              mood={reactiveState === 'celebrate' || reactiveState === 'greet' ? 'celebrate' : mood}
              stage={displayedStage}
              state={pipIsSpeaking ? 'speaking' : reactiveState}
              size={162}
              onTap={() => {
                if (isPreviewing) {
                  setPreviewStage(null);
                  return;
                }
                petThePet();
                triggerReaction('greet', 1200);
                const lines =
                  petStage.stage === 'egg'
                    ? isTinto
                      ? ['¡Soy un granito recién colado!', '¡Un poquito más de XP para crecer!']
                      : ['¡Estoy recién saliendo del horno!', '¡Un poquito más de XP para crecer!']
                    : petStage.stage === 'baby'
                      ? ['¡Soy chiquito todavía!', '¡Cuando sea joven usaré accesorios!']
                      : [
                          '¡Jeje! Eso hace cosquillas',
                          '¡Vamos a practicar juntos!',
                          '¡Gracias por cuidarme!',
                          '¡Hoy aprendemos más inglés!',
                        ];
                setBubbleText(lines[Math.floor(Math.random() * lines.length)]!);
              }}
            />
            <VoiceDots
              mode={pipIsSpeaking ? 'speaking' : reactiveState === 'greet' ? 'celebrate' : reactiveState}
              color="#6D4AFF"
              size={7}
              gap={7}
            />
          </View>

          {/* Progreso evolutivo interactivo (toca una etapa para previsualizar cómo crece tu Baki) */}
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
            <Text style={styles.growthHint}>{displayedStageCopy.descEs}</Text>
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
              <View style={{ gap: 14 }}>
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
                      <FlatIcon name="drop" size={18} color="#FF7A3D" />
                      <Text style={styles.statLabel}>Saciedad</Text>
                    </View>
                    <Text style={styles.statVal}>{Math.round(stats.fullness)}%</Text>
                  </View>
                  <AnimatedBar value={stats.fullness / 100} colors={['#FF7A3D', '#FF7A3D']} height={8} />
                </View>
              </View>
            </Card>

            <Card>
              <Text style={TYPE.title2}>Cuidar a {name}</Text>
              <View style={styles.foodGrid}>
                {FOODS.slice(0, 4).map((f, idx) => {
                  const iconNames: FlatIconName[] = ['berry', 'cookie', 'cup', 'cake'];
                  const iconColors = ['#EE428A', '#F2A318', '#523222', '#6D4AFF'];
                  const tileBgs = [PASTEL.blush, PASTEL.butter, PASTEL.peach, PASTEL.violet];
                  return (
                    <PressableScale
                      key={f.id}
                      onPress={() => act(feedPet(f.id), `${name} disfrutó ${f.name.toLowerCase()}.`)}
                      scaleTo={0.96}
                      style={[styles.foodTile, { backgroundColor: tileBgs[idx % tileBgs.length] }]}
                    >
                      <View style={styles.foodIconWrap}>
                        <FlatIcon name={iconNames[idx % iconNames.length]!} size={24} color={iconColors[idx % iconColors.length]!} />
                      </View>
                      <Text style={styles.foodName}>{f.name}</Text>
                      <Text style={styles.foodMeta}>{f.cost} monedas</Text>
                    </PressableScale>
                  );
                })}
              </View>
              <PressableScale
                onPress={() => act(playWithPet(), `¡Jugaste con ${name}! +Ánimo`)}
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
            <Text style={TYPE.title2}>Estilo de {name}</Text>
            <Text style={TYPE.subhead}>
              {accessoriesUnlocked
                ? `Personaliza su color, ojos y accesorios. Su forma ${shape.label.toLowerCase()} es única y crece contigo.`
                : `Personaliza su color y ojos. Los accesorios se desbloquean cuando ${name} crezca a etapa Joven.`}
            </Text>
            <BakiCustomizer
              pet={pet}
              stage={petStage.stage}
              xp={progress.xp}
              allowShapeChange={false}
              onChange={(patch) => {
                updatePet(patch);
                triggerReaction('celebrate', 850);
                setBubbleText('¡Me queda genial ese look!');
              }}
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
  stage: {
    borderRadius: 30,
    padding: 18,
    gap: 14,
    backgroundColor: PASTEL.violet,
    overflow: 'hidden',
  },
  stageTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
  },
  stageCenter: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
  },
  growthBar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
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
  growthHint: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink2,
    textAlign: 'center',
    lineHeight: 16,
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
    backgroundColor: THEME.red,
  },
  statRow: { gap: 6 },
  statLabel: { fontFamily: FONTS.bold, fontSize: 14, fontWeight: '700', color: THEME.ink },
  statVal: { fontFamily: FONTS.extraBold, fontSize: 13, fontWeight: '800', color: THEME.ink2, fontVariant: ['tabular-nums'] },
  foodGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  foodTile: {
    width: '47%',
    flexGrow: 1,
    borderRadius: 22,
    padding: 14,
    gap: 6,
  },
  foodIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  foodName: { fontFamily: FONTS.extraBold, fontSize: 14.5, fontWeight: '800', color: THEME.ink },
  foodMeta: { fontFamily: FONTS.bold, fontSize: 12, fontWeight: '700', color: THEME.ink2 },
  playBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#6D4AFF',
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
  },
  playBtnText: { fontFamily: FONTS.extraBold, fontSize: 15.5, fontWeight: '800', color: '#FFFFFF' },
  mobileStack: { gap: 14 },
  desktopSplit: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 20,
  },
  desktopLeftCol: {
    flex: 0.92,
    gap: 12,
  },
  desktopRightCol: {
    flex: 1.08,
    gap: 14,
  },
});
