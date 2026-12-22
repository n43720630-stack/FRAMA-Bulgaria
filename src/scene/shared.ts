/** Общи стойности за всички материали: чертеж, шев, отражение. Сменят се за всеки свят преди рисуване. */
import * as THREE from "three";
import { HEAT } from "@/lib/heat";

export const U = {
  /** 1 = чертеж */
  uInk: { value: 0 }, uPaper: { value: new THREE.Color("#e9edf0") }, uPen: { value: new THREE.Color("#17212b") }, uLine: { value: 1.2 }, uMist: { value: 0 },
  /** шевът на екрана: ос (0 = отвесен, 1 = хоризонтален), място в пиксели, посока, сила */
  uSeam: { value: new THREE.Vector4(0, 0, 1, 0) }, uPx: { value: 1 },
  /** рисуваме ли отражението */
  uMirror: { value: 0 },
  uRefl: { value: null as THREE.Texture | null }, uReflM: { value: new THREE.Matrix4() }, uReflK: { value: 0 },
  uTime: { value: 0 },
};

const c = (hex: string) => { const k = new THREE.Color(hex); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
/** Цветът на нагрятата стомана: 0 = студена, 1 = бяла */
export const HEAT_GLSL = `vec3 heatRamp(float t){ vec3 c = ${c(HEAT[0])};
  ${HEAT.slice(1).map((h, i) => `c = mix(c, ${c(h)}, smoothstep(${(i * 0.2).toFixed(2)}, ${((i + 1) * 0.2).toFixed(2)}, t));`).join("\n  ")}
  return c; }`;
export const NOISE_GLSL = `float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }`;
/** Топлина до шева на екрана: металът зад него току-що е станал истински и още свети */
export const SEAM_GLSL = `uniform vec4 uSeam; uniform float uPx;
  float seamHeat(){ if (uSeam.w <= 0.0) return 0.0; float d = ((uSeam.x < 0.5 ? gl_FragCoord.x : gl_FragCoord.y) - uSeam.y) * uSeam.z / uPx; return d < 0.0 ? 0.0 : uSeam.w * exp(-d / 95.0); }`;

/** Плавен шум, който се повтаря без шев: смята се веднъж при зареждане */
export function noiseMap(n = 128) {
  const grid = new Map<number, Float32Array>(), rnd = (x: number, y: number, p: number, k: number) => { let g = grid.get(k); if (!g) { g = new Float32Array(p * p); for (let i = 0; i < g.length; i++) { const s = Math.sin(i * 127.1 + k * 74.7) * 43758.5453; g[i] = s - Math.floor(s); } grid.set(k, g); } return g[y * p + x]; };
  const val = (x: number, y: number, p: number, k: number) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = (X: number, Y: number) => rnd(X % p, Y % p, p, k); return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v; };
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const q = (p: number, k: number) => val((x / n) * p, (y / n) * p, p, k), i = (y * n + x) * 4;
    d[i] = 255 * (q(8, 1) * 0.5 + q(24, 2) * 0.3 + q(64, 3) * 0.2); d[i + 1] = 255 * q(48, 4); d[i + 2] = 255 * q(48, 5); d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

/** Закача общите стойности към готов материал */
export const share = (s: { uniforms: Record<string, unknown> }, ...keys: (keyof typeof U)[]) => keys.forEach((k) => { s.uniforms[k] = U[k]; });
