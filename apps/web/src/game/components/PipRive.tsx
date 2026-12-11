import '../../lib/rive-wasm';
import { useEffect, useImperativeHandle, type Ref } from 'react';
import { Alignment, Fit, Layout, useRive, useStateMachineInput } from '@rive-app/react-canvas-lite';
import type { PipHandle } from './Pip';

const SM = 'Pip';

/** Parte Rive de Pip: se carga aparte y solo en el navegador. */
export default function PipRive({ handle, greet, onReady }: { handle: Ref<PipHandle>; greet: boolean; onReady: () => void }) {
  const { rive, RiveComponent } = useRive({
    src: '/rive/pip.riv',
    stateMachines: SM,
    autoplay: true,
    layout: new Layout({ fit: Fit.Contain, alignment: Alignment.BottomCenter }),
    onLoad: onReady,
  });
  const happy = useStateMachineInput(rive, SM, 'happy');
  const sad = useStateMachineInput(rive, SM, 'sad');
  const wave = useStateMachineInput(rive, SM, 'wave');

  useImperativeHandle(handle, () => ({ play: (mood) => ({ happy, sad, wave })[mood]?.fire() }), [happy, sad, wave]);

  useEffect(() => {
    if (!greet || !wave) return;
    const id = window.setTimeout(() => wave.fire(), 450);
    return () => window.clearTimeout(id);
  }, [greet, wave]);

  return <RiveComponent className="pip__canvas" aria-hidden="true" />;
}
