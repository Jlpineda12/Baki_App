import { Platform } from 'react-native';
import Constants from 'expo-constants';

const API_PORT = 4000;
const DEV_WEB_PORTS = new Set(['8081', '8082', '8089', '8090', '19006', '5180']);

/** Clave de app entregada en tiempo de ejecución al validar el código del colegio. */
let runtimeAppKey = '';

export function setRuntimeAppKey(key: string) {
  runtimeAppKey = key.trim();
}

export function getRuntimeAppKey(): string {
  return runtimeAppKey || process.env.EXPO_PUBLIC_APP_KEY || '';
}

/**
 * URL del backend:
 * - Si `EXPO_PUBLIC_API_URL` está configurada (remota), se usa siempre.
 * - En web producción (HTTPS o servido directamente por `apps/api` en el mismo origen), usa `window.location.origin` (cero CORS!).
 * - En desarrollo web (`localhost:8089`) o Expo Go, apunta al puerto 4000 local.
 */
export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  const isLocalDevUrl = !fromEnv || /localhost|127\.0\.0\.1|\.local\b|192\.168\.|10\./i.test(fromEnv);

  if (Platform.OS === 'web' && typeof window !== 'undefined' && window.location?.hostname) {
    const { protocol, hostname, port, origin } = window.location;
    const isDevExpoPort = Boolean(port) && DEV_WEB_PORTS.has(port);
    // En producción (HTTPS o servido junto con apps/api), siempre usar el mismo origen (cero CORS)
    if (protocol === 'https:' || !isDevExpoPort) {
      return !isLocalDevUrl && fromEnv!.startsWith('https://') ? fromEnv!.replace(/\/+$/, '') : origin;
    }
    return !isLocalDevUrl ? fromEnv!.replace(/\/+$/, '') : `http://${hostname}:${API_PORT}`;
  }

  if (fromEnv && !/localhost|127\.0\.0\.1/.test(fromEnv)) return fromEnv.replace(/\/+$/, '');
  const hostUri = Constants.expoConfig?.hostUri ?? '';
  const host = hostUri.split(':')[0];
  if (host && !host.includes('exp.direct')) return `http://${host}:${API_PORT}`;
  return fromEnv || `http://localhost:${API_PORT}`;
}

/**
 * Cabeceras para el backend. Usa la clave entregada tras validar el código del colegio
 * o `EXPO_PUBLIC_APP_KEY` para que solo los estudiantes autorizados usen la IA.
 */
export function apiHeaders(): Record<string, string> {
  const key = getRuntimeAppKey();
  return key ? { 'X-App-Key': key } : {};
}
