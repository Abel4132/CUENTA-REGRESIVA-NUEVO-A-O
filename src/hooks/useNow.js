import { useEffect, useState } from 'react';

/** Hora actual (ms), refrescada cada `interval` ms. */
export function useNow(interval = 100) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}
