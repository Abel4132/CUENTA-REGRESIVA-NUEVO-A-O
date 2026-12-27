import { splitTime } from './time.js';

const FONT = '"Inter Variable", system-ui, sans-serif';
const setFont = (ctx, weight, size, spacing = 0) => {
  ctx.font = `${weight} ${size}px ${FONT}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${spacing * size}px`;
};

/** Texto centrado, compensando el espacio que letterSpacing deja tras la última letra. */
function centered(ctx, text, x, y, size, spacing) {
  ctx.fillText(text, x + (spacing * size) / 2, y);
}

/** Centra ópticamente (por el contorno real del número) en vez de por la línea base. */
function drawFinal(ctx, w, h, n) {
  const text = String(n);
  setFont(ctx, 800, 100, -0.04);
  const probe = ctx.measureText(text);
  const probeH = probe.actualBoundingBoxAscent + probe.actualBoundingBoxDescent;
  const size = Math.min((h * 0.62) / probeH, (w * 0.7) / probe.width) * 100;
  setFont(ctx, 800, size, -0.04);
  const m = ctx.measureText(text);
  const x = w / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  const y = h / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  ctx.fillText(text, x, y);
}

function drawClock(ctx, w, h, seconds, units, year) {
  const parts = splitTime(seconds, units).map((p) => ({ ...p, text: String(p.value).padStart(2, '0') }));
  // Medidas en "em": celda fija por dígito para que nada baile al cambiar.
  const CELL = 0.67;
  const SEP = 0.42;
  const totalEm = parts.reduce((sum, p) => sum + p.text.length * CELL, 0) + (parts.length - 1) * SEP;
  const size = Math.min((w * 0.84) / totalEm, h * 0.42);
  const baseline = h / 2 + size * 0.36;
  const labelSize = Math.min(size * 0.13, h * 0.034);

  let x = w / 2 - (totalEm * size) / 2;
  parts.forEach((p, i) => {
    if (i > 0) {
      setFont(ctx, 600, size * 0.8);
      ctx.fillText(':', x + (SEP * size) / 2, baseline - size * 0.09);
      x += SEP * size;
    }
    const start = x;
    setFont(ctx, 800, size);
    for (const ch of p.text) {
      ctx.fillText(ch, x + (CELL * size) / 2, baseline);
      x += CELL * size;
    }
    setFont(ctx, 600, labelSize, 0.3);
    centered(ctx, p.label.toUpperCase(), (start + x) / 2, baseline + size * 0.2 + labelSize, labelSize, 0.3);
  });

  const eyebrow = Math.min(h * 0.032, w * 0.02);
  setFont(ctx, 600, eyebrow, 0.45);
  centered(ctx, `CUENTA REGRESIVA · ${year}`, w / 2, baseline - size * 0.73 - eyebrow * 1.8, eyebrow, 0.45);
}

/** Reparte las palabras en `count` líneas lo más parejas posible. */
function balance(ctx, words, count) {
  if (count === 1) return [words.join(' ')];
  let best = null;
  for (let i = 1; i <= words.length - count + 1; i++) {
    const lines = [words.slice(0, i).join(' '), ...balance(ctx, words.slice(i), count - 1)];
    const width = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (!best || width < best.width) best = { lines, width };
  }
  return best.lines;
}

function drawCelebration(ctx, w, h, message, year) {
  const words = message.split(/\s+/).filter(Boolean);
  const LINE = 1.12;
  setFont(ctx, 800, 100, -0.02);
  let best = null;
  for (let count = 1; count <= Math.min(3, words.length); count++) {
    const lines = balance(ctx, words, count);
    const width = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const size = Math.min(((w * 0.84) / width) * 100, (h * 0.5) / (count * LINE), h * 0.26);
    if (!best || size > best.size * 1.1) best = { lines, size };
  }
  const { lines, size } = best;
  const yearSize = Math.min(h * 0.1, size * 0.6);
  const gap = h * 0.07;
  const top = (h - (lines.length * size * LINE + gap + yearSize)) / 2;

  setFont(ctx, 800, size, -0.02);
  lines.forEach((line, i) => centered(ctx, line, w / 2, top + size * (0.86 + i * LINE), size, -0.02));
  setFont(ctx, 500, yearSize, 0.4);
  centered(ctx, String(year), w / 2, top + lines.length * size * LINE + gap + yearSize * 0.8, yearSize, 0.4);
}

export function drawText(ctx, { phase, seconds, units, year, message }) {
  const { width: w, height: h } = ctx.canvas;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  if (phase === 'final') drawFinal(ctx, w, h, seconds);
  else if (phase === 'clock') drawClock(ctx, w, h, seconds, units, year);
  else drawCelebration(ctx, w, h, message, year);
}

export function loadGlassFonts() {
  return Promise.all([500, 600, 800].map((wt) => document.fonts.load(`${wt} 100px "Inter Variable"`, '0123456789Añ¡')));
}
