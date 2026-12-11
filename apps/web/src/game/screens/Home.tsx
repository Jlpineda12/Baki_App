import { getDailyDrop, getDailyPractice, localDateKey } from '@lingopulse/shared';
import { IslandMap, type MapStop } from '../components/IslandMap';
import { useT } from '../lib/i18n';
import { isDone, streakNow, useGame } from '../lib/store';

/** Inicio: saludo + mapa de la sesión de hoy (cofre → escuchar → leer → hablar → arena). */
export function Home() {
  const game = useGame();
  const t = useT();
  const level = game.profile!.level;
  const today = localDateKey();
  const drop = getDailyDrop(today, level);
  const practice = getDailyPractice(today, level);
  const streak = streakNow(game);
  const hour = new Date().getHours();
  const hello = hour < 12 ? t('Buenos días', 'Good morning') : hour < 19 ? t('Buenas tardes', 'Good afternoon') : t('Buenas noches', 'Good evening');

  const stops: MapStop[] = [
    { id: 'daily', route: 'daily', icon: 'chest', color: 'var(--lp-chest)', label: t('Cofre diario', 'Daily chest'), sub: drop.featured.term, done: isDone('daily') },
    { id: 'listening', route: 'listening', icon: 'headphones', color: 'var(--lp-listening)', label: t('Escuchar', 'Listening'), sub: practice.listening.title, done: isDone(`listening:${practice.listening.id}`) },
    { id: 'reading', route: 'reading', icon: 'book', color: 'var(--lp-reading)', label: t('Leer', 'Reading'), sub: practice.reading.title, done: isDone(`reading:${practice.reading.id}`) },
    { id: 'speaking', route: null, icon: 'mic', color: 'var(--lp-speaking)', label: t('Hablar', 'Speaking'), sub: t('Muy pronto en la web', 'Coming soon'), locked: true },
    { id: 'arena', route: null, icon: 'trophy', color: 'var(--lp-arena)', label: t('Arena', 'Arena'), sub: t('Muy pronto', 'Coming soon'), locked: true },
  ];
  const doneCount = stops.filter((s) => s.done).length;

  return (
    <div className="home">
      <header className="home__head">
        <p className="eyebrow">
          {hello}, {game.profile!.name}
        </p>
        <h1>{doneCount === 0 ? t('Tu ruta de hoy', "Today's route") : doneCount >= 3 ? t('¡Ruta completada!', 'Route complete!') : t('¡Vas muy bien!', "You're on a roll!")}</h1>
        <p className="muted">
          {streak.atRisk
            ? t('Tu racha está en riesgo: completa una parada para salvarla.', 'Your streak is at risk: finish one stop to save it.')
            : t(`${doneCount} de 3 paradas listas · unos 5 minutos`, `${doneCount} of 3 stops done · about 5 minutes`)}
        </p>
      </header>
      <IslandMap stops={stops} />
    </div>
  );
}
