import { useRef, useState } from 'react';
import type { MultipleChoiceQuestion } from '@lingopulse/shared';
import { Icon } from '../../icons/Icon';
import { Choice, Progress } from './Quiz';
import { RewardCard } from './Reward';
import type { PipHandle } from './Pip';
import { useT } from '../lib/i18n';
import { go } from '../lib/router';
import { completeActivity, type Reward } from '../lib/store';

/** Ronda de preguntas de comprensión con recompensa al final (Escuchar y Leer). */
export function QuestionRound({
  activityId,
  questions,
  pip,
  onBack,
}: {
  activityId: string;
  questions: MultipleChoiceQuestion[];
  pip: React.RefObject<PipHandle | null>;
  onBack: () => void;
}) {
  const t = useT();
  const [index, setIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [reward, setReward] = useState<Reward | null | undefined>(undefined);
  const score = useRef(0);

  if (reward !== undefined) {
    return <RewardCard reward={reward} score={score.current} total={questions.length} onDone={() => go('home')} />;
  }
  const q = questions[index]!;
  return (
    <>
      <header className="screen__head screen__head--row">
        <button type="button" className="icon-btn" onClick={onBack} aria-label={t('Volver', 'Back')}>
          <Icon name="back" size={24} />
        </button>
        <Progress value={index + (answered ? 1 : 0)} max={questions.length} />
      </header>
      <Choice
        key={index}
        prompt={<p className="choice__q">{q.question}</p>}
        options={q.options}
        answerIndex={q.answerIndex}
        explanation={q.explanationEn}
        onAnswer={(ok) => {
          setAnswered(true);
          if (ok) score.current += 1;
          pip.current?.play(ok ? 'happy' : 'sad');
        }}
      />
      {answered && (
        <button
          type="button"
          className="btn btn--leaf btn--wide"
          onClick={() => {
            setAnswered(false);
            if (index + 1 < questions.length) return setIndex(index + 1);
            setReward(completeActivity(activityId, { coins: 8 + score.current * 4, xp: 15 + score.current * 5 }));
            pip.current?.play('happy');
          }}
        >
          {index + 1 < questions.length ? t('Siguiente', 'Next') : t('Ver recompensa', 'See reward')} <Icon name="next" size={22} />
        </button>
      )}
    </>
  );
}
