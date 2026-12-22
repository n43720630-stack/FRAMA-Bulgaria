import { Vector3, type Camera } from "three";
import { cfg } from "./bed-config";
import { DEFAULT_BED, type BedParams } from "./layouts";
import { BED, START } from "./timing";
import { smooth, windowed } from "@/lib/scroll";

/** Размерни линии като на чертеж. Рисуват се в SVG върху сцената, за да е текстът истински и остър. */
type Dim = { label: string; a: Vector3; b: Vector3; out: Vector3 };
const lines = ({ width: w, length: l, headboard: hb, height: h, head }: BedParams): Dim[] => {
  const x = w / 2, z = l / 2, top = head === "bez" ? h + 0.18 : hb, mm = (m: number) => `${Math.round(m * 1000)} мм`;
  return [
    { label: mm(w), a: new Vector3(-x, 0, z + 0.025), b: new Vector3(x, 0, z + 0.025), out: new Vector3(0, 0, 0.3) },
    { label: mm(l), a: new Vector3(x + 0.025, 0, -z), b: new Vector3(x + 0.025, 0, z), out: new Vector3(0.3, 0, 0) },
    { label: mm(top), a: new Vector3(x + 0.025, 0, -z), b: new Vector3(x + 0.025, top, -z), out: new Vector3(0.2, 0, 0) },
  ];
};
const SHOW = lines(DEFAULT_BED);
export const DIM_COUNT = SHOW.length;
let mine = SHOW, seen = 0;

const A = new Vector3(), B = new Vector3(), C = new Vector3(), D = new Vector3();

export function drawDimensions(svg: SVGSVGElement, camera: Camera, W: number, H: number, u: number) {
  const own = u > START.config - 0.1, c = START.config;
  const [a0, a1, b0, b1] = own ? [c + 0.25, c + 0.5, c + 0.98, c + 1.06] : BED.dims, vis = windowed(u, a0, a0 + 0.08, b0, b1);
  svg.style.opacity = String(vis);
  if (vis === 0) return;
  const px = (v: Vector3) => (v.project(camera), [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] as const);
  if (own && seen !== cfg.v) { mine = lines(cfg.params); seen = cfg.v; }
  (own ? mine : SHOW).forEach((d, i) => {
    const t = smooth(a0 + i * 0.05, a1 + i * 0.05, u), g = svg.children[i];
    const p0 = px(A.copy(d.a)), p1 = px(B.copy(d.b));
    const q0 = px(C.copy(d.a).add(d.out)), q1 = px(D.copy(d.b).add(d.out));
    const mx = (q0[0] + q1[0]) / 2, my = (q0[1] + q1[1]) / 2;
    /* линията расте от средата към краищата, прекъсната при надписа */
    let ang = (Math.atan2(q1[1] - q0[1], q1[0] - q0[0]) * 180) / Math.PI;
    /* отвесните размери се четат отдолу нагоре */
    if (ang > 75) ang -= 180; if (ang < -105) ang += 180;
    const len = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1, gap = Math.min(46 / len, 0.4);
    const at = (k: number) => `${(q0[0] + (q1[0] - q0[0]) * k).toFixed(1)} ${(q0[1] + (q1[1] - q0[1]) * k).toFixed(1)}`;
    const lo = 0.5 - gap, hi = 0.5 + gap;
    const dx = q1[0] - q0[0], dy = q1[1] - q0[1], nx = (dx / len) * 5 - (dy / len) * 5, ny = (dy / len) * 5 + (dx / len) * 5;
    const tick = (p: readonly number[]) => `M${(p[0] - nx).toFixed(1)} ${(p[1] - ny).toFixed(1)}L${(p[0] + nx).toFixed(1)} ${(p[1] + ny).toFixed(1)}`;
    const ext = (p: readonly number[], q: readonly number[]) => `M${(p[0] + (q[0] - p[0]) * 0.12).toFixed(1)} ${(p[1] + (q[1] - p[1]) * 0.12).toFixed(1)}L${(p[0] + (q[0] - p[0]) * (0.12 + 0.98 * t)).toFixed(1)} ${(p[1] + (q[1] - p[1]) * (0.12 + 0.98 * t)).toFixed(1)}`;
    g.children[0].setAttribute("d", `M${at(lo)}L${at(lo - lo * t)}M${at(hi)}L${at(hi + (1 - hi) * t)}${ext(p0, q0)}${ext(p1, q1)}${t > 0.95 ? tick(q0) + tick(q1) : ""}`);
    g.children[1].setAttribute("transform", `translate(${mx.toFixed(1)} ${my.toFixed(1)}) rotate(${ang.toFixed(2)})`);
    if (g.children[1].textContent !== d.label) g.children[1].textContent = d.label;
    (g.children[1] as SVGTextElement).style.opacity = String(smooth(0.2, 0.7, t));
  });
}
