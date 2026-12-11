import { lazy, Suspense, useEffect, useState, type Ref } from 'react';

export type PipMood = 'happy' | 'sad' | 'wave';
export interface PipHandle {
  play: (mood: PipMood) => void;
}

const PipRive = lazy(() => import('./PipRive'));

/**
 * Pip, la mascota. El dibujo SVG aparece al instante (también en el HTML del servidor);
 * la animación Rive (public/rive/pip.riv: idle + happy / sad / wave) se carga después y lo reemplaza.
 */
export function Pip({ size = 220, ref, greet = false, onTap }: { size?: number; ref?: Ref<PipHandle>; greet?: boolean; onTap?: () => void }) {
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [handle, setHandle] = useState<PipHandle | null>(null);
  useEffect(() => setMounted(true), []);

  // Expone play() hacia afuera; si Rive aún no cargó, no hace nada.
  useEffect(() => {
    if (!ref) return;
    const api: PipHandle = { play: (m) => handle?.play(m) };
    if (typeof ref === 'function') ref(api);
    else ref.current = api;
  }, [ref, handle]);

  return (
    <button
      type="button"
      className={`pip ${ready ? 'is-ready' : ''}`}
      style={{ width: size, height: size }}
      onClick={() => {
        handle?.play('happy');
        onTap?.();
      }}
      aria-label="Pip"
    >
      <img src="/pip.svg" alt="" width={size} height={size} className="pip__fallback" />
      {mounted && (
        <Suspense fallback={null}>
          <PipRive handle={setHandle} greet={greet} onReady={() => setReady(true)} />
        </Suspense>
      )}
    </button>
  );
}
