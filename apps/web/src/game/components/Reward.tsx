import { useEffect } from 'react';
import { Icon } from '../../icons/Icon';
import { useT } from '../lib/i18n';
import type { Reward } from '../lib/store';

/** Tarjeta de recompensa con monedas que saltan. */
export function RewardCard({ reward, score, total, onDone }: { reward: Reward | null; score: number; total: number; onDone: () => void }) {
  const t = useT();
  useEffect(() => {
    if (!reward || typeof navigator.vibrate !== 'function') return;
    navigator.vibrate([20, 40, 20]);
  }, [reward]);
  return (
    <div className="reward toy">
      <div className="reward__burst" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span key={i} style={{ '--i': i } as React.CSSProperties}>
            <Icon name={i % 3 === 0 ? 'star' : 'coin'} size={26} />
          </span>
        ))}
      </div>
      <p className="eyebrow">{t('Resultado', 'Score')}</p>
      <h2 className="reward__score">
        {score}/{total}
      </h2>
      {reward ? (
        <div className="reward__chips">
          <span className="chip"><Icon name="coin" size={20} /> +{reward.coins}</span>
          <span className="chip"><Icon name="bolt" size={20} /> +{reward.xp} XP</span>
          <span className="chip"><Icon name="flame" size={20} /> {reward.streak.state.streak}</span>
        </div>
      ) : (
        <p className="muted">{t('Ya cobraste esta recompensa hoy. ¡Igual sumaste práctica!', 'You already claimed this reward today. Practice still counts!')}</p>
      )}
      {reward?.streak.milestone && (
        <p className="reward__milestone">
          <Icon name="crown" size={22} /> {reward.streak.milestone.titleEs} · {reward.streak.milestone.days} {t('días', 'days')}
        </p>
      )}
      <button type="button" className="btn btn--leaf" onClick={onDone}>
        {t('Continuar', 'Continue')} <Icon name="next" size={22} />
      </button>
    </div>
  );
}
