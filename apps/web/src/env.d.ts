// Módulos virtuales de @vite-pwa/astro (v2 movió sus tipos a un paquete interno).
declare module 'virtual:pwa-register' {
  export function registerSW(options?: {
    immediate?: boolean;
    onNeedRefresh?: () => void;
    onOfflineReady?: () => void;
  }): (reloadPage?: boolean) => Promise<void>;
}

declare module 'virtual:pwa-info' {
  export const pwaInfo:
    | {
        pwaInDevEnvironment: boolean;
        webManifest: { href: string; useCredentials: boolean; linkTag: string };
      }
    | undefined;
}
