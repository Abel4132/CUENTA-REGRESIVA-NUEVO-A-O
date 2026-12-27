import { useEffect, useState } from 'react';

/** Devuelve true cuando el ratón lleva `delay` ms quieto sobre el elemento. */
export function useIdleCursor(ref, delay = 2500) {
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let timer;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), delay);
    };
    wake();
    el.addEventListener('pointermove', wake);
    el.addEventListener('pointerdown', wake);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('pointermove', wake);
      el.removeEventListener('pointerdown', wake);
    };
  }, [ref, delay]);
  return idle;
}
