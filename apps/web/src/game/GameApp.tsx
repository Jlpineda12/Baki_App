import { useRef } from 'react';
import { Pip, type PipHandle, type PipMood } from './components/Pip';
import { Shell } from './components/Shell';
import { useT } from './lib/i18n';
import { useRoute } from './lib/router';
import { useGame } from './lib/store';
import { Daily } from './screens/Daily';
import { Home } from './screens/Home';
import { Islands } from './screens/Islands';
import { Listening } from './screens/Listening';
import { Onboarding } from './screens/Onboarding';
import { PipRoom } from './screens/PipRoom';
import { Reading } from './screens/Reading';
import './game.css';

/** Isla React del juego (/jugar). Todo corre en el navegador; el progreso queda en este dispositivo. */
export default function GameApp() {
  const game = useGame();
  const route = useRoute();
  const t = useT();
  const pip = useRef<PipHandle | null>(null);
  const sidePip = useRef<PipHandle | null>(null);
  // En pantallas de ejercicio, Pip reacciona desde el panel lateral (escritorio).
  const react: React.RefObject<PipHandle | null> = {
    get current() {
      return {
        play: (m: PipMood) => {
          pip.current?.play(m);
          sidePip.current?.play(m);
        },
      };
    },
  };

  if (!game.profile) return <Onboarding />;

  const screen =
    route === 'daily' ? <Daily pip={react} /> :
    route === 'islands' ? <Islands /> :
    route === 'listening' ? <Listening pip={react} /> :
    route === 'reading' ? <Reading pip={react} /> :
    route === 'pip' ? <PipRoom pip={pip} /> :
    <Home />;

  const aside =
    route === 'pip' ? undefined : (
      <div className="side__pip toy">
        <Pip size={200} ref={sidePip} greet={route === 'home'} />
        <p className="side__bubble">
          {route === 'home'
            ? t('¡Toca una isla para empezar!', 'Tap an island to start!')
            : t('¡Tú puedes! Estoy contigo.', "You've got this! I'm right here.")}
        </p>
      </div>
    );

  return (
    <Shell route={route} aside={aside}>
      <div key={route} className="screen-in">{screen}</div>
    </Shell>
  );
}
