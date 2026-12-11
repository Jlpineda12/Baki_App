import { getApiBaseUrl, setRuntimeAppKey } from './config';
import { resetNeuralTtsCache } from './neuralTts';
import { loadJson, removeKeys, saveJson } from './storage';

const STORAGE_KEY = 'baki_school_access_v1';

export interface SchoolAccessRecord {
  unlocked: true;
  schoolName: string;
  appKey: string;
  unlockedAt: string;
}

export interface SchoolGateState {
  checking: boolean;
  required: boolean;
  unlocked: boolean;
  schoolName: string;
}

const STATIC_SCHOOL_CODE = (process.env.EXPO_PUBLIC_SCHOOL_CODE ?? '').trim();
const STATIC_SCHOOL_NAME = (process.env.EXPO_PUBLIC_SCHOOL_NAME ?? '').trim();

/**
 * Comprueba si esta instalación requiere código del colegio (configurado en `apps/api`
 * como `SCHOOL_ACCESS_CODE` o en build como `EXPO_PUBLIC_SCHOOL_CODE`) y si este
 * dispositivo ya fue autorizado.
 */
export async function checkSchoolAccess(): Promise<Omit<SchoolGateState, 'checking'>> {
  // 1. Si el dispositivo ya fue autorizado antes, restaurar la clave en memoria.
  try {
    const saved = await loadJson<Partial<SchoolAccessRecord>>(STORAGE_KEY, {});
    if (saved.unlocked) {
      if (saved.appKey) {
        setRuntimeAppKey(saved.appKey);
        resetNeuralTtsCache();
      }
      return {
        required: true,
        unlocked: true,
        schoolName: saved.schoolName || STATIC_SCHOOL_NAME,
      };
    }
  } catch {
    // Continuar con la verificación.
  }

  // 2. Consultar al servidor si el colegio exige código de entrada.
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${getApiBaseUrl()}/api/school/status`, { signal: controller.signal });
    clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as { required?: boolean; schoolName?: string };
      if (data.required) {
        return {
          required: true,
          unlocked: false,
          schoolName: data.schoolName || STATIC_SCHOOL_NAME,
        };
      }
      if (!STATIC_SCHOOL_CODE) {
        return { required: false, unlocked: true, schoolName: data.schoolName || STATIC_SCHOOL_NAME };
      }
    }
  } catch {
    // Sin conexión al servidor: usar la configuración estática si existe.
  }

  if (STATIC_SCHOOL_CODE) {
    return { required: true, unlocked: false, schoolName: STATIC_SCHOOL_NAME };
  }

  return { required: false, unlocked: true, schoolName: STATIC_SCHOOL_NAME };
}

/** Valida el código ingresado por el estudiante contra el servidor (o el código estático si está offline). */
export async function verifySchoolCode(code: string): Promise<{ ok: boolean; schoolName?: string; error?: string }> {
  const clean = code.trim();
  if (!clean) {
    return { ok: false, error: 'Escribe el código de tu colegio para entrar.' };
  }

  // Intento 1: validar contra el servidor (`POST /api/school/verify`)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(`${getApiBaseUrl()}/api/school/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: clean }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      schoolName?: string;
      appKey?: string;
      error?: string;
    };

    if (res.ok && data.ok) {
      const record: SchoolAccessRecord = {
        unlocked: true,
        schoolName: data.schoolName || STATIC_SCHOOL_NAME,
        appKey: data.appKey || '',
        unlockedAt: new Date().toISOString(),
      };
      if (record.appKey) {
        setRuntimeAppKey(record.appKey);
        resetNeuralTtsCache();
      }
      await saveJson(STORAGE_KEY, record);
      return { ok: true, schoolName: record.schoolName };
    }
    if (res.status === 403 || res.status === 429) {
      return { ok: false, error: data.error || 'Código incorrecto. Pídeselo a tu profesor.' };
    }
  } catch {
    // Si no hubo conexión al servidor, probar con código estático si fue configurado.
  }

  if (STATIC_SCHOOL_CODE && clean.toLowerCase() === STATIC_SCHOOL_CODE.toLowerCase()) {
    const record: SchoolAccessRecord = {
      unlocked: true,
      schoolName: STATIC_SCHOOL_NAME,
      appKey: '',
      unlockedAt: new Date().toISOString(),
    };
    await saveJson(STORAGE_KEY, record);
    return { ok: true, schoolName: record.schoolName };
  }

  return { ok: false, error: 'Código incorrecto o sin conexión. Intenta de nuevo.' };
}

export async function clearSchoolAccess() {
  setRuntimeAppKey('');
  await removeKeys([STORAGE_KEY]);
}
