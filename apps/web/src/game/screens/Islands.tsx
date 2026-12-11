import { getDailyPractice, localDateKey } from '@lingopulse/shared';
import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/icons';
import { useT } from '../lib/i18n';
import { hrefFor, type Route } from '../lib/router';
import { isDone, useGame } from '../lib/store';

/** Mundos por habilidad. Hablar y Escribir necesitan el coach con IA (servidor): llegan con el despliegue. */
export function Islands() {
  const game = useGame();
  const t = useT();
  const p = getDailyPractice(localDateKey(), game.profile!.level);
  const worlds: { id: string; route: Route | null; icon: IconName; color: string; title: string; sub: string; done?: boolean }[] = [
    { id: 'listening', route: 'listening', icon: 'headphones', color: 'var(--lp-listening)', title: t('Escuchar', 'Listening'), sub: `${p.listening.emoji} ${p.listening.title}`, done: isDone(`listening:${p.listening.id}`) },
    { id: 'reading', route: 'reading', icon: 'book', color: 'var(--lp-reading)', title: t('Leer', 'Reading'), sub: `${p.reading.emoji} ${p.reading.title}`, done: isDone(`reading:${p.reading.id}`) },
    { id: 'speaking', route: null, icon: 'mic', color: 'var(--lp-speaking)', title: t('Hablar', 'Speaking'), sub: `${p.speaking.emoji} ${p.speaking.title}` },
    { id: 'writing', route: null, icon: 'quill', color: 'var(--lp-writing)', title: t('Escribir', 'Writing'), sub: `${p.writing.emoji} ${p.writing.title}` },
  ];
  return (
    <div className="screen">
      <header className="screen__head">
        <p className="eyebrow"><Icon name="compass" size={22} /> {t('Islas', 'Islands')} · {game.profile!.level}</p>
        <h1>{t('Elige una isla', 'Pick an island')}</h1>
        <p className="muted">{t('Cada día hay ejercicios nuevos para tu nivel.', 'New exercises for your level every day.')}</p>
      </header>
      <div className="worlds">
        {worlds.map((w) => {
          const inner = (
            <>
              <span className="world__icon"><Icon name={w.icon} size={44} /></span>
              <span className="world__text">
                <strong>{w.title}</strong>
                <small>{w.sub}</small>
              </span>
              <span className="world__state">
                {w.route ? (w.done ? <Icon name="check" size={26} /> : <Icon name="next" size={26} />) : <span className="chip">{t('Pronto', 'Soon')}</span>}
              </span>
            </>
          );
          return w.route ? (
            <a key={w.id} href={hrefFor(w.route)} className={`world toy ${w.done ? 'is-done' : ''}`} style={{ '--world': w.color } as React.CSSProperties}>{inner}</a>
          ) : (
            <div key={w.id} className="world toy is-soon" style={{ '--world': w.color } as React.CSSProperties} aria-disabled="true">{inner}</div>
          );
        })}
      </div>
    </div>
  );
}
