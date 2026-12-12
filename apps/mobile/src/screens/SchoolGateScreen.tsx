import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Text, TextInput } from '../i18n';
import { BakiBuddy, BakiSpeechBubble } from '../components/BakiBuddy';
import { BrandWordmark } from '../components/BrandMark';
import { FlatIcon } from '../components/FlatIcons';
import { haptic, PressableScale, Reveal } from '../components/motion';
import { verifySchoolCode } from '../services/schoolAccess';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';

/**
 * Puerta privada del colegio (se pide UNA sola vez por dispositivo cuando `SCHOOL_ACCESS_CODE` está activo).
 * Diseño 100% limpio Baki: sin distracciones, sin subtítulos innecesarios, alto contraste AAA.
 */
export function SchoolGateScreen({
  schoolName,
  onUnlocked,
}: {
  schoolName?: string;
  onUnlocked: (resolvedSchoolName?: string) => void;
}) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 860;
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mood, setMood] = useState<'happy' | 'angry' | 'celebrate'>('happy');

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await verifySchoolCode(code);
    setBusy(false);
    if (res.ok) {
      haptic('success');
      setMood('celebrate');
      setTimeout(() => onUnlocked(res.schoolName), 320);
    } else {
      haptic('error');
      setMood('angry');
      setError(res.error || 'Código incorrecto.');
    }
  };

  if (isDesktop) {
    return (
      <KeyboardAvoidingView style={styles.desktopSplit} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.desktopLeft}>
          <Reveal index={0} style={styles.header}>
            <BrandWordmark size={46} />
          </Reveal>
          <Reveal index={1} style={styles.hero}>
            <BakiSpeechBubble
              text={
                error
                  ? 'Ese código no coincide… revisa con tu profe'
                  : schoolName
                    ? `¡Hola! Escribe el código de ${schoolName}`
                    : '¡Hola! Escribe el código de tu colegio'
              }
              pointer="bottom"
              style={{ maxWidth: 320, marginBottom: 8 }}
            />
            <View style={styles.desktopHalo}>
              <BakiBuddy
                shapeId="chocoramo"
                colorOverride="#6D4AFF"
                stage="egg"
                mood={mood}
                state={mood === 'celebrate' ? 'celebrate' : 'greet'}
                size={180}
                showVoiceDots={false}
              />
            </View>
          </Reveal>
        </View>

        <View style={styles.desktopRight}>
          <Reveal index={2} style={styles.desktopFormBox}>
            <View style={styles.labelRow}>
              <View style={[styles.lockBadge, { width: 48, height: 48, borderRadius: 16 }]}>
                <FlatIcon name="lock" size={20} color="#6D4AFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { fontSize: 26 }]}>Acceso del colegio</Text>
                <Text style={[styles.hint, { fontSize: 14.5 }]}>Solo te lo pedimos una vez en este dispositivo.</Text>
              </View>
            </View>

            <TextInput
              value={code}
              onChangeText={(t) => {
                setCode(t);
                if (error) setError(null);
                if (mood === 'angry') setMood('happy');
              }}
              placeholder="Ej. BAKI2026"
              placeholderTextColor={THEME.ink3}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={() => void submit()}
              style={[styles.input, { paddingVertical: 18, fontSize: 20 }]}
              accessibilityLabel="Código de acceso del colegio"
            />

            {error ? (
              <View style={styles.errorPill}>
                <FlatIcon name="close-circle" size={16} color={THEME.red} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <PressableScale
              onPress={() => void submit()}
              disabled={busy || !code.trim()}
              scaleTo={0.98}
              hapticKind="medium"
              style={[styles.cta, { paddingVertical: 18 }, (busy || !code.trim()) && { opacity: 0.5 }]}
            >
              <Text style={[styles.ctaText, { fontSize: 17 }]}>{busy ? 'Verificando…' : 'Entrar a Baki'}</Text>
              <FlatIcon name="arrow-right" size={18} color="#FFFFFF" />
            </PressableScale>
          </Reveal>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Reveal index={0} style={styles.header}>
          <BrandWordmark size={34} />
        </Reveal>

        <Reveal index={1} style={styles.hero}>
          <BakiSpeechBubble
            text={
              error
                ? 'Ese código no coincide… revisa con tu profe'
                : schoolName
                  ? `¡Hola! Escribe el código de ${schoolName}`
                  : '¡Hola! Escribe el código de tu colegio'
            }
            pointer="bottom"
            style={{ maxWidth: 270, marginBottom: 4 }}
          />
          <BakiBuddy
            shapeId="chocoramo"
            colorOverride="#6D4AFF"
            stage="egg"
            mood={mood}
            state={mood === 'celebrate' ? 'celebrate' : 'greet'}
            size={128}
            showVoiceDots={false}
          />
        </Reveal>

        <Reveal index={2} style={styles.card}>
          <View style={styles.labelRow}>
            <View style={styles.lockBadge}>
              <FlatIcon name="lock" size={16} color="#6D4AFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Acceso del colegio</Text>
              <Text style={styles.hint}>Solo te lo pedimos una vez en este dispositivo.</Text>
            </View>
          </View>

          <TextInput
            value={code}
            onChangeText={(t) => {
              setCode(t);
              if (error) setError(null);
              if (mood === 'angry') setMood('happy');
            }}
            placeholder="Ej. BAKI2026"
            placeholderTextColor={THEME.ink3}
            autoCapitalize="characters"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={() => void submit()}
            style={styles.input}
            accessibilityLabel="Código de acceso del colegio"
          />

          {error ? (
            <View style={styles.errorPill}>
              <FlatIcon name="close-circle" size={16} color={THEME.red} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          ) : null}

          <PressableScale
            onPress={() => void submit()}
            disabled={busy || !code.trim()}
            scaleTo={0.97}
            hapticKind="medium"
            style={[styles.cta, (busy || !code.trim()) && { opacity: 0.5 }]}
          >
            <Text style={styles.ctaText}>{busy ? 'Verificando…' : 'Entrar a Baki'}</Text>
            <FlatIcon name="arrow-right" size={18} color="#FFFFFF" />
          </PressableScale>
        </Reveal>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  inner: {
    width: '100%',
    maxWidth: 400,
    alignItems: 'center',
    gap: 18,
  },
  header: {
    alignItems: 'center',
  },
  hero: {
    alignItems: 'center',
    gap: 4,
  },
  card: {
    width: '100%',
    backgroundColor: THEME.surface,
    borderRadius: 28,
    padding: 20,
    gap: 14,
    borderWidth: 1,
    borderColor: THEME.hairline,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  lockBadge: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: FONTS.displayBold,
    fontSize: 19,
    fontWeight: '700',
    color: THEME.ink,
  },
  hint: {
    fontFamily: FONTS.semi,
    fontSize: 12.5,
    color: THEME.ink2,
    marginTop: 2,
  },
  input: {
    backgroundColor: THEME.fill,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontFamily: FONTS.extraBold,
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
    color: THEME.ink,
  },
  errorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: PASTEL.blush,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
  },
  errorText: {
    flex: 1,
    fontFamily: FONTS.bold,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.red,
  },
  cta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#6D4AFF',
    borderRadius: RADIUS.pill,
    paddingVertical: 16,
    paddingHorizontal: 22,
  },
  desktopSplit: {
    flex: 1,
    flexDirection: 'row',
    width: '100%',
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  desktopLeft: {
    flex: 1.05,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    gap: 24,
  },
  desktopHalo: {
    width: 228,
    height: 228,
    borderRadius: 114,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopRight: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 48,
  },
  desktopFormBox: {
    width: '100%',
    maxWidth: 440,
    gap: 18,
  },
  ctaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
