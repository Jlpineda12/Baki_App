import { useState } from 'react';
import type { PracticeLevel } from '@lingopulse/shared';
import { Icon } from '../../icons/Icon';
import { Pip } from '../components/Pip';
import { createProfile } from '../lib/store';

const LEVELS: { id: PracticeLevel; es: string; hint: string }[] = [
  { id: 'A1', es: 'Empiezo de cero', hint: 'Saludos, números, lo básico' },
  { id: 'A2', es: 'Me defiendo un poco', hint: 'Frases cortas del día a día' },
  { id: 'B1', es: 'Converso con calma', hint: 'Desde aquí, todo en inglés' },
  { id: 'B2', es: 'Hablo con soltura', hint: 'Opiniones, series, trabajo' },
  { id: 'C1', es: 'Casi sin esfuerzo', hint: 'Matices y expresiones' },
  { id: 'C2', es: 'Nivel nativo', hint: 'Pulir detalles finos' },
];

/** Primer ingreso (siempre en español): nombre y nivel. */
export function Onboarding() {
  const [step, setStep] = useState<0 | 1>(0);
  const [name, setName] = useState('');
  const [level, setLevel] = useState<PracticeLevel | null>(null);

  return (
    <div className="onboard">
      <div className="onboard__card toy">
        <Pip size={200} greet />
        {step === 0 ? (
          <form
            className="onboard__form"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) setStep(1);
            }}
          >
            <p className="eyebrow">Paso 1 de 2</p>
            <h1>¡Hola! Soy Pip</h1>
            <p className="muted">Te acompaño a aprender inglés un ratito cada día. ¿Cómo te llamas?</p>
            <label className="field">
              <span className="sr-only">Tu nombre</span>
              <input autoFocus value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" autoComplete="given-name" />
            </label>
            <button className="btn btn--leaf" disabled={!name.trim()}>
              Seguir <Icon name="next" size={22} />
            </button>
          </form>
        ) : (
          <div className="onboard__form">
            <p className="eyebrow">Paso 2 de 2</p>
            <h1>¿Qué tal tu inglés, {name.trim()}?</h1>
            <p className="muted">Desde B1 el juego entero pasa a inglés. Puedes cambiarlo después.</p>
            <div className="levels" role="radiogroup" aria-label="Nivel">
              {LEVELS.map((l) => (
                <button key={l.id} type="button" role="radio" aria-checked={level === l.id} className={`level ${level === l.id ? 'is-on' : ''}`} onClick={() => setLevel(l.id)}>
                  <b>{l.id}</b>
                  <span>
                    {l.es}
                    <small>{l.hint}</small>
                  </span>
                </button>
              ))}
            </div>
            <div className="row">
              <button type="button" className="btn btn--ghost" onClick={() => setStep(0)}>
                <Icon name="back" size={22} /> Atrás
              </button>
              <button type="button" className="btn btn--leaf" disabled={!level} onClick={() => level && createProfile(name, level)}>
                ¡A jugar! <Icon name="play" size={22} fill="#fff" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
