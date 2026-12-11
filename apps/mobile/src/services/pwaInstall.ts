import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

function isStandaloneWeb(): boolean {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return true;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return Boolean(nav.standalone) || window.matchMedia?.('(display-mode: standalone)')?.matches;
}

function isIosSafari(): boolean {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

/**
 * Estado de instalación PWA para el menú lateral:
 * - En app nativa o ya instalada como PWA: `visible = false`.
 * - En Android/Chrome: dispara el instalador nativo en 1 toque.
 * - En iPhone/Safari: indica los 2 pasos ("Compartir → Agregar a pantalla de inicio").
 */
export function usePwaInstall() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);

  if (Platform.OS !== 'web' || isStandaloneWeb()) {
    return { visible: false, canNativePrompt: false, isIos: false, install: async () => false };
  }

  const canNativePrompt = Boolean(deferredPrompt);
  const isIos = isIosSafari();

  const install = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    const p = deferredPrompt;
    deferredPrompt = null;
    notify();
    await p.prompt();
    const res = await p.userChoice;
    return res.outcome === 'accepted';
  };

  return { visible: true, canNativePrompt, isIos, install };
}
