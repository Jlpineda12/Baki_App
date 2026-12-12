import { dayNumberFromKey, localDateKey } from './daily-drops.js';
import type { PracticeLevel } from './types.js';
import type { UnitProgress } from '../units/types.js';

function fnv1a(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Selección diaria determinista SIN repeticiones en cualquier ventana de `pool.length` días consecutivos.
 * Baraja el catálogo de forma estable por `salt` (orden impredecible pero fijo) y recorre
 * la permutación día a día, garantizando que nunca se repite nada hasta completar todo el banco.
 */
export function pickNonRepeatingByDay<T>(
  pool: readonly T[],
  dateKey: string,
  salt: string
): T {
  const day = dayNumberFromKey(dateKey);
  const len = pool.length;
  if (len <= 1) return pool[0]!;
  const slot = ((day % len) + len) % len;
  const order = pool
    .map((item, idx) => ({ item, k: fnv1a(`${salt}:perm:i${idx}`) }))
    .sort((a, b) => a.k - b.k);
  return order[slot]!.item;
}

/** Clave de fecha local (AAAA-MM-DD) de un timestamp en ms. */
export function dateKeyFromMs(ms: number): string {
  return localDateKey(new Date(ms));
}

/**
 * Devuelve el `unitId` de la isla conquistada hoy (si existe), a través de TODOS los niveles.
 * Garantiza la regla estricta de máximo 1 isla completada por día.
 */
export function completedIslandToday(
  units: Record<string, UnitProgress | undefined> | undefined,
  todayKey: string = localDateKey()
): string | null {
  if (!units) return null;
  for (const [unitId, prog] of Object.entries(units)) {
    if (prog?.completedAt && dateKeyFromMs(prog.completedAt) === todayKey) {
      return unitId;
    }
  }
  return null;
}

/** Verifica si un ítem del Cofre Diario ya fue completado hoy (quiz). */
export function isDailyChestQuizDoneToday(
  itemId: string,
  todayKey: string,
  dailyQuizDone?: Record<string, string[]>,
  dailyCompleted?: Record<string, string[]>
): boolean {
  if ((dailyQuizDone?.[todayKey] ?? []).includes(itemId)) return true;
  if ((dailyCompleted?.[todayKey] ?? []).includes(`daily:quiz:${itemId}`)) return true;
  return false;
}

/** Temas diarios rotativos para la tarjeta de Voice Arena en la pestaña Hoy (cambian cada día por nivel). */
const VOICE_ARENA_DAILY_THEMES: Record<PracticeLevel, string[]> = {
  A1: [
    'Ordering coffee & snacks',
    'Introducing yourself naturally',
    'Asking for directions',
    'Talking about your daily routine',
    'Weekend plans with friends',
    'Shopping for clothes',
  ],
  A2: [
    'Checking in at a hotel',
    'Sharing a weekend story',
    'Solving a small travel mix-up',
    'Inviting a friend to hang out',
    'Talking about favorite movies',
    'Describing a memorable meal',
  ],
  B1: [
    'Rescheduling a meeting smoothly',
    'Giving constructive feedback',
    'Explaining pros & cons clearly',
    'Handling a customer question',
    'Pitching a class project idea',
    'Talking through a travel delay',
  ],
  B2: [
    'Negotiating deadlines with tact',
    'Defending a point in a debate',
    'Presenting metrics to a team',
    'Handling tough interview questions',
    'Weighing remote vs. hybrid work',
    'Resolving a team bottleneck',
  ],
  C1: [
    'Executive 60-second pitch',
    'Reframing a tough stakeholder pushback',
    'Summarizing complex trade-offs',
    'Leading a cross-functional review',
    'Diplomatically challenging an assumption',
    'Delivering a persuasive keynote opener',
  ],
  C2: [
    'High-stakes crisis briefing',
    'Steelmanning an opposing thesis',
    'Cross-examining policy trade-offs',
    'Nuanced board-level Q&A',
    'Articulating long-horizon strategy',
    'Handling hostile press with composure',
  ],
};

export function getDailyVoiceArenaTheme(dateKey: string, level: PracticeLevel): string {
  const pool = VOICE_ARENA_DAILY_THEMES[level] ?? VOICE_ARENA_DAILY_THEMES.B1;
  return pickNonRepeatingByDay(pool, dateKey, `voice-arena-${level}`);
}
