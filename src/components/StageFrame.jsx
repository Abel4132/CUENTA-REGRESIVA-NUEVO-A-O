import { forwardRef, useRef } from 'react';
import { useIdleCursor } from '../hooks/useIdleCursor.js';

/** Contenedor del escenario: oculta el cursor cuando está quieto y alterna pantalla completa con doble clic. */
const StageFrame = forwardRef(function StageFrame({ className = '', children, onToggleFullscreen }, ref) {
  const localRef = useRef(null);
  const setRefs = (el) => {
    localRef.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
  };
  const idle = useIdleCursor(localRef);
  return (
    <div
      ref={setRefs}
      className={`stage-frame ${idle ? 'is-idle' : ''} ${className}`}
      onDoubleClick={onToggleFullscreen}
    >
      {children}
    </div>
  );
});

export default StageFrame;

export function toggleFullscreen(el) {
  if (document.fullscreenElement) return document.exitFullscreen();
  return el?.requestFullscreen?.();
}
