import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { BAKI_COLORS, BAKI_SHAPES, resolveBakiOriginShape, resolveBakiShape } from '@lingopulse/shared';
import { Text, TextInput } from '../../i18n';
import { BakiBuddy, VoiceDots, type BakiState } from '../../components/BakiBuddy';
import { BakiCustomizer } from '../../components/BakiCustomizer';
import { FlatIcon } from '../../components/FlatIcons';
import { AnimatedBar, haptic, PressableScale, Reveal } from '../../components/motion';
import { Chip, ui } from '../../components/ui';
import type { EyeStyle, PetConfig } from '../../game/pet';
import { FONTS, PASTEL, RADIUS, THEME } from '../../theme/colors';
import { babble } from '../../services/babble';

const NAME_IDEAS = ['Baki', 'Empi', 'Arepi', 'Cupi', 'Bono', 'Croi'];
const RANDOM_EYES: EyeStyle[] = ['round', 'sparkle', 'happy'];

/**
 * Paso 1 de 2 — Elige a tu compañero definitivo:
 * una vez creado tu perfil, tu compañero elegido crece contigo (no se cambia de especie).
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
}) {
  const [previewState, setPreviewState] = useState<BakiState>('idle');
  const [moreOptions, setMoreOptions] = useState(false);

  const shape = resolveBakiShape(draft.bakiShape);
  const origin = resolveBakiOriginShape(draft.bakiShape);
  const shownName = petName.trim() || shape.defaultName;
  const preview: PetConfig = { ...draft, name: shownName };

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
    setPreviewState('celebrate');
    babble(`Hi! I'm ${nextShape.defaultName}!`, { pitch: draft.voicePitch ?? 1.12 });
    setTimeout(() => setPreviewState('idle'), 1300);
  };

  const greet = () => {
    setPreviewState('speaking');
    onSpeak(`Hi! I am ${shownName}. Ready to speak English?`, draft.voicePitch ?? 1.12, draft.voiceRate ?? 1.0);
    setTimeout(() => setPreviewState('idle'), 1700);
  };

  return (
    <View style={local.root}>
      {/* Barra superior estilo Duolingo con barra de progreso */}
      <View style={local.topRow}>
        <PressableScale onPress={onBack} style={local.roundBtn} accessibilityLabel="Volver">
          <FlatIcon name="arrow-left" size={19} color={THEME.ink} />
        </PressableScale>
        <View style={{ flex: 1 }}>
          <AnimatedBar value={0.5} colors={['#6D4AFF', '#6D4AFF']} height={10} track="#E9E5F5" />
        </View>
        <PressableScale onPress={randomizeBaki} style={local.roundBtn} accessibilityLabel="Sorpréndeme">
          <FlatIcon name="shuffle" size={19} color={THEME.violet} />
        </PressableScale>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={local.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Reveal index={0} style={local.hero}>
          <View style={local.stageCard}>
            <View style={local.babyBadge}>
              <FlatIcon name="sparkle" size={13} color="#6D4AFF" />
              <Text style={local.babyBadgeText}>
                Nace como {origin.stage1Label} · Se transforma en {shape.label}
              </Text>
            </View>
            <BakiBuddy
              config={preview}
              stage="egg"
              state={previewState}
              mood={previewState === 'celebrate' ? 'celebrate' : 'happy'}
              size={156}
              onTap={greet}
            />
            <VoiceDots mode={previewState} color={THEME.violet} size={7} gap={6} />
          </View>
          <Text style={local.title}>Elige a tu compañero</Text>
          <Text style={local.subtitle}>
            Empieza recién horneado y desbloquea accesorios cuando crezca a etapa Joven.
          </Text>
        </Reveal>

        <Reveal index={1} style={local.panel}>
          <BakiCustomizer
            pet={preview}
            stage="egg"
            allowShapeChange
            onChange={(patch) => {
              onChangeDraft({ ...draft, ...patch });
              if (patch.bakiShape) {
                const s = resolveBakiShape(patch.bakiShape);
                onChangePetName(s.defaultName);
                setPreviewState('celebrate');
                setTimeout(() => setPreviewState('idle'), 900);
              }
            }}
          />
        </Reveal>

        <Reveal index={2} style={local.panel}>
          <Text style={local.fieldLabel}>Nombre de tu compañero</Text>
          <TextInput
            value={petName}
            onChangeText={(t) => onChangePetName(t.slice(0, 14))}
            placeholder={shape.defaultName}
            placeholderTextColor={THEME.ink3}
            style={local.input}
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

          <Text style={[local.fieldLabel, { marginTop: 6 }]}>Tu nombre (opcional)</Text>
          <TextInput
            value={playerName}
            onChangeText={(t) => onChangePlayerName(t.slice(0, 24))}
            placeholder="¿Cómo quieres que te salude?"
            placeholderTextColor={THEME.ink3}
            style={local.input}
          />

          <PressableScale onPress={() => setMoreOptions((v) => !v)} style={local.pinToggle}>
            <FlatIcon name={pin ? 'lock' : 'unlock'} size={15} color={THEME.ink2} />
            <Text style={local.pinToggleText}>PIN opcional (si compartes el dispositivo)</Text>
          </PressableScale>

          {moreOptions ? (
            <TextInput
              value={pin}
              onChangeText={(t) => onChangePin(t.replace(/\D/g, '').slice(0, 8))}
              placeholder="PIN de 4 dígitos"
              placeholderTextColor={THEME.ink3}
              secureTextEntry
              keyboardType="number-pad"
              style={local.input}
            />
          ) : null}
        </Reveal>
      </ScrollView>

      {/* Pie fijo limpio (sin tapar los campos al hacer scroll) */}
      <View style={local.footer}>
        <PressableScale onPress={onNext} scaleTo={0.97} hapticKind="medium" style={local.cta}>
          <Text style={local.ctaText}>Continuar con {shownName}</Text>
          <FlatIcon name="arrow-right" size={18} color="#FFFFFF" />
        </PressableScale>
      </View>
    </View>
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
    paddingTop: 14,
    paddingBottom: 10,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 6,
    paddingBottom: 32,
    gap: 16,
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
  hero: {
    alignItems: 'center',
    gap: 8,
  },
  stageCard: {
    width: '100%',
    backgroundColor: PASTEL.violet,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    gap: 4,
  },
  babyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    marginBottom: 2,
  },
  babyBadgeText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    fontWeight: '700',
    color: '#6D4AFF',
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 26,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.3,
    marginTop: 4,
  },
  subtitle: {
    fontFamily: FONTS.semi,
    fontSize: 14,
    color: THEME.ink2,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  panel: {
    backgroundColor: THEME.surface,
    borderRadius: 26,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  fieldLabel: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.ink2,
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
  pinToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  pinToggleText: {
    fontFamily: FONTS.semi,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.ink2,
  },
  footer: {
    backgroundColor: THEME.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: THEME.hairline,
    paddingHorizontal: 20,
    paddingVertical: 14,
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
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  ctaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
