import { Linking, Platform } from 'react-native';

/** Página de 186, la empresa que creó Baki. Se abre desde las firmas "Hecho por 186". */
export const BRAND_186_URL = 'https://jlpineda12.github.io/186/';

/** Abre la página de 186 (en web, en una pestaña nueva para no sacar al estudiante de la app). */
export function open186(): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.open(BRAND_186_URL, '_blank', 'noopener,noreferrer');
    return;
  }
  void Linking.openURL(BRAND_186_URL).catch(() => undefined);
}
