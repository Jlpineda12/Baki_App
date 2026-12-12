import type { PracticeLevel } from './types.js';

/**
 * Política de idioma de la app:
 *  - A1, A2 y B1: explicaciones, instrucciones y correcciones en ESPAÑOL.
 *  - B2, C1 y C2: inmersión total, TODA la app y explicaciones en INGLÉS.
 * Sin nivel conocido (antes del test de ubicación) la app habla en español.
 */
export type UiLanguage = 'es' | 'en';

export function uiLanguageFor(level: PracticeLevel | undefined): UiLanguage {
  return !level || level === 'A1' || level === 'A2' || level === 'B1' ? 'es' : 'en';
}
