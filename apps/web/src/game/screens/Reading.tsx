import { useMemo, useState } from 'react';
import { getDailyPractice, localDateKey } from '@lingopulse/shared';
import { Icon } from '../../icons/Icon';
import { QuestionRound } from '../components/QuestionRound';
import type { PipHandle } from '../components/Pip';
import { useT } from '../lib/i18n';
import { speak } from '../lib/speech';
import { useGame } from '../lib/store';

/** Isla de Leer: texto con glosario tocable y preguntas de comprensión. */
export function Reading({ pip }: { pip: React.RefObject<PipHandle | null> }) {
  const game = useGame();
  const t = useT();
  const passage = useMemo(() => getDailyPractice(localDateKey(), game.profile!.level).reading, [game.profile]);
  const [phase, setPhase] = useState<'read' | 'quiz'>('read');
  const [word, setWord] = useState<string | null>(null);
  const glossary = Object.entries(passage.glossary);

  if (phase === 'quiz') {
    return (
      <div className="screen">
        <QuestionRound activityId={`reading:${passage.id}`} questions={passage.questions} pip={pip} onBack={() => setPhase('read')} />
      </div>
    );
  }
  return (
    <div className="screen">
      <header className="screen__head">
        <p className="eyebrow"><Icon name="book" size={22} /> {t('Isla de Leer', 'Reading island')} · {passage.level}</p>
        <h1>{passage.emoji} {passage.title}</h1>
      </header>
      <article className="passage toy">
        {passage.paragraphs.map((p, i) => (
          <p key={i}>
            {p}{' '}
            <button type="button" className="link-say" onClick={() => speak(p)} aria-label={t('Escuchar párrafo', 'Play paragraph')}>
              <Icon name="speaker" size={18} />
            </button>
          </p>
        ))}
      </article>
      {glossary.length > 0 && (
        <section className="glossary">
          <h3>{t('Palabras clave', 'Key words')}</h3>
          <div className="glossary__chips">
            {glossary.map(([term]) => (
              <button key={term} type="button" className={`chip chip--btn ${word === term ? 'is-on' : ''}`} onClick={() => { setWord(word === term ? null : term); speak(term); }}>
                {term}
              </button>
            ))}
          </div>
          {word && <p className="glossary__def" role="status"><b>{word}</b>: {passage.glossary[word]}</p>}
        </section>
      )}
      <button type="button" className="btn btn--leaf btn--wide" onClick={() => setPhase('quiz')}>
        {t('Responder preguntas', 'Answer questions')} <Icon name="next" size={22} />
      </button>
    </div>
  );
}
