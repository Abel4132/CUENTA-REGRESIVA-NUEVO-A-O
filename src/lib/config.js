const STORAGE_KEY = 'cuenta-regresiva:config';

export const UNITS = [
  { key: 'days', label: 'Días', short: 'd', size: 86400 },
  { key: 'hours', label: 'Horas', short: 'h', size: 3600 },
  { key: 'minutes', label: 'Minutos', short: 'min', size: 60 },
  { key: 'seconds', label: 'Segundos', short: 's', size: 1 },
];

export const DESIGNS = [
  { key: 'classic', label: 'Clásico' },
  { key: 'silver', label: 'Cristal plata' },
  { key: 'gold', label: 'Cristal dorado' },
];

export const TEST_SECONDS = 15;
export const FINAL_SECONDS = 10;

/** 1 de enero a las 00:00 (hora local) del año siguiente a `from`. */
export function nextNewYear(from = new Date()) {
  return new Date(from.getFullYear() + 1, 0, 1, 0, 0, 0, 0);
}

const pad = (n) => String(n).padStart(2, '0');

/** Fecha -> valor de <input type="datetime-local"> en hora local. */
export function toInputValue(date) {
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

/** "YYYY-MM-DDTHH:mm[:ss]" se interpreta como hora local. */
export function parseTarget(value) {
  const ms = new Date(value).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function defaultConfig() {
  return {
    target: toInputValue(nextNewYear()),
    message: '¡Feliz Año Nuevo!',
    units: { days: true, hours: true, minutes: true, seconds: true },
    sound: true,
    design: 'classic',
  };
}

export function loadConfig() {
  const base = defaultConfig();
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return base;
    const merged = {
      ...base,
      ...saved,
      units: { ...base.units, ...(saved.units || {}) },
    };
    if (parseTarget(merged.target) === null) merged.target = base.target;
    if (!Object.values(merged.units).some(Boolean)) merged.units = base.units;
    if (!DESIGNS.some((d) => d.key === merged.design)) merged.design = base.design;
    return merged;
  } catch {
    return base;
  }
}

export function saveConfig(config) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    /* almacenamiento no disponible: se ignora */
  }
}

/** Año que se celebra: si la meta cae en diciembre, se celebra el siguiente. */
export function celebratedYear(targetMs) {
  const d = new Date(targetMs);
  return d.getMonth() === 11 ? d.getFullYear() + 1 : d.getFullYear();
}

/** Estado mínimo que necesita el escenario (vista previa, pantalla completa o ventana aparte). */
export function deriveStageState(config, testTargetMs = null) {
  const realTarget = parseTarget(config.target) ?? nextNewYear().getTime();
  return {
    targetMs: testTargetMs ?? realTarget,
    message: config.message.trim() || '¡Feliz Año Nuevo!',
    units: config.units,
    year: celebratedYear(realTarget),
    design: config.design,
  };
}
