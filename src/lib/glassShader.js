// Shader del diseño "Cristal": luces desenfocadas en movimiento y texto que las refracta.

export const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

export const FRAGMENT = `#version 300 es
precision highp float;
in vec2 vUv;
out vec4 outColor;

uniform vec2 uRes;
uniform float uTime;
uniform sampler2D uText;   // texto actual
uniform sampler2D uPrev;   // texto anterior (para el fundido entre segundos)
uniform float uMix;        // 0 = anterior, 1 = actual
uniform float uScale;      // zoom del texto
uniform float uBlur;       // desenfoque radial
uniform float uShift;     // desplazamiento horizontal (1 = un ancho de pantalla a la derecha)
uniform float uSmear;     // estela horizontal del deslizamiento
uniform float uAlpha;
uniform float uBulge;      // curvatura de lente
uniform float uReveal;     // barrido de aparición, de izquierda a derecha
uniform float uInvert;     // 1 = el texto invierte la luz del fondo
uniform float uFlash;
uniform float uGold;       // 1 = dorado, 0 = plata

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float blob(vec2 p, vec2 c, vec2 r) {
  vec2 d = (p - c) / r;
  return exp(-dot(d, d));
}

// Intensidad de luz (0..1) en un punto de la escena.
float light(vec2 p, float t) {
  vec2 q = p + 0.16 * vec2(sin(p.y * 2.3 + t * 0.5), sin(p.x * 1.9 - t * 0.4));
  float l = 0.0;
  l += 0.95 * blob(q, vec2(0.62 + 0.25 * sin(t * 0.37), 0.10 * cos(t * 0.5)), vec2(0.34, 0.75));
  l += 0.60 * blob(q, vec2(-0.75 + 0.30 * sin(t * 0.29 + 1.0), 0.35 * sin(t * 0.41)), vec2(0.30, 0.42));
  l += 0.55 * blob(q, vec2(0.75 * sin(t * 0.23 + 2.0), -0.45 + 0.15 * cos(t * 0.6)), vec2(0.42, 0.24));
  l += 0.35 * blob(q, vec2(0.6 * cos(t * 0.31), 0.48), vec2(0.5, 0.2));
  return clamp(l, 0.0, 1.0);
}

vec3 goldRamp(float x) {
  vec3 c = mix(vec3(0.10, 0.03, 0.005), vec3(0.42, 0.22, 0.05), smoothstep(0.0, 0.35, x));
  c = mix(c, vec3(0.77, 0.55, 0.28), smoothstep(0.30, 0.62, x));
  c = mix(c, vec3(0.88, 0.79, 0.60), smoothstep(0.58, 0.82, x));
  return mix(c, vec3(0.88, 0.80, 0.78), smoothstep(0.80, 1.0, x));
}

vec3 silverRamp(float x, float tint) {
  vec3 c = mix(vec3(0.05, 0.052, 0.058), vec3(0.32, 0.34, 0.38), smoothstep(0.0, 0.45, x));
  c = mix(c, vec3(0.66, 0.71, 0.80), smoothstep(0.40, 0.75, x));
  c = mix(c, vec3(0.95, 0.93, 0.99), smoothstep(0.72, 1.0, x));
  return c * mix(vec3(0.95, 1.02, 1.03), vec3(1.03, 0.98, 1.05), tint);
}

float textAt(vec2 uv, float lod) {
  vec2 inside = step(vec2(0.0), uv) * step(uv, vec2(1.0));
  float a = mix(textureLod(uPrev, uv, lod).a, textureLod(uText, uv, lod).a, uMix);
  return a * inside.x * inside.y;
}

// Coordenadas del texto con zoom y curvatura de lente.
vec2 textUv(vec2 uv) {
  vec2 c = uv - 0.5;
  c *= 1.0 - uBulge * (0.25 - dot(c, c));
  c.x -= uShift;
  return c / uScale + 0.5;
}

float dust(vec2 p, float t, float density) {
  float sum = 0.0;
  for (int i = 0; i < 2; i++) {
    float k = float(i);
    vec2 g = p * (9.0 + 8.0 * k) + vec2(t * 0.10, -t * (0.16 + 0.1 * k)) + k * 17.0;
    vec2 id = floor(g);
    float h = hash(id);
    vec2 pos = vec2(hash(id + 3.1), hash(id + 7.7)) * 0.7 + 0.15;
    float d = length(fract(g) - pos);
    float size = 0.012 + 0.03 * hash(id + 5.0);
    sum += step(1.0 - density, h) * smoothstep(size, 0.0, d) * (0.5 + 0.5 * sin(t * 1.5 + h * 40.0));
  }
  return sum;
}

void main() {
  float aspect = uRes.x / uRes.y;
  // Escena normalizada: x en ~[-1, 1] sea cual sea la proporción de la pantalla.
  vec2 p = (vUv - 0.5) * vec2(2.0, 2.0 / aspect);

  float l = light(p, uTime);
  float tint = 0.5 + 0.5 * sin(p.x * 3.0 + uTime * 0.3);

  // Fondo: el dorado solo brilla a tope cuando el texto es grande y se invierte.
  float goldL = l * mix(0.42, 1.0, uInvert);
  vec3 bg = mix(silverRamp(l * 0.46, tint), goldRamp(goldL), uGold);
  bg *= 1.0 - 0.35 * dot(vUv - 0.5, vUv - 0.5) * 2.0;

  // Máscara del texto, con desenfoque radial al entrar y salir.
  vec2 tuv = textUv(vUv);
  float mask = 0.0;
  if (uBlur > 0.002 || uSmear > 0.002) {
    float jitter = hash(gl_FragCoord.xy * 0.013);
    for (int i = 0; i < 20; i++) {
      float k = (float(i) + jitter) / 20.0 - 0.5;
      mask += textAt((tuv - 0.5) * (1.0 + k * uBlur) + 0.5 + vec2(k * uSmear, 0.0), 1.0);
    }
    mask /= 20.0;
  } else {
    mask = textAt(tuv, 0.0);
  }
  float reveal = smoothstep(0.0, 0.25, uReveal * 1.25 - vUv.x);
  mask *= uAlpha * reveal;
  float halo = textAt(tuv, 5.5) * uAlpha * reveal;

  // Luz dentro del cristal: muestreada en otro punto, como si la refractara.
  float inner = light(p * 0.72 + vec2(0.25, -0.12), uTime + 5.0);
  float topLight = smoothstep(-0.30, 0.34, p.y);
  vec3 silverText = silverRamp(clamp(0.44 + 0.34 * topLight + 0.32 * inner, 0.0, 1.0), 1.0 - tint);

  float inverted = 1.0 - smoothstep(0.30, 0.62, l);
  inverted = mix(0.03 + 0.14 * inner, 0.80 + 0.20 * inner, inverted);
  float steady = 0.66 + 0.18 * topLight + 0.18 * inner;
  vec3 goldText = goldRamp(mix(steady, inverted, uInvert));

  // Canto iluminado: diferencia entre la máscara y una copia desplazada.
  float rim = clamp(mask - textAt(tuv - vec2(0.0012, -0.0012 * aspect), 1.0) * uAlpha * reveal, 0.0, 1.0);

  vec3 textCol = mix(silverText, goldText, uGold);
  textCol += rim * mix(vec3(0.30, 0.32, 0.38), vec3(0.34, 0.24, 0.12), uGold);

  vec3 col = bg * (1.0 - 0.30 * halo * (1.0 - mask));
  col = mix(col, textCol, mask);

  col += dust(p, uTime, 0.16) * mix(vec3(0.75, 0.8, 0.9), vec3(1.0, 0.85, 0.55), uGold) * 0.6;
  col += uFlash * mix(vec3(0.85, 0.9, 1.0), vec3(1.0, 0.88, 0.65), uGold) * exp(-dot(p, p) * 1.4);
  col += (hash(gl_FragCoord.xy * 0.017 + fract(uTime)) - 0.5) * 0.022; // grano: evita bandas

  outColor = vec4(col, 1.0);
}`;
