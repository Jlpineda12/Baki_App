import { uiLanguageFor, type UiLanguage } from '@lingopulse/shared';
import { useGame } from './store';

/**
 * Idioma de la interfaz por nivel (la misma regla que la app):
 * A1–A2 explica en español; desde B1 todo en inglés. Sin perfil todavía, español.
 */
export function useLang(): UiLanguage {
  const { profile } = useGame();
  return uiLanguageFor(profile?.level);
}

/** const t = useT(); t('Hola', 'Hi') */
export function useT() {
  const lang = useLang();
  return (es: string, en: string) => (lang === 'en' ? en : es);
}
