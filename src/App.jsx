import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ConfigPanel from './components/ConfigPanel.jsx';
import ProjectionPanel from './components/ProjectionPanel.jsx';
import {
  FINAL_SECONDS,
  TEST_SECONDS,
  deriveStageState,
  loadConfig,
  nextNewYear,
  parseTarget,
  saveConfig,
  toInputValue,
} from './lib/config.js';
import { createChannel, PRESENT_QUERY } from './lib/sync.js';
import { cancelScheduled, playBurst, scheduleCountdown, unlockAudio } from './lib/sound.js';

export default function App() {
  const [config, setConfig] = useState(loadConfig);
  const [testTarget, setTestTarget] = useState(null);
  const [popupOpen, setPopupOpen] = useState(false);

  const stageState = useMemo(() => deriveStageState(config, testTarget), [config, testTarget]);
  const stateRef = useRef(stageState);
  stateRef.current = stageState;
  const soundRef = useRef(config.sound);
  soundRef.current = config.sound;
  const popupRef = useRef(null);
  const channelRef = useRef(null);

  useEffect(() => saveConfig(config), [config]);

  // El navegador solo permite audio tras un gesto del usuario.
  useEffect(() => {
    document.addEventListener('pointerdown', unlockAudio);
    document.addEventListener('keydown', unlockAudio);
    return () => {
      document.removeEventListener('pointerdown', unlockAudio);
      document.removeEventListener('keydown', unlockAudio);
    };
  }, []);

  // Canal con la ventana del proyector.
  useEffect(() => {
    const channel = createChannel();
    if (!channel) return undefined;
    channelRef.current = channel;
    channel.onmessage = (e) => {
      if (e.data?.type === 'hello') channel.postMessage({ type: 'state', state: stateRef.current });
      if (e.data?.type === 'burst' && soundRef.current) playBurst(e.data.intensity);
    };
    return () => channel.close();
  }, []);

  useEffect(() => {
    channelRef.current?.postMessage({ type: 'state', state: stageState });
  }, [stageState]);

  // Saber si la ventana del proyector sigue abierta.
  useEffect(() => {
    const id = setInterval(() => setPopupOpen(!!popupRef.current && !popupRef.current.closed), 1000);
    return () => clearInterval(id);
  }, []);

  // Programa los tics y la fanfarria con antelación sobre el reloj de audio.
  const { targetMs } = stageState;
  useEffect(() => {
    if (!config.sound) {
      cancelScheduled();
      return undefined;
    }
    let done = false;
    const check = () => {
      const remaining = targetMs - Date.now();
      if (!done && remaining <= (FINAL_SECONDS + 60) * 1000 && remaining > -500) {
        done = scheduleCountdown(targetMs, FINAL_SECONDS);
      }
    };
    check();
    const id = setInterval(check, 500);
    return () => {
      clearInterval(id);
      cancelScheduled();
    };
  }, [targetMs, config.sound]);

  // Estallidos de la vista previa: solo suenan si no hay ventana de proyector (para no duplicar).
  const onPreviewBurst = useCallback(
    (intensity) => {
      if (soundRef.current && !popupOpen) playBurst(intensity);
    },
    [popupOpen],
  );

  const openPopup = () => {
    if (popupRef.current && !popupRef.current.closed) {
      popupRef.current.focus();
      return;
    }
    const url = `${window.location.pathname}?${PRESENT_QUERY}`;
    popupRef.current = window.open(url, 'cuenta-regresiva-proyector', 'popup,width=1280,height=720');
    setPopupOpen(!!popupRef.current);
  };

  const startTest = () => setTestTarget(Date.now() + TEST_SECONDS * 1000);
  const cancelTest = () => setTestTarget(null);
  const reset = () => {
    if (testTarget !== null) {
      setTestTarget(null);
      return;
    }
    const real = parseTarget(config.target);
    if (real !== null && real <= Date.now()) {
      setConfig({ ...config, target: toInputValue(nextNewYear()) });
    }
  };

  return (
    <div className="app">
      <ConfigPanel
        config={config}
        onChange={setConfig}
        targetMs={targetMs}
        testing={testTarget !== null}
        onTest={startTest}
        onCancelTest={cancelTest}
        onReset={reset}
      />
      <ProjectionPanel
        stageState={stageState}
        onDesign={(design) => setConfig((c) => ({ ...c, design }))}
        onBurst={onPreviewBurst}
        popupOpen={popupOpen}
        onOpenPopup={openPopup}
      />
    </div>
  );
}
