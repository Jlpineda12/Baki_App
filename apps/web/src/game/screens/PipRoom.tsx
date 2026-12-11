import { useState } from 'react';
import { localDateKey, STREAK_MILESTONES, type PracticeLevel } from '@lingopulse/shared';
import { Icon } from '../../icons/Icon';
import { Pip, type PipHandle } from '../components/Pip';
import { useT } from '../lib/i18n';
import { playerLevel, setLevel, streakNow, useGame, resetGame } from '../lib/store';

const LEVELS: PracticeLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/** La casa de Pip: mascota grande, estadísticas, metas de racha y ajustes. */
export function PipRoom({ pip }: { pip: React.RefObject<PipHandle | null> }) {
  const game = useGame();
  const t = useT();
  const streak = streakNow(game);
  const lvl = playerLevel(game.xp);
  const [pets, setPets] = useState(0);
  const next = STREAK_MILESTONES.find((m) => m.days > game.streak.streak);
  const todayDone = game.done[localDateKey()]?.length ?? 0;
  const mood = todayDone > 0 ? t('Feliz: ya practicaron hoy', 'Happy: you practiced today') : t('Esperándote para practicar', 'Waiting to practice with you');

  return (
    <div className="screen pip-room">
      <section className="pip-room__stage toy">
        <div className="pip-room__sky" aria-hidden="true" />
        <Pip size={280} ref={pip} greet onTap={() => setPets((p) => p + 1)} />
        <p className="pip-room__mood">{mood}{pets > 0 ? ` · ${pets} ❤` : ''}</p>
        <div className="row">
          <button type="button" className="btn btn--sm" onClick={() => pip.current?.play('wave')}>
            <Icon name="sparkle" size={20} /> {t('Saludar', 'Wave')}
          </button>
          <button type="button" className="btn btn--coral btn--sm" onClick={() => { pip.current?.play('happy'); setPets((p) => p + 1); }}>
            <Icon name="heart" size={20} fill="#fff" /> {t('Mimar', 'Pet')}
          </button>
        </div>
      </section>

      <section className="stats">
        <div className="stat toy"><Icon name="flame" size={34} /><b>{streak.streak}</b><small>{t('días de racha', 'day streak')}</small></div>
        <div className="stat toy"><Icon name="trophy" size={34} /><b>{game.streak.bestStreak}</b><small>{t('mejor racha', 'best streak')}</small></div>
        <div className="stat toy"><Icon name="shield" size={34} /><b>{game.streak.shields}</b><small>{t('escudos', 'shields')}</small></div>
        <div className="stat toy"><Icon name="star" size={34} /><b>{lvl.level}</b><small>{game.xp} XP</small></div>
      </section>

      {next && (
        <section className="goal toy">
          <Icon name="gift" size={40} />
          <div>
            <strong>{next.titleEs}</strong>
            <small>{t(`${next.days} días de racha · +${next.coins} monedas`, `${next.days}-day streak · +${next.coins} coins`)}</small>
            <div className="progress"><span style={{ width: `${(game.streak.streak / next.days) * 100}%` }} /></div>
          </div>
        </section>
      )}

      <section className="settings toy">
        <h3>{t('Tu nivel de inglés', 'Your English level')}</h3>
        <p className="muted">{t('A1–A2: explicaciones en español. Desde B1: todo en inglés.', 'A1–A2: explanations in Spanish. B1 and up: everything in English.')}</p>
        <div className="seg" role="radiogroup">
          {LEVELS.map((l) => (
            <button key={l} type="button" role="radio" aria-checked={game.profile!.level === l} className={game.profile!.level === l ? 'is-on' : ''} onClick={() => setLevel(l)}>
              {l}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          onClick={() => {
            if (window.confirm(t('¿Borrar el progreso de este navegador?', 'Erase progress on this browser?'))) resetGame();
          }}
        >
          {t('Empezar de cero', 'Start over')}
        </button>
      </section>
    </div>
  );
}
