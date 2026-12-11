import { Platform } from 'react-native';

/**
 * Última línea de defensa contra cierres inesperados.
 *
 * Los Error Boundary atrapan errores al DIBUJAR. Los que ocurren en un botón, un temporizador o una
 * promesa olvidada no pasan por ellos: en iOS/Android, una excepción "fatal" de JavaScript cierra la
 * app en producción. Aquí se registran y se ignoran para que el estudiante pueda seguir.
 * En desarrollo se deja el comportamiento normal (pantalla roja) para ver y arreglar el fallo.
 */

type GlobalHandler = (error: unknown, isFatal?: boolean) => void;
interface ErrorUtilsLike {
  getGlobalHandler: () => GlobalHandler;
  setGlobalHandler: (handler: GlobalHandler) => void;
}

let installed = false;

function describe(error: unknown): string {
  if (error instanceof Error) return error.message;
  try {
    return String(error);
  } catch {
    return 'error desconocido';
  }
}

export function installCrashGuard() {
  if (installed) return;
  installed = true;

  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') return;
    window.addEventListener('unhandledrejection', (event) => {
      console.warn(`[LingoPulse] Promesa rechazada sin manejar: ${describe(event.reason)}`);
      event.preventDefault();
    });
    return;
  }

  const errorUtils = (globalThis as unknown as { ErrorUtils?: ErrorUtilsLike }).ErrorUtils;
  if (!errorUtils?.getGlobalHandler) return;
  const defaultHandler = errorUtils.getGlobalHandler();
  const isDev = typeof __DEV__ !== 'undefined' && __DEV__;
  errorUtils.setGlobalHandler((error, isFatal) => {
    if (isDev) {
      defaultHandler(error, isFatal);
      return;
    }
    console.warn(`[LingoPulse] Error ${isFatal ? 'fatal' : ''} evitado: ${describe(error)}`);
  });
}
