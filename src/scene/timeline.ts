/**
 * Единственият източник за движение: позицията на всеки профил и на камерата
 * е чиста функция на u (скрол в екрани, само 3D частта). Затова назад = напред.
 */
import { Quaternion, Vector3, Matrix4, MathUtils } from "three";
import { bed, burst, COUNT, DEFAULT_BED, fence, sign, stairs, structure, table, type Profile, type TableShape, type V3 } from "./layouts";
import { pick, SHAPES } from "./shape";
import { BED, BUILD, SHAPE_AT, START } from "./timing";

type Layout = Profile[] | "table";
type Segment = { u0: number; u1: number; from: Layout; to: Layout; stagger: number; lift: number };
const L = {
  burst: burst(), bed: bed(DEFAULT_BED), x: table("x"), u: table("u"), trapec: table("trapec"), payak: table("payak"),
  fence: fence(), structure: structure(), stairs: stairs(), sign: sign(),
};
export const layouts = L;

const { table: T, fence: F, pause: P, structure: S, stairs: R, sign: G } = START;
const seg = (at: number, [a, b]: readonly [number, number], from: Layout, to: Layout, stagger: number, lift: number): Segment => ({ u0: at + a, u1: at + b, from, to, stagger, lift });

export const SEGMENTS: Segment[] = [
  { u0: 0.12, u1: BED.assembled, from: L.burst, to: L.bed, stagger: 0.55, lift: 0.3 },
  seg(T, BUILD.table, L.bed, "table", 0.45, 0.7),
  seg(F, BUILD.fence, "table", L.fence, 0.72, 0.5),
  seg(S, BUILD.structure, L.fence, L.structure, 0.6, 0.8),
  seg(R, BUILD.stairs, L.structure, L.stairs, 0.65, 0.5),
  seg(G, BUILD.sign, L.stairs, L.sign, 0.55, 0.9),
];

export type Pose = { pos: Vector3; quat: Quaternion; len: number; s: number; heat: number };
const X = new Vector3(), Y = new Vector3(), Z = new Vector3(), M = new Matrix4();
const blank = (): Pose => ({ pos: new Vector3(), quat: new Quaternion(), len: 1, s: 0.05, heat: 0 });

function frame(p: Profile): Pose {
  const a = new Vector3(...p.a), b = new Vector3(...p.b);
  X.subVectors(b, a); const len = X.length(); X.normalize();
  const ref = Math.abs(X.y) > 0.9 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0);
  Z.crossVectors(X, ref).normalize(); Y.crossVectors(Z, X);
  return { pos: a.add(b).multiplyScalar(0.5), quat: new Quaternion().setFromRotationMatrix(M.makeBasis(X, Y, Z)), len: len + p.s * 0.98, s: p.s, heat: 0 };
}
const cache = new WeakMap<Profile, Pose>();
const pose = (p: Profile) => cache.get(p) ?? (cache.set(p, frame(p)), cache.get(p)!);
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const mix = (A: Pose, B: Pose, t: number, out: Pose) => {
  out.pos.lerpVectors(A.pos, B.pos, t);
  out.quat.slerpQuaternions(A.quat, B.quat, t);
  out.len = MathUtils.lerp(A.len, B.len, t); out.s = MathUtils.lerp(A.s, B.s, t);
  return out;
};

const tmpA = blank(), tmpB = blank();

/** Масата: формата идва от скрола или от избора на посетителя (виж shape.ts) */
let from: Pose[] = [], seen = 0;
function shaped(i: number, u: number, out: Pose, shape: TableShape | null, t: number, start: Pose | undefined): Pose {
  if (shape && t >= 1) return mix(pose(L[shape][i]), pose(L[shape][i]), 0, out);
  const v = u - T; let k = 0;
  SHAPE_AT.forEach((s, n) => { if (v > s) k = n + 1; });
  const at = k ? SHAPE_AT[k - 1] + (i % 4) * 0.012 : 0;
  mix(pose(L[SHAPES[Math.max(k - 1, 0)]][i]), pose(L[SHAPES[k]][i]), k ? ease(MathUtils.clamp((v - at) / 0.24, 0, 1)) : 0, out);
  return shape ? mix(start ?? pose(L.x[i]), pose(L[shape][i]), ease(MathUtils.clamp(t * 1.2 - (i % 4) * 0.05, 0, 1)), out) : out;
}
function tablePose(i: number, u: number, out: Pose): Pose {
  if (seen !== pick.v) {
    /* ново натискане: преходът тръгва оттам, където е всеки профил в момента */
    const last = from, { shape, t } = pick.prev;
    from = Array.from({ length: COUNT }, (_, n) => shaped(n, u, blank(), shape, t, last[n]));
    seen = pick.v;
  }
  return shaped(i, u, out, pick.shape, pick.t, from[i]);
}

export function profileAt(i: number, u: number, out: Pose): Pose {
  let k = 0; while (k < SEGMENTS.length - 1 && u >= SEGMENTS[k + 1].u0) k++;
  const g = SEGMENTS[k];
  const at = (l: Layout, tmp: Pose) => (l === "table" ? tablePose(i, u, tmp) : pose(l[i]));
  const A = at(g.from, tmpA), B = at(g.to, tmpB);
  const order = (g.to === "table" ? L.x : g.to)[i].order;
  const span = (1 - g.stagger) * (g.u1 - g.u0), start = g.u0 + order * g.stagger * (g.u1 - g.u0);
  const raw = MathUtils.clamp((u - start) / span, 0, 1), t = ease(raw), arc = Math.sin(Math.PI * t);
  mix(A, B, t, out);
  out.pos.y += arc * g.lift * (0.6 + (i % 5) * 0.2);
  out.pos.z += arc * g.lift * (((i * 7) % 9) / 9 - 0.5) * 1.6;
  /* заварката „светва“ при допир и изстива за ~0.45 екрана */
  const since = u - (start + span * 0.93);
  out.heat = since < 0 ? 0 : Math.max(0, 1 - since / 0.5);
  return out;
}
/** Кога каца даден профил: по него се нареждат плотът и стъпалата */
export function landsAt(k: number, order: number) {
  const g = SEGMENTS[k];
  return g.u0 + (order * g.stagger + (1 - g.stagger)) * (g.u1 - g.u0);
}

/** shift мести изделието в кадъра (дял от ширината и височината), за да остане място за текста */
export type CamKey = { u: number; pos: V3; look: V3; fov: number; shift?: [number, number] };

/** Компютър. В чертежа обективът е дълъг, почти аксонометрия; щом стане стомана, се отваря като в кино. */
export const CAMERA: CamKey[] = [
  { u: 0, pos: [0.8, 1.7, 9.4], look: [0, 0.75, 0], fov: 22, shift: [0.06, 0] },
  { u: 1.3, pos: [4.9, 3.0, 6.4], look: [0, 0.42, 0], fov: 19, shift: [0.14, 0.09] },
  { u: 1.75, pos: [4.5, 2.7, 6.6], look: [0, 0.42, 0], fov: 19, shift: [0.14, 0.09] },
  { u: 2.55, pos: [2.5, 1.35, 4.3], look: [0, 0.42, 0], fov: 29, shift: [0.14, 0.04] },
  { u: 2.95, pos: [-0.42, 0.72, 1.72], look: [-0.76, 0.385, 1.02], fov: 26, shift: [0.06, 0.02] },
  { u: 3.38, pos: [-0.47, 0.7, 1.7], look: [-0.76, 0.385, 1.02], fov: 26, shift: [0.06, 0.02] },
  { u: 3.85, pos: [-2.7, 1.2, 3.9], look: [0, 0.5, -0.3], fov: 34, shift: [0.15, 0.05] },
  { u: 4.4, pos: [-3.0, 1.15, 3.7], look: [0, 0.5, -0.3], fov: 34, shift: [0.15, 0.05] },
  { u: T + 0.5, pos: [-2.2, 1.35, 4.2], look: [0, 0.6, 0], fov: 34, shift: [0.13, 0.04] },
  { u: T + 1.1, pos: [-1.5, 1.2, 4.2], look: [0, 0.78, 0], fov: 32, shift: [0.13, 0.03] },
  { u: T + 2.7, pos: [1.7, 1.12, 4.0], look: [0, 0.78, 0], fov: 32, shift: [0.13, 0.03] },
  { u: F - 0.1, pos: [2.3, 1.12, 3.8], look: [0.2, 0.76, 0], fov: 32, shift: [0.13, 0.03] },
  { u: F + 0.6, pos: [3.7, 1.0, 2.5], look: [1.3, 0.8, 0], fov: 38, shift: [0.12, 0.02] },
  { u: F + 1.4, pos: [2.6, 1.1, 4.4], look: [0, 0.85, 0], fov: 36, shift: [0.17, 0.05] },
  { u: F + 1.9, pos: [3.4, 1.35, 5.8], look: [0.1, 0.85, 0], fov: 34, shift: [0.17, 0.06] },
  { u: P, pos: [3.9, 1.4, 5.6], look: [0.1, 0.85, 0], fov: 34, shift: [0.17, 0.05] },
  { u: P + 2.9, pos: [4.6, 1.6, 6.2], look: [0.1, 0.85, 0], fov: 34, shift: [0.14, 0.03] },
  { u: S + 1.25, pos: [7.6, 2.3, 10.4], look: [0, 1.15, 0], fov: 35, shift: [0.18, 0.08] },
  { u: S + 1.9, pos: [5.4, 1.55, 11.3], look: [0, 1.2, 0], fov: 35, shift: [0.18, 0.08] },
  { u: S + 2.6, pos: [4.2, 1.5, 11.3], look: [0, 1.2, 0], fov: 35, shift: [0.17, 0.07] },
  { u: R + 0.85, pos: [-4.5, 1.45, 4.0], look: [0, 1.1, 0], fov: 40, shift: [0.17, 0.03] },
  { u: R + 1.6, pos: [-4.7, 1.55, 2.9], look: [0, 1.2, 0], fov: 41, shift: [0.17, 0.02] },
  { u: R + 1.95, pos: [-3.3, 1.75, 0.7], look: [0.3, 1.5, 0], fov: 45, shift: [0.15, 0] },
  { u: R + 2.45, pos: [-1.1, 2.55, 0], look: [1.9, 2.55, 0], fov: 50, shift: [0.12, 0] },
  { u: R + 2.8, pos: [0.55, 3.25, 0], look: [2.7, 3.25, 0], fov: 50, shift: [0.05, 0] },
  { u: R + 3.22, pos: [2.2, 3.3, 0], look: [4, 3.3, 0], fov: 50, shift: [0, 0] },
  { u: G, pos: [2.6, 1.9, 7.2], look: [0, 0.8, 0], fov: 32, shift: [0, -0.1] },
  { u: G + 1.05, pos: [0.25, 1.0, 6.3], look: [0, 0.8, 0], fov: 32, shift: [0, -0.17] },
  { u: G + 2.2, pos: [0, 0.95, 6.0], look: [0, 0.8, 0], fov: 32, shift: [0, -0.17] },
];

/** Телефон: собствена камера, изделието стои в средата, текстът е под него */
export const CAMERA_PORTRAIT: CamKey[] = [
  { u: 0, pos: [0.6, 2.0, 12], look: [0, 0.7, 0], fov: 26, shift: [0, -0.04] },
  { u: 1.3, pos: [6.6, 4.9, 8.6], look: [0, 0.36, 0], fov: 25, shift: [0, -0.03] },
  { u: 1.75, pos: [6.2, 4.6, 8.9], look: [0, 0.36, 0], fov: 25, shift: [0, -0.03] },
  { u: 2.55, pos: [4.2, 2.9, 7.6], look: [0, 0.4, 0], fov: 34, shift: [0, -0.04] },
  { u: 2.95, pos: [-0.36, 0.86, 2.02], look: [-0.7, 0.36, 1.02], fov: 36, shift: [0, -0.07] },
  { u: 3.38, pos: [-0.42, 0.84, 2.0], look: [-0.7, 0.36, 1.02], fov: 36, shift: [0, -0.07] },
  { u: 3.85, pos: [-4.4, 2.2, 7.2], look: [0, 0.6, -0.3], fov: 37, shift: [0, -0.1] },
  { u: 4.4, pos: [-4.7, 2.1, 7.0], look: [0, 0.6, -0.3], fov: 37, shift: [0, -0.1] },
  { u: T + 0.5, pos: [-3.6, 2.0, 7.4], look: [0, 0.7, 0], fov: 34, shift: [0, -0.06] },
  { u: T + 1.1, pos: [-2.9, 1.75, 6.9], look: [0, 0.8, 0], fov: 36, shift: [0, -0.17] },
  { u: T + 2.7, pos: [3.1, 1.7, 6.7], look: [0, 0.8, 0], fov: 36, shift: [0, -0.17] },
  { u: F - 0.1, pos: [3.8, 1.7, 6.4], look: [0.2, 0.8, 0], fov: 36, shift: [0, -0.15] },
  { u: F + 0.6, pos: [4.2, 1.5, 4.2], look: [1.4, 0.8, 0], fov: 40, shift: [0, -0.03] },
  { u: F + 1.4, pos: [4.6, 1.7, 5.2], look: [0.3, 0.85, 0], fov: 40, shift: [0, -0.04] },
  { u: F + 1.9, pos: [7.8, 2.3, 6.8], look: [0.45, 0.85, 0], fov: 35, shift: [0, -0.1] },
  { u: P, pos: [8.2, 2.3, 6.5], look: [0.45, 0.85, 0], fov: 35, shift: [0, -0.11] },
  { u: P + 2.9, pos: [8.6, 2.4, 6.6], look: [0.45, 0.85, 0], fov: 36, shift: [0, -0.15] },
  { u: S + 1.25, pos: [14.4, 5.0, 16.8], look: [0, 1.4, 0], fov: 36, shift: [0, -0.1] },
  { u: S + 1.9, pos: [17.0, 4.4, 14.2], look: [0, 1.4, 0], fov: 36, shift: [0, -0.1] },
  { u: S + 2.6, pos: [17.8, 4.2, 13.2], look: [0, 1.4, 0], fov: 36, shift: [0, -0.09] },
  { u: R + 0.85, pos: [-8.0, 2.9, 7.2], look: [0.4, 1.4, 0], fov: 40, shift: [0.02, -0.13] },
  { u: R + 1.6, pos: [-8.6, 3.0, 5.6], look: [0.4, 1.4, 0], fov: 40, shift: [0.01, -0.14] },
  { u: R + 1.95, pos: [-4.8, 2.1, 1.1], look: [0.3, 1.5, 0], fov: 48, shift: [0, -0.04] },
  { u: R + 2.45, pos: [-1.5, 2.6, 0], look: [1.8, 2.5, 0], fov: 58, shift: [0, -0.03] },
  { u: R + 2.8, pos: [0.4, 3.2, 0], look: [2.7, 3.2, 0], fov: 58, shift: [0, -0.02] },
  { u: R + 3.22, pos: [2.2, 3.3, 0], look: [4, 3.3, 0], fov: 58, shift: [0, 0] },
  { u: G, pos: [3.0, 2.2, 13.5], look: [0, 0.8, 0], fov: 34, shift: [0, -0.14] },
  { u: G + 1.05, pos: [0.4, 1.4, 11.6], look: [0, 0.8, 0], fov: 34, shift: [0, -0.2] },
  { u: G + 2.2, pos: [0, 1.3, 11.2], look: [0, 0.8, 0], fov: 34, shift: [0, -0.2] },
];

/** Кубична интерполация (Hermite): камерата не спира на ключовите кадри */
export function cameraAt(u: number, K: CamKey[] = CAMERA) {
  let i = 0; while (i < K.length - 2 && u > K[i + 1].u) i++;
  const h = K[i + 1].u - K[i].u, t = MathUtils.clamp((u - K[i].u) / h, 0, 1);
  const f = (get: (k: CamKey) => number) => {
    const m = (j: number) => (j <= 0 || j >= K.length - 1 ? 0 : 0.7 * (get(K[j + 1]) - get(K[j - 1])) / (K[j + 1].u - K[j - 1].u));
    const a = get(K[i]), b = get(K[i + 1]), t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * h * m(i) + (3 * t2 - 2 * t3) * b + (t3 - t2) * h * m(i + 1);
  };
  return { pos: [0, 1, 2].map((n) => f((k) => k.pos[n])) as V3, look: [0, 1, 2].map((n) => f((k) => k.look[n])) as V3, fov: f((k) => k.fov), shift: [0, 1].map((n) => f((k) => k.shift?.[n] ?? 0)) as [number, number] };
}
