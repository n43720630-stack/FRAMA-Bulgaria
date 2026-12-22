/** Къде стои едрата дума зад всяко изделие. Местата са зададени спрямо екрана, затова думата се побира при всяка ширина. */
import * as THREE from "three";
import { wordWidth } from "./Letters";
import { frameAt } from "./frame";
import { START } from "./timing";
import type { WordKey } from "./worlds";

const { table: T, fence: F, structure: S, stairs: R } = START;
/** u = кадърът, спрямо който се намества; back = метри зад изделието; w = дял от ширината на екрана; x = средата ѝ; bottom = долният край на думата по височина на екрана (без него стои на пода); follow = колко следва камерата, докато тя обикаля */
type Spot = { u: number; back: number; w: number; x: number; bottom?: number; turn?: number; follow?: number };
type Key = WordKey | "bed2";
const DESK: Record<Key, Spot> = {
  bed: { u: 1.95, back: 2.3, w: 0.66, x: 0.58, follow: 0.35 }, bed2: { u: 4.05, back: 2.6, w: 0.76, x: 0.56, turn: 0.9 },
  table: { u: T + 1.8, back: 2.1, w: 0.7, x: 0.56, follow: 0.45 }, fence: { u: F + 1.95, back: 2.7, w: 0.76, x: 0.56, turn: 0.9 },
  structure: { u: S + 1.8, back: 5.2, w: 0.78, x: 0.57, turn: 0.95 }, stairs: { u: R + 1.3, back: 2.4, w: 0.84, x: 0.52 },
};
const PORT: Record<Key, Spot> = {
  bed: { u: 2.05, back: 2.0, w: 0.86, x: 0.5, bottom: 0.3, follow: 0.85 }, bed2: { u: 4.05, back: 2.4, w: 0.88, x: 0.5, bottom: 0.31 },
  table: { u: T + 1.8, back: 2.0, w: 0.88, x: 0.5, bottom: 0.3, follow: 0.8 }, fence: { u: F + 1.95, back: 2.4, w: 0.88, x: 0.5, bottom: 0.31 },
  structure: { u: S + 1.8, back: 4.4, w: 0.88, x: 0.5, bottom: 0.27 }, stairs: { u: R + 1.3, back: 2.4, w: 0.88, x: 0.5, bottom: 0.25 },
};

const cam = new THREE.PerspectiveCamera(), a = new THREE.Vector3(), b = new THREE.Vector3(), n = new THREE.Vector3(), at = new THREE.Vector3(), ray = new THREE.Ray(), plane = new THREE.Plane();
const cache = new Map<string, { p: THREE.Vector3; ry: number; h: number }>();
function solve(key: Key, u: number, W: number, H: number, portrait: boolean) {
  const s = (portrait ? PORT : DESK)[key], at_ = s.follow ? s.u + (THREE.MathUtils.clamp(u, ...(key === "bed" ? [1.2, 2.6] as const : [T + 0.9, F] as const)) - s.u) * s.follow : s.u, id = `${key}|${at_.toFixed(3)}|${W}|${H}`, hit = cache.get(id); if (hit) return hit;
  const look = frameAt(cam, at_, W, H, portrait), wide = s.w * (H < 500 ? 0.82 : 1);
  n.set(look[0] - cam.position.x, 0, look[2] - cam.position.z).normalize(); at.set(...look).addScaledVector(n, s.back); plane.setFromNormalAndCoplanarPoint(n, at);
  const pick = (x: number, y: number, out: THREE.Vector3) => { out.set(x * 2 - 1, 1 - y * 2, 0.5).unproject(cam); ray.origin.copy(cam.position); ray.direction.copy(out).sub(cam.position).normalize(); return ray.intersectPlane(plane, out) ?? out; };
  const y = s.bottom ?? 0.5; pick(s.x - wide / 2, y, a); pick(s.x + wide / 2, y, b);
  const word = (key === "bed2" ? "bed" : key) as WordKey, h = a.distanceTo(b) / wordWidth(word), p = a.clone().add(b).multiplyScalar(0.5);
  /* буквата Д има крачета под реда: цялата дума се вдига с тях */
  p.y = s.bottom === undefined ? (word === "fence" ? 0.215 * h : 0.004) : p.y;
  const out = { p, ry: Math.atan2(-n.x, -n.z) * (s.turn ?? 1), h }; if (cache.size > 40) cache.clear(); cache.set(id, out); return out;
}
export function placeWord(o: THREE.Object3D, key: WordKey, rise: number, u: number, W: number, H: number, portrait: boolean) {
  const s = solve(key === "bed" && u > 3.1 ? "bed2" : key, u, W, H, portrait);
  o.position.copy(s.p); o.position.y -= (1 - rise) * (s.h * 1.05 + s.p.y + 0.05); o.rotation.y = s.ry; o.scale.setScalar(s.h);
}
