import { useEffect, useMemo, useState } from 'react';
import { getDailyPractice, localDateKey } from '@lingopulse/shared';
import { Icon } from '../../icons/Icon';
import { QuestionRound } from '../components/QuestionRound';
import type { PipHandle } from '../components/Pip';
import { useLang, useT } from '../lib/i18n';
import { canSpeak, speak } from '../lib/speech';
import { useGame } from '../lib/store';

/** Isla de Escuchar: el diálogo se lee con voces distintas, con o sin texto, y luego preguntas. */
export function Listening({ pip }: { pip: React.RefObject<PipHandle | null> }) {
  const game = useGame();
  const t = useT();
  const lang = useLang();
  const track = useMemo(() => getDailyPractice(localDateKey(), game.profile!.level).listening, [game.profile]);
  const [phase, setPhase] = useState<'listen' | 'quiz'>('listen');
  const [showText, setShowText] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const [plays, setPlays] = useState(0);

  useEffect(() => () => speechSynthesis?.cancel(), []);

  const playAll = async () => {
    setPlays((p) => p + 1);
    for (let i = 0; i < track.segments.length; i++) {
      const seg = track.segments[i]!;
      setPlaying(i);
      await new Promise<void>((done) => {
        const u = speak(seg.text, { lang: seg.speaker === 'B' ? 'en-GB' : 'en-US', onEnd: done });
        if (!u) done();
      });
    }
    setPlaying(null);
  };

  if (phase === 'quiz') {
    return (
      <div className="screen">
        <QuestionRound activityId={`listening:${track.id}`} questions={track.questions} pip={pip} onBack={() => setPhase('listen')} />
      </div>
    );
  }

  return (
    <div className="screen">
      <header className="screen__head">
        <p className="eyebrow"><Icon name="headphones" size={22} /> {t('Isla de Escuchar', 'Listening island')} · {track.level}</p>
        <h1>{track.emoji} {track.title}</h1>
        {lang === 'es' && <p className="muted">{track.contextEs}</p>}
      </header>
      <div className="player toy">
        <button type="button" className="player__play btn btn--coral" onClick={playAll} disabled={!canSpeak() || playing !== null}>
          <Icon name={playing !== null ? 'wave' : 'play'} size={30} fill="#fff" />
          {playing !== null ? t('Escuchando…', 'Playing…') : plays ? t('Otra vez', 'Play again') : t('Escuchar', 'Play')}
        </button>
        <label className="toggle">
          <input type="checkbox" checked={showText} onChange={(e) => setShowText(e.target.checked)} />
          <span>{t('Mostrar texto', 'Show transcript')}</span>
        </label>
      </div>
      <ol className={`transcript ${showText ? '' : 'is-hidden'}`}>
        {track.segments.map((s, i) => (
          <li key={i} className={`line line--${s.speaker} ${playing === i ? 'is-on' : ''}`}>
            <span className="line__who" title={s.speaker}>{s.speaker === 'Narrator' ? 'N' : s.speaker}</span>
            <span className="line__text">{showText ? s.text : '• • • • • •'}</span>
          </li>
        ))}
      </ol>
      <button type="button" className="btn btn--leaf btn--wide" disabled={plays === 0} onClick={() => setPhase('quiz')}>
        {t('Responder preguntas', 'Answer questions')} <Icon name="next" size={22} />
      </button>
    </div>
  );
}
