import { FINAL_SECONDS, UNITS } from './config.js';

/** Fase del escenario según los milisegundos que faltan. */
export function getPhase(remaining) {
  const seconds = Math.ceil(remaining / 1000);
  const phase = remaining <= 0 ? 'celebrate' : seconds <= FINAL_SECONDS ? 'final' : 'clock';
  return { phase, seconds };
}

/**
 * Reparte los segundos restantes entre las unidades visibles.
 * Si se oculta una unidad mayor, su valor se acumula en la siguiente visible
 * (p. ej. sin "días" se muestran 72 horas).
 */
export function splitTime(totalSeconds, units) {
  let shown = UNITS.filter((u) => units[u.key]);
  if (shown.length === 0) shown = [UNITS[3]];
  let rest = Math.max(0, totalSeconds);
  return shown.map((u) => {
    const value = Math.floor(rest / u.size);
    rest -= value * u.size;
    return { ...u, value };
  });
}

export function formatRemaining(totalSeconds) {
  const s = Math.max(0, totalSeconds);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const hms = [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
  return d > 0 ? `${d} d ${hms}` : hms;
}
