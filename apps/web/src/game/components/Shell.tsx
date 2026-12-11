import type { ReactNode } from 'react';
import { Icon } from '../../icons/Icon';
import type { IconName } from '../../icons/icons';
import { useT } from '../lib/i18n';
import { hrefFor, type Route } from '../lib/router';
import { playerLevel, streakNow, useGame } from '../lib/store';

function Hud() {
  const game = useGame();
  const t = useT();
  const streak = streakNow(game);
  const lvl = playerLevel(game.xp);
  return (
    <div className="hud">
      <span className={`hud__item ${streak.atRisk ? 'is-risk' : ''}`} title={t('Racha', 'Streak')}>
        <Icon name="flame" size={26} fill={streak.streak ? undefined : '#A9B3C7'} />
        <b>{streak.streak}</b>
      </span>
      <span className="hud__item" title={t('Monedas', 'Coins')}>
        <Icon name="coin" size={26} />
        <b>{game.coins}</b>
      </span>
      <span className="hud__item hud__level" title={t('Nivel de jugador', 'Player level')}>
        <Icon name="star" size={26} />
        <b>{lvl.level}</b>
        <span className="hud__bar"><span style={{ width: `${(lvl.into / lvl.need) * 100}%` }} /></span>
      </span>
    </div>
  );
}

const NAV: { route: Route; icon: IconName; es: string; en: string }[] = [
  { route: 'home', icon: 'map', es: 'Mapa', en: 'Map' },
  { route: 'daily', icon: 'chest', es: 'Cofre', en: 'Chest' },
  { route: 'islands', icon: 'compass', es: 'Islas', en: 'Islands' },
  { route: 'pip', icon: 'paw', es: 'Pip', en: 'Pip' },
];

/** Marco del juego: riel lateral en escritorio, barra inferior en móvil, HUD siempre visible. */
export function Shell({ route, children, aside }: { route: Route; children: ReactNode; aside?: ReactNode }) {
  const t = useT();
  const active: Route = route === 'listening' || route === 'reading' ? 'islands' : route;
  return (
    <div className="shell">
      <nav className="rail" aria-label={t('Navegación', 'Navigation')}>
        <a className="rail__brand" href="/" aria-label="LingoPulse">
          <img src="/pip.svg" alt="" width={56} height={56} />
        </a>
        {NAV.map((n) => (
          <a key={n.route} href={hrefFor(n.route)} className={`rail__link ${active === n.route ? 'is-active' : ''}`} aria-current={active === n.route ? 'page' : undefined}>
            <Icon name={n.icon} size={30} />
            <span>{t(n.es, n.en)}</span>
          </a>
        ))}
      </nav>
      <header className="topbar">
        <Hud />
      </header>
      <main className="stage" id="main">
        {children}
      </main>
      {aside && <aside className="side">{aside}</aside>}
    </div>
  );
}
