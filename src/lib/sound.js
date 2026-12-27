// Sonidos sintetizados con Web Audio API (sin archivos de audio).
// Los tics se programan sobre el reloj de audio, así que suenan en el segundo exacto
// aunque el navegador ralentice los temporizadores de la pestaña.

let ctx = null;
let master = null;
let noiseBuffer = null;
let scheduled = [];

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.ratio.value = 4;
  master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(compressor).connect(ctx.destination);

  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** Debe llamarse desde un gesto del usuario (clic) para que el navegador permita el audio. */
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') c.resume();
}

export function isAudioReady() {
  return !!ctx && ctx.state === 'running';
}

function tone(at, freq, { dur = 0.2, gain = 0.3, type = 'sine', attack = 0.005 } = {}) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(g).connect(master);
  osc.start(at);
  osc.stop(at + dur + 0.05);
  return osc;
}

function noise(at, { dur = 0.3, gain = 0.3, type = 'lowpass', freq = 1000, freqEnd } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, at);
  if (freqEnd) filter.frequency.exponentialRampToValueAtTime(freqEnd, at + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(at, Math.random());
  src.stop(at + dur + 0.05);
  return src;
}

function tick(at, n) {
  const strong = n <= 3;
  const f = strong ? 1174.66 : 880;
  return [
    tone(at, f, { dur: strong ? 0.35 : 0.18, gain: strong ? 0.35 : 0.25 }),
    tone(at, f * 2, { dur: 0.08, gain: 0.06 }),
    tone(at, 110, { dur: 0.25, gain: strong ? 0.3 : 0.18 }),
  ];
}

function fanfare(at) {
  const nodes = [];
  // Acorde de campanas (Do mayor) en arpegio, más un bajo largo.
  [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
    const t = at + i * 0.08;
    nodes.push(tone(t, f, { dur: 3.2, gain: 0.18, attack: 0.01 }));
    nodes.push(tone(t, f * 2.01, { dur: 1.2, gain: 0.04, type: 'triangle' }));
  });
  nodes.push(tone(at, 130.81, { dur: 3.5, gain: 0.3, attack: 0.02 }));
  nodes.push(tone(at, 65.41, { dur: 3.5, gain: 0.25, attack: 0.02 }));
  nodes.push(noise(at, { dur: 1.2, gain: 0.35, freq: 600, freqEnd: 80 }));
  return nodes;
}

export function cancelScheduled() {
  scheduled.forEach((node) => {
    try {
      node.stop();
    } catch {
      /* ya detenido */
    }
  });
  scheduled = [];
}

/**
 * Programa los 10 tics finales y la fanfarria para `targetMs`.
 * Devuelve false si el audio aún no está habilitado (falta un clic del usuario).
 */
export function scheduleCountdown(targetMs, finalSeconds = 10) {
  if (!isAudioReady()) return false;
  cancelScheduled();
  const nowMs = Date.now();
  const nowCtx = ctx.currentTime;
  const at = (ms) => nowCtx + (ms - nowMs) / 1000;

  for (let n = finalSeconds; n >= 1; n--) {
    const ms = targetMs - n * 1000;
    if (ms < nowMs - 50) continue;
    scheduled.push(...tick(at(ms), n));
  }
  if (targetMs >= nowMs - 50) scheduled.push(...fanfare(at(targetMs)));
  return true;
}

/** Estallido de un fuego artificial: golpe grave y chisporroteo. */
export function playBurst(intensity = 1) {
  if (!isAudioReady()) return;
  const t = ctx.currentTime;
  noise(t, { dur: 0.7, gain: 0.45 * intensity, freq: 900, freqEnd: 120 });
  tone(t, 55 + Math.random() * 20, { dur: 0.5, gain: 0.2 * intensity });
  const crackles = 8 + Math.floor(Math.random() * 10);
  for (let i = 0; i < crackles; i++) {
    noise(t + 0.18 + Math.random() * 1.1, {
      dur: 0.025,
      gain: 0.05 + Math.random() * 0.08,
      type: 'highpass',
      freq: 2500 + Math.random() * 3000,
    });
  }
}
