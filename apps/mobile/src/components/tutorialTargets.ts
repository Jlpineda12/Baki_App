import { Platform } from 'react-native';

export interface TargetRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type TutorialTargetId = 'tab:home' | 'tab:daily' | 'tab:practice' | 'tab:compete' | 'tab:pet';

type Measurer = () => Promise<TargetRect | null>;

const registry = new Map<TutorialTargetId, Measurer>();
const listeners = new Set<() => void>();

export function registerTutorialTarget(id: TutorialTargetId, measurer: Measurer): () => void {
  registry.set(id, measurer);
  listeners.forEach((fn) => fn());
  return () => {
    if (registry.get(id) === measurer) {
      registry.delete(id);
    }
  };
}

export function notifyTutorialTargetsChanged(): void {
  listeners.forEach((fn) => fn());
}

export function subscribeTutorialTargets(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function measureTutorialTarget(id: TutorialTargetId): Promise<TargetRect | null> {
  const fn = registry.get(id);
  if (!fn) return null;
  try {
    const rect = await fn();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    return rect;
  } catch {
    return null;
  }
}

/** Mide cualquier nodo RN/Web en coordenadas exactas de ventana (coincide con `<Modal>`). */
export function measureNodeInWindow(node: unknown): Promise<TargetRect | null> {
  return new Promise((resolve) => {
    if (!node) {
      resolve(null);
      return;
    }
    if (Platform.OS === 'web') {
      const el = node as { getBoundingClientRect?: () => DOMRect };
      if (typeof el.getBoundingClientRect === 'function') {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) {
          resolve({ x: r.left, y: r.top, width: r.width, height: r.height });
          return;
        }
      }
    }
    const native = node as { measureInWindow?: (cb: (x: number, y: number, w: number, h: number) => void) => void };
    if (typeof native.measureInWindow === 'function') {
      native.measureInWindow((x, y, width, height) => {
        if (Number.isFinite(x) && Number.isFinite(y) && width > 0 && height > 0) {
          resolve({ x, y, width, height });
        } else {
          resolve(null);
        }
      });
      return;
    }
    resolve(null);
  });
}
