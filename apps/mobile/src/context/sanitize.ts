import type { PracticeLevel } from '@lingopulse/shared';
import { DEFAULT_HOUSE, DEFAULT_PET, DEFAULT_STATS, normalizePet, type PetConfig, type PetStats } from '../game/pet';
import type { PlayerAccount, Progress } from './GameContext';

/**
 * Limpieza de lo que se lee del almacenamiento. Datos de versiones antiguas, una escritura cortada
 * o un valor editado a mano no deben cerrar la app: cada campo vuelve a su valor por defecto si no
 * tiene el tipo esperado.
 */

const LEVELS: readonly PracticeLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strArr = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const numArr = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)) : []);
/** Objeto cuyos valores pasan `keep`; los demás se descartan. */
function record<T>(v: unknown, keep: (x: unknown) => x is T): Record<string, T> {
  if (!isObj(v)) return {};
  const out: Record<string, T> = {};
  for (const [k, x] of Object.entries(v)) if (keep(x)) out[k] = x;
  return out;
}
const optional = <T>(v: unknown, ok: boolean, value: () => T): T | undefined => (v === undefined || !ok ? undefined : value());

export function sanitizeProgress(raw: unknown, fallback: Progress): Progress {
  const p = isObj(raw) ? raw : {};
  const activityLog: Progress['activityLog'] = {};
  if (isObj(p.activityLog)) {
    for (const [day, list] of Object.entries(p.activityLog)) {
      if (!Array.isArray(list)) continue;
      activityLog[day] = list.filter(
        (e): e is Progress['activityLog'][string][number] => isObj(e) && typeof e.kind === 'string' && typeof e.xp === 'number'
      );
    }
  }
  const dailyQuizDone: Record<string, string[]> = {};
  if (isObj(p.dailyQuizDone)) for (const [day, ids] of Object.entries(p.dailyQuizDone)) dailyQuizDone[day] = strArr(ids);

  const house = isObj(p.house)
    ? {
        tier: num(p.house.tier, DEFAULT_HOUSE.tier),
        owned: strArr(p.house.owned),
        placed: record(p.house.placed, (x): x is string => typeof x === 'string'),
      }
    : undefined;

  return {
    ...fallback,
    ...(p as Partial<Progress>),
    xp: Math.max(0, num(p.xp, fallback.xp)),
    coins: Math.max(0, num(p.coins, fallback.coins)),
    streak: Math.max(0, num(p.streak, fallback.streak)),
    bestStreak: Math.max(0, num(p.bestStreak, fallback.bestStreak)),
    totalSpeakingSec: Math.max(0, num(p.totalSpeakingSec, fallback.totalSpeakingSec)),
    lastActiveDate: typeof p.lastActiveDate === 'string' ? p.lastActiveDate : null,
    activityLog,
    savedWordIds: strArr(p.savedWordIds),
    dailyQuizDone,
    level: LEVELS.includes(p.level as PracticeLevel) ? (p.level as PracticeLevel) : fallback.level,
    onboarded: typeof p.onboarded === 'boolean' ? p.onboarded : fallback.onboarded,
    unlockedProps: optional(p.unlockedProps, Array.isArray(p.unlockedProps), () => strArr(p.unlockedProps)) as Progress['unlockedProps'],
    claimedGifts: optional(p.claimedGifts, Array.isArray(p.claimedGifts), () => strArr(p.claimedGifts)),
    completedDreams: optional(p.completedDreams, Array.isArray(p.completedDreams), () => strArr(p.completedDreams)),
    ownedOutfits: optional(p.ownedOutfits, Array.isArray(p.ownedOutfits), () => strArr(p.ownedOutfits)) as Progress['ownedOutfits'],
    protectedDays: optional(p.protectedDays, Array.isArray(p.protectedDays), () => strArr(p.protectedDays)),
    claimedMilestones: optional(p.claimedMilestones, Array.isArray(p.claimedMilestones), () => numArr(p.claimedMilestones)),
    stars: optional(p.stars, typeof p.stars === 'number' && Number.isFinite(p.stars), () => Math.max(0, p.stars as number)),
    streakShields: optional(p.streakShields, typeof p.streakShields === 'number', () => Math.max(0, num(p.streakShields, 0))),
    house,
    weeklyXp: optional(p.weeklyXp, isObj(p.weeklyXp), () => record(p.weeklyXp, (x): x is number => typeof x === 'number' && Number.isFinite(x))),
    eventProgress: optional(p.eventProgress, isObj(p.eventProgress), () =>
      Object.fromEntries(
        Object.entries(p.eventProgress as Record<string, unknown>)
          .filter(([, v]) => isObj(v))
          .map(([k, v]) => [k, { ...(v as object), learned: strArr((v as Record<string, unknown>).learned) }])
      )
    ) as Progress['eventProgress'],
    minigameLog: optional(p.minigameLog, isObj(p.minigameLog), () =>
      Object.fromEntries(
        Object.entries(p.minigameLog as Record<string, unknown>).map(([day, games]) => [
          day,
          record(games, (x): x is number => typeof x === 'number' && Number.isFinite(x)),
        ])
      )
    ),
    seenQuestions: optional(p.seenQuestions, isObj(p.seenQuestions), () =>
      Object.fromEntries(
        Object.entries(p.seenQuestions as Record<string, unknown>).map(([unitId, keys]) => [unitId, strArr(keys).slice(-300)])
      )
    ),
    units: optional(p.units, isObj(p.units), () =>
      Object.fromEntries(
        Object.entries(p.units as Record<string, unknown>)
          .filter(([, v]) => isObj(v))
          .map(([k, v]) => [k, { ...(v as object), done: strArr((v as Record<string, unknown>).done) }])
      )
    ) as Progress['units'],
    dailyGoal: optional(p.dailyGoal, typeof p.dailyGoal === 'number' && Number.isFinite(p.dailyGoal), () =>
      Math.max(1, Math.min(10, Math.round(p.dailyGoal as number)))
    ),
    mistakes: optional(p.mistakes, Array.isArray(p.mistakes), () =>
      (p.mistakes as unknown[])
        .filter(
          (m): m is NonNullable<Progress['mistakes']>[number] =>
            isObj(m) && typeof m.id === 'string' && typeof m.q === 'string' && Array.isArray(m.opts)
        )
        .slice(0, 40)
    ),
    claimedQuests: optional(p.claimedQuests, isObj(p.claimedQuests), () =>
      Object.fromEntries(
        Object.entries(p.claimedQuests as Record<string, unknown>).map(([day, ids]) => [day, strArr(ids)])
      )
    ),
    mistakesClearedLog: optional(p.mistakesClearedLog, isObj(p.mistakesClearedLog), () =>
      record(p.mistakesClearedLog, (x): x is number => typeof x === 'number' && Number.isFinite(x))
    ),
    dailyCompleted: optional(p.dailyCompleted, isObj(p.dailyCompleted), () =>
      Object.fromEntries(
        Object.entries(p.dailyCompleted as Record<string, unknown>).map(([day, ids]) => [day, strArr(ids)])
      )
    ),
    scenePassport: optional(p.scenePassport, isObj(p.scenePassport), () =>
      Object.fromEntries(
        Object.entries(p.scenePassport as Record<string, unknown>)
          .filter(([, v]) => isObj(v))
          .map(([k, v]) => {
            const r = v as Record<string, unknown>;
            return [
              k,
              {
                stars: Math.max(0, Math.min(3, Math.round(num(r.stars, 0)))),
                best: Math.max(0, Math.min(100, Math.round(num(r.best, 0)))),
                plays: Math.max(0, Math.round(num(r.plays, 0))),
                lastDate: typeof r.lastDate === 'string' ? r.lastDate : '',
              },
            ];
          })
      )
    ),
    unlockedBakiItems: optional(p.unlockedBakiItems, Array.isArray(p.unlockedBakiItems), () => strArr(p.unlockedBakiItems)),
    reminders: optional(p.reminders, isObj(p.reminders), () => {
      const r = p.reminders as Record<string, unknown>;
      return { enabled: r.enabled === true, hour: Math.max(0, Math.min(23, Math.round(num(r.hour, 19)))) };
    }),
  };
}

export function sanitizeStats(raw: unknown): PetStats {
  const s = isObj(raw) ? raw : {};
  const stat = (v: unknown, d: number) => Math.max(0, Math.min(100, num(v, d)));
  const now = Date.now();
  const last = num(s.lastUpdated, now);
  return {
    fullness: stat(s.fullness, DEFAULT_STATS.fullness),
    energy: stat(s.energy, DEFAULT_STATS.energy),
    happiness: stat(s.happiness, DEFAULT_STATS.happiness),
    cleanliness: stat(s.cleanliness, DEFAULT_STATS.cleanliness ?? 92),
    sleeping: s.sleeping === true,
    // Un reloj del futuro congelaría la mascota: se usa "ahora".
    lastUpdated: last > now ? now : last,
  };
}

export function sanitizePet(raw: unknown): PetConfig {
  const c = isObj(raw) ? raw : {};
  const merged = { ...DEFAULT_PET, ...(c as Partial<PetConfig>) };
  if (typeof merged.name !== 'string') merged.name = DEFAULT_PET.name;
  if (typeof merged.bodyColor !== 'string') merged.bodyColor = DEFAULT_PET.bodyColor;
  return normalizePet(merged);
}

export function sanitizeAccounts(raw: unknown): PlayerAccount[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((a): a is PlayerAccount => isObj(a) && typeof a.id === 'string' && typeof a.playerName === 'string')
    .map((a) => ({
      ...a,
      handle: typeof a.handle === 'string' ? a.handle : `@${a.playerName.toLowerCase().replace(/\s+/g, '')}`,
      pin: typeof a.pin === 'string' ? a.pin : '',
      petSummary: isObj(a.petSummary) ? a.petSummary : { name: DEFAULT_PET.name, species: DEFAULT_PET.species, bodyColor: DEFAULT_PET.bodyColor },
      statsSummary: isObj(a.statsSummary) ? a.statsSummary : { xp: 0, level: 'B1', streak: 0, coins: 0 },
    }));
}
