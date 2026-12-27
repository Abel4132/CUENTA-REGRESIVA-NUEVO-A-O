// Sincroniza la ventana principal con la ventana del proyector (mismo navegador).
const CHANNEL_NAME = 'cuenta-regresiva';

export function createChannel() {
  return typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(CHANNEL_NAME);
}

export const PRESENT_QUERY = 'view=present';
