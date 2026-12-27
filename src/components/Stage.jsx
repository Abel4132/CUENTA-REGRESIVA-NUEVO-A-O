import { useState } from 'react';
import { useNow } from '../hooks/useNow.js';
import { formatRemaining, getPhase } from '../lib/time.js';
import Clock from './Clock.jsx';
import FinalCountdown from './FinalCountdown.jsx';
import Celebration from './Celebration.jsx';
import Fireworks from './Fireworks.jsx';
import GlassScene from './GlassScene.jsx';

/** El escenario que se proyecta. Calcula su propia fase a partir de la hora meta. */
export default function Stage({ targetMs, message, units, year, design, onBurst }) {
  const now = useNow(100);
  const { phase, seconds } = getPhase(targetMs - now);
  const [glassFailed, setGlassFailed] = useState(false); // sin WebGL2 se usa el diseño clásico
  const glass = (design === 'silver' || design === 'gold') && !glassFailed;

  return (
    <div className="stage" data-phase={phase}>
      {glass ? (
        <GlassScene
          variant={design}
          targetMs={targetMs}
          message={message}
          units={units}
          year={year}
          onUnsupported={() => setGlassFailed(true)}
        />
      ) : (
        <div className="stage-bg" aria-hidden="true">
          <span className="glow glow-a" />
          <span className="glow glow-b" />
          <span className="dust" />
        </div>
      )}
      <Fireworks active={phase === 'celebrate'} onBurst={onBurst} />
      {glass ? (
        <p className="sr-only" role="timer" aria-live={phase === 'clock' ? 'off' : 'assertive'}>
          {phase === 'clock' && formatRemaining(seconds)}
          {phase === 'final' && seconds}
          {phase === 'celebrate' && `${message} ${year}`}
        </p>
      ) : (
        <div className="stage-content">
          {phase === 'clock' && <Clock seconds={seconds} units={units} year={year} />}
          {phase === 'final' && <FinalCountdown n={seconds} />}
          {phase === 'celebrate' && <Celebration message={message} year={year} />}
        </div>
      )}
    </div>
  );
}
