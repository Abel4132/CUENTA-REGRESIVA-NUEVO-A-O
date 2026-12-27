import { useEffect, useState } from 'react';
import { UNITS, TEST_SECONDS, parseTarget } from '../lib/config.js';
import { formatRemaining } from '../lib/time.js';
import { useNow } from '../hooks/useNow.js';
import { isAudioReady } from '../lib/sound.js';

function Status({ targetMs, testing }) {
  const now = useNow(250);
  const seconds = Math.ceil((targetMs - now) / 1000);
  let text;
  let tone = 'idle';
  if (seconds <= 0) {
    text = testing ? 'Prueba: celebrando' : '¡Celebrando!';
    tone = 'live';
  } else if (testing) {
    text = `Prueba en curso · ${seconds} s`;
    tone = 'test';
  } else {
    text = `Faltan ${formatRemaining(seconds)}`;
  }
  return (
    <span className={`status status-${tone}`}>
      <span className="status-dot" />
      {text}
    </span>
  );
}

export default function ConfigPanel({ config, onChange, targetMs, testing, onTest, onCancelTest, onReset }) {
  const [dateDraft, setDateDraft] = useState(config.target);
  useEffect(() => setDateDraft(config.target), [config.target]);

  useNow(1000); // refresca el estado del audio y del botón Reiniciar
  const audioReady = isAudioReady();
  const celebrating = targetMs <= Date.now();
  const activeUnits = Object.values(config.units).filter(Boolean).length;

  const update = (patch) => onChange({ ...config, ...patch });

  const onDate = (value) => {
    setDateDraft(value);
    if (parseTarget(value) !== null) update({ target: value });
  };

  const toggleUnit = (key) => {
    const on = !config.units[key];
    if (!on && activeUnits === 1) return; // siempre al menos una unidad
    update({ units: { ...config.units, [key]: on } });
  };

  return (
    <header className="panel">
      <div className="panel-head">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <p className="brand-title">Cuenta regresiva</p>
            <p className="brand-sub">Panel de configuración</p>
          </div>
        </div>
        <Status targetMs={targetMs} testing={testing} />
      </div>

      <div className="panel-grid">
        <label className="field">
          <span className="field-label">Fecha y hora del Año Nuevo</span>
          <input
            type="datetime-local"
            step="1"
            value={dateDraft}
            onChange={(e) => onDate(e.target.value)}
          />
          <span className="field-hint">Hora local de este equipo</span>
        </label>

        <label className="field">
          <span className="field-label">Mensaje final</span>
          <input
            type="text"
            maxLength={60}
            value={config.message}
            placeholder="¡Feliz Año Nuevo!"
            onChange={(e) => update({ message: e.target.value })}
          />
          <span className="field-hint">Aparece animado al llegar a cero</span>
        </label>

        <fieldset className="field">
          <legend className="field-label">Formato del reloj</legend>
          <div className="chips">
            {UNITS.map((u) => (
              <button
                key={u.key}
                type="button"
                className={`chip ${config.units[u.key] ? 'is-on' : ''}`}
                aria-pressed={config.units[u.key]}
                onClick={() => toggleUnit(u.key)}
              >
                {u.label}
              </button>
            ))}
          </div>
          <span className="field-hint">Las unidades ocultas se suman a la siguiente</span>
        </fieldset>

        <div className="field">
          <span className="field-label">Sonido</span>
          <button
            type="button"
            className={`switch ${config.sound ? 'is-on' : ''}`}
            role="switch"
            aria-checked={config.sound}
            onClick={() => update({ sound: !config.sound })}
          >
            <span className="switch-knob" />
            {config.sound ? 'Activado' : 'Silenciado'}
          </button>
          <span className="field-hint">
            {config.sound && !audioReady
              ? 'Haz clic en cualquier parte para habilitar el audio'
              : 'Suena desde esta ventana'}
          </span>
        </div>
      </div>

      <div className="panel-actions">
        {testing ? (
          <button type="button" className="btn btn-ghost" onClick={onCancelTest}>
            Cancelar prueba
          </button>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={onTest}>
            Probar animación ({TEST_SECONDS} s)
          </button>
        )}
        <button type="button" className="btn btn-ghost" onClick={onReset} disabled={!celebrating && !testing}>
          Reiniciar
        </button>
      </div>
    </header>
  );
}
