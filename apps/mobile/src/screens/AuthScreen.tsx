import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { open186 } from '../services/brand186';
import type { BakiShapeId, PracticeLevel } from '@lingopulse/shared';
import { resolveBakiShape } from '@lingopulse/shared';
import { Text } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiMiniShape } from '../components/BakiBuddy';
import { BakiWordmarkSvg } from '../components/BrandMark';
import { haptic, PressableScale } from '../components/motion';
import { DEFAULT_PET, type PetConfig } from '../game/pet';
import { cloudCheckAvailability } from '../services/cloudSync';
import { sayEnglish, speakNeural } from '../services/neuralTts';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';
import { LoginStep } from './auth/LoginStep';
import { PetQuickPicker } from './auth/PetQuickPicker';
import { PlacementTestView } from './auth/PlacementTestView';

const NATIVE = Platform.OS !== 'web';
type AuthView = 'landing' | 'login' | 'pet' | 'level';

const ORBIT_FRIENDS: Array<{ id: BakiShapeId; topPct: `${number}%`; side: 'left' | 'right'; insetPct: `${number}%`; size: number; delay: number }> = [
  { id: 'arepa', topPct: '10%', side: 'left', insetPct: '8%', size: 52, delay: 0 },
  { id: 'dona', topPct: '13%', side: 'right', insetPct: '7%', size: 54, delay: 380 },
  { id: 'tinto', topPct: '66%', side: 'left', insetPct: '6%', size: 50, delay: 720 },
  { id: 'croissant', topPct: '68%', side: 'right', insetPct: '7%', size: 52, delay: 1100 },
];

function FloatingFriend({
  shapeId,
  size,
  delay,
  style,
}: {
  shapeId: BakiShapeId;
  size: number;
  delay: number;
  style: object;
}) {
  const bob = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(bob, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
        Animated.timing(bob, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [bob, delay]);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        style,
        {
          opacity: 0.94,
          transform: [
            { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -9] }) },
            { rotate: bob.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '4deg'] }) },
          ],
        },
      ]}
    >
      <BakiMiniShape shapeId={shapeId} size={size} />
    </Animated.View>
  );
}

/**
 * Pantalla de bienvenida cero distracciones (inspirada directamente en Ahead + Duolingo + Paired):
 * - Fondo limpio (#FAF9F6) sin selectores ni ruido visual.
 * - Escena central animada en bucle suave con Baki principal y amigos flotando alrededor.
 * - Logotipo curvo "baki" + una frase clara + 2 únicos botones (Empezar / Ya tengo una cuenta).
 */
export function AuthScreen() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= 860;
  const isLargeDesktop = width >= 1280;
  const { accounts, registerAccount } = useGame();
  const { locale } = useAppState();

  const [view, setView] = useState<AuthView>('landing');
  const [draft, setDraft] = useState<PetConfig>(() => ({
    ...DEFAULT_PET,
    bakiShape: 'chocoramo',
    bodyColor: resolveBakiShape('chocoramo').defaultColor,
    eyeStyle: 'round',
    accessory: 'candle',
  }));
  const [petName, setPetName] = useState('Baki');
  const [playerName, setPlayerName] = useState('');
  const [pin, setPin] = useState('');
  const [level, setLevel] = useState<PracticeLevel>('A1');
  const [registerError, setRegisterError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [checkingProfile, setCheckingProfile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const pet: PetConfig = { ...draft, name: petName.trim() || 'Baki', customNamed: Boolean(petName.trim()) };

  const deriveHandle = (name: string) => `@${name.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'estudiante'}`;

  const handleProfileNext = async () => {
    const cleanName = playerName.trim();
    const cleanHandle = deriveHandle(cleanName);
    setProfileError(null);
    const localDup = accounts.find(
      (a) =>
        a.handle.toLowerCase() === cleanHandle.toLowerCase() ||
        a.playerName.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (localDup) {
      setProfileError(`Ya existe "${localDup.playerName}" (${localDup.handle}). Elige otro nombre o inicia sesión.`);
      haptic('error');
      return;
    }
    setCheckingProfile(true);
    const check = await cloudCheckAvailability(cleanHandle, cleanName);
    setCheckingProfile(false);
    if (check.ok && !check.data.available) {
      setProfileError(check.data.error || `El usuario ${cleanHandle} ya está en uso. Elige otro nombre.`);
      haptic('error');
      return;
    }
    haptic('select');
    setView('level');
  };

  const finish = async (lvl: PracticeLevel) => {
    if (submitting) return;
    setRegisterError(null);
    setSubmitting(true);
    const name = playerName.trim() || (accounts.length ? `Estudiante ${accounts.length + 1}` : 'Estudiante');
    const res = await registerAccount({
      playerName: name,
      handle: deriveHandle(name),
      pin: pin.trim(),
      level: lvl,
      pet,
    });
    setSubmitting(false);
    if (!res.ok) {
      setRegisterError(res.error ?? 'No se pudo crear tu perfil.');
      haptic('error');
      return;
    }
    haptic('success');
  };

  if (view === 'login') {
    return <LoginStep fallbackPet={pet} onBack={() => setView('landing')} onCreateNew={() => setView('pet')} />;
  }
  if (view === 'pet') {
    return (
      <PetQuickPicker
        draft={draft}
        onChangeDraft={setDraft}
        petName={petName}
        onChangePetName={setPetName}
        playerName={playerName}
        onChangePlayerName={(n) => {
          setPlayerName(n);
          if (profileError) setProfileError(null);
        }}
        pin={pin}
        onChangePin={setPin}
        onSpeak={(text, _pitch, rate) =>
          void speakNeural(text, locale, { style: 'cheerful', pitch: 1, rate, character: draft.bakiShape })
        }
        onBack={() => setView('landing')}
        onNext={() => void handleProfileNext()}
        profileError={profileError}
        checkingProfile={checkingProfile}
      />
    );
  }
  if (view === 'level') {
    return (
      <PlacementTestView
        pet={pet}
        level={level}
        onChangeLevel={setLevel}
        onBack={() => setView('pet')}
        onFinish={(lvl) => void finish(lvl)}
        error={registerError}
        speak={(text) => sayEnglish(text, locale)}
      />
    );
  }

  if (isDesktop) {
    const heroSize = isLargeDesktop ? 228 : 186;
    const haloSize = isLargeDesktop ? 276 : 228;
    const friendScale = isLargeDesktop ? 1.32 : 1.12;
    return (
      <View style={[local.root, local.desktopFullSplit]}>
        {/* Mitad izquierda a pantalla completa con escena animada de Bakis */}
        <View style={local.desktopVisualPane}>
          <View style={[local.desktopOrbitStage, { maxWidth: isLargeDesktop ? 560 : 440, height: Math.min(460, Math.max(320, height * 0.54)) }]}>
            {ORBIT_FRIENDS.map((f) => (
              <FloatingFriend
                key={f.id}
                shapeId={f.id}
                size={Math.round(f.size * friendScale)}
                delay={f.delay}
                style={{
                  position: 'absolute',
                  top: f.topPct,
                  ...(f.side === 'left' ? { left: f.insetPct } : { right: f.insetPct }),
                }}
              />
            ))}
            <View
              style={[
                local.centerHalo,
                {
                  width: haloSize,
                  height: haloSize,
                  borderRadius: haloSize / 2,
                  backgroundColor: '#FFFFFF',
                },
              ]}
            >
              <BakiBuddy
                shapeId="chocoramo"
                colorOverride="#181920"
                config={{ accessory: 'candle', eyeStyle: 'round' }}
                state="idle"
                mood="happy"
                size={heroSize}
              />
            </View>
          </View>

          <View style={local.desktopFeatureStrip}>
            <View style={local.desktopFeatureChip}>
              <Text style={local.desktopFeatureText}>A1 → C2</Text>
            </View>
            <View style={local.desktopFeatureChip}>
              <Text style={local.desktopFeatureText}>Pronunciación IA</Text>
            </View>
            <View style={local.desktopFeatureChip}>
              <Text style={local.desktopFeatureText}>Duelos 1v1</Text>
            </View>
          </View>
        </View>

        {/* Mitad derecha a pantalla completa con marca y acciones */}
        <View style={local.desktopCopyPane}>
          <View style={local.desktopCopyInner}>
            <View style={{ alignItems: 'flex-start', gap: 18 }}>
              <BakiWordmarkSvg height={isLargeDesktop ? 62 : 52} />
              <Text style={[local.desktopHeadline, isLargeDesktop && local.desktopHeadlineLarge]}>
                Aprende inglés 5 minutos al día con tu compañero
              </Text>
              <Text style={[local.desktopSub, isLargeDesktop && { fontSize: 17, lineHeight: 26 }]}>
                Tu cuenta se sincroniza entre celular y computador con tu @usuario y PIN.
              </Text>
            </View>

            <View style={local.desktopCtaStack}>
              <PressableScale
                onPress={() => {
                  haptic('medium');
                  setView('pet');
                }}
                scaleTo={0.98}
                style={[local.primaryCta, local.desktopCtaBtn]}
              >
                <Text style={[local.primaryCtaText, { fontSize: 18 }]}>Empezar</Text>
              </PressableScale>

              <PressableScale
                onPress={() => {
                  haptic('select');
                  setView('login');
                }}
                scaleTo={0.98}
                style={[local.secondaryCta, local.desktopCtaBtn]}
              >
                <Text style={[local.secondaryCtaText, { fontSize: 17 }]}>
                  {accounts.length > 0 ? `Ya tengo una cuenta (${accounts.length})` : 'Ya tengo una cuenta'}
                </Text>
              </PressableScale>
            </View>

            <PressableScale
              onPress={open186}
              style={local.desktopBrandFoot}
              accessibilityRole="link"
              accessibilityLabel="Hecho por 186. Abrir la página de 186"
            >
              <Text style={local.desktopBrandFootText}>Hecho por</Text>
              <View style={local.badge186}>
                <Text style={local.badge186Num}>186</Text>
                <View style={local.badge186Bar} />
              </View>
            </PressableScale>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={local.root}>
      <View style={local.container}>
        {/* Escena central animada en bucle suave (cero botones ni distracciones) */}
        <View style={local.heroZone}>
          <View style={local.stageOrbit}>
            {ORBIT_FRIENDS.map((f) => (
              <FloatingFriend
                key={f.id}
                shapeId={f.id}
                size={f.size}
                delay={f.delay}
                style={{
                  position: 'absolute',
                  top: f.topPct,
                  ...(f.side === 'left' ? { left: f.insetPct } : { right: f.insetPct }),
                }}
              />
            ))}

            {/* Baki principal respirando en bucle */}
            <View style={local.centerHalo}>
              <BakiBuddy
                shapeId="chocoramo"
                colorOverride="#181920"
                config={{ accessory: 'candle', eyeStyle: 'round' }}
                state="idle"
                mood="happy"
                size={164}
              />
            </View>
          </View>

          <View style={local.brandCopy}>
            <BakiWordmarkSvg height={44} />
            <Text style={local.tagline}>Aprende inglés 5 minutos al día con tu compañero</Text>
          </View>
        </View>

        {/* Dos únicas acciones limpias abajo (estilo Ahead / Duolingo) */}
        <View style={local.ctaStack}>
          <PressableScale
            onPress={() => {
              haptic('medium');
              setView('pet');
            }}
            scaleTo={0.97}
            style={local.primaryCta}
          >
            <Text style={local.primaryCtaText}>Empezar</Text>
          </PressableScale>

          <PressableScale
            onPress={() => {
              haptic('select');
              setView('login');
            }}
            scaleTo={0.98}
            style={local.secondaryCta}
          >
            <Text style={local.secondaryCtaText}>
              {accounts.length > 0 ? `Ya tengo una cuenta (${accounts.length})` : 'Ya tengo una cuenta'}
            </Text>
          </PressableScale>
        </View>
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 26,
    paddingTop: 42,
    paddingBottom: 34,
  },
  heroZone: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  stageOrbit: {
    width: '100%',
    maxWidth: 340,
    height: 230,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerHalo: {
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandCopy: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
  },
  tagline: {
    fontFamily: FONTS.semi,
    fontSize: 16.5,
    lineHeight: 24,
    color: THEME.ink2,
    textAlign: 'center',
    maxWidth: 290,
  },
  ctaStack: {
    width: '100%',
    gap: 10,
  },
  primaryCta: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 17,
    borderRadius: RADIUS.pill,
    backgroundColor: '#6D4AFF',
  },
  primaryCtaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 16.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  secondaryCta: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: RADIUS.pill,
    backgroundColor: PASTEL.violet,
  },
  secondaryCtaText: {
    fontFamily: FONTS.extraBold,
    fontSize: 15.5,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  desktopFullSplit: {
    flexDirection: 'row',
    width: '100%',
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  desktopVisualPane: {
    flex: 1.08,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingVertical: 36,
    gap: 28,
  },
  desktopOrbitStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  desktopFeatureStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  desktopFeatureChip: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: RADIUS.pill,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: 'rgba(109,74,255,0.14)',
  },
  desktopFeatureText: {
    fontFamily: FONTS.extraBold,
    fontSize: 13.5,
    fontWeight: '800',
    color: '#6D4AFF',
  },
  desktopCopyPane: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 48,
    paddingVertical: 40,
  },
  desktopCopyInner: {
    width: '100%',
    maxWidth: 480,
    gap: 34,
  },
  desktopHeadline: {
    fontFamily: FONTS.displayBold,
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700',
    color: THEME.ink,
    letterSpacing: -0.4,
  },
  desktopHeadlineLarge: {
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -0.6,
  },
  desktopSub: {
    fontFamily: FONTS.semi,
    fontSize: 16,
    lineHeight: 24,
    color: THEME.ink2,
  },
  desktopCtaStack: {
    width: '100%',
    gap: 12,
  },
  desktopCtaBtn: {
    paddingVertical: 19,
  },
  desktopBrandFoot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 6,
  },
  desktopBrandFootText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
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
});
