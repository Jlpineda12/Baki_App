import type { PracticeLevel } from '../practice/types.js';
import type { VocabProp } from '../vocab-icons/types.js';

/**
 * Escenas de roleplay guionadas: una por isla. El personaje sigue un guion con ramas,
 * entiende lo que el alumno dice por "marcadores" (palabras o frases clave) y recuerda
 * datos que el alumno da (slots) para usarlos después. Todo corre en el dispositivo: sin IA.
 */

/** Dato que el personaje recuerda de la respuesta del alumno (p. ej. la bebida que pidió). */
export interface SceneSlot {
  /** Nombre del dato; se usa como {clave} en las líneas siguientes. */
  key: string;
  /** Valores reconocibles, en minúsculas (se guarda el primero que aparezca). */
  options: string[];
  /** Qué decir si el alumno no menciona ninguno. */
  fallback: string;
}

/** Un intercambio: el personaje habla y el alumno debe cumplir un objetivo con su respuesta. */
export interface SceneBeat {
  /** Lo que dice el personaje (puede usar {clave} de slots anteriores). */
  npc: string;
  /** Objetivo del alumno en este turno. */
  goalEs: string;
  goalEn: string;
  /**
   * Marcadores que indican que el alumno cumplió el objetivo. Basta con uno.
   * "a+b" exige ambas partes. Cada parte coincide por inicio de palabra
   * ("reserv" reconoce "reservation", "reserved").
   */
  expect: string[];
  /** Dato a recordar de esta respuesta. */
  slot?: SceneSlot;
  /** Respuestas modelo que el alumno puede escuchar o usar (de la más simple a la más natural). */
  says: string[];
  /** Si no se entendió: el personaje vuelve a preguntar de otra forma. */
  retry: string;
}

export interface RoleplayPersona {
  name: string;
  roleEs: string;
  roleEn: string;
  /** Objeto SVG que acompaña al personaje (su oficio o lo que trae en la mano). */
  prop: VocabProp;
}

export interface RoleplayScene {
  id: string;
  /** Isla a la que pertenece (id de unidad, p. ej. "a1-06"). */
  unitId: string;
  level: PracticeLevel;
  /** Objeto SVG que representa la escena (sin emojis). */
  icon: VocabProp;
  title: string;
  titleEs: string;
  persona: RoleplayPersona;
  /** Situación y misión, contada al alumno. */
  settingEs: string;
  settingEn: string;
  /** 3 intercambios: el segundo trae un imprevisto o giro. */
  beats: SceneBeat[];
  /** Línea final del personaje (puede usar slots). */
  closing: string;
  /** Frases útiles que suman puntos si el alumno las usa. */
  targetPhrases: string[];
  /** Frase para llevarse al terminar. */
  takeaway: { en: string; es: string };
}

export type BeatOutcome = 'clean' | 'retry' | 'skipped';

export interface SceneLine {
  role: 'npc' | 'learner';
  text: string;
}

export interface SceneTip {
  original: string;
  corrected: string;
  explanation: string;
}

export interface SceneState {
  sceneId: string;
  beat: number;
  /** Intentos fallidos en el intercambio actual. */
  misses: number;
  slots: Record<string, string>;
  outcomes: BeatOutcome[];
  lines: SceneLine[];
  /** Correcciones encontradas en lo que dijo el alumno. */
  tips: SceneTip[];
  done: boolean;
}

export interface SceneTurnResult {
  state: SceneState;
  /** Respuesta del personaje. */
  npc: string;
  /** Si la respuesta cumplió el objetivo del intercambio. */
  understood: boolean;
  /** Mostrar las respuestas modelo como ayuda (tras un intento fallido). */
  showHelp: boolean;
  tip: SceneTip | null;
  usedPhrases: string[];
  /** 0–100 */
  progress: number;
  done: boolean;
}

export interface SceneScore {
  score: number;
  stars: 1 | 2 | 3;
  goalsMet: number;
  goalsTotal: number;
  usedPhrases: string[];
  tips: SceneTip[];
}
