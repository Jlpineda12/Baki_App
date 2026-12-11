import { useState } from 'react';
import { Icon } from '../../icons/Icon';
import { useT } from '../lib/i18n';

/** Pregunta de opción múltiple con feedback inmediato. */
export function Choice({
  prompt,
  options,
  answerIndex,
  explanation,
  onAnswer,
}: {
  prompt: React.ReactNode;
  options: string[];
  answerIndex: number;
  explanation?: string;
  onAnswer: (correct: boolean) => void;
}) {
  const t = useT();
  const [picked, setPicked] = useState<number | null>(null);
  const done = picked !== null;
  return (
    <div className="choice">
      <div className="choice__prompt">{prompt}</div>
      <div className="choice__options">
        {options.map((opt, i) => {
          const state = !done ? '' : i === answerIndex ? 'is-right' : i === picked ? 'is-wrong' : 'is-dim';
          return (
            <button
              key={opt + i}
              type="button"
              className={`option ${state}`}
              disabled={done}
              onClick={() => {
                setPicked(i);
                onAnswer(i === answerIndex);
              }}
            >
              <span className="option__key">{String.fromCharCode(65 + i)}</span>
              <span>{opt}</span>
              {done && i === answerIndex && <Icon name="check" size={22} className="option__mark" />}
              {done && i === picked && i !== answerIndex && <Icon name="close" size={20} className="option__mark" />}
            </button>
          );
        })}
      </div>
      {done && (
        <p className={`choice__feedback ${picked === answerIndex ? 'is-right' : 'is-wrong'}`} role="status">
          <strong>{picked === answerIndex ? t('¡Correcto!', 'Correct!') : t('Casi…', 'Not quite…')}</strong>{' '}
          {explanation}
        </p>
      )}
    </div>
  );
}

/** Barra de progreso de una ronda de preguntas. */
export function Progress({ value, max }: { value: number; max: number }) {
  return (
    <div className="progress" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <span style={{ width: `${(value / Math.max(1, max)) * 100}%` }} />
    </div>
  );
}
