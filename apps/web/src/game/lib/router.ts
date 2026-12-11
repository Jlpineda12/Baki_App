import { useSyncExternalStore } from 'react';

/** Navegación por hash (#/cofre): funciona en cualquier hosting estático y sin recargar el juego. */
export type Route = 'home' | 'daily' | 'islands' | 'listening' | 'reading' | 'pip';

const ROUTES: Record<string, Route> = { '': 'home', cofre: 'daily', islas: 'islands', escuchar: 'listening', leer: 'reading', pip: 'pip' };
const PATHS: Record<Route, string> = { home: '', daily: 'cofre', islands: 'islas', listening: 'escuchar', reading: 'leer', pip: 'pip' };

function current(): Route {
  const key = window.location.hash.replace(/^#\/?/, '').split('?')[0] ?? '';
  return ROUTES[key] ?? 'home';
}

const subscribe = (l: () => void) => {
  window.addEventListener('hashchange', l);
  return () => window.removeEventListener('hashchange', l);
};

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, current, () => 'home' as Route);
}

export function hrefFor(route: Route) {
  return `#/${PATHS[route]}`;
}

export function go(route: Route) {
  window.location.hash = `/${PATHS[route]}`;
}
