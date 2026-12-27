import { useEffect, useRef, useState } from 'react';
import { getPhase } from '../lib/time.js';
import { drawText, loadGlassFonts } from '../lib/glassText.js';
import { FRAGMENT, VERTEX } from '../lib/glassShader.js';

const UNIFORMS = [
  'uRes', 'uTime', 'uText', 'uPrev', 'uMix', 'uScale', 'uBlur', 'uShift', 'uSmear', 'uAlpha',
  'uBulge', 'uReveal', 'uInvert', 'uFlash', 'uGold',
];
const MAX_WIDTH = 1920; // suficiente para proyector y ligero para la GPU

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const easeOut = (x) => 1 - Math.pow(1 - clamp01(x), 4);
const easeIn = (x) => Math.pow(clamp01(x), 3);

function buildProgram(gl) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

/** Parámetros de animación del texto. Dependen solo de la hora, así todas las ventanas van a la par. */
function motion(phase, seconds, remaining, reduced, variant) {
  if (reduced) return { scale: 1, blur: 0, alpha: 1, bulge: 0, reveal: 1, flash: 0, kick: 0 };
  if (phase === 'final') {
    const t = seconds - remaining / 1000; // 0..1 dentro del segundo
    const enter = easeOut(t / 0.45);
    const exit = easeIn((t - 0.72) / 0.28);
    const intense = seconds <= 3;
    if (variant === 'gold') {
      // Dorado: cada número entra por la derecha, deriva despacio y sale por la izquierda.
      return {
        scale: 1,
        blur: 0,
        shift: 1 - enter + 0.03 - 0.06 * t - exit,
        smear: 0.22 * (1 - enter) + 0.25 * exit,
        alpha: 1,
        bulge: 0.55,
        reveal: 1,
        flash: (intense ? 0.35 : 0.12) * Math.exp(-t * 6),
        kick: enter,
      };
    }
    return {
      scale: 1 + (intense ? 0.75 : 0.45) * (1 - enter) + 0.05 * t + 0.35 * exit,
      blur: (intense ? 0.9 : 0.6) * (1 - enter) + 0.7 * exit,
      alpha: clamp01(t / 0.12) * (1 - exit),
      bulge: 0.55,
      reveal: 1,
      flash: (intense ? 0.35 : 0.12) * Math.exp(-t * 6),
      kick: enter,
    };
  }
  if (phase === 'celebrate') {
    const t = -remaining / 1000;
    const enter = easeOut(t / 1.8);
    return {
      scale: 1 + 0.35 * (1 - enter) + 0.012 * Math.sin(t * 0.6),
      blur: 0.5 * (1 - enter),
      alpha: 1,
      bulge: 0.18,
      reveal: easeOut((t - 0.1) / 2.2),
      flash: 1.3 * Math.exp(-t * 2.2),
      kick: 0,
    };
  }
  return { scale: 1, blur: 0, alpha: 1, bulge: 0.12, reveal: 1, flash: 0, kick: 0 };
}

function createScene(canvas, getProps, reduced) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) throw new Error('WebGL2 no disponible');
  const program = buildProgram(gl);
  gl.useProgram(program);
  const u = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)]));

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  let textures = [0, 1].map(() => {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    return tex;
  });
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.uniform1i(u.uText, 0);
  gl.uniform1i(u.uPrev, 1);

  const textCanvas = document.createElement('canvas');
  const ctx = textCanvas.getContext('2d');
  let drawnKey = null;
  let drawnPhase = null;
  let changedAt = 0;

  const upload = (tex) => {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, textCanvas);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_WIDTH / rect.width);
    canvas.width = Math.max(1, Math.round(rect.width * ratio));
    canvas.height = Math.max(1, Math.round(rect.height * ratio));
    textCanvas.width = canvas.width;
    textCanvas.height = canvas.height;
    gl.viewport(0, 0, canvas.width, canvas.height);
    drawnKey = null;
    drawnPhase = null;
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  loadGlassFonts()
    .catch(() => {})
    .then(() => {
      drawnKey = null; // redibuja con la fuente definitiva
      drawnPhase = null;
    });

  let raf = 0;
  let last = performance.now();
  let time = 20;
  let invert = null;

  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;

    const { targetMs, message, units, year, variant } = getProps();
    const remaining = targetMs - Date.now();
    const { phase, seconds } = getPhase(remaining);
    const text = { phase, seconds: phase === 'celebrate' ? 0 : seconds, units, year, message };
    const key = JSON.stringify(text);
    if (key !== drawnKey) {
      drawText(ctx, text);
      textures = [textures[1], textures[0]];
      upload(textures[0]);
      // Solo se funde entre segundos del reloj; al cambiar de fase el corte lo cubre la animación.
      const fade = drawnPhase === 'clock' && phase === 'clock' && !reduced;
      changedAt = fade ? now : -Infinity;
      drawnKey = key;
      drawnPhase = phase;
    }

    const m = motion(phase, seconds, remaining, reduced, variant);
    if (!reduced) time += dt * (phase === 'final' ? 1.1 + 2.5 * (1 - m.kick) : 0.8);
    const goal = phase === 'final' ? 1 : 0;
    invert = invert === null || reduced ? goal : invert + (goal - invert) * (1 - Math.exp(-dt * 5));

    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, textures[1]);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textures[0]);
    gl.uniform2f(u.uRes, canvas.width, canvas.height);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uMix, easeOut((now - changedAt) / 450));
    gl.uniform1f(u.uScale, m.scale);
    gl.uniform1f(u.uBlur, m.blur);
    gl.uniform1f(u.uShift, m.shift ?? 0);
    gl.uniform1f(u.uSmear, m.smear ?? 0);
    gl.uniform1f(u.uAlpha, m.alpha);
    gl.uniform1f(u.uBulge, m.bulge);
    gl.uniform1f(u.uReveal, m.reveal);
    gl.uniform1f(u.uInvert, invert);
    gl.uniform1f(u.uFlash, m.flash);
    gl.uniform1f(u.uGold, variant === 'gold' ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    ro.disconnect();
    textures.forEach((t) => gl.deleteTexture(t));
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
  };
}

/** Diseño "Cristal": números gigantes de vidrio sobre luces desenfocadas (WebGL). */
export default function GlassScene({ onUnsupported, ...props }) {
  const canvasRef = useRef(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const failRef = useRef(onUnsupported);
  failRef.current = onUnsupported;
  const [generation, setGeneration] = useState(0); // aumenta si la GPU se reinicia

  useEffect(() => {
    const canvas = canvasRef.current;
    const onLost = (e) => e.preventDefault();
    const onRestored = () => setGeneration((g) => g + 1);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let dispose = () => {};
    try {
      dispose = createScene(canvas, () => propsRef.current, reduced);
    } catch (err) {
      console.error('Diseño Cristal no disponible:', err);
      failRef.current?.();
    }
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      dispose();
    };
  }, [generation]);

  return <canvas ref={canvasRef} className="glass-scene" aria-hidden="true" />;
}
