import { useMemo, useRef, useState } from 'react';
import { DAILY_CATEGORY_META, getDailyDrop, localDateKey, type DailyItem } from '@lingopulse/shared';
import { Icon } from '../../icons/Icon';
import { Choice, Progress } from '../components/Quiz';
import { RewardCard } from '../components/Reward';
import type { PipHandle } from '../components/Pip';
import { useLang, useT } from '../lib/i18n';
import { go } from '../lib/router';
import { speak } from '../lib/speech';
import { completeActivity, toggleSavedWord, useGame, type Reward } from '../lib/store';

function WordCard({ item }: { item: DailyItem }) {
  const t = useT();
  const lang = useLang();
  const game = useGame();
  const meta = DAILY_CATEGORY_META[item.category];
  const saved = game.savedWords.includes(item.id);
  return (
    <article className="word toy" style={{ '--cat': meta.color } as React.CSSProperties}>
      <div className="word__top">
        <span className="chip">{lang === 'en' ? meta.labelEn : meta.labelEs}</span>
        <button type="button" className={`icon-btn ${saved ? 'is-on' : ''}`} onClick={() => toggleSavedWord(item.id)} aria-pressed={saved} aria-label={t('Guardar palabra', 'Save word')}>
          <Icon name="heart" size={24} fill={saved ? undefined : '#ffffff'} />
        </button>
      </div>
      <h2 className="word__term">{item.term}</h2>
      <div className="word__say">
        {item.ipa && <span className="word__ipa">{item.ipa}</span>}
        <button type="button" className="btn btn--sea btn--sm" onClick={() => speak(item.term)}>
          <Icon name="speaker" size={22} /> {t('Oír', 'Listen')}
        </button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={() => speak(item.term, { slow: true })}>
          {t('Lento', 'Slow')}
        </button>
      </div>
      <p className="word__def">{item.definitionEn}</p>
      {lang === 'es' && <p className="word__es">🇪🇸 {item.spanish}</p>}
      <ul className="word__examples">
        {item.examples.slice(0, 2).map((ex) => (
          <li key={ex}>
            <button type="button" className="link-say" onClick={() => speak(ex)} aria-label={t('Escuchar ejemplo', 'Play example')}>
              <Icon name="speaker" size={18} />
            </button>
            {ex}
          </li>
        ))}
      </ul>
      {lang === 'es' && item.watchOutEs && <p className="word__tip">⚠️ {item.watchOutEs}</p>}
    </article>
  );
}

/** Cofre diario: palabra destacada + mini quiz con todas las del día. */
export function Daily({ pip }: { pip: React.RefObject<PipHandle | null> }) {
  const game = useGame();
  const t = useT();
  const drop = useMemo(() => getDailyDrop(localDateKey(), game.profile!.level), [game.profile]);
  const [phase, setPhase] = useState<'learn' | 'quiz' | 'done'>('learn');
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [reward, setReward] = useState<Reward | null>(null);
  const scoreRef = useRef(0);
  const items = drop.items;
  const item = items[index]!;

  if (phase === 'learn') {
    return (
      <div className="screen">
        <header className="screen__head">
          <p className="eyebrow"><Icon name="chest" size={22} /> {t('Cofre diario', 'Daily chest')}</p>
          <h1>{t('Tu palabra de hoy', 'Word of the day')}</h1>
        </header>
        <WordCard item={drop.featured} />
        <div className="others">
          <h3>{t(`Hoy también: ${items.length - 1} más`, `Also today: ${items.length - 1} more`)}</h3>
          <div className="others__list">
            {items.filter((i) => i.id !== drop.featured.id).map((i) => (
              <button key={i.id} type="button" className="mini toy" onClick={() => speak(i.term)}>
                <b>{i.term}</b>
                <small>{i.definitionEn}</small>
              </button>
            ))}
          </div>
        </div>
        <button type="button" className="btn btn--leaf btn--wide" onClick={() => setPhase('quiz')}>
          {t('Abrir el cofre', 'Open the chest')} <Icon name="sparkle" size={22} />
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="screen">
        <RewardCard reward={reward} score={score} total={items.length} onDone={() => go('home')} />
      </div>
    );
  }

  const options = item.quiz.options;
  const answerIndex = Math.max(0, options.indexOf(item.quiz.answer));
  const [before, after] = item.quiz.sentence.split('___');
  return (
    <div className="screen">
      <header className="screen__head screen__head--row">
        <button type="button" className="icon-btn" onClick={() => setPhase('learn')} aria-label={t('Volver', 'Back')}>
          <Icon name="back" size={24} />
        </button>
        <Progress value={index + (answered ? 1 : 0)} max={items.length} />
      </header>
      <Choice
        key={item.id}
        prompt={
          <>
            <p className="eyebrow">{t('Completa la frase', 'Fill the gap')}</p>
            <p className="gap-sentence">
              {before}
              <span className="gap">____</span>
              {after}
            </p>
          </>
        }
        options={options}
        answerIndex={answerIndex}
        explanation={`${item.term}: ${item.definitionEn}`}
        onAnswer={(ok) => {
          setAnswered(true);
          if (ok) {
            scoreRef.current += 1;
            setScore(scoreRef.current);
          }
          pip.current?.play(ok ? 'happy' : 'sad');
          speak(item.quiz.sentence.replace('___', item.quiz.answer));
        }}
      />
      {answered && (
        <button
          type="button"
          className="btn btn--leaf btn--wide"
          onClick={() => {
            setAnswered(false);
            if (index + 1 < items.length) {
              setIndex(index + 1);
              return;
            }
            const total = scoreRef.current;
            setReward(completeActivity('daily', { coins: 10 + total * 4, xp: 20 + total * 5 }));
            pip.current?.play('happy');
            setPhase('done');
          }}
        >
          {index + 1 < items.length ? t('Siguiente', 'Next') : t('Ver recompensa', 'See reward')} <Icon name="next" size={22} />
        </button>
      )}
    </div>
  );
}
