/** Светлината: две студия за отраженията по метала и шарките, които лампите хвърлят */
import * as THREE from "three";
import type { Cookie } from "./worlds";

/** Мека маска, смятана с формула: еднаква във всеки браузър */
function mask(n: number, f: (x: number, y: number) => number) {
  const d = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = Math.round(255 * Math.min(Math.max(f((i + 0.5) / n, (j + 0.5) / n), 0), 1)); d.set([v, v, v, 255], (j * n + i) * 4); }
  const t = new THREE.DataTexture(d, n, n); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
const st = (a: number, b: number, x: number) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
const box = (x: number, a: number, b: number, s: number) => st(a - s, a + s, x) * (1 - st(b - s, b + s, x));

/** Прозорецът е произведение на колони и редове, затова всяка страна се смята веднъж */
function panes(n: number) {
  const line = (count: number, from: number, step: number, w: number) => Array.from({ length: n }, (_, i) => { const x = (i + 0.5) / n; let v = 0; for (let c = 0; c < count; c++) v = Math.max(v, box(x, from + c * step, from + c * step + w, 0.008)); return v; });
  const X = line(4, 0.13, 0.19, 0.165), Y = line(3, 0.16, 0.235, 0.205);
  return mask(n, (x, y) => X[Math.floor(x * n)] * Y[Math.floor(y * n)] * (0.92 + 0.08 * Math.sin(x * 17 + y * 9)));
}

export function makeCookies(): Record<Cookie, THREE.Texture> {
  return {
    plain: mask(4, () => 1),
    /* прозорец на работилница: четири на три стъкла с тънки профили */
    window: panes(192),
    lamp: mask(64, (x, y) => { const r = Math.hypot(x - 0.5, y - 0.5) * 2; return (1 - 0.62 * st(0, 0.95, r)) * (1 - st(0.86, 1, r)); }),
  };
}

type Panel = { size: [number, number]; pos: [number, number, number]; k: number; color?: string };
function studio(gl: THREE.WebGLRenderer, bg: string, bgK: number, floor: string, panels: Panel[]) {
  const s = new THREE.Scene(); s.background = new THREE.Color(bg).multiplyScalar(bgK);
  const add = (g: THREE.BufferGeometry, color: THREE.Color, pos: [number, number, number], look = true) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.position.set(...pos); if (look) m.lookAt(0, 0, 0); s.add(m); };
  for (const p of panels) add(new THREE.PlaneGeometry(...p.size), new THREE.Color(p.color ?? "#ffffff").multiplyScalar(p.k), p.pos);
  const f = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.MeshBasicMaterial({ color: floor, side: THREE.DoubleSide })); f.rotation.x = -Math.PI / 2; f.position.y = -2.5; s.add(f);
  const pm = new THREE.PMREMGenerator(gl), t = pm.fromScene(s, 0.012, 0.1, 60).texture; pm.dispose();
  s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  return t;
}
export function darkStudio(gl: THREE.WebGLRenderer) {
  /* тъмно ателие с тесни ивици светлина: по тях се чете ръбът на профила */
  return studio(gl, "#0d1116", 1, "#090b0d", [
      { size: [8, 2.2], pos: [0, 6, -0.6], k: 5 }, { size: [0.8, 6], pos: [-6, 1.8, 2.2], k: 9, color: "#e2edff" }, { size: [0.45, 5], pos: [6, 1.6, -1.6], k: 8 },
      { size: [7, 0.5], pos: [0, 1.7, -7], k: 5, color: "#dfeaff" }, { size: [3, 1.6], pos: [3.5, 2.5, 6.5], k: 1.6 },
    ]);
}
export function skyStudio(gl: THREE.WebGLRenderer) {
  /* небе */
  return studio(gl, "#c9d8e6", 1, "#9aa2a8", [{ size: [16, 16], pos: [0, 10, 0], k: 1.35, color: "#e6f0fa" }, { size: [4, 4], pos: [8, 7, -6], k: 7, color: "#fff2dd" }, { size: [20, 3], pos: [0, 1, 12], k: 0.45, color: "#8a949c" }]);
}
