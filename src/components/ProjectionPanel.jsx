import { useEffect, useRef, useState } from 'react';
import Stage from './Stage.jsx';
import { DESIGNS } from '../lib/config.js';
import StageFrame, { toggleFullscreen } from './StageFrame.jsx';

export default function ProjectionPanel({ stageState, onDesign, onBurst, popupOpen, onOpenPopup }) {
  const frameRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(document.fullscreenElement === frameRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  const toggle = () => toggleFullscreen(frameRef.current);

  return (
    <section className="projection">
      <div className="projection-head">
        <div>
          <h2 className="section-title">Vista para proyectar</h2>
          <p className="section-sub">
            Doble clic sobre la vista o <kbd>Esc</kbd> para entrar y salir de pantalla completa.
          </p>
        </div>
        <div className="projection-actions">
          <div className="segmented" role="group" aria-label="Diseño del contador">
            {DESIGNS.map((d) => (
              <button
                key={d.key}
                type="button"
                className={stageState.design === d.key ? 'is-on' : ''}
                aria-pressed={stageState.design === d.key}
                onClick={() => onDesign(d.key)}
              >
                {d.label}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn-gold" onClick={toggle}>
            Pantalla completa
          </button>
          <button type="button" className="btn btn-ghost" onClick={onOpenPopup}>
            {popupOpen ? 'Ir a la ventana del proyector' : 'Abrir ventana para proyector'}
          </button>
        </div>
      </div>

      <StageFrame ref={frameRef} className={`preview ${isFullscreen ? 'is-fullscreen' : ''}`} onToggleFullscreen={toggle}>
        <Stage {...stageState} onBurst={onBurst} />
      </StageFrame>

      {popupOpen && (
        <p className="section-sub popup-note">
          Ventana del proyector abierta y sincronizada. Arrástrala al proyector y haz doble clic en ella para
          pantalla completa.
        </p>
      )}
    </section>
  );
}
