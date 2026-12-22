/**
 * Единственият източник за движение: позицията на всеки профил и на камерата
 * е чиста функция на u (скрол в екрани, само 3D частта). Затова назад = напред.
 */
import { Quaternion, Vector3, Matrix4, MathUtils } from "three";
import { bed, burst, COUNT, DEFAULT_BED, fence, portal, stairs, structure, table, type Profile, type TableShape, type V3 } from "./layouts";
import { pick, SHAPES } from "./shape";
import { cfg } from "./bed-config";
import { BED, BUILD, own, SHAPE_AT, START } from "./timing";

type Layout = Profile[] | "table" | "bed";
type Segment = { u0: number; u1: number; from: Layout; to: Layout; stagger: number; lift: number };
const L = {
  burst: burst(), bed: bed(DEFAULT_BED), x: table("x"), u: table("u"), trapec: table("trapec"), payak: table("payak"),
  fence: fence(), structure: structure(), stairs: stairs(), portal: portal(),
};
export const layouts = L;

const { config: C, table: T, fence: F, structure: S, stairs: R, portal: P } = START;
const seg = (at: number, [a, b]: readonly [number, number], from: Layout, to: Layout, stagger: number, lift: number): Segment => ({ u0: at + a, u1: at + b, from, to, stagger, lift });

export const SEGMENTS: Segment[] = [
  { u0: 0.12, u1: BED.assembled, from: L.burst, to: "bed", stagger: 0.55, lift: 0.3 },
  seg(T, BUILD.table, "bed", "table", 0.45, 0.7),
  seg(F, BUILD.fence, "table", L.fence, 0.72, 0.5),
  seg(S, BUILD.structure, L.fence, L.structure, 0.6, 0.8),
  seg(R, BUILD.stairs, L.structure, L.stairs, 0.65, 0.5),
  seg(P, BUILD.portal, L.stairs, L.portal, 0.5, 0.4),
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

/** Леглото: до снимката е показното, след нея е това, което посетителят избира в конфигуратора */
let bedNow = L.bed, bedFrom: Pose[] = [], bedSeen = 0;
function bedPose(i: number, u: number, out: Pose): Pose {
  if (bedSeen !== cfg.v) {
    if (cfg.fly) bedFrom = bedNow.map((q) => { const s = pose(q); return { ...s, pos: s.pos.clone(), quat: s.quat.clone() }; });
    bedNow = bed(cfg.params); bedSeen = cfg.v;
  }
  /* между сцената и конфигуратора леглото плавно приема избраните размери */
  const k = own(u), to = pose(bedNow[i]);
  if (k < 1) return mix(pose(L.bed[i]), to, k, out);
  if (cfg.t >= 1 || !bedFrom[i]) return mix(to, to, 0, out);
  const t = ease(MathUtils.clamp(cfg.t * 1.3 - ((i * 7) % 10) * 0.03, 0, 1)), move = bedFrom[i].pos.distanceTo(to.pos);
  mix(bedFrom[i], to, t, out);
  out.pos.y += Math.sin(Math.PI * t) * Math.min(move * 0.45, 0.4);
  return out;
}

/** Финалната рамка следва формата на екрана: широка на компютър, изправена на телефон */
let aspectNow = 0;
export function setAspect(aspect: number) {
  if (Math.abs(aspect - aspectNow) < 0.004) return;
  aspectNow = aspect;
  const h = PORTAL.dist * Math.tan(MathUtils.degToRad(PORTAL.fov / 2)), tall = aspect < 0.85;
  L.portal = portal(h * aspect * (tall ? 0.9 : 0.93), h * (tall ? 0.8 : 0.84), PORTAL.y);
  SEGMENTS[SEGMENTS.length - 1].to = L.portal;
}

export function profileAt(i: number, u: number, out: Pose): Pose {
  let k = 0; while (k < SEGMENTS.length - 1 && u >= SEGMENTS[k + 1].u0) k++;
  const g = SEGMENTS[k];
  const at = (l: Layout, tmp: Pose) => (l === "table" ? tablePose(i, u, tmp) : l === "bed" ? bedPose(i, u, tmp) : pose(l[i]));
  const A = at(g.from, tmpA), B = at(g.to, tmpB);
  const order = (g.to === "table" ? L.x : g.to === "bed" ? L.bed : g.to)[i].order;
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

/** Финал: камерата гледа право в първата рамка */
const PORTAL = { y: 1.25, dist: 3.4, fov: 40 };

export const CAMERA: CamKey[] = [
  { u: 0, pos: [0.2, 1.0, 3.5], look: [0, 0.75, 0], fov: 46, shift: [0.04, 0] },
  { u: 1.35, pos: [2.75, 1.5, 2.95], look: [0, 0.34, 0], fov: 36, shift: [0.17, 0.05] },
  { u: 1.9, pos: [1.7, 1.35, 3.7], look: [0, 0.34, 0], fov: 35, shift: [0.17, 0.05] },
  { u: 2.32, pos: [-0.42, 0.72, 1.72], look: [-0.76, 0.385, 1.02], fov: 26, shift: [0.05, 0.02] },
  { u: 2.52, pos: [-0.46, 0.7, 1.7], look: [-0.76, 0.385, 1.02], fov: 26, shift: [0.05, 0.02] },
  { u: 3.0, pos: [-2.75, 1.65, 3.75], look: [0, 0.36, 0], fov: 36, shift: [0.17, 0.04] },
  { u: 3.5, pos: [-2.95, 1.6, 3.55], look: [0, 0.36, 0], fov: 36, shift: [0.17, 0.04] },
  { u: C, pos: [-2.6, 1.9, 4.2], look: [0, 0.32, 0], fov: 36, shift: [0.19, 0.03] },
  { u: C + 0.5, pos: [2.7, 1.95, 4.35], look: [0, 0.32, 0], fov: 36, shift: [0.19, 0.03] },
  { u: T, pos: [2.3, 1.8, 4.5], look: [0, 0.32, 0], fov: 36, shift: [0.19, 0.03] },
  { u: T + 1, pos: [-2.3, 1.3, 3.2], look: [0, 0.4, 0], fov: 36, shift: [0.2, 0.06] },
  { u: T + 2.8, pos: [2.2, 1.2, 3.3], look: [0, 0.4, 0], fov: 36, shift: [0.2, 0.06] },
  { u: T + 3.5, pos: [2.5, 1.2, 3.1], look: [0, 0.4, 0], fov: 36, shift: [0.2, 0.06] },
  { u: F + 0.55, pos: [3.4, 1.3, 3.2], look: [1.6, 0.8, 0], fov: 38, shift: [0.16, 0.02] },
  { u: F + 1.35, pos: [2.2, 1.25, 4.1], look: [-0.1, 0.78, 0], fov: 38, shift: [0.19, 0.03] },
  { u: F + 2.1, pos: [3.8, 1.4, 5.5], look: [0.2, 0.75, 0], fov: 36, shift: [0.2, 0.05] },
  { u: F + 2.95, pos: [4.3, 1.45, 5.3], look: [0.3, 0.75, 0], fov: 36, shift: [0.2, 0.05] },
  { u: S + 1.6, pos: [7.9, 2.7, 10.7], look: [0, 1.0, 0], fov: 36, shift: [0.21, 0.08] },
  { u: S + 2.35, pos: [5.4, 1.9, 11.9], look: [0, 1.05, 0], fov: 36, shift: [0.215, 0.08] },
  { u: S + 3.2, pos: [4.6, 1.8, 11.9], look: [0, 1.05, 0], fov: 36, shift: [0.2, 0.07] },
  { u: R + 0.95, pos: [-4.4, 1.6, 3.7], look: [0, 1.05, 0], fov: 40, shift: [0.18, 0.03] },
  { u: R + 1.4, pos: [-3.3, 1.7, 0.7], look: [0.3, 1.45, 0], fov: 44, shift: [0.16, 0] },
  { u: R + 2.15, pos: [-1.1, 2.55, 0], look: [1.9, 2.5, 0], fov: 50, shift: [0.16, 0] },
  { u: R + 3.05, pos: [-0.9, 2.65, 0], look: [2.0, 2.6, 0], fov: 50, shift: [0.16, 0] },
  { u: P + 1.05, pos: [0, PORTAL.y, PORTAL.dist + 0.25], look: [0, PORTAL.y, -2], fov: PORTAL.fov },
  { u: P + 2.1, pos: [0, PORTAL.y, PORTAL.dist], look: [0, PORTAL.y, -2], fov: PORTAL.fov },
];

/** Телефон: собствена камера, изделието стои в средата, текстът е под него */
export const CAMERA_PORTRAIT: CamKey[] = [
  { u: 0, pos: [0.1, 1.1, 4.4], look: [0, 0.7, 0], fov: 52, shift: [0, -0.06] },
  { u: 1.35, pos: [5.6, 3.9, 6.7], look: [0, 0.3, 0], fov: 38, shift: [0, 0] },
  { u: 1.9, pos: [3.9, 3.6, 7.8], look: [0, 0.3, 0], fov: 38, shift: [0, 0] },
  { u: 2.32, pos: [-0.36, 0.86, 2.02], look: [-0.7, 0.36, 1.02], fov: 36, shift: [0, -0.07] },
  { u: 2.52, pos: [-0.4, 0.84, 2.0], look: [-0.7, 0.36, 1.02], fov: 36, shift: [0, -0.07] },
  { u: 3.0, pos: [-5.1, 3.5, 7.3], look: [0, 0.3, 0], fov: 38, shift: [0, -0.1] },
  { u: 3.5, pos: [-5.3, 3.4, 7.1], look: [0, 0.3, 0], fov: 38, shift: [0, -0.1] },
  { u: C, pos: [-4.9, 4.0, 8.0], look: [0, 0.3, 0], fov: 36, shift: [0, -0.19] },
  { u: C + 0.5, pos: [4.6, 4.2, 8.4], look: [0, 0.3, 0], fov: 36, shift: [0, -0.23] },
  { u: T, pos: [4.2, 4.0, 8.6], look: [0, 0.3, 0], fov: 36, shift: [0, -0.23] },
  { u: T + 1, pos: [-4.7, 2.4, 6.2], look: [0, 0.4, 0], fov: 34, shift: [0.03, -0.02] },
  { u: T + 1.9, pos: [-0.2, 2.5, 7.4], look: [0, 0.4, 0], fov: 34, shift: [0, -0.02] },
  { u: T + 2.8, pos: [4.5, 2.2, 6.2], look: [0, 0.4, 0], fov: 34, shift: [-0.02, -0.02] },
  { u: T + 3.5, pos: [4.9, 2.2, 5.9], look: [0, 0.4, 0], fov: 34, shift: [-0.02, -0.08] },
  { u: F + 0.55, pos: [4.2, 1.7, 4.2], look: [1.5, 0.8, 0], fov: 40 },
  { u: F + 1.35, pos: [4.6, 1.9, 4.6], look: [0.2, 0.8, 0], fov: 40, shift: [0, -0.03] },
  { u: F + 2.1, pos: [8.4, 2.6, 6.2], look: [0.45, 0.8, 0], fov: 34, shift: [0, -0.04] },
  { u: F + 2.95, pos: [8.8, 2.6, 5.9], look: [0.45, 0.8, 0], fov: 34, shift: [0, -0.08] },
  { u: S + 1.6, pos: [14.4, 5.4, 16.8], look: [0, 1.2, 0], fov: 34, shift: [0, -0.03] },
  { u: S + 2.35, pos: [17.4, 5.0, 13.9], look: [0, 1.2, 0], fov: 34, shift: [-0.02, -0.03] },
  { u: S + 3.2, pos: [18.0, 5.0, 13.3], look: [0, 1.2, 0], fov: 34, shift: [-0.02, -0.07] },
  { u: R + 0.95, pos: [-8.2, 3.1, 7.0], look: [0.4, 1.35, 0], fov: 36, shift: [0.03, -0.02] },
  { u: R + 1.4, pos: [-4.6, 2.0, 1.0], look: [0.3, 1.3, 0], fov: 46, shift: [0, -0.04] },
  { u: R + 2.15, pos: [-1.6, 2.6, 0], look: [1.8, 2.35, 0], fov: 58, shift: [0, -0.06] },
  { u: R + 3.05, pos: [-1.4, 2.7, 0], look: [1.9, 2.45, 0], fov: 58, shift: [0, -0.08] },
  { u: P + 1.05, pos: [0, PORTAL.y, PORTAL.dist + 0.25], look: [0, PORTAL.y, -2], fov: PORTAL.fov, shift: [0, -0.02] },
  { u: P + 2.1, pos: [0, PORTAL.y, PORTAL.dist], look: [0, PORTAL.y, -2], fov: PORTAL.fov, shift: [0, -0.02] },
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
