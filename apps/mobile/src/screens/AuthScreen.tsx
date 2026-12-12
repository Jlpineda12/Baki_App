import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import type { BakiShapeId, PracticeLevel } from '@lingopulse/shared';
import { resolveBakiShape } from '@lingopulse/shared';
import { Text } from '../i18n';
import { useAppState } from '../context/AppStateContext';
import { useGame } from '../context/GameContext';
import { BakiBuddy, BakiMiniShape } from '../components/BakiBuddy';
import { BakiWordmarkSvg } from '../components/BrandMark';
import { haptic, PressableScale } from '../components/motion';
import { DEFAULT_PET, type PetConfig } from '../game/pet';
import { sayEnglish, speakNeural } from '../services/neuralTts';
import { FONTS, PASTEL, RADIUS, THEME } from '../theme/colors';
import { LoginStep } from './auth/LoginStep';
import { PetQuickPicker } from './auth/PetQuickPicker';
import { PlacementTestView } from './auth/PlacementTestView';

const NATIVE = Platform.OS !== 'web';
type AuthView = 'landing' | 'login' | 'pet' | 'level';

const ORBIT_FRIENDS: Array<{ id: BakiShapeId; top: number; side: 'left' | 'right'; inset: number; size: number; delay: number }> = [
  { id: 'arepa', top: 18, side: 'left', inset: 22, size: 50, delay: 0 },
  { id: 'dona', top: 26, side: 'right', inset: 20, size: 52, delay: 380 },
  { id: 'tinto', top: 148, side: 'left', inset: 14, size: 48, delay: 720 },
  { id: 'croissant', top: 152, side: 'right', inset: 16, size: 50, delay: 1100 },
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
  const { width } = useWindowDimensions();
  const isDesktop = width >= 860;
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

  const pet: PetConfig = { ...draft, name: petName.trim() || 'Baki', customNamed: Boolean(petName.trim()) };

  const finish = (lvl: PracticeLevel) => {
    setRegisterError(null);
    const name = playerName.trim() || (accounts.length ? `Estudiante ${accounts.length + 1}` : 'Estudiante');
    const res = registerAccount({
      playerName: name,
      handle: `@${name.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'estudiante'}`,
      pin: pin.trim(),
      level: lvl,
      pet,
    });
    if (!res.ok) {
      setRegisterError(res.error ?? 'No se pudo crear tu perfil.');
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
        onChangePlayerName={setPlayerName}
        pin={pin}
        onChangePin={setPin}
        onSpeak={(text, _pitch, rate) =>
          void speakNeural(text, locale, { style: 'cheerful', pitch: 1, rate, character: draft.bakiShape })
        }
        onBack={() => setView('landing')}
        onNext={() => {
          haptic('select');
          setView('level');
        }}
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
        onFinish={finish}
        error={registerError}
        speak={(text) => sayEnglish(text, locale)}
      />
    );
  }

  if (isDesktop) {
    return (
      <View style={[local.root, local.desktopRoot]}>
        <View style={local.desktopCard}>
          <View style={local.desktopVisualPane}>
            <View style={local.stageOrbit}>
              {ORBIT_FRIENDS.map((f) => (
                <FloatingFriend
                  key={f.id}
                  shapeId={f.id}
                  size={f.size}
                  delay={f.delay}
                  style={{
                    position: 'absolute',
                    top: f.top,
                    ...(f.side === 'left' ? { left: f.inset } : { right: f.inset }),
                  }}
                />
              ))}
              <View style={[local.centerHalo, { backgroundColor: '#FFFFFF' }]}>
                <BakiBuddy
                  shapeId="chocoramo"
                  colorOverride="#181920"
                  config={{ accessory: 'candle', eyeStyle: 'round' }}
                  state="idle"
                  mood="happy"
                  size={168}
                />
              </View>
            </View>
          </View>

          <View style={local.desktopCopyPane}>
            <View style={{ alignItems: 'flex-start', gap: 14 }}>
              <BakiWordmarkSvg height={50} />
              <Text style={local.desktopHeadline}>Aprende inglés 5 minutos al día con tu compañero</Text>
              <Text style={local.desktopSub}>
                Tu cuenta se sincroniza entre celular y computador con tu @usuario y PIN.
              </Text>
            </View>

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
                  top: f.top,
                  ...(f.side === 'left' ? { left: f.inset } : { right: f.inset }),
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
  desktopRoot: {
    backgroundColor: '#F3F1F8',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  desktopCard: {
    width: '100%',
    maxWidth: 880,
    minHeight: 490,
    backgroundColor: '#FFFFFF',
    borderRadius: 36,
    borderWidth: 1.5,
    borderColor: '#E8E5F0',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  desktopVisualPane: {
    flex: 1,
    backgroundColor: PASTEL.violet,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  desktopCopyPane: {
    flex: 1,
    padding: 44,
    justifyContent: 'space-between',
    gap: 28,
  },
  desktopHeadline: {
    fontFamily: FONTS.displayBold,
    fontSize: 28,
    lineHeight: 35,
    fontWeight: '700',
    color: THEME.ink,
  },
  desktopSub: {
    fontFamily: FONTS.semi,
    fontSize: 15,
    lineHeight: 22,
    color: THEME.ink2,
  },
});
