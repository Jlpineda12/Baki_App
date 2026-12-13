import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  BAKI_COLORS,
  BAKI_SHAPES,
  resolveBakiColor,
  resolveBakiOriginShape,
  resolveBakiShape,
  type BakiShapeId,
} from '@lingopulse/shared';
import { Text, TextInput } from '../../i18n';
import { BakiBuddy, BakiMiniShape, VoiceDots, type BakiState } from '../../components/BakiBuddy';
import { FlatIcon, type FlatIconName } from '../../components/FlatIcons';
import { AnimatedBar, haptic, PressableScale, Reveal } from '../../components/motion';
import { Chip, ui } from '../../components/ui';
import type { EyeStyle, PetConfig } from '../../game/pet';
import { FONTS, PASTEL, RADIUS, THEME } from '../../theme/colors';
import { babble } from '../../services/babble';

const NAME_IDEAS = ['Baki', 'Empi', 'Arepi', 'Cupi', 'Bono', 'Croi'];
const RANDOM_EYES: EyeStyle[] = ['round', 'sparkle', 'happy'];

const EYE_OPTIONS: Array<{ id: EyeStyle; label: string; icon: FlatIconName }> = [
  { id: 'round', label: 'Píldora', icon: 'eye-pill' },
  { id: 'sparkle', label: 'Redondos', icon: 'eye-round' },
  { id: 'cool', label: 'Visor', icon: 'visor' },
  { id: 'happy', label: 'Feliz', icon: 'smile' },
  { id: 'wink', label: 'Guiño', icon: 'eye' },
  { id: 'sleepy', label: 'Zen', icon: 'moon' },
];

type CreateStep = 'shape' | 'color' | 'eyes' | 'name' | 'profile';
const CREATE_STEPS: CreateStep[] = ['shape', 'color', 'eyes', 'name', 'profile'];

const STEP_COPY: Record<CreateStep, { title: string; subtitle: string }> = {
  shape: {
    title: 'Elige tu compañero',
    subtitle: 'Nace pequeño y crece contigo con cada práctica.',
  },
  color: {
    title: 'Elige su color',
    subtitle: 'Dale tu estilo flat favorito.',
  },
  eyes: {
    title: 'Elige sus ojos',
    subtitle: 'Escoge la expresión que más te guste.',
  },
  name: {
    title: 'Ponle un nombre',
    subtitle: 'Toca tu compañero para escuchar su voz en inglés.',
  },
  profile: {
    title: 'Crea tu perfil',
    subtitle: 'Tu PIN de 4 dígitos protege tu progreso.',
  },
};

/**
 * Creación paso a paso de Baki (1 pantalla por etapa, sin scroll innecesario):
 * 1. Forma → 2. Color → 3. Ojos → 4. Nombre y voz → 5. Tu nombre + PIN obligatorio.
 */
export function PetQuickPicker({
  draft,
  onChangeDraft,
  petName,
  onChangePetName,
  playerName,
  onChangePlayerName,
  pin,
  onChangePin,
  onSpeak,
  onBack,
  onNext,
  profileError,
  checkingProfile,
}: {
  draft: PetConfig;
  onChangeDraft: (next: PetConfig) => void;
  petName: string;
  onChangePetName: (n: string) => void;
  playerName: string;
  onChangePlayerName: (n: string) => void;
  pin: string;
  onChangePin: (p: string) => void;
  onSpeak: (text: string, pitch: number, rate: number) => void;
  onBack: () => void;
  onNext: () => void;
  profileError?: string | null;
  checkingProfile?: boolean;
}) {
  const { height } = useWindowDimensions();
  const compact = height < 720;
  const [stepIdx, setStepIdx] = useState(0);
  const [previewState, setPreviewState] = useState<BakiState>('idle');

  const step = CREATE_STEPS[stepIdx]!;
  const shape = resolveBakiShape(draft.bakiShape);
  const origin = resolveBakiOriginShape(draft.bakiShape);
  const currentColor = resolveBakiColor(draft.bodyColor ?? shape.defaultColor);
  const shownName = petName.trim() || shape.defaultName;
  const preview: PetConfig = { ...draft, name: shownName };

  const cleanPin = pin.replace(/\D/g, '');
  const pinValid = cleanPin.length >= 4;
  const nameValid = playerName.trim().length >= 2;
  const derivedHandle = playerName.trim()
    ? `@${playerName.trim().toLowerCase().replace(/[^a-z0-9_]/g, '') || 'estudiante'}`
    : '';
  const canContinue = (step !== 'profile' || (pinValid && nameValid)) && !checkingProfile;

  const triggerCelebration = () => {
    setPreviewState('celebrate');
    setTimeout(() => setPreviewState('idle'), 900);
  };

  const pickShape = (id: BakiShapeId) => {
    const s = resolveBakiShape(id);
    haptic('select');
    onChangeDraft({
      ...draft,
      bakiShape: id,
      bodyColor: s.defaultColor,
      accessory: 'none',
      glasses: 'none',
    });
    onChangePetName(s.defaultName);
    triggerCelebration();
  };

  const randomizeBaki = () => {
    haptic('success');
    const nextShape = BAKI_SHAPES[Math.floor(Math.random() * BAKI_SHAPES.length)]!;
    const color = BAKI_COLORS[Math.floor(Math.random() * BAKI_COLORS.length)]!;
    const eyeStyle = RANDOM_EYES[Math.floor(Math.random() * RANDOM_EYES.length)]!;
    onChangeDraft({
      ...draft,
      bakiShape: nextShape.id,
      bodyColor: color.fill,
      eyeStyle,
      accessory: 'none',
      glasses: 'none',
    });
    onChangePetName(nextShape.defaultName);
    triggerCelebration();
    babble(`Hi! I'm ${nextShape.defaultName}!`, { pitch: draft.voicePitch ?? 1.05 });
  };

  const greet = () => {
    setPreviewState('speaking');
    onSpeak(`Hi! I am ${shownName}. Ready to speak English?`, 1, draft.voiceRate ?? 1.0);
    setTimeout(() => setPreviewState('idle'), 1900);
  };

  const handleBack = () => {
    haptic('select');
    if (stepIdx > 0) {
      setStepIdx((n) => n - 1);
    } else {
      onBack();
    }
  };

  const handleContinue = () => {
    if (!canContinue) return;
    haptic('medium');
    if (stepIdx < CREATE_STEPS.length - 1) {
      setStepIdx((n) => n + 1);
    } else {
      onNext();
    }
  };

  const buddySize = compact ? 104 : step === 'profile' ? 108 : 136;
  // 5 pasos aquí + 1 paso de selección de nivel = 6 pasos totales del onboarding.
  const progressValue = (stepIdx + 1) / (CREATE_STEPS.length + 1);

  return (
    <KeyboardAvoidingView
      style={local.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Barra superior estilo Duolingo */}
      <View style={local.topRow}>
        <PressableScale onPress={handleBack} style={local.roundBtn} accessibilityLabel="Volver">
          <FlatIcon name="arrow-left" size={19} color={THEME.ink} />
        </PressableScale>
        <View style={{ flex: 1 }}>
          <AnimatedBar value={progressValue} colors={['#6D4AFF', '#6D4AFF']} height={10} track="#E9E5F5" />
        </View>
        {stepIdx <= 2 ? (
          <PressableScale onPress={randomizeBaki} style={local.roundBtn} accessibilityLabel="Sorpréndeme">
            <FlatIcon name="shuffle" size={19} color={THEME.violet} />
          </PressableScale>
        ) : (
          <View style={local.stepBadge}>
            <Text style={local.stepBadgeText}>
              {stepIdx + 1}/{CREATE_STEPS.length}
            </Text>
          </View>
        )}
      </View>

      {/* Contenido ajustado a una sola pantalla (ScrollView solo como respaldo si abre teclado) */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[local.body, compact && local.bodyCompact]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Escenario vivo del compañero */}
        <View style={local.hero}>
          <View style={[local.stageCard, compact && { paddingVertical: 10 }]}>
            <View style={local.babyBadge}>
              <FlatIcon name="sparkle" size={12} color="#6D4AFF" />
              <Text style={local.babyBadgeText} numberOfLines={1}>
                {origin.stage1Label} → {shape.label}
              </Text>
            </View>
            <BakiBuddy
              config={preview}
              stage="egg"
              state={previewState}
              mood={previewState === 'celebrate' ? 'celebrate' : 'happy'}
              size={buddySize}
              onTap={greet}
            />
            <VoiceDots mode={previewState} color={THEME.violet} size={6} gap={5} />
          </View>
          <Text style={[local.title, compact && { fontSize: 22 }]}>{STEP_COPY[step].title}</Text>
          <Text style={local.subtitle}>{STEP_COPY[step].subtitle}</Text>
        </View>

        {/* Control enfocado de esta etapa únicamente */}
        <Reveal key={step} index={0} style={local.stagePanel}>
          {step === 'shape' ? (
            <View style={local.shapeGrid}>
              {BAKI_SHAPES.filter((s) => !s.unlockCost && !s.unlockStreak).map((s) => {
                const active = shape.id === s.id;
                return (
                  <PressableScale
                    key={s.id}
                    onPress={() => pickShape(s.id)}
                    scaleTo={0.94}
                    hapticKind={null}
                    style={[local.shapeTile, compact && local.shapeTileCompact, active && local.tileActive]}
                  >
                    <BakiMiniShape
                      shapeId={s.id}
                      color={active ? currentColor.fill : s.defaultColor}
                      size={compact ? 32 : 38}
                    />
                    <Text style={[local.shapeLabel, active && local.tileLabelActive]} numberOfLines={1}>
                      {s.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          ) : null}

          {step === 'color' ? (
            <View style={local.colorGrid}>
              {BAKI_COLORS.filter((c) => (c.cost ?? 0) === 0).map((c) => {
                const active = currentColor.id === c.id;
                return (
                  <PressableScale
                    key={c.id}
                    onPress={() => {
                      haptic('select');
                      onChangeDraft({ ...draft, bodyColor: c.fill });
                    }}
                    scaleTo={0.94}
                    hapticKind={null}
                    style={[local.swatchTile, compact && { paddingVertical: 8 }, active && local.tileActive]}
                  >
                    <View
                      style={[
                        local.swatchCircle,
                        { backgroundColor: c.fill, borderWidth: c.light ? 1 : 0, borderColor: 'rgba(31,29,43,0.16)' },
                      ]}
                    >
                      {active ? <FlatIcon name="check" size={14} color={c.light ? THEME.ink : '#FFFFFF'} /> : null}
                    </View>
                    <Text style={[local.tileLabel, active && local.tileLabelActive]} numberOfLines={1}>
                      {c.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          ) : null}

          {step === 'eyes' ? (
            <View style={local.eyeGrid}>
              {EYE_OPTIONS.map((opt) => {
                const active = (draft.eyeStyle ?? 'round') === opt.id;
                return (
                  <PressableScale
                    key={opt.id}
                    onPress={() => {
                      haptic('select');
                      onChangeDraft({ ...draft, eyeStyle: opt.id });
                    }}
                    scaleTo={0.94}
                    hapticKind={null}
                    style={[local.eyeTile, compact && { paddingVertical: 10 }, active && local.tileActive]}
                  >
                    <FlatIcon name={opt.icon} size={24} color={active ? '#6D4AFF' : THEME.ink} />
                    <Text style={[local.eyeLabel, active && local.tileLabelActive]} numberOfLines={1}>
                      {opt.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>
          ) : null}

          {step === 'name' ? (
            <View style={local.panelCard}>
              <TextInput
                value={petName}
                onChangeText={(t) => onChangePetName(t.slice(0, 14))}
                placeholder={shape.defaultName}
                placeholderTextColor={THEME.ink3}
                style={local.input}
                returnKeyType="done"
              />
              <View style={[ui.rowWrap, { gap: 6 }]}>
                {NAME_IDEAS.map((n) => (
                  <Chip
                    key={n}
                    label={n}
                    active={petName === n}
                    color={THEME.violet}
                    onPress={() => onChangePetName(n)}
                  />
                ))}
              </View>
              <PressableScale onPress={greet} style={local.voiceBtn} hapticKind="light">
                <FlatIcon name="volume" size={17} color="#6D4AFF" />
                <Text style={local.voiceBtnText}>Escuchar la voz de {shownName}</Text>
              </PressableScale>
            </View>
          ) : null}

          {step === 'profile' ? (
            <View style={local.panelCard}>
              <View style={{ gap: 6 }}>
                <Text style={local.fieldLabel}>Tu nombre *</Text>
                <TextInput
                  value={playerName}
                  onChangeText={(t) => onChangePlayerName(t.slice(0, 24))}
                  placeholder="¿Cómo te llamas?"
                  placeholderTextColor={THEME.ink3}
                  style={local.input}
                  autoCapitalize="words"
                />
                {derivedHandle ? (
                  <Text style={local.pinHint}>Tu @usuario único será {derivedHandle}</Text>
                ) : null}
              </View>

              <View style={{ gap: 6 }}>
                <View style={local.pinHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <FlatIcon name="lock" size={14} color="#6D4AFF" />
                    <Text style={local.fieldLabel}>PIN de seguridad (obligatorio) *</Text>
                  </View>
                  <View style={local.pinDots}>
                    {[0, 1, 2, 3].map((idx) => (
                      <View
                        key={idx}
                        style={[local.pinDot, idx < cleanPin.length && local.pinDotFilled]}
                      />
                    ))}
                  </View>
                </View>
                <TextInput
                  value={cleanPin}
                  onChangeText={(t) => onChangePin(t.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Escribe 4 dígitos (ej. 1234)"
                  placeholderTextColor={THEME.ink3}
                  secureTextEntry
                  keyboardType="number-pad"
                  maxLength={6}
                  style={local.input}
                />
                <Text style={[local.pinHint, pinValid && { color: THEME.green }]}>
                  {pinValid
                    ? '✓ PIN listo para proteger tu cuenta'
                    : 'Mínimo 4 números para poder iniciar sesión luego.'}
                </Text>
              </View>
              {profileError ? (
                <Text style={{ fontFamily: FONTS.bold, fontSize: 13, fontWeight: '700', color: THEME.red }}>
                  {profileError}
                </Text>
              ) : null}
            </View>
          ) : null}
        </Reveal>
      </ScrollView>

      {/* Pie fijo */}
      <View style={local.footer}>
        <PressableScale
          onPress={handleContinue}
          disabled={!canContinue}
          scaleTo={0.97}
          hapticKind="medium"
          style={[local.cta, !canContinue && local.ctaDisabled]}
        >
          <Text style={local.ctaText}>
            {step === 'profile'
              ? checkingProfile
                ? 'Verificando nombre…'
                : 'Elegir mi nivel'
              : step === 'name'
                ? `Continuar con ${shownName}`
                : 'Continuar'}
          </Text>
          <FlatIcon name="arrow-right" size={18} color="#FFFFFF" />
        </PressableScale>
      </View>
    </KeyboardAvoidingView>
  );
}

const local = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 8,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: THEME.surface,
    borderWidth: 1,
    borderColor: THEME.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBadge: {
    minWidth: 40,
    height: 32,
    borderRadius: 16,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  stepBadgeText: {
    fontFamily: FONTS.extraBold,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  body: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 12,
    justifyContent: 'space-between',
    gap: 14,
  },
  bodyCompact: {
    gap: 8,
    paddingBottom: 8,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
  },
  stageCard: {
    width: '100%',
    backgroundColor: PASTEL.violet,
    borderRadius: 28,
    paddingVertical: 14,
    alignItems: 'center',
    gap: 4,
  },
  babyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  babyBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: '#6D4AFF',
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 25,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.3,
    marginTop: 2,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FONTS.semi,
    fontSize: 13.5,
    color: THEME.ink2,
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 320,
  },
  stagePanel: {
    width: '100%',
    flex: 1,
    justifyContent: 'center',
  },
  shapeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  shapeTile: {
    width: '18.2%',
    minWidth: 60,
    flexGrow: 1,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 18,
    backgroundColor: THEME.surface,
    borderWidth: 2,
    borderColor: THEME.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  shapeTileCompact: {
    paddingVertical: 7,
  },
  shapeLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    fontWeight: '700',
    color: THEME.ink2,
    textAlign: 'center',
  },
  colorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
  },
  swatchTile: {
    width: '18.2%',
    minWidth: 60,
    flexGrow: 1,
    paddingVertical: 11,
    paddingHorizontal: 4,
    borderRadius: 18,
    backgroundColor: THEME.surface,
    borderWidth: 2,
    borderColor: THEME.hairline,
    alignItems: 'center',
    gap: 6,
  },
  swatchCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: FONTS.bold,
    fontSize: 10.5,
    fontWeight: '700',
    color: THEME.ink2,
  },
  eyeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  eyeTile: {
    width: '30.5%',
    flexGrow: 1,
    paddingVertical: 16,
    paddingHorizontal: 8,
    borderRadius: 20,
    backgroundColor: THEME.surface,
    borderWidth: 2,
    borderColor: THEME.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  eyeLabel: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.ink2,
  },
  tileActive: {
    backgroundColor: PASTEL.violet,
    borderColor: '#6D4AFF',
  },
  tileLabelActive: {
    color: '#6D4AFF',
    fontWeight: '800',
  },
  panelCard: {
    backgroundColor: THEME.surface,
    borderRadius: 24,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  fieldLabel: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink,
  },
  input: {
    backgroundColor: THEME.fill,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONTS.semi,
    fontSize: 15,
    fontWeight: '600',
    color: THEME.ink,
  },
  voiceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: PASTEL.violet,
    borderRadius: RADIUS.pill,
    paddingVertical: 11,
    paddingHorizontal: 16,
  },
  voiceBtnText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  pinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pinDots: {
    flexDirection: 'row',
    gap: 5,
  },
  pinDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: THEME.border,
  },
  pinDotFilled: {
    backgroundColor: '#6D4AFF',
  },
  pinHint: {
    fontFamily: FONTS.semi,
    fontSize: 12,
    color: THEME.ink3,
  },
  footer: {
    backgroundColor: THEME.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: THEME.hairline,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cta: {
    width: '100%',
    maxWidth: 440,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#6D4AFF',
    borderRadius: RADIUS.pill,
    paddingVertical: 15,
    paddingHorizontal: 24,
  },
  ctaDisabled: {
    opacity: 0.42,
  },
  ctaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
