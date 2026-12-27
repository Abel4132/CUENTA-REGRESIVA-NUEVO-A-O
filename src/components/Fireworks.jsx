import { useEffect, useRef } from 'react';

// Paletas sobrias, acordes al estilo elegante: oro, plata, champán y oro rosa.
const PALETTES = [
  [[247, 231, 180], [233, 196, 106], [255, 246, 220]],
  [[255, 255, 255], [232, 232, 240], [207, 211, 220]],
  [[243, 217, 164], [212, 163, 90], [255, 241, 201]],
  [[246, 213, 200], [232, 180, 160], [255, 240, 234]],
];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function createEngine(canvas, getOnBurst) {
  const ctx = canvas.getContext('2d');
  let w = 0;
  let h = 0;
  let unit = 1;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = rect.width;
    h = rect.height;
    unit = Math.max(1, Math.min(w, h));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  const rockets = [];
  const sparks = [];
  const flashes = [];
  let raf = 0;
  let last = performance.now();
  let untilLaunch = 0.15;
  let salvo = 4; // ráfaga inicial más rápida

  function launch() {
    const x0 = rand(w * 0.15, w * 0.85);
    rockets.push({
      x0,
      y0: h + 10,
      x1: x0 + rand(-w * 0.08, w * 0.08),
      y1: rand(h * 0.12, h * 0.42),
      t: 0,
      dur: rand(0.9, 1.4),
      palette: pick(PALETTES),
    });
  }

  function explode(x, y, palette) {
    const r = Math.random();
    const kind = r < 0.2 ? 'ring' : r < 0.45 ? 'willow' : 'peony';
    const n = Math.round(rand(80, 130));
    const base = unit * rand(0.32, 0.5);
    for (let i = 0; i < n; i++) {
      const angle = kind === 'ring' ? (i / n) * Math.PI * 2 + rand(-0.04, 0.04) : rand(0, Math.PI * 2);
      const speed = kind === 'ring' ? base * rand(0.92, 1) : base * (0.2 + 0.8 * Math.cbrt(Math.random()));
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        age: 0,
        life: kind === 'willow' ? rand(2.2, 3.2) : rand(1.2, 2),
        color: pick(palette),
        width: rand(1, 2.2) * (unit / 600),
        drag: kind === 'willow' ? 1.5 : 2.4,
        gravity: unit * (kind === 'willow' ? 0.2 : 0.28),
        flicker: Math.random() < 0.4,
      });
    }
    flashes.push({ x, y, age: 0, life: 0.4, radius: unit * 0.28 });
    getOnBurst()?.(kind === 'ring' ? 0.8 : 1);
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;

    untilLaunch -= dt;
    if (untilLaunch <= 0) {
      launch();
      if (Math.random() < 0.25) launch();
      untilLaunch = salvo > 0 ? (salvo--, 0.3) : rand(0.5, 1.2);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';

    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i];
      f.age += dt;
      if (f.age >= f.life) {
        flashes.splice(i, 1);
        continue;
      }
      const a = (1 - f.age / f.life) * 0.22;
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
      g.addColorStop(0, `rgba(255, 240, 210, ${a})`);
      g.addColorStop(1, 'rgba(255, 240, 210, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(f.x - f.radius, f.y - f.radius, f.radius * 2, f.radius * 2);
    }

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt;
      const p = Math.min(r.t / r.dur, 1);
      const ease = (q) => 1 - Math.pow(1 - q, 3);
      const pos = (q) => [r.x0 + (r.x1 - r.x0) * ease(q), r.y0 + (r.y1 - r.y0) * ease(q)];
      const [x, y] = pos(p);
      const [tx, ty] = pos(Math.max(0, p - 0.1));
      ctx.strokeStyle = 'rgba(255, 236, 200, 0.55)';
      ctx.lineWidth = 1.4 * (unit / 600);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 250, 235, 0.95)';
      ctx.beginPath();
      ctx.arc(x, y, 1.6 * (unit / 600), 0, Math.PI * 2);
      ctx.fill();
      if (p >= 1) {
        rockets.splice(i, 1);
        explode(x, y, r.palette);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.age += dt;
      if (s.age >= s.life) {
        sparks[i] = sparks[sparks.length - 1];
        sparks.pop();
        continue;
      }
      const k = Math.exp(-s.drag * dt);
      s.vx *= k;
      s.vy = s.vy * k + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      let a = Math.pow(1 - s.age / s.life, 1.4);
      if (s.flicker && s.age > s.life * 0.5 && Math.random() < 0.5) a *= 0.2;
      const [cr, cg, cb] = s.color;
      ctx.strokeStyle = `rgba(${cr}, ${cg}, ${cb}, ${a})`;
      ctx.lineWidth = s.width;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
    }

    raf = requestAnimationFrame(frame);
  }

  raf = requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    // Borra el último cuadro para que no queden fuegos congelados al reiniciar.
    rockets.length = 0;
    sparks.length = 0;
    flashes.length = 0;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}

/** Fuegos artificiales en <canvas> que se lanzan sin parar mientras `active` sea true. */
export default function Fireworks({ active, onBurst }) {
  const canvasRef = useRef(null);
  const onBurstRef = useRef(onBurst);
  onBurstRef.current = onBurst;

  useEffect(() => {
    if (!active || !canvasRef.current) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    return createEngine(canvasRef.current, () => onBurstRef.current);
  }, [active]);

  return <canvas ref={canvasRef} className="fireworks" aria-hidden="true" />;
}
