import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useFonts } from 'expo-font';
import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import {
  Nunito_500Medium,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
} from '@expo-google-fonts/nunito';
import { AppStateProvider } from './src/context/AppStateContext';
import { GameProvider, useGame, type Screen } from './src/context/GameContext';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackScreenProps } from '@react-navigation/native-stack';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { stopAllAudio } from './src/services/neuralTts';
import { navigationRef, type RootStackParamList } from './src/navigation/navigationRef';
import { CompanionTraveler, RewardToast, TabBar, TopBar } from './src/components/AppChrome';
import { DuelInviteBanner } from './src/components/DuelInviteBanner';
import { DesktopRightRail, DesktopSidebar } from './src/components/DesktopChrome';
import { PaperTextureOverlay } from './src/components/TexturedBackdrop';
import { SplashScreen } from './src/components/SplashScreen';
import { GrowthCelebration } from './src/components/GrowthCelebration';
import { TutorialOverlay } from './src/components/TutorialOverlay';
import { AiConsentModal } from './src/components/AiConsentModal';
import { PrivacyScreen, SettingsScreen } from './src/screens/SettingsScreen';
import { StreakCelebration } from './src/components/FireStreakCard';
import { scheduleReminders } from './src/services/reminders';
import { preloadSfx } from './src/services/sfx';
import { AuthScreen } from './src/screens/AuthScreen';
import { SchoolGateScreen } from './src/screens/SchoolGateScreen';
import { checkSchoolAccess, type SchoolGateState } from './src/services/schoolAccess';
import { HomeScreen } from './src/screens/HomeScreen';
import { DailyScreen } from './src/screens/DailyScreen';
import { PracticeHubScreen } from './src/screens/PracticeHubScreen';
import { CompiteScreen } from './src/screens/CompiteScreen';
import { PetScreen } from './src/screens/PetScreen';
import { SpeakingScreen } from './src/screens/SpeakingScreen';
import { ListeningScreen } from './src/screens/ListeningScreen';
import { ReadingScreen } from './src/screens/ReadingScreen';
import { WritingScreen } from './src/screens/WritingScreen';
import { LessonScreen } from './src/screens/LessonScreen';
import { MinigameScreen } from './src/screens/MinigameScreen';
import { EventScreen } from './src/screens/EventScreen';
import { LeagueScreen } from './src/screens/LeagueScreen';
import { UnitScreen } from './src/screens/UnitScreen';
import { MistakeVaultScreen } from './src/screens/MistakeVaultScreen';
import { DuelScreen } from './src/screens/DuelScreen';
import { THEME } from './src/theme/colors';
import { setUiLanguage } from './src/i18n';
import { uiLanguageFor } from '@lingopulse/shared';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { installCrashGuard } from './src/services/crashGuard';

installCrashGuard();

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent =
    'html,body,#root{height:100%;height:100dvh;min-height:100dvh;width:100%;margin:0;padding:0;overflow:hidden;overscroll-behavior:none;background:#FAF9F6}' +
    'body{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;-webkit-tap-highlight-color:transparent}' +
    '::selection{background:rgba(109,74,255,0.18);color:#181920}' +
    'input,textarea{outline:none;transition:border-color 0.16s ease,box-shadow 0.16s ease}' +
    'input:focus,textarea:focus{box-shadow:0 0 0 3px rgba(109,74,255,0.16)}' +
    '[role="button"],[role="tab"],button{cursor:pointer;user-select:none;transition:transform 0.16s cubic-bezier(0.22,1,0.36,1),filter 0.14s ease,box-shadow 0.18s ease}' +
    '@media (hover:hover){[role="button"]:hover,[role="tab"]:hover,button:hover{filter:brightness(0.985)}}' +
    '[role="button"]:focus-visible,[role="tab"]:focus-visible,button:focus-visible{outline:2.5px solid #6D4AFF;outline-offset:2px}' +
    '::-webkit-scrollbar{width:7px;height:7px}' +
    '::-webkit-scrollbar-track{background:transparent}' +
    '::-webkit-scrollbar-thumb{background:rgba(24,25,32,0.14);border-radius:999px}' +
    '::-webkit-scrollbar-thumb:hover{background:rgba(24,25,32,0.26)}';
  document.head.appendChild(style);
}

/** Pantalla de detalle (se apila sobre las pestañas). */
function DetailContent({ screen }: { screen: Screen }) {
  switch (screen.name) {
    case 'speaking':
      return <SpeakingScreen topicId={screen.topicId} />;
    case 'listening':
      return <ListeningScreen trackId={screen.trackId} />;
    case 'reading':
      return <ReadingScreen passageId={screen.passageId} />;
    case 'writing':
      return <WritingScreen promptId={screen.promptId} custom={screen.custom} />;
    case 'lesson':
      return <LessonScreen />;
    case 'minigame':
      return <MinigameScreen initialGame={screen.game} />;
    case 'event':
      return <EventScreen />;
    case 'league':
      return <LeagueScreen />;
    case 'unit':
      return <UnitScreen unitId={screen.unitId} />;
    case 'mistakes':
      return <MistakeVaultScreen />;
    case 'duel':
      return <DuelScreen initialDuelId={screen.duelId} />;
    case 'settings':
      return <SettingsScreen />;
    case 'privacy':
      return <PrivacyScreen />;
    default:
      return null;
  }
}

function TabContent() {
  const { tab } = useGame();
  if (tab === 'daily') return <DailyScreen />;
  if (tab === 'practice') return <PracticeHubScreen />;
  if (tab === 'compete') return <CompiteScreen />;
  if (tab === 'pet') return <PetScreen />;
  return <HomeScreen />;
}

/** Marco común: lienzo limpio, desplazamiento vertical y ancho máximo legible (adaptado a móvil y escritorio). */
function ScreenFrame({ children, fullScreen = false }: { children: React.ReactNode; fullScreen?: boolean }) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const isUltraWide = width >= 1440;
  return (
    <View style={{ flex: 1, backgroundColor: fullScreen && isDesktop ? '#F3F1F8' : THEME.bg }}>
      <ScrollView
        style={{ flex: 1, backgroundColor: 'transparent' }}
        contentContainerStyle={[
          styles.scrollContent,
          isDesktop && (isUltraWide ? styles.ultraWideScrollPad : styles.desktopScrollPad),
          fullScreen && { paddingBottom: 36 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.maxWidth,
            isDesktop && (fullScreen ? styles.detailDesktopCard : styles.desktopMaxWidth),
          ]}
        >
          {children}
        </View>
      </ScrollView>
    </View>
  );
}

const Stack = createNativeStackNavigator<RootStackParamList>();

function TabsRoute() {
  const { tab, setTab, currentAccount } = useGame();
  const goHome = () => setTab('home');
  const scrollKey = `${currentAccount?.id}-tab-${tab}`;
  // Android: "Atrás" en una pestaña secundaria vuelve a Inicio en vez de cerrar la app.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (navigationRef.isReady() && navigationRef.canGoBack()) return false;
      if (tab !== 'home') {
        setTab('home');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [tab, setTab]);
  return (
    <ScreenFrame key={scrollKey}>
      <ScreenTransition transitionKey={scrollKey}>
        <ErrorBoundary variant="screen" name={`pestaña ${tab}`} resetKey={scrollKey} onExit={tab === 'home' ? undefined : goHome}>
          <TabContent />
        </ErrorBoundary>
      </ScreenTransition>
    </ScreenFrame>
  );
}

function DetailRoute({ route }: NativeStackScreenProps<RootStackParamList, 'screen'>) {
  const { goBack } = useGame();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const screen = route.params?.screen ?? { name: 'tabs' };
  if (screen.name === 'unit') {
    return (
      <View style={[styles.unitViewport, isDesktop && styles.unitDesktopBg]}>
        <View style={[styles.unitInner, isDesktop && styles.unitDesktopCard]}>
          <ErrorBoundary variant="screen" name={`pantalla ${screen.name}`} resetKey={route.key} onExit={goBack}>
            <DetailContent screen={screen} />
          </ErrorBoundary>
        </View>
      </View>
    );
  }
  return (
    <ScreenFrame fullScreen>
      <ErrorBoundary variant="screen" name={`pantalla ${screen.name}`} resetKey={route.key} onExit={goBack}>
        <DetailContent screen={screen} />
      </ErrorBoundary>
    </ScreenFrame>
  );
}

const navTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: THEME.bg, card: THEME.bg },
};

/** Transición elástica y fluida entre pantallas (fade + deslizamiento + micro-escala estilo Ahead/Headspace). */
function ScreenTransition({
  transitionKey,
  children,
}: {
  transitionKey: string;
  children: React.ReactNode;
}) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0);
    Animated.spring(v, {
      toValue: 1,
      friction: 9,
      tension: 76,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [transitionKey, v]);
  return (
    <Animated.View
      style={{
        opacity: v.interpolate({ inputRange: [0, 0.45, 1], outputRange: [0, 0.85, 1] }),
        transform: [
          {
            translateY: v.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
          {
            scale: v.interpolate({
              inputRange: [0, 1],
              outputRange: [0.985, 1],
            }),
          },
        ],
      }}
    >
      {children}
    </Animated.View>
  );
}

function Shell() {
  const { ready, currentAccount, progress, pet, streakView, syncNavigation, screen, tab } = useGame();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;
  const isWideDesktop = width >= 1220;
  const [splashDone, setSplashDone] = useState(false);

  // Al cambiar de pestaña o pantalla, cancela de inmediato cualquier audio previo para evitar solapamientos.
  useEffect(() => {
    stopAllAudio();
  }, [tab, screen]);
  const [schoolGate, setSchoolGate] = useState<SchoolGateState>({
    checking: true,
    required: false,
    unlocked: false,
    schoolName: '',
  });
  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_500Medium,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  useEffect(() => {
    let alive = true;
    void checkSchoolAccess().then((res) => {
      if (alive) setSchoolGate({ checking: false, ...res });
    });
    return () => {
      alive = false;
    };
  }, []);

  const appReady = ready && !schoolGate.checking && (fontsLoaded || Boolean(fontError));

  // A1–A2: la app explica en español. B1 en adelante: toda la app en inglés.
  // El registro y el test de ubicación van en español (aún no se conoce el nivel real).
  const uiLang = progress.onboarded ? uiLanguageFor(progress.level) : 'es';
  useLayoutEffect(() => {
    setUiLanguage(uiLang);
  }, [uiLang]);

  // Audio nativo: suena aunque el iPhone esté en silencio y deja listos los efectos.
  useEffect(() => {
    preloadSfx();
  }, []);

  // Reprograma los recordatorios de la mascota cuando cambia la racha o el día practicado.
  const reminders = progress.reminders;
  useEffect(() => {
    if (!reminders?.enabled) return;
    scheduleReminders({
      enabled: true,
      hour: reminders.hour,
      petName: pet.name,
      streak: streakView.streak,
      practicedToday: streakView.activeToday,
    });
  }, [reminders?.enabled, reminders?.hour, pet.name, streakView.streak, streakView.activeToday, uiLang]);

  // Pantalla de carga vibrante estilo Paired / Ahead
  if (!appReady || !splashDone) {
    return (
      <>
        <StatusBar barStyle="light-content" backgroundColor="#6D4AFF" />
        <SplashScreen ready={appReady} petSpecies={pet.species} onFinish={() => setSplashDone(true)} />
      </>
    );
  }

  if (schoolGate.required && !schoolGate.unlocked) {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={THEME.bg} />
        <ErrorBoundary variant="screen" name="acceso">
          <SchoolGateScreen
            schoolName={schoolGate.schoolName}
            onUnlocked={(name) =>
              setSchoolGate((prev) => ({
                ...prev,
                unlocked: true,
                schoolName: name || prev.schoolName,
              }))
            }
          />
        </ErrorBoundary>
      </>
    );
  }

  if (!currentAccount || !progress.onboarded) {
    return (
      <>
        <StatusBar barStyle="dark-content" backgroundColor={THEME.bg} />
        <ErrorBoundary variant="screen" name="registro">
          <AuthScreen />
        </ErrorBoundary>
      </>
    );
  }

  const isFullScreenFocus = screen.name !== 'tabs';
  const showDesktopChrome = isDesktop && !isFullScreenFocus;

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" backgroundColor={THEME.bg} />
      <View style={{ flex: 1, flexDirection: showDesktopChrome ? 'row' : 'column' }}>
        {showDesktopChrome ? (
          <ErrorBoundary name="barra lateral escritorio" fallback={null}>
            <DesktopSidebar />
          </ErrorBoundary>
        ) : null}

        <View style={{ flex: 1, minWidth: 0 }}>
          <NavigationContainer
            key={currentAccount.id}
            ref={navigationRef}
            theme={navTheme}
            documentTitle={{ formatter: () => 'Baki — Aprende inglés en 5 minutos' }}
            onReady={syncNavigation}
            onStateChange={syncNavigation}
          >
            {!isFullScreenFocus && !isDesktop ? (
              <ErrorBoundary name="barra superior" fallback={null}>
                <TopBar />
              </ErrorBoundary>
            ) : null}
            <View style={{ flex: 1 }}>
              <Stack.Navigator
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: THEME.bg },
                  animation: 'slide_from_right',
                  gestureEnabled: true,
                  fullScreenGestureEnabled: true,
                }}
              >
                <Stack.Screen name="tabs" component={TabsRoute} />
                <Stack.Screen name="screen" component={DetailRoute} />
              </Stack.Navigator>
            </View>
          </NavigationContainer>

          {!isFullScreenFocus && !isDesktop ? (
            <ErrorBoundary name="barra de pestañas" fallback={null}>
              <TabBar />
            </ErrorBoundary>
          ) : null}
        </View>

        {showDesktopChrome && isWideDesktop ? (
          <ErrorBoundary name="panel compañero escritorio" fallback={null}>
            <DesktopRightRail />
          </ErrorBoundary>
        ) : null}
      </View>

      <ErrorBoundary name="avisos" fallback={null}>
        <DuelInviteBanner />
        <RewardToast />
        <StreakCelebration />
        <GrowthCelebration />
        <TutorialOverlay />
      </ErrorBoundary>
      <AiConsentModal />
    </View>
  );
}

export default function App() {
  return (
    <ErrorBoundary variant="app" name="proveedores">
      <SafeAreaProvider>
        <GameProvider>
          <AppStateProvider>
            <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
              <ErrorBoundary variant="app" name="app">
                <Shell />
              </ErrorBoundary>
            </SafeAreaView>
          </AppStateProvider>
        </GameProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: THEME.bg },
  scrollContent: { alignItems: 'center', flexGrow: 1 },
  desktopScrollPad: { paddingHorizontal: 28, paddingTop: 22, paddingBottom: 42 },
  ultraWideScrollPad: { paddingHorizontal: 40, paddingTop: 26, paddingBottom: 48 },
  maxWidth: { width: '100%', maxWidth: 640 },
  desktopMaxWidth: { maxWidth: 1440 },
  detailDesktopCard: {
    maxWidth: 920,
    backgroundColor: THEME.bg,
    borderRadius: 30,
    borderWidth: 1.5,
    borderColor: '#E8E5F0',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  unitViewport: { flex: 1, backgroundColor: THEME.bg, alignItems: 'center' },
  unitDesktopBg: { backgroundColor: '#F3F1F8', paddingVertical: 20, paddingHorizontal: 24 },
  unitInner: { flex: 1, width: '100%', maxWidth: 560 },
  unitDesktopCard: {
    maxWidth: 880,
    backgroundColor: THEME.bg,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#E8E5F0',
  },
});
