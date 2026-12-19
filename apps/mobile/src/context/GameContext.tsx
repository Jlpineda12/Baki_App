import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  applyActivityToStreak,
  flameTier,
  getDailyQuests,
  isoWeekKey,
  localDateKey,
  QUIZ_PASS,
  recordScene,
  resolveBakiColor,
  resolveBakiShape,
  unitStars,
  visibleStreak,
  type BakiAccessoryId,
  type BakiShapeId,
  type DailyQuestItem,
  type FlameTier,
  type PracticeLevel,
  type RoleplayScene,
  type ScenePassport,
  type StreakMilestone,
  type UnitProgress,
  type UnitStep,
} from '@lingopulse/shared';
import { currentEvent, EMPTY_EVENT_PROGRESS, type EventProgress } from '../game/events';
import { buildLeague, LEAGUE_TIERS, previousWeekKey, weekElapsed, zoneFor, type LeagueEntry } from '../game/league';
import { loadJson, removeKeys, saveJson } from '../services/storage';
import { cloudLogin, cloudRegister, cloudSync, type CloudBundlePayload } from '../services/cloudSync';
import { sanitizeAccounts, sanitizePet, sanitizeProgress, sanitizeStats } from './sanitize';
import { StackActions } from '@react-navigation/native';
import { currentNavScreen, navigationRef } from '../navigation/navigationRef';
import {
  applyDecay,
  clampStat,
  DEFAULT_PET,
  DEFAULT_STATS,
  FOODS,
  getMood,
  HABITAT_PROPS,
  levelFromXp,
  petStageForXp,
  PET_STAGES,
  DEFAULT_HOUSE,
  findFurniture,
  HOUSE_TIERS,
  OUTFITS,
  STREAK_SURPRISE_GIFTS,
  TOMODACHI_DREAMS,
  type HouseState,
  type OutfitId,
  type HabitatPropId,
  type BakiRoomId,
  type PetConfig,
  type PetMood,
  type PetSpecies,
  type PetStage,
  type PetStats,
  type StreakSurpriseGift,
  normalizePet,
} from '../game/pet';

export type ActivityKind = 'speaking' | 'listening' | 'reading' | 'writing' | 'daily' | 'lesson' | 'roleplay';

export interface ActivityEntry {
  kind: ActivityKind;
  title: string;
  score?: number;
  xp: number;
  at: number;
}

export interface SavedMistake {
  id: string;
  source: 'quiz' | 'spanglish' | 'listening' | 'reading';
  q: string;
  opts: string[];
  a: number;
  why?: string;
  kind?: 'mc' | 'blocks' | 'audio-blocks' | 'match';
  blocks?: string[];
  pairs?: Array<{ left: string; right: string }>;
  speak?: string;
  wrongCount: number;
  lastMissedAt: number;
}

export interface Progress {
  xp: number;
  coins: number;
  streak: number;
  bestStreak: number;
  lastActiveDate: string | null;
  activityLog: Record<string, ActivityEntry[]>;
  savedWordIds: string[];
  /** Ítems del Daily Drop cuyo quiz ya dio XP, por fecha. */
  dailyQuizDone: Record<string, string[]>;
  totalSpeakingSec: number;
  level: PracticeLevel;
  onboarded: boolean;
  unlockedProps?: HabitatPropId[];
  claimedGifts?: string[];
  completedDreams?: string[];
  /** Estrellas de minijuegos (moneda para mejorar la casa). */
  stars?: number;
  house?: HouseState;
  ownedOutfits?: OutfitId[];
  /** Mejor puntaje de cada minijuego por día (limita el farmeo de recompensas). */
  minigameLog?: Record<string, Record<string, number>>;
  /** Racha: escudos semanales, días protegidos e hitos cobrados. */
  streakShields?: number;
  lastShieldWeek?: string | null;
  protectedDays?: string[];
  claimedMilestones?: number[];
  /** Eventos semanales por semana ISO. */
  eventProgress?: Record<string, EventProgress>;
  /** XP ganada por semana ISO (para la liga). */
  weeklyXp?: Record<string, number>;
  leagueTier?: number;
  leagueWeek?: string;
  leagueResult?: { week: string; rank: number; zone: 'promote' | 'stay' | 'demote'; fromTier: number; toTier: number } | null;
  reminders?: { enabled: boolean; hour: number };
  /** Progreso de las islas por tema (pasos hechos, mejor quiz, estrellas). */
  units?: Record<string, UnitProgress>;
  /** Preguntas que el estudiante ya vio en cada isla (claves de questionKey), para no repetirlas pronto. */
  seenQuestions?: Record<string, string[]>;
  /** Última etapa de crecimiento de la mascota que el jugador ya celebró (índice en PET_STAGES). */
  petStageSeen?: number;
  /** Tutorial interactivo de bienvenida (false = pendiente; undefined = cuentas antiguas). */
  tutorialDone?: boolean;
  /** Actividades por día para cumplir la meta (personalizable en Ajustes; por defecto DAILY_GOAL). */
  dailyGoal?: number;
  /** Bóveda de errores recientes para repaso adaptativo (máximo 40). */
  mistakes?: SavedMistake[];
  /** Misiones diarias cobradas por fecha. */
  claimedQuests?: Record<string, string[]>;
  /** Errores limpiados por fecha (alimenta las misiones diarias). */
  mistakesClearedLog?: Record<string, number>;
  /** Claves de prácticas ya completadas hoy (YYYY-MM-DD -> string[]) para no repetir en el mismo día. */
  dailyCompleted?: Record<string, string[]>;
  /** Skins, accesorios y cuartos de Baki desbloqueados con monedas de estudio ("skin:cyber", "accessory:vr", "room:gamer"). */
  unlockedBakiItems?: string[];
  /** Pasaporte de escenas de roleplay: mejores estrellas y último día jugado por escena. */
  scenePassport?: ScenePassport;
}

export interface PlayerAccount {
  id: string;
  playerName: string;
  handle: string;
  pin: string; // vacío si no tiene PIN
  createdAt: number;
  lastLoginAt: number;
  petSummary: {
    name: string;
    species: PetSpecies;
    bodyColor: string;
    bakiShape?: BakiShapeId;
    accessory?: string;
    eyeStyle?: string;
    eyeColor?: string;
  };
  statsSummary: {
    xp: number;
    level: PracticeLevel;
    streak: number;
    coins: number;
  };
}

const DEFAULT_PROGRESS: Progress = {
  xp: 0,
  coins: 25,
  streak: 0,
  bestStreak: 0,
  lastActiveDate: null,
  activityLog: {},
  savedWordIds: [],
  dailyQuizDone: {},
  totalSpeakingSec: 0,
  level: 'B1',
  onboarded: false,
  unlockedProps: ['none', 'campfire'],
  claimedGifts: [],
  completedDreams: [],
};

export const DAILY_GOAL = 3;

/* ----------------------------- Navegación ----------------------------- */

export type TabId = 'home' | 'daily' | 'practice' | 'compete' | 'pet';

export type Screen =
  | { name: 'tabs' }
  | { name: 'speaking'; topicId?: string }
  | { name: 'listening'; trackId?: string }
  | { name: 'reading'; passageId?: string }
  | { name: 'writing'; promptId?: string; custom?: { title: string; promptEn: string } }
  | { name: 'lesson' }
  | { name: 'minigame'; game?: 'word-rush' | 'sharp-ear' | 'sentence-builder' | 'error-hunt' | 'event-rush' }
  | { name: 'event' }
  | { name: 'league' }
  | { name: 'unit'; unitId: string }
  | { name: 'mistakes' }
  | { name: 'duel'; duelId?: string }
  | { name: 'settings' }
  | { name: 'privacy' }
  | { name: 'roleplay'; sceneId?: string };

/** Resultado del quiz final de una isla. */
export interface UnitQuizResult {
  passed: boolean;
  stars: number;
  /** Estrellas nuevas respecto al mejor intento anterior. */
  newStars: number;
  /** Primera vez que se conquista la isla. */
  conquered: boolean;
  bonusCoins: number;
}

/** "unit:a1-03:reading" → { unitId: 'a1-03', step: 'reading' } */
function parseUnitRef(refId?: string): { unitId: string; step: UnitStep } | null {
  const m = refId?.match(/^unit:([^:]+):(speaking|listening|reading|writing)$/);
  return m ? { unitId: m[1]!, step: m[2] as UnitStep } : null;
}

function withUnitStep(p: Progress, unitId: string, step: UnitStep): Progress {
  const current = p.units?.[unitId] ?? { done: [] };
  if (current.done.includes(step)) return p;
  const updated: UnitProgress = { ...current, done: [...current.done, step] };
  return { ...p, units: { ...(p.units ?? {}), [unitId]: { ...updated, stars: unitStars(updated) } } };
}

export interface StreakView {
  streak: number;
  atRisk: boolean;
  lost: boolean;
  shieldsNeeded: number;
  shields: number;
  tier: FlameTier;
  activeToday: boolean;
}

export interface Reward {
  xp: number;
  coins: number;
  leveledUp: boolean;
  newLevel: number;
  streakIncreased: boolean;
  goalReached: boolean;
  streakFrom?: number;
  streakTo?: number;
  shieldsUsed?: number;
  shieldGranted?: boolean;
  milestone?: StreakMilestone | null;
}

export interface RegisterAccountInput {
  playerName: string;
  handle: string;
  pin?: string;
  level: PracticeLevel;
  pet: Partial<PetConfig>;
}

interface GameContextValue {
  ready: boolean;
  accounts: PlayerAccount[];
  currentAccount: PlayerAccount | null;
  progress: Progress;
  pet: PetConfig;
  stats: PetStats;
  mood: PetMood;
  playerLevel: number;
  /** Etapa de crecimiento actual (huevo → adulto) y progreso hacia la siguiente. */
  petStage: ReturnType<typeof petStageForXp>;
  /** La mascota acaba de eclosionar o crecer y falta celebrarlo. */
  pendingGrowth: { from: PetStage; to: PetStage } | null;
  dismissGrowth: () => void;
  finishTutorial: () => void;
  replayTutorial: () => void;
  todayKey: string;
  todayActivities: ActivityEntry[];
  tab: TabId;
  setTab: (tab: TabId) => void;
  screen: Screen;
  openScreen: (screen: Screen) => void;
  goBack: () => void;
  /** La pila nativa cambió: actualiza `screen` (lo llama el NavigationContainer). */
  syncNavigation: () => void;
  lastReward: Reward | null;
  dismissReward: () => void;
  /** `refId` = id del ejercicio; si es de una isla ("unit:a1-03:reading") marca ese paso. */
  completeActivity: (entry: { kind: ActivityKind; title: string; score?: number; speakingSec?: number; refId?: string }) => Reward;
  /** Registra una escena de roleplay terminada: sello del pasaporte, XP y monedas. */
  finishScene: (scene: RoleplayScene, result: { score: number; stars: number; speakingSec: number }) => { reward: Reward; firstTime: boolean; newStars: number };
  /** Marca un paso de teoría de una isla (vocabulario o gramática). */
  markUnitStep: (unitId: string, step: UnitStep) => void;
  /** Recuerda las preguntas que el estudiante ya vio en una isla (se priorizan las nuevas). */
  markQuestionsSeen: (unitId: string, keys: string[]) => void;
  /** Registra el quiz final de una isla: XP, monedas y estrellas. */
  finishUnitQuiz: (unitId: string, title: string, score: number) => UnitQuizResult;
  awardDailyQuiz: (itemId: string, correct: boolean) => boolean;
  toggleSavedWord: (itemId: string) => void;
  updatePet: (patch: Partial<PetConfig>) => void;
  feedPet: (foodId: string) => { ok: boolean; reason?: string };
  playWithPet: () => { ok: boolean; reason?: string };
  petThePet: () => void;
  cleanPet: () => { ok: boolean; alreadyClean?: boolean };
  toggleSleepPet: () => { sleeping: boolean };
  buyOrEquipBakiItem: (
    kind: 'shape' | 'skin' | 'accessory' | 'room',
    id: string,
    cost: number,
    unlockStreak?: number,
  ) => { ok: boolean; reason?: string; unlockedNow?: boolean };
  buyOrEquipProp: (propId: HabitatPropId) => { ok: boolean; reason?: string; unlockedNow?: boolean };
  streakView: StreakView;
  dismissStreakCelebration: () => void;
  streakCelebration: Reward | null;
  league: { tier: number; entries: LeagueEntry[]; myRank: number; weekXp: number };
  dismissLeagueResult: () => void;
  eventState: ReturnType<typeof currentEvent> & { progress: EventProgress };
  learnEventWord: (wordId: string) => void;
  claimEventReward: () => { ok: boolean; reason?: string };
  setReminders: (prefs: { enabled: boolean; hour: number }) => void;
  house: HouseState;
  upgradeHouse: () => { ok: boolean; reason?: string };
  buyOrPlaceFurniture: (itemId: string) => { ok: boolean; reason?: string; boughtNow?: boolean };
  removeFurniture: (slot: keyof HouseState['placed']) => void;
  buyOrWearOutfit: (outfitId: OutfitId) => { ok: boolean; reason?: string; boughtNow?: boolean };
  finishMinigame: (gameId: string, correct: number, total: number) => { stars: number; coins: number; xp: number; firstToday: boolean };
  solveDreamBubble: (dreamId: string, correct: boolean) => { ok: boolean; coins: number; xp: number };
  claimSurpriseGift: (giftId: string) => { ok: boolean; reason?: string; gift?: StreakSurpriseGift };
  triggerPetEmotion: (emotion: PetMood, durationMs?: number) => void;
  recordQuizOutcome: (correct: boolean) => void;
  addSpeechEnergy: (seconds: number) => void;
  setLevel: (level: PracticeLevel) => void;
  /** Meta diaria efectiva (actividades por día). */
  dailyGoal: number;
  setDailyGoal: (goal: number) => void;
  /** Bóveda de errores adaptativa (guarda fallos y los limpia al dominarlos). */
  mistakes: SavedMistake[];
  recordMistake: (mistake: Omit<SavedMistake, 'id' | 'wrongCount' | 'lastMissedAt'>) => void;
  resolveMistake: (mistakeId: string) => void;
  /** Misiones diarias competitivas con cofres reclamables. */
  dailyQuests: Array<DailyQuestItem & { claimed: boolean }>;
  claimDailyQuest: (questId: string) => { ok: boolean; coins?: number; xp?: number };
  /** Bloqueo diario de prácticas completadas hoy (protege hábito diario y cuota de APIs). */
  todayDoneKeys: string[];
  isDoneToday: (key: string) => boolean;
  markDoneToday: (key: string) => void;
  countDoneToday: (prefix: string) => number;
  completeOnboarding: (config: Partial<PetConfig>, level: PracticeLevel) => void;
  registerAccount: (input: RegisterAccountInput) => Promise<{ ok: boolean; error?: string; account?: PlayerAccount }>;
  loginWithAccount: (accountId: string, pin?: string) => { ok: boolean; error?: string };
  loginWithCredentials: (handleOrName: string, pin?: string) => { ok: boolean; error?: string };
  loginWithCloud: (handleOrName: string, pin?: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  deleteAccount: (accountId: string) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

function yesterdayKey(todayKey: string): string {
  const [y, m, d] = todayKey.split('-').map(Number);
  const date = new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
  date.setDate(date.getDate() - 1);
  return localDateKey(date);
}

function baseXp(kind: ActivityKind, score?: number): number {
  const base: Record<ActivityKind, number> = {
    speaking: 30, writing: 25, listening: 20, reading: 20, daily: 10, lesson: 60, roleplay: 35,
  };
  const bonus = score !== undefined ? Math.round((score / 100) * 15) : 0;
  return base[kind] + bonus;
}

function userKey(accountId: string, suffix: 'progress' | 'pet' | 'petStats'): string {
  return `user:${accountId}:${suffix}`;
}

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [accounts, setAccounts] = useState<PlayerAccount[]>([]);
  const [activeAccountId, setActiveAccountId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress>(DEFAULT_PROGRESS);
  const [pet, setPet] = useState<PetConfig>(DEFAULT_PET);
  const [streakCelebration, setStreakCelebration] = useState<Reward | null>(null);
  const [stats, setStats] = useState<PetStats>(DEFAULT_STATS);
  const [tab, setTab] = useState<TabId>('home');
  // La pila de pantallas vive en React Navigation (pila nativa); aquí solo se refleja la visible.
  const [screen, setScreen] = useState<Screen>({ name: 'tabs' });
  const pendingScreensRef = useRef<Screen[]>([]);
  const resetToTabs = useCallback(() => {
    pendingScreensRef.current = [];
    if (navigationRef.isReady() && navigationRef.canGoBack()) navigationRef.dispatch(StackActions.popToTop());
    setScreen((prev) => (prev.name === 'tabs' ? prev : { name: 'tabs' }));
  }, []);

  const finishTutorial = useCallback(() => {
    setProgress((p) => (p.tutorialDone === true ? p : { ...p, tutorialDone: true }));
  }, []);

  const replayTutorial = useCallback(() => {
    setProgress((p) => (p.tutorialDone === false ? p : { ...p, tutorialDone: false }));
  }, []);

  const selectTab = useCallback(
    (t: TabId) => {
      resetToTabs();
      setTab(t);
    },
    [resetToTabs]
  );
  const syncNavigation = useCallback(() => {
    // Pantallas pedidas antes de que la pila estuviera lista (p. ej. al terminar el registro)
    if (navigationRef.isReady() && pendingScreensRef.current.length) {
      const queued = pendingScreensRef.current;
      pendingScreensRef.current = [];
      queued.forEach((sc) => navigationRef.dispatch(StackActions.push('screen', { screen: sc })));
    }
    setScreen(currentNavScreen());
  }, []);
  const [lastReward, setLastReward] = useState<Reward | null>(null);
  const [todayKey, setTodayKey] = useState(localDateKey());
  const [emotionOverride, setEmotionOverride] = useState<PetMood | null>(null);
  const emotionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mistakesRef = useRef(0);

  const progressRef = useRef(progress);
  progressRef.current = progress;
  const petRef = useRef(pet);
  petRef.current = pet;
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const accountsRef = useRef(accounts);
  accountsRef.current = accounts;
  const activeAccountIdRef = useRef(activeAccountId);
  activeAccountIdRef.current = activeAccountId;
  const skipNextCloudSyncRef = useRef(false);
  const startupCloudCheckedRef = useRef<string | null>(null);

  const triggerPetEmotion = useCallback((emotion: PetMood, durationMs = 4500) => {
    if (emotionTimerRef.current) {
      clearTimeout(emotionTimerRef.current);
    }
    setEmotionOverride(emotion);
    emotionTimerRef.current = setTimeout(() => {
      setEmotionOverride(null);
      emotionTimerRef.current = null;
    }, durationMs);
  }, []);

  const recordQuizOutcome = useCallback(
    (correct: boolean) => {
      if (correct) {
        mistakesRef.current = 0;
        triggerPetEmotion('celebrate', 4200);
      } else {
        mistakesRef.current += 1;
        const isTemperamental = petRef.current.personality === 'sassy';
        // Primeros fallos: "¡ups!" (se encoge, ladea la cabeza y suda); si se acumulan, se enfada.
        if (mistakesRef.current >= (isTemperamental ? 2 : 3)) {
          triggerPetEmotion(mistakesRef.current >= 4 ? 'rage' : 'angry', 4500);
        } else {
          triggerPetEmotion('oops', 3200);
        }
      }
    },
    [triggerPetEmotion]
  );

  /**
   * Carga los datos de un jugador y, en el mismo paso, lo deja como cuenta activa. Activarlo antes de
   * terminar la carga hacía que el guardado automático escribiera el progreso del jugador anterior
   * en la cuenta nueva.
   */
  const loadAccountBundle = useCallback(async (accountId: string) => {
    const fallbackProgress: Progress = { ...DEFAULT_PROGRESS, onboarded: true };
    const [p, c, s] = await Promise.all([
      loadJson<unknown>(userKey(accountId, 'progress'), fallbackProgress),
      loadJson<unknown>(userKey(accountId, 'pet'), DEFAULT_PET),
      loadJson<unknown>(userKey(accountId, 'petStats'), DEFAULT_STATS),
    ]);
    const progressSafe = sanitizeProgress(p, fallbackProgress);
    progressRef.current = { ...progressSafe, onboarded: true };
    setProgress(progressRef.current);
    setPet(sanitizePet(c));
    setStats(applyDecay(sanitizeStats(s)));
    setEmotionOverride(null);
    setActiveAccountId(accountId);
    setTab('home');
    resetToTabs();
  }, []);

  useEffect(() => {
    (async () => {
      const savedAccounts = await loadJson<{ list: unknown }>('accounts_v1', { list: [] });
      const savedActive = await loadJson<{ id: unknown }>('active_account_v1', { id: null });

      let list = sanitizeAccounts(savedAccounts.list);
      let currentId = typeof savedActive.id === 'string' ? savedActive.id : null;

      // Migración automática si había datos previos de un solo jugador
      if (list.length === 0) {
        const [rawP, rawPet, rawStats] = await Promise.all([
          loadJson<unknown>('progress', DEFAULT_PROGRESS),
          loadJson<unknown>('pet', DEFAULT_PET),
          loadJson<unknown>('petStats', DEFAULT_STATS),
        ]);
        const legacyP = sanitizeProgress(rawP, DEFAULT_PROGRESS);
        const legacyPet = sanitizePet(rawPet);
        const legacyStats = sanitizeStats(rawStats);
        if (legacyP.onboarded || legacyP.xp > 0) {
          const migratedId = 'player-1';
          const migratedAccount: PlayerAccount = {
            id: migratedId,
            playerName: 'Jugador 1',
            handle: '@jugador1',
            pin: '',
            createdAt: Date.now(),
            lastLoginAt: Date.now(),
            petSummary: {
              name: legacyPet.name,
              species: legacyPet.species,
              bodyColor: legacyPet.bodyColor,
              bakiShape: legacyPet.bakiShape,
              accessory: legacyPet.accessory,
              eyeStyle: legacyPet.eyeStyle,
              eyeColor: legacyPet.eyeColor,
            },
            statsSummary: {
              xp: legacyP.xp,
              level: legacyP.level,
              streak: legacyP.streak,
              coins: legacyP.coins,
            },
          };
          list = [migratedAccount];
          currentId = migratedId;
          await Promise.all([
            saveJson(userKey(migratedId, 'progress'), { ...legacyP, onboarded: true }),
            saveJson(userKey(migratedId, 'pet'), legacyPet),
            saveJson(userKey(migratedId, 'petStats'), legacyStats),
            saveJson('accounts_v1', { list }),
            saveJson('active_account_v1', { id: currentId }),
          ]);
        }
      }

      setAccounts(list);
      if (currentId && list.some((a) => a.id === currentId)) {
        await loadAccountBundle(currentId);
      } else {
        setActiveAccountId(null);
      }
    })()
      .catch((err) => {
        // Almacenamiento ilegible: se empieza sin cuenta activa en vez de quedarse en la pantalla de carga.
        console.warn(`[LingoPulse] No se pudo leer el progreso guardado: ${err instanceof Error ? err.message : err}`);
        setActiveAccountId(null);
      })
      .finally(() => setReady(true));
  }, [loadAccountBundle]);

  // Guardar progreso, mascota y resumen de la cuenta activa
  useEffect(() => {
    if (!ready || !activeAccountId) return;
    saveJson(userKey(activeAccountId, 'progress'), progress);
    setAccounts((prev) => {
      const next = prev.map((a) =>
        a.id === activeAccountId
          ? {
              ...a,
              statsSummary: {
                xp: progress.xp,
                level: progress.level,
                streak: progress.streak,
                coins: progress.coins,
              },
            }
          : a
      );
      saveJson('accounts_v1', { list: next });
      return next;
    });
  }, [progress, ready, activeAccountId]);

  useEffect(() => {
    if (!ready || !activeAccountId) return;
    saveJson(userKey(activeAccountId, 'pet'), pet);
    setAccounts((prev) => {
      const next = prev.map((a) =>
        a.id === activeAccountId
          ? {
              ...a,
              petSummary: {
                name: pet.name,
                species: pet.species,
                bodyColor: pet.bodyColor,
                bakiShape: pet.bakiShape,
                accessory: pet.accessory,
                eyeStyle: pet.eyeStyle,
                eyeColor: pet.eyeColor,
              },
            }
          : a
      );
      saveJson('accounts_v1', { list: next });
      return next;
    });
  }, [pet, ready, activeAccountId]);

  useEffect(() => {
    if (!ready || !activeAccountId) return;
    saveJson(userKey(activeAccountId, 'petStats'), stats);
  }, [stats, ready, activeAccountId]);

  const progressRichness = (p: Progress): number => {
    const acts = Object.values(p.activityLog ?? {}).reduce((sum, list) => sum + list.length, 0);
    const unitSteps = Object.values(p.units ?? {}).reduce((sum, u) => sum + (u.done?.length ?? 0), 0);
    return (p.xp ?? 0) * 10 + acts * 25 + unitSteps * 15 + (p.coins ?? 0);
  };

  const applyCloudBundle = useCallback(
    async (bundle: CloudBundlePayload, pin: string) => {
      const fallbackProgress: Progress = { ...DEFAULT_PROGRESS, onboarded: true };
      const cloudProgress = { ...sanitizeProgress(bundle.progress, fallbackProgress), onboarded: true };
      const cloudPet = sanitizePet(bundle.pet);
      const cloudStats = applyDecay(sanitizeStats(bundle.stats));
      const rawAcc = bundle.account ?? {};
      const handleRaw = typeof rawAcc.handle === 'string' && rawAcc.handle.trim() ? rawAcc.handle.trim() : '@jugador';
      const normalizedHandle = handleRaw.startsWith('@') ? handleRaw : `@${handleRaw}`;
      const existing = accountsRef.current.find(
        (a) => a.handle.toLowerCase() === normalizedHandle.toLowerCase()
      );
      const id =
        existing?.id ??
        (typeof rawAcc.id === 'string' && rawAcc.id.trim() ? rawAcc.id.trim() : `player-${Date.now()}`);
      const playerName =
        typeof rawAcc.playerName === 'string' && rawAcc.playerName.trim()
          ? rawAcc.playerName.trim()
          : existing?.playerName ?? normalizedHandle.replace(/^@/, '');

      const mergedAccount: PlayerAccount = {
        id,
        playerName,
        handle: normalizedHandle,
        pin,
        createdAt: typeof rawAcc.createdAt === 'number' ? rawAcc.createdAt : existing?.createdAt ?? Date.now(),
        lastLoginAt: Date.now(),
        petSummary: {
          name: cloudPet.name,
          species: cloudPet.species,
          bodyColor: cloudPet.bodyColor,
          bakiShape: cloudPet.bakiShape,
          accessory: cloudPet.accessory,
          eyeStyle: cloudPet.eyeStyle,
          eyeColor: cloudPet.eyeColor,
        },
        statsSummary: {
          xp: cloudProgress.xp,
          level: cloudProgress.level,
          streak: cloudProgress.streak,
          coins: cloudProgress.coins,
        },
      };

      const nextAccounts = [
        mergedAccount,
        ...accountsRef.current.filter(
          (a) => a.id !== id && a.handle.toLowerCase() !== normalizedHandle.toLowerCase()
        ),
      ];

      skipNextCloudSyncRef.current = true;
      progressRef.current = cloudProgress;
      petRef.current = cloudPet;
      statsRef.current = cloudStats;
      setAccounts(nextAccounts);
      setProgress(cloudProgress);
      setPet(cloudPet);
      setStats(cloudStats);
      setEmotionOverride(null);
      setActiveAccountId(id);
      setTab('home');
      resetToTabs();

      await Promise.all([
        saveJson(userKey(id, 'progress'), cloudProgress),
        saveJson(userKey(id, 'pet'), cloudPet),
        saveJson(userKey(id, 'petStats'), cloudStats),
        saveJson('accounts_v1', { list: nextAccounts }),
        saveJson('active_account_v1', { id }),
      ]);
    },
    [resetToTabs]
  );

  // Sincronización automática al abrir sesión en un dispositivo (sube cuentas previas o trae progreso más reciente)
  useEffect(() => {
    if (!ready || !activeAccountId) return;
    if (startupCloudCheckedRef.current === activeAccountId) return;
    const acc = accountsRef.current.find((a) => a.id === activeAccountId);
    if (!acc || acc.pin.replace(/\D/g, '').length < 4) return;
    startupCloudCheckedRef.current = activeAccountId;

    cloudLogin(acc.handle, acc.pin)
      .then(async (res) => {
        if (activeAccountIdRef.current !== activeAccountId) return;
        if (res.ok) {
          const remoteP = sanitizeProgress(res.data.progress, { ...DEFAULT_PROGRESS, onboarded: true });
          if (progressRichness(remoteP) > progressRichness(progressRef.current)) {
            await applyCloudBundle(res.data, acc.pin);
          } else {
            void cloudSync({
              handle: acc.handle,
              playerName: acc.playerName,
              pin: acc.pin,
              account: acc as unknown as Record<string, unknown>,
              progress: progressRef.current as unknown as Record<string, unknown>,
              pet: petRef.current as unknown as Record<string, unknown>,
              stats: statsRef.current as unknown as Record<string, unknown>,
            });
          }
        } else if (res.code === 'not_found') {
          void cloudRegister({
            handle: acc.handle,
            playerName: acc.playerName,
            pin: acc.pin,
            account: acc as unknown as Record<string, unknown>,
            progress: progressRef.current as unknown as Record<string, unknown>,
            pet: petRef.current as unknown as Record<string, unknown>,
            stats: statsRef.current as unknown as Record<string, unknown>,
          });
        }
      })
      .catch(() => {});
  }, [ready, activeAccountId, applyCloudBundle]);

  // Guardado automático en la nube (debounce 1.2 s) para que personalizaciones, ligas y duelos se vean al instante
  useEffect(() => {
    if (!ready || !activeAccountId) return;
    if (skipNextCloudSyncRef.current) {
      skipNextCloudSyncRef.current = false;
      return;
    }
    const acc = accountsRef.current.find((a) => a.id === activeAccountId);
    if (!acc || acc.pin.replace(/\D/g, '').length < 4) return;
    const timer = setTimeout(() => {
      const latestAcc = accountsRef.current.find((a) => a.id === activeAccountId);
      if (!latestAcc || latestAcc.pin.replace(/\D/g, '').length < 4) return;
      void cloudSync({
        handle: latestAcc.handle,
        playerName: latestAcc.playerName,
        pin: latestAcc.pin,
        account: latestAcc as unknown as Record<string, unknown>,
        progress: progressRef.current as unknown as Record<string, unknown>,
        pet: petRef.current as unknown as Record<string, unknown>,
        stats: statsRef.current as unknown as Record<string, unknown>,
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [progress, pet, stats, ready, activeAccountId]);

  // Paso del tiempo: necesidades y cambio de día
  useEffect(() => {
    const id = setInterval(() => {
      setStats((s) => applyDecay(s));
      setTodayKey(localDateKey());
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Al empezar una semana nueva se cierra la liga anterior: top 5 sube, últimos 5 bajan.
  useEffect(() => {
    if (!ready || !activeAccountId) return;
    const week = isoWeekKey(todayKey);
    if (progress.leagueWeek === week) return;
    setProgress((p) => {
      if (p.leagueWeek === week) return p;
      if (!p.leagueWeek) return { ...p, leagueWeek: week, leagueTier: p.leagueTier ?? 0 };
      const prevWeek = p.leagueWeek;
      const fromTier = p.leagueTier ?? 0;
      const prevXp = p.weeklyXp?.[prevWeek] ?? 0;
      const standings = buildLeague({
        weekKey: prevWeek,
        tier: fromTier,
        userXp: prevXp,
        userName: 'me',
        userSpecies: 'puff',
        elapsed: 1,
      });
      const rank = standings.findIndex((e) => e.isUser) + 1;
      const zone = prevXp === 0 ? 'demote' : zoneFor(rank);
      const toTier = Math.max(0, Math.min(LEAGUE_TIERS.length - 1, fromTier + (zone === 'promote' ? 1 : zone === 'demote' ? -1 : 0)));
      return {
        ...p,
        leagueWeek: week,
        leagueTier: toTier,
        leagueResult: prevWeek === previousWeekKey(todayKey) || prevXp > 0 ? { week: prevWeek, rank, zone, fromTier, toTier } : null,
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, activeAccountId, todayKey, progress.leagueWeek]);

  const bumpStats = useCallback((delta: Partial<Omit<PetStats, 'lastUpdated'>>) => {
    setStats((s) => {
      const d = applyDecay(s);
      const baseClean = typeof d.cleanliness === 'number' ? d.cleanliness : 92;
      return {
        fullness: clampStat(d.fullness + (delta.fullness ?? 0)),
        energy: clampStat(d.energy + (delta.energy ?? 0)),
        happiness: clampStat(d.happiness + (delta.happiness ?? 0)),
        cleanliness: clampStat(baseClean + (delta.cleanliness ?? 0)),
        sleeping: delta.sleeping !== undefined ? delta.sleeping : Boolean(d.sleeping),
        lastUpdated: Date.now(),
      };
    });
  }, []);

  const registerAccount: GameContextValue['registerAccount'] = useCallback(
    async (input) => {
      const cleanName = input.playerName.trim();
      const rawHandle = input.handle.trim() || cleanName.toLowerCase().replace(/\s+/g, '');
      const cleanHandle = rawHandle.startsWith('@') || rawHandle.includes('@') ? rawHandle : `@${rawHandle}`;

      if (!cleanName) {
        return { ok: false, error: 'Escribe tu nombre de jugador.' };
      }

      const cleanPin = (input.pin ?? '').replace(/\D/g, '').trim();
      if (cleanPin.length < 4) {
        return { ok: false, error: 'Crea un PIN obligatorio de al menos 4 dígitos.' };
      }

      const duplicate = accounts.find(
        (a) =>
          a.handle.toLowerCase() === cleanHandle.toLowerCase() ||
          a.playerName.trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          ok: false,
          error: `Ya existe un jugador llamado "${duplicate.playerName}" (${duplicate.handle}). Elige otro nombre o inicia sesión.`,
        };
      }

      const id = `player-${Date.now()}`;
      const newPet: PetConfig = {
        ...DEFAULT_PET,
        ...input.pet,
        name: input.pet.name?.trim() || 'Pip',
      };
      const newProgress: Progress = {
        ...DEFAULT_PROGRESS,
        level: input.level,
        onboarded: true,
        petStageSeen: 0,
        tutorialDone: false,
      };
      const newStats: PetStats = {
        ...DEFAULT_STATS,
        lastUpdated: Date.now(),
      };

      const account: PlayerAccount = {
        id,
        playerName: cleanName,
        handle: cleanHandle,
        pin: (input.pin ?? '').trim(),
        createdAt: Date.now(),
        lastLoginAt: Date.now(),
        petSummary: {
          name: newPet.name,
          species: newPet.species,
          bodyColor: newPet.bodyColor,
          bakiShape: newPet.bakiShape,
          accessory: newPet.accessory,
          eyeStyle: newPet.eyeStyle,
          eyeColor: newPet.eyeColor,
        },
        statsSummary: {
          xp: newProgress.xp,
          level: newProgress.level,
          streak: newProgress.streak,
          coins: newProgress.coins,
        },
      };

      // Validación obligatoria en la nube para impedir nombres/@usuarios repetidos globalmente
      const cloudRes = await cloudRegister({
        handle: account.handle,
        playerName: account.playerName,
        pin: cleanPin,
        account: account as unknown as Record<string, unknown>,
        progress: newProgress as unknown as Record<string, unknown>,
        pet: newPet as unknown as Record<string, unknown>,
        stats: newStats as unknown as Record<string, unknown>,
      });
      if (!cloudRes.ok && !cloudRes.offline) {
        return {
          ok: false,
          error: cloudRes.error || 'Ese nombre de usuario ya está en uso. Elige otro nombre.',
        };
      }

      const nextAccounts = [account, ...accounts];
      setAccounts(nextAccounts);
      setActiveAccountId(id);
      setProgress(newProgress);
      setPet(newPet);
      setStats(newStats);
      setTab('home');
      resetToTabs();

      saveJson(userKey(id, 'progress'), newProgress);
      saveJson(userKey(id, 'pet'), newPet);
      saveJson(userKey(id, 'petStats'), newStats);
      saveJson('accounts_v1', { list: nextAccounts });
      saveJson('active_account_v1', { id });

      return { ok: true, account };
    },
    [accounts, resetToTabs]
  );

  const loginWithAccount: GameContextValue['loginWithAccount'] = useCallback(
    (accountId, pin) => {
      const target = accounts.find((a) => a.id === accountId);
      if (!target) {
        return { ok: false, error: 'No encontramos esa cuenta de jugador.' };
      }
      if (target.pin && target.pin !== (pin ?? '').trim()) {
        return { ok: false, error: 'PIN incorrecto. Inténtalo de nuevo.' };
      }
      saveJson('active_account_v1', { id: target.id });
      const updated = accounts.map((a) =>
        a.id === target.id ? { ...a, lastLoginAt: Date.now() } : a
      );
      setAccounts(updated);
      saveJson('accounts_v1', { list: updated });
      // La cuenta se activa cuando sus datos ya están cargados (ver loadAccountBundle).
      setActiveAccountId(null);
      loadAccountBundle(target.id).catch(() => {
        setProgress({ ...DEFAULT_PROGRESS, onboarded: true });
        setActiveAccountId(target.id);
      });
      return { ok: true };
    },
    [accounts, loadAccountBundle]
  );

  const loginWithCredentials: GameContextValue['loginWithCredentials'] = useCallback(
    (handleOrName, pin) => {
      const q = handleOrName.trim().toLowerCase();
      if (!q) {
        return { ok: false, error: 'Escribe tu nombre de jugador o usuario.' };
      }
      const target = accounts.find(
        (a) =>
          a.playerName.toLowerCase() === q ||
          a.handle.toLowerCase() === q ||
          a.handle.toLowerCase() === `@${q}`
      );
      if (!target) {
        return {
          ok: false,
          error: 'No encontramos ese jugador en este dispositivo. Crea tu cuenta primero.',
        };
      }
      return loginWithAccount(target.id, pin);
    },
    [accounts, loginWithAccount]
  );

  const loginWithCloud: GameContextValue['loginWithCloud'] = useCallback(
    async (handleOrName, pin) => {
      const trimmed = handleOrName.trim();
      const q = trimmed.toLowerCase();
      const cleanPin = (pin ?? '').replace(/\D/g, '').trim();
      if (!q) {
        return { ok: false, error: 'Escribe tu nombre de jugador o @usuario.' };
      }

      const localTarget = accountsRef.current.find(
        (a) =>
          a.playerName.toLowerCase() === q ||
          a.handle.toLowerCase() === q ||
          a.handle.toLowerCase() === `@${q}`
      );

      // Cuenta local antigua sin PIN
      if (localTarget && !localTarget.pin) {
        return loginWithAccount(localTarget.id, '');
      }

      if (cleanPin.length < 4) {
        return { ok: false, error: 'Ingresa tu PIN de al menos 4 dígitos.' };
      }

      // Si existe localmente con el mismo PIN, verificamos si hay una versión más reciente en la nube
      if (localTarget && localTarget.pin === cleanPin) {
        const remote = await cloudLogin(localTarget.handle, cleanPin);
        if (remote.ok) {
          const [localRawP] = await Promise.all([
            loadJson<unknown>(userKey(localTarget.id, 'progress'), { ...DEFAULT_PROGRESS, onboarded: true }),
          ]);
          const localP = sanitizeProgress(localRawP, { ...DEFAULT_PROGRESS, onboarded: true });
          const remoteP = sanitizeProgress(remote.data.progress, { ...DEFAULT_PROGRESS, onboarded: true });
          if (progressRichness(remoteP) > progressRichness(localP)) {
            await applyCloudBundle(remote.data, cleanPin);
            return { ok: true };
          }
        }
        return loginWithAccount(localTarget.id, cleanPin);
      }

      // No existe en este dispositivo (ej. creada en el celular e iniciando sesión en el computador)
      const remote = await cloudLogin(trimmed, cleanPin);
      if (remote.ok) {
        await applyCloudBundle(remote.data, cleanPin);
        return { ok: true };
      }

      if (localTarget) {
        return { ok: false, error: 'PIN incorrecto. Inténtalo de nuevo.' };
      }
      return {
        ok: false,
        error: remote.offline
          ? 'No encontramos esa cuenta en este dispositivo y no hay conexión para buscarla en la nube.'
          : remote.error,
      };
    },
    [applyCloudBundle, loginWithAccount]
  );

  const logout = useCallback(() => {
    setActiveAccountId(null);
    saveJson('active_account_v1', { id: null });
    setLastReward(null);
    setTab('home');
    resetToTabs();
  }, []);

  const deleteAccount = useCallback(
    (accountId: string) => {
      const next = accounts.filter((a) => a.id !== accountId);
      setAccounts(next);
      saveJson('accounts_v1', { list: next });
      // Eliminar la cuenta borra de verdad todos sus datos del dispositivo.
      void removeKeys([userKey(accountId, 'progress'), userKey(accountId, 'pet'), userKey(accountId, 'petStats')]);
      if (activeAccountId === accountId) {
        setActiveAccountId(null);
        saveJson('active_account_v1', { id: null });
      }
    },
    [accounts, activeAccountId]
  );

  const completeActivity: GameContextValue['completeActivity'] = useCallback(
    ({ kind, title, score, speakingSec, refId }) => {
      const unitRef = parseUnitRef(refId);
      const p = unitRef ? withUnitStep(progressRef.current, unitRef.unitId, unitRef.step) : progressRef.current;
      const key = localDateKey();
      const today = p.activityLog[key] ?? [];
      const xp = baseXp(kind, score);
      const goalReached = today.length + 1 === (p.dailyGoal ?? DAILY_GOAL);
      const coins = Math.max(4, Math.round(xp / 5)) + (goalReached ? 15 : 0);
      const oldLevel = levelFromXp(p.xp);
      const newLevel = levelFromXp(p.xp + xp);

      const su = applyActivityToStreak(
        {
          streak: p.streak,
          bestStreak: p.bestStreak,
          lastActiveDate: p.lastActiveDate,
          shields: p.streakShields ?? 0,
          lastShieldWeek: p.lastShieldWeek ?? null,
          protectedDays: p.protectedDays ?? [],
          claimedMilestones: p.claimedMilestones ?? [],
        },
        key
      );
      const streak = su.state.streak;
      const streakIncreased = su.increased;
      const milestoneCoins = su.milestone?.coins ?? 0;
      const week = isoWeekKey(key);
      const ev = currentEvent(key);
      const evProgress = p.eventProgress?.[ev.weekKey] ?? EMPTY_EVENT_PROGRESS;

      const autoDoneKeys = [...(p.dailyCompleted?.[key] ?? [])];
      if (refId && !unitRef) {
        const k = `${kind}:${refId}`;
        if (!autoDoneKeys.includes(k)) autoDoneKeys.push(k);
      }
      if (kind === 'lesson' && !autoDoneKeys.includes('arena:daily')) {
        autoDoneKeys.push('arena:daily');
      }

      const next: Progress = {
        ...p,
        xp: p.xp + xp,
        coins: p.coins + coins + milestoneCoins,
        streak,
        bestStreak: su.state.bestStreak,
        lastActiveDate: key,
        streakShields: su.state.shields,
        lastShieldWeek: su.state.lastShieldWeek,
        protectedDays: su.state.protectedDays,
        claimedMilestones: su.state.claimedMilestones,
        weeklyXp: { ...(p.weeklyXp ?? {}), [week]: (p.weeklyXp?.[week] ?? 0) + xp },
        eventProgress:
          kind === 'speaking'
            ? { ...(p.eventProgress ?? {}), [ev.weekKey]: { ...evProgress, speaking: true } }
            : p.eventProgress,
        totalSpeakingSec: p.totalSpeakingSec + Math.round(speakingSec ?? 0),
        activityLog: {
          ...p.activityLog,
          [key]: [...today, { kind, title, score, xp, at: Date.now() }],
        },
        dailyCompleted: {
          ...(p.dailyCompleted ?? {}),
          [key]: autoDoneKeys,
        },
      };
      progressRef.current = next;
      setProgress(next);
      bumpStats({
        happiness: 8,
        energy: speakingSec ? Math.min(30, speakingSec / 2) : 4,
        fullness: -2,
      });
      const reward: Reward = {
        xp,
        coins,
        leveledUp: newLevel > oldLevel,
        newLevel,
        streakIncreased,
        goalReached,
        streakFrom: su.from,
        streakTo: streak,
        shieldsUsed: su.shieldsUsed,
        shieldGranted: su.shieldGranted,
        milestone: su.milestone,
      };
      setLastReward(reward);
      if (streakIncreased) setStreakCelebration(reward);
      setTodayKey(key);
      triggerPetEmotion('celebrate', 5200);
      return reward;
    },
    [bumpStats, triggerPetEmotion]
  );

  const awardDailyQuiz = useCallback(
    (itemId: string, correct: boolean) => {
      recordQuizOutcome(correct);
      const key = localDateKey();
      const done = progressRef.current.dailyQuizDone[key] ?? [];
      const doneKeys = progressRef.current.dailyCompleted?.[key] ?? [];
      const lockKey = `daily:quiz:${itemId}`;
      if (done.includes(itemId) || doneKeys.includes(lockKey)) return false;
      const next: Progress = {
        ...progressRef.current,
        dailyQuizDone: { ...progressRef.current.dailyQuizDone, [key]: [...done, itemId] },
        dailyCompleted: {
          ...(progressRef.current.dailyCompleted ?? {}),
          [key]: [...doneKeys, lockKey],
        },
        xp: progressRef.current.xp + (correct ? 5 : 2),
        coins: progressRef.current.coins + (correct ? 2 : 0),
      };
      progressRef.current = next;
      setProgress(next);
      return true;
    },
    [recordQuizOutcome]
  );

  const currentAccount = useMemo(
    () => accounts.find((a) => a.id === activeAccountId) ?? null,
    [accounts, activeAccountId]
  );

  const petStage = useMemo(() => petStageForXp(progress.xp), [progress.xp]);
  // Cuentas antiguas: dan por vista su etapa actual (sin celebración retroactiva).
  useEffect(() => {
    if (ready && activeAccountId && progress.petStageSeen === undefined) {
      setProgress((p) => (p.petStageSeen === undefined ? { ...p, petStageSeen: petStageForXp(p.xp).index } : p));
    }
  }, [ready, activeAccountId, progress.petStageSeen]);
  const pendingGrowth = useMemo(() => {
    const seen = progress.petStageSeen;
    if (seen === undefined || petStage.index <= seen) return null;
    return { from: PET_STAGES[seen]!.id, to: petStage.stage };
  }, [progress.petStageSeen, petStage]);
  const dismissGrowth = useCallback(() => {
    setProgress((p) => ({ ...p, petStageSeen: petStageForXp(p.xp).index }));
  }, []);

  const value = useMemo<GameContextValue>(() => {
    const todayActivities = progress.activityLog[todayKey] ?? [];
    const effectiveMood: PetMood = emotionOverride ?? getMood(stats);
    return {
      ready,
      accounts,
      currentAccount,
      progress,
      pet,
      stats,
      mood: effectiveMood,
      playerLevel: levelFromXp(progress.xp),
      petStage,
      pendingGrowth,
      dismissGrowth,
      finishTutorial,
      replayTutorial,
      todayKey,
      todayActivities,
      tab,
      setTab: selectTab,
      screen,
      openScreen: (sc) => {
        if (navigationRef.isReady()) navigationRef.dispatch(StackActions.push('screen', { screen: sc }));
        else pendingScreensRef.current.push(sc);
      },
      goBack: () => {
        if (navigationRef.isReady() && navigationRef.canGoBack()) navigationRef.goBack();
      },
      syncNavigation,
      lastReward,
      dismissReward: () => setLastReward(null),
      completeActivity,
      finishScene: (scene, { score, stars, speakingSec }) => {
        const before = progressRef.current.scenePassport ?? {};
        const prevStars = before[scene.id]?.stars ?? 0;
        const passport = recordScene(before, scene.id, score, stars, localDateKey());
        progressRef.current = { ...progressRef.current, scenePassport: passport };
        const reward = completeActivity({
          kind: 'roleplay',
          title: `Escena: ${scene.titleEs}`,
          score,
          speakingSec,
          refId: `scene:${scene.id}`,
        });
        return { reward, firstTime: prevStars === 0, newStars: Math.max(0, stars - prevStars) };
      },
      markUnitStep: (unitId, step) => {
        const next = withUnitStep(progressRef.current, unitId, step);
        progressRef.current = next;
        setProgress(next);
      },
      markQuestionsSeen: (unitId, keys) => {
        if (!keys.length) return;
        const p = progressRef.current;
        const before = p.seenQuestions?.[unitId] ?? [];
        const merged = [...before.filter((k) => !keys.includes(k)), ...keys];
        // Se guardan las 300 más recientes por isla: si ya vio todo, vuelven primero las más antiguas.
        const next: Progress = {
          ...p,
          seenQuestions: { ...(p.seenQuestions ?? {}), [unitId]: merged.slice(-300) },
        };
        progressRef.current = next;
        setProgress(next);
      },
      finishUnitQuiz: (unitId, title, score) => {
        const before = progressRef.current.units?.[unitId] ?? { done: [] };
        const prevStars = unitStars(before);
        const passed = score >= QUIZ_PASS;
        // El quiz cuenta como actividad (XP, racha y meta diaria) aunque no se apruebe.
        completeActivity({ kind: 'lesson', title, score });
        const p = progressRef.current;
        const withQuiz = passed ? withUnitStep(p, unitId, 'quiz') : p;
        const cur = withQuiz.units?.[unitId] ?? { done: [] };
        const updated: UnitProgress = {
          ...cur,
          bestQuiz: Math.max(cur.bestQuiz ?? 0, score),
          completedAt: passed ? cur.completedAt ?? Date.now() : cur.completedAt,
        };
        const stars = unitStars(updated);
        const newStars = Math.max(0, stars - prevStars);
        const conquered = passed && prevStars === 0;
        const bonusCoins = (conquered ? 20 : 0) + newStars * 6;
        const next: Progress = {
          ...withQuiz,
          coins: withQuiz.coins + bonusCoins,
          stars: (withQuiz.stars ?? 0) + newStars,
          units: { ...(withQuiz.units ?? {}), [unitId]: { ...updated, stars } },
        };
        progressRef.current = next;
        setProgress(next);
        if (passed) triggerPetEmotion('celebrate', 5200);
        return { passed, stars, newStars, conquered, bonusCoins };
      },
      awardDailyQuiz,
      toggleSavedWord: (id) =>
        setProgress((p) => ({
          ...p,
          savedWordIds: p.savedWordIds.includes(id)
            ? p.savedWordIds.filter((w) => w !== id)
            : [id, ...p.savedWordIds],
        })),
      updatePet: (patch) => setPet((c) => ({ ...c, ...patch })),
      feedPet: (foodId) => {
        const food = FOODS.find((f) => f.id === foodId);
        if (!food) return { ok: false, reason: 'Comida desconocida' };
        if (progress.coins < food.cost) return { ok: false, reason: 'No tienes suficientes monedas. ¡Practica para ganar más!' };
        if (stats.fullness >= 98) return { ok: false, reason: `${pet.name} está lleno. ¡Mejor acarícialo o practica inglés!` };
        setProgress((p) => ({ ...p, coins: p.coins - food.cost }));
        bumpStats({ fullness: food.fullness, energy: food.energy, happiness: food.happiness, cleanliness: -5, sleeping: false });
        mistakesRef.current = 0;
        triggerPetEmotion('eating', 4400);
        return { ok: true };
      },
      playWithPet: () => {
        if (stats.energy < 15) {
          triggerPetEmotion('sleepy', 4500);
          return { ok: false, reason: `${pet.name} está muy cansado. Déjalo dormir un momento o practica inglés.` };
        }
        bumpStats({ happiness: 12, energy: -6, fullness: -3, sleeping: false });
        triggerPetEmotion('celebrate', 4000);
        return { ok: true };
      },
      petThePet: () => {
        bumpStats({ happiness: 4, sleeping: false });
        mistakesRef.current = 0;
        triggerPetEmotion('love', 3600);
      },
      cleanPet: () => {
        const curClean = typeof stats.cleanliness === 'number' ? stats.cleanliness : 92;
        const alreadyClean = curClean >= 98;
        bumpStats({ cleanliness: 100 - curClean, happiness: alreadyClean ? 2 : 8, sleeping: false });
        mistakesRef.current = 0;
        triggerPetEmotion('celebrate', 3400);
        return { ok: true, alreadyClean };
      },
      toggleSleepPet: () => {
        const nextSleep = !stats.sleeping;
        bumpStats({
          sleeping: nextSleep,
          energy: nextSleep ? 10 : 4,
          happiness: nextSleep ? 2 : 5,
        });
        triggerPetEmotion(nextSleep ? 'sleepy' : 'happy', nextSleep ? 4000 : 2400);
        return { sleeping: nextSleep };
      },
      buyOrEquipBakiItem: (kind, id, cost, unlockStreak) => {
        const key = `${kind}:${id}`;
        const owned = progress.unlockedBakiItems ?? [];
        const maxStreak = Math.max(progress.streak, progress.bestStreak);
        const unlockedByStreak = Boolean(unlockStreak && maxStreak >= unlockStreak);
        const isOwned = cost <= 0 || owned.includes(key) || unlockedByStreak;
        const equip = () => {
          if (kind === 'shape') {
            const s = resolveBakiShape(id);
            setPet((cur) => ({
              ...cur,
              bakiShape: s.id as BakiShapeId,
              bodyColor: s.defaultColor,
            }));
          } else if (kind === 'skin') {
            const c = resolveBakiColor(id);
            setPet((cur) => ({ ...cur, bodyColor: c.fill }));
          } else if (kind === 'accessory') {
            setPet((cur) => ({
              ...cur,
              accessory: id as BakiAccessoryId,
              glasses: id === 'glasses' ? 'round' : 'none',
            }));
          } else {
            setPet((cur) => ({ ...cur, room: id as BakiRoomId }));
          }
        };
        if (isOwned) {
          equip();
          triggerPetEmotion('celebrate', 2400);
          return { ok: true, unlockedNow: false };
        }
        if (progress.coins < cost) {
          const missing = cost - progress.coins;
          return {
            ok: false,
            reason: unlockStreak
              ? `Te faltan ${missing} monedas (o alcanza ${unlockStreak} días de racha para desbloquearlo gratis).`
              : `Te faltan ${missing} monedas. ¡Practica inglés para desbloquearlo!`,
          };
        }
        setProgress((p) => ({
          ...p,
          coins: p.coins - cost,
          unlockedBakiItems: Array.from(new Set([...(p.unlockedBakiItems ?? []), key])),
        }));
        equip();
        triggerPetEmotion('celebrate', 3600);
        return { ok: true, unlockedNow: true };
      },
      buyOrEquipProp: (propId) => {
        const propItem = HABITAT_PROPS.find((hp) => hp.id === propId);
        if (!propItem) return { ok: false, reason: 'Objeto desconocido' };
        const owned = progress.unlockedProps ?? ['none', 'campfire'];
        if (owned.includes(propId) || propItem.cost === 0) {
          setPet((c) => ({ ...c, habitatProp: propId }));
          triggerPetEmotion('love', 3000);
          return { ok: true, unlockedNow: false };
        }
        if (progress.coins < propItem.cost) {
          return {
            ok: false,
            reason: `Necesitas ${propItem.cost} monedas para desbloquear ${propItem.nameEs}.`,
          };
        }
        setProgress((p) => ({
          ...p,
          coins: p.coins - propItem.cost,
          unlockedProps: Array.from(new Set([...(p.unlockedProps ?? ['none', 'campfire']), propId])),
        }));
        setPet((c) => ({ ...c, habitatProp: propId }));
        triggerPetEmotion('celebrate', 4500);
        return { ok: true, unlockedNow: true };
      },
      solveDreamBubble: (dreamId, correct) => {
        const dream = TOMODACHI_DREAMS.find((d) => d.id === dreamId) ?? TOMODACHI_DREAMS[0]!;
        if (!correct) {
          recordQuizOutcome(false);
          return { ok: false, coins: 0, xp: 0 };
        }
        mistakesRef.current = 0;
        bumpStats({ energy: 25, happiness: 16 });
        setProgress((p) => ({
          ...p,
          coins: p.coins + dream.rewardCoins,
          xp: p.xp + dream.rewardXp,
          completedDreams: Array.from(new Set([...(p.completedDreams ?? []), dreamId])),
        }));
        triggerPetEmotion('celebrate', 5000);
        return { ok: true, coins: dream.rewardCoins, xp: dream.rewardXp };
      },
      claimSurpriseGift: (giftId) => {
        const gift = STREAK_SURPRISE_GIFTS.find((g) => g.id === giftId);
        if (!gift) return { ok: false, reason: 'Regalo no encontrado.' };
        const claimed = progress.claimedGifts ?? [];
        if (claimed.includes(giftId)) {
          return { ok: false, reason: 'Ya abriste este cofre sorpresa.' };
        }
        if (progress.streak < gift.minStreak) {
          return {
            ok: false,
            reason: `Encendamos una racha de ${gift.minStreak} días para abrir este regalo.`,
          };
        }
        setProgress((p) => ({
          ...p,
          coins: p.coins + gift.coinsBonus,
          unlockedProps: Array.from(
            new Set([...(p.unlockedProps ?? ['none', 'campfire']), gift.unlockProp])
          ),
          claimedGifts: [...(p.claimedGifts ?? []), giftId],
        }));
        setPet((c) => ({
          ...c,
          habitatProp: gift.unlockProp,
          catchphrase: gift.unlockCatchphrase,
        }));
        bumpStats({ happiness: 22, energy: 15 });
        triggerPetEmotion('celebrate', 5200);
        return { ok: true, gift };
      },
      streakView: (() => {
        const v = visibleStreak(
          {
            streak: progress.streak,
            bestStreak: progress.bestStreak,
            lastActiveDate: progress.lastActiveDate,
            shields: progress.streakShields ?? 0,
            lastShieldWeek: progress.lastShieldWeek ?? null,
            protectedDays: progress.protectedDays ?? [],
            claimedMilestones: progress.claimedMilestones ?? [],
          },
          todayKey
        );
        return {
          ...v,
          shields: progress.streakShields ?? 0,
          tier: flameTier(v.streak),
          activeToday: progress.lastActiveDate === todayKey,
        };
      })(),
      streakCelebration,
      dismissStreakCelebration: () => setStreakCelebration(null),
      league: (() => {
        const week = isoWeekKey(todayKey);
        const tier = progress.leagueTier ?? 0;
        const weekXp = progress.weeklyXp?.[week] ?? 0;
        const entries = buildLeague({
          weekKey: week,
          tier,
          userXp: weekXp,
          userName: currentAccount?.playerName ?? 'Tú',
          userSpecies: pet.species,
          elapsed: weekElapsed(),
        });
        return { tier, entries, myRank: entries.findIndex((e) => e.isUser) + 1, weekXp };
      })(),
      dismissLeagueResult: () => setProgress((p) => ({ ...p, leagueResult: null })),
      eventState: (() => {
        const ev = currentEvent(todayKey);
        return { ...ev, progress: progress.eventProgress?.[ev.weekKey] ?? EMPTY_EVENT_PROGRESS };
      })(),
      learnEventWord: (wordId) => {
        const ev = currentEvent(todayKey);
        setProgress((p) => {
          const cur = p.eventProgress?.[ev.weekKey] ?? EMPTY_EVENT_PROGRESS;
          if (cur.learned.includes(wordId)) return p;
          return {
            ...p,
            xp: p.xp + 3,
            eventProgress: { ...(p.eventProgress ?? {}), [ev.weekKey]: { ...cur, learned: [...cur.learned, wordId] } },
          };
        });
      },
      claimEventReward: () => {
        const ev = currentEvent(todayKey);
        const cur = progress.eventProgress?.[ev.weekKey] ?? EMPTY_EVENT_PROGRESS;
        if (cur.claimed) return { ok: false, reason: 'Ya reclamaste el premio de esta semana.' };
        const allDone = cur.learned.length >= ev.event.words.length && cur.minigame && cur.speaking;
        if (!allDone) return { ok: false, reason: 'Completa las 3 misiones del evento para abrir el premio.' };
        setProgress((p) => {
          const h = p.house ?? DEFAULT_HOUSE;
          return {
            ...p,
            coins: p.coins + ev.event.rewardCoins,
            house: { ...h, owned: Array.from(new Set([...h.owned, ev.event.rewardFurnitureId])) },
            eventProgress: { ...(p.eventProgress ?? {}), [ev.weekKey]: { ...cur, claimed: true } },
          };
        });
        bumpStats({ happiness: 25 });
        triggerPetEmotion('celebrate', 5200);
        return { ok: true };
      },
      setReminders: (prefs) => setProgress((p) => ({ ...p, reminders: prefs })),
      house: progress.house ?? DEFAULT_HOUSE,
      upgradeHouse: () => {
        const house = progress.house ?? DEFAULT_HOUSE;
        const next = HOUSE_TIERS.find((t) => t.tier === house.tier + 1);
        if (!next) return { ok: false, reason: 'Tu casa ya está al máximo nivel.' };
        const stars = progress.stars ?? 0;
        if (progress.coins < next.coinCost) {
          return { ok: false, reason: `Te faltan ${next.coinCost - progress.coins} monedas. ¡Practica para ganar más!` };
        }
        if (stars < next.starCost) {
          return { ok: false, reason: `Te faltan ${next.starCost - stars} estrellas. Gánalas en los minijuegos.` };
        }
        setProgress((p) => ({
          ...p,
          coins: p.coins - next.coinCost,
          stars: (p.stars ?? 0) - next.starCost,
          house: { ...(p.house ?? DEFAULT_HOUSE), tier: next.tier },
        }));
        bumpStats({ happiness: 30, energy: 10 });
        triggerPetEmotion('celebrate', 5200);
        return { ok: true };
      },
      buyOrPlaceFurniture: (itemId) => {
        const item = findFurniture(itemId);
        if (!item) return { ok: false, reason: 'Mueble no encontrado.' };
        const house = progress.house ?? DEFAULT_HOUSE;
        const tier = HOUSE_TIERS.find((t) => t.tier === house.tier) ?? HOUSE_TIERS[0]!;
        if (house.tier < item.minTier) {
          const needed = HOUSE_TIERS.find((t) => t.tier === item.minTier);
          return { ok: false, reason: `Necesitas la ${needed?.nameEs ?? 'siguiente casa'} para este mueble.` };
        }
        if (!tier.slots.includes(item.slot)) {
          return { ok: false, reason: 'Tu casa actual no tiene espacio para este mueble.' };
        }
        const owned = house.owned.includes(itemId);
        if (!owned && item.eventOnly) {
          return { ok: false, reason: 'Premio exclusivo de un evento semanal. ¡Completa sus misiones!' };
        }
        if (!owned) {
          if (item.starCost && (progress.stars ?? 0) < item.starCost) {
            return { ok: false, reason: `Necesitas ${item.starCost} estrellas (minijuegos).` };
          }
          if (progress.coins < item.cost) {
            return { ok: false, reason: `Te faltan ${item.cost - progress.coins} monedas.` };
          }
        }
        setProgress((p) => {
          const h = p.house ?? DEFAULT_HOUSE;
          return {
            ...p,
            coins: owned ? p.coins : p.coins - item.cost,
            stars: owned ? p.stars : (p.stars ?? 0) - (item.starCost ?? 0),
            house: {
              ...h,
              owned: owned ? h.owned : [...h.owned, itemId],
              placed: { ...h.placed, [item.slot]: itemId },
            },
          };
        });
        bumpStats({ happiness: owned ? 3 : 12 });
        triggerPetEmotion(owned ? 'happy' : 'celebrate', 3200);
        return { ok: true, boughtNow: !owned };
      },
      removeFurniture: (slot) =>
        setProgress((p) => {
          const h = p.house ?? DEFAULT_HOUSE;
          const placed = { ...h.placed };
          delete placed[slot];
          return { ...p, house: { ...h, placed } };
        }),
      buyOrWearOutfit: (outfitId) => {
        const outfit = OUTFITS.find((o) => o.id === outfitId);
        if (!outfit) return { ok: false, reason: 'Ropa no encontrada.' };
        const ownedList = progress.ownedOutfits ?? ['none'];
        const owned = ownedList.includes(outfitId) || outfit.cost === 0;
        if (!owned && progress.coins < outfit.cost) {
          return { ok: false, reason: `Te faltan ${outfit.cost - progress.coins} monedas.` };
        }
        if (!owned) {
          setProgress((p) => ({
            ...p,
            coins: p.coins - outfit.cost,
            ownedOutfits: Array.from(new Set([...(p.ownedOutfits ?? ['none']), outfitId])),
          }));
        }
        setPet((c) => ({ ...c, outfit: outfitId }));
        triggerPetEmotion(owned ? 'happy' : 'celebrate', 3000);
        return { ok: true, boughtNow: !owned };
      },
      finishMinigame: (gameId, correct, total) => {
        const ratio = total > 0 ? correct / total : 0;
        const stars = ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : ratio > 0 ? 1 : 0;
        const key = localDateKey();
        const prevBest = progress.minigameLog?.[key]?.[gameId] ?? -1;
        const firstToday = prevBest < 0;
        // Estrellas: solo cuenta la mejora sobre el mejor resultado del día; monedas: completas la 1.ª vez.
        const starGain = Math.max(0, stars - Math.max(0, prevBest));
        const coins = firstToday ? 6 + correct * 2 : Math.round(correct * 0.5);
        const xp = firstToday ? 10 + correct * 2 : correct;
        const wk = isoWeekKey(key);
        const ev = currentEvent(key);
        setProgress((p) => ({
          ...p,
          stars: (p.stars ?? 0) + starGain,
          coins: p.coins + coins,
          xp: p.xp + xp,
          weeklyXp: { ...(p.weeklyXp ?? {}), [wk]: (p.weeklyXp?.[wk] ?? 0) + xp },
          eventProgress:
            gameId === 'event-rush' && ratio >= 0.6
              ? {
                  ...(p.eventProgress ?? {}),
                  [ev.weekKey]: { ...(p.eventProgress?.[ev.weekKey] ?? EMPTY_EVENT_PROGRESS), minigame: true },
                }
              : p.eventProgress,
          minigameLog: {
            ...(p.minigameLog ?? {}),
            [key]: { ...(p.minigameLog?.[key] ?? {}), [gameId]: Math.max(prevBest, stars) },
          },
        }));
        bumpStats({ happiness: 6 + stars * 3, energy: 4 });
        triggerPetEmotion(stars >= 2 ? 'celebrate' : 'happy', 4200);
        return { stars: starGain, coins, xp, firstToday };
      },
      triggerPetEmotion,
      recordQuizOutcome,
      addSpeechEnergy: (seconds) => {
        bumpStats({ energy: Math.min(20, seconds / 2) });
        triggerPetEmotion('celebrate', 3800);
      },
      setLevel: (level) => setProgress((p) => ({ ...p, level })),
      dailyGoal: progress.dailyGoal ?? DAILY_GOAL,
      setDailyGoal: (goal) => setProgress((p) => ({ ...p, dailyGoal: Math.max(1, Math.min(10, Math.round(goal))) })),
      mistakes: progress.mistakes ?? [],
      recordMistake: (m) => {
        const cleanQ = m.q.trim();
        if (!cleanQ) return;
        const id = `${m.source}:${cleanQ.toLowerCase().slice(0, 72)}`;
        setProgress((p) => {
          const list = p.mistakes ?? [];
          const existing = list.find((x) => x.id === id);
          const nextItem: SavedMistake = {
            ...m,
            id,
            wrongCount: (existing?.wrongCount ?? 0) + 1,
            lastMissedAt: Date.now(),
          };
          const merged = [nextItem, ...list.filter((x) => x.id !== id)].slice(0, 40);
          return { ...p, mistakes: merged };
        });
      },
      resolveMistake: (mistakeId) => {
        const key = localDateKey();
        const wk = isoWeekKey(key);
        setProgress((p) => {
          const list = p.mistakes ?? [];
          if (!list.some((x) => x.id === mistakeId)) return p;
          return {
            ...p,
            xp: p.xp + 6,
            coins: p.coins + 4,
            weeklyXp: { ...(p.weeklyXp ?? {}), [wk]: (p.weeklyXp?.[wk] ?? 0) + 6 },
            mistakes: list.filter((x) => x.id !== mistakeId),
            mistakesClearedLog: {
              ...(p.mistakesClearedLog ?? {}),
              [key]: (p.mistakesClearedLog?.[key] ?? 0) + 1,
            },
          };
        });
        bumpStats({ happiness: 4 });
      },
      dailyQuests: (() => {
        const todayActs = progress.activityLog[todayKey] ?? [];
        const todayXp = todayActs.reduce((sum, a) => sum + a.xp, 0);
        const claimed = progress.claimedQuests?.[todayKey] ?? [];
        const base = getDailyQuests(todayKey, {
          todayActivitiesCount: todayActs.length,
          todayXp,
          dailyDropCount: (progress.dailyQuizDone[todayKey] ?? []).length,
          minigamesPlayedToday: Object.keys(progress.minigameLog?.[todayKey] ?? {}).length,
          mistakesClearedToday: progress.mistakesClearedLog?.[todayKey] ?? 0,
          speakingDoneToday: todayActs.some((a) => a.kind === 'speaking'),
        });
        return base.map((q) => ({ ...q, claimed: claimed.includes(q.id) }));
      })(),
      claimDailyQuest: (questId) => {
        const todayActs = progress.activityLog[todayKey] ?? [];
        const todayXp = todayActs.reduce((sum, a) => sum + a.xp, 0);
        const claimed = progress.claimedQuests?.[todayKey] ?? [];
        if (claimed.includes(questId)) return { ok: false };
        const q = getDailyQuests(todayKey, {
          todayActivitiesCount: todayActs.length,
          todayXp,
          dailyDropCount: (progress.dailyQuizDone[todayKey] ?? []).length,
          minigamesPlayedToday: Object.keys(progress.minigameLog?.[todayKey] ?? {}).length,
          mistakesClearedToday: progress.mistakesClearedLog?.[todayKey] ?? 0,
          speakingDoneToday: todayActs.some((a) => a.kind === 'speaking'),
        }).find((item) => item.id === questId);
        if (!q || !q.done) return { ok: false };
        const wk = isoWeekKey(todayKey);
        setProgress((p) => ({
          ...p,
          xp: p.xp + q.rewardXp,
          coins: p.coins + q.rewardCoins,
          weeklyXp: { ...(p.weeklyXp ?? {}), [wk]: (p.weeklyXp?.[wk] ?? 0) + q.rewardXp },
          claimedQuests: {
            ...(p.claimedQuests ?? {}),
            [todayKey]: Array.from(new Set([...(p.claimedQuests?.[todayKey] ?? []), questId])),
          },
        }));
        bumpStats({ happiness: 10, energy: 6 });
        triggerPetEmotion('celebrate', 3600);
        return { ok: true, coins: q.rewardCoins, xp: q.rewardXp };
      },
      todayDoneKeys: progress.dailyCompleted?.[todayKey] ?? [],
      isDoneToday: (key: string) => (progress.dailyCompleted?.[todayKey] ?? []).includes(key),
      markDoneToday: (key: string) => {
        const day = localDateKey();
        setProgress((p) => {
          const curr = p.dailyCompleted?.[day] ?? [];
          if (curr.includes(key)) return p;
          const nextCompleted = { ...(p.dailyCompleted ?? {}), [day]: [...curr, key] };
          // Mantener últimos 14 días para no inflar el payload en Supabase
          const keys = Object.keys(nextCompleted).sort();
          if (keys.length > 14) {
            for (const old of keys.slice(0, keys.length - 14)) delete nextCompleted[old];
          }
          return { ...p, dailyCompleted: nextCompleted };
        });
      },
      countDoneToday: (prefix: string) =>
        (progress.dailyCompleted?.[todayKey] ?? []).filter((k) => k.startsWith(prefix)).length,
      completeOnboarding: (config, level) => {
        registerAccount({
          playerName: config.name ?? 'Jugador',
          handle: `@${(config.name ?? 'jugador').toLowerCase()}`,
          pin: '0000',
          level,
          pet: config,
        });
      },
      registerAccount,
      loginWithAccount,
      loginWithCredentials,
      loginWithCloud,
      logout,
      deleteAccount,
    };
  }, [
    ready,
    accounts,
    currentAccount,
    progress,
    pet,
    stats,
    emotionOverride,
    streakCelebration,
    petStage,
    pendingGrowth,
    dismissGrowth,
    todayKey,
    tab,
    screen,
    resetToTabs,
    syncNavigation,
    lastReward,
    completeActivity,
    awardDailyQuiz,
    bumpStats,
    triggerPetEmotion,
    recordQuizOutcome,
    registerAccount,
    loginWithAccount,
    loginWithCredentials,
    loginWithCloud,
    logout,
    deleteAccount,
  ]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}

export function useOptionalGame(): GameContextValue | null {
  return useContext(GameContext);
}

