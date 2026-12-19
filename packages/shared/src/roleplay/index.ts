import type { PracticeLevel } from '../practice/types.js';
import type { QuickRoleplayMission } from '../practice/placement-test.js';
import { fillSlots } from './engine.js';
import type { RoleplayScene } from './types.js';
import { SCENES_A1 } from './scenes-a1.js';
import { SCENES_A2 } from './scenes-a2.js';
import { SCENES_B1 } from './scenes-b1.js';
import { SCENES_B2 } from './scenes-b2.js';
import { SCENES_C1 } from './scenes-c1.js';
import { SCENES_C2 } from './scenes-c2.js';

export * from './types.js';
export * from './engine.js';

/** Todas las escenas: una por isla (12 por nivel). */
export const ROLEPLAY_SCENES: RoleplayScene[] = [
  ...SCENES_A1,
  ...SCENES_A2,
  ...SCENES_B1,
  ...SCENES_B2,
  ...SCENES_C1,
  ...SCENES_C2,
];

export function scenesForLevel(level: PracticeLevel): RoleplayScene[] {
  return ROLEPLAY_SCENES.filter((s) => s.level === level);
}

export function sceneById(id: string | undefined): RoleplayScene | undefined {
  return id ? ROLEPLAY_SCENES.find((s) => s.id === id) : undefined;
}

export function sceneForUnit(unitId: string): RoleplayScene | undefined {
  return ROLEPLAY_SCENES.find((s) => s.unitId === unitId);
}

/** Registro por escena del "pasaporte" del alumno. */
export interface SceneRecord {
  /** Mejores estrellas (1–3). */
  stars: number;
  /** Mejor puntaje 0–100. */
  best: number;
  plays: number;
  /** Último día jugado (YYYY-MM-DD). */
  lastDate: string;
}

export type ScenePassport = Record<string, SceneRecord>;

/**
 * Escena del día: la primera escena del nivel que el alumno aún no ha hecho (siguiendo el orden
 * de las islas). Si la hace hoy, sigue siendo la del día hasta mañana. Cuando ya hizo todas,
 * repasa la que tenga menos estrellas y lleve más tiempo sin jugar.
 */
export function sceneOfTheDay(level: PracticeLevel, today: string, passport: ScenePassport): RoleplayScene {
  const list = scenesForLevel(level);
  const fresh = list.find((s) => !passport[s.id] || passport[s.id]!.lastDate === today && passport[s.id]!.plays <= 1);
  if (fresh) return fresh;
  const playedToday = list.find((s) => passport[s.id]?.lastDate === today);
  if (playedToday) return playedToday;
  const sorted = [...list].sort((a, b) => {
    const ra = passport[a.id]!;
    const rb = passport[b.id]!;
    return ra.stars - rb.stars || ra.lastDate.localeCompare(rb.lastDate);
  });
  return sorted[0] ?? list[0]!;
}

/** Actualiza el pasaporte con el resultado de una escena. */
export function recordScene(passport: ScenePassport, sceneId: string, score: number, stars: number, today: string): ScenePassport {
  const prev = passport[sceneId];
  return {
    ...passport,
    [sceneId]: {
      stars: Math.max(prev?.stars ?? 0, stars),
      best: Math.max(prev?.best ?? 0, score),
      plays: (prev?.plays ?? 0) + 1,
      lastDate: today,
    },
  };
}

/** Contexto de una escena para el "modo libre" (el personaje improvisa con IA). */
export function missionFromScene(scene: RoleplayScene): QuickRoleplayMission {
  const fallbacks: Record<string, string> = {};
  for (const b of scene.beats) if (b.slot) fallbacks[b.slot.key] = b.slot.fallback;
  return {
    id: scene.id,
    level: scene.level,
    emoji: '',
    title: scene.title,
    rolePersona: `${scene.persona.name} · ${scene.persona.roleEn}`,
    scenarioEs: scene.settingEs,
    openingLineEn: scene.beats[0]!.npc,
    twistLineEn: fillSlots(scene.beats[1]!.npc, fallbacks),
    closingLineEn: fillSlots(scene.closing, fallbacks),
    targetPhrases: scene.targetPhrases,
  };
}
