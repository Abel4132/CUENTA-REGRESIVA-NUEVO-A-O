import { useCallback, useEffect, useRef, useState } from 'react';
import Stage from './components/Stage.jsx';
import StageFrame, { toggleFullscreen } from './components/StageFrame.jsx';
import { deriveStageState, loadConfig } from './lib/config.js';
import { createChannel } from './lib/sync.js';

/** Ventana aparte para el proyector: solo el escenario, sincronizado con la ventana principal. */
export default function PresentView() {
  const [state, setState] = useState(() => deriveStageState(loadConfig()));
  const [showHint, setShowHint] = useState(true);
  const channelRef = useRef(null);
  const frameRef = useRef(null);

  useEffect(() => {
    const channel = createChannel();
    if (!channel) return undefined;
    channelRef.current = channel;
    channel.onmessage = (e) => {
      if (e.data?.type === 'state') setState(e.data.state);
    };
    channel.postMessage({ type: 'hello' });
    return () => channel.close();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setShowHint(false), 5000);
    return () => clearTimeout(t);
  }, []);

  // El sonido lo reproduce la ventana principal; aquí solo avisamos de cada estallido.
  const onBurst = useCallback((intensity) => {
    channelRef.current?.postMessage({ type: 'burst', intensity });
  }, []);

  return (
    <StageFrame ref={frameRef} className="present" onToggleFullscreen={() => toggleFullscreen(frameRef.current)}>
      <Stage {...state} onBurst={onBurst} />
      <p className={`present-hint ${showHint ? '' : 'is-hidden'}`}>Doble clic para pantalla completa</p>
    </StageFrame>
  );
}
