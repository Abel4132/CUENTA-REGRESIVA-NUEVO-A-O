import { Fragment } from 'react';
import { splitTime } from '../lib/time.js';

/** Cada dígito se vuelve a montar al cambiar, lo que dispara su animación CSS. */
function Digits({ value, minLength }) {
  const text = String(value).padStart(minLength, '0');
  return Array.from(text).map((ch, i) => (
    <span key={`${text.length - i}-${ch}`} className="digit">
      {ch}
    </span>
  ));
}

export default function Clock({ seconds, units, year }) {
  const parts = splitTime(seconds, units);
  return (
    <div className="clock">
      <p className="eyebrow">Cuenta regresiva · {year}</p>
      <div className="clock-units" role="timer" aria-live="off">
        {parts.map((p, i) => (
          <Fragment key={p.key}>
            {i > 0 && <span className="clock-sep">:</span>}
            <div className="clock-unit">
              <span className="clock-value">
                <Digits value={p.value} minLength={2} />
              </span>
              <span className="clock-label">{p.label}</span>
            </div>
          </Fragment>
        ))}
      </div>
      <span className="clock-rule" />
    </div>
  );
}
