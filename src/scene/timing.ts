/** Моменти от сценария, без зависимост от three: ползват ги текстът, скролът и 3D сцената. */
import { hasPhoto } from "@/data/scene-photos";
import { SCENES } from "@/data/scenes";
import { smooth } from "@/lib/scroll";

/** Дължина на всяка сцена в единици u (1 = един екран на компютър, около 0,7 на телефон). */
export const LEN = { bed: 4.5, table: 3.3, fence: 2.6, pause: 3, structure: 2.6, stairs: 3.3, sign: 1.2 } as const;
type Key = keyof typeof LEN;

/** Начало на всяка сцена: сборът от предишните */
export const START = (() => {
  let u = 0;
  return Object.fromEntries((Object.keys(LEN) as Key[]).map((k) => { const s = u; u = +(u + LEN[k]).toFixed(3); return [k, s]; })) as Record<Key, number>;
})();
export const END = START.sign + LEN.sign + 1;
const { table: T, fence: F, pause: P, structure: S, stairs: R, sign: G } = START;

/** Спрямо началото на сцената: снимката влиза, стои, излиза */
export type Wipe = readonly [number, number, number, number];
export const WIPE: Record<"bed" | "table" | "fence" | "structure" | "stairs", Wipe> = {
  bed: [3.5, 3.8, 4.25, 4.5], table: [2.7, 2.9, 3.1, 3.3], fence: [1.7, 1.95, 2.35, 2.6],
  structure: [1.65, 1.9, 2.35, 2.6], stairs: [1.9, 2.1, 2.4, 2.6],
};
export const BED = { assembled: 1.35, dims: [1.2, 1.5, 2.75, 2.8], weld: [2.95, 3.38], light: [3.42, 3.8] } as const;
/** Сглобяване спрямо началото на сцената */
export const BUILD = { table: [0.05, 1.05], fence: [0.1, 1.5], structure: [0.05, 1.35], stairs: [0.1, 1.32], sign: [0, 1.05] } as const;
/** Кога масата минава през четирите форми при скрол */
export const SHAPE_AT = [1.55, 2.0, 2.45] as const;

/**
 * Шевовете между световете. Зад шева е новият свят, пред него още е старият.
 * right = шевът върви надясно и новото идва отляво, left = обратно, up = новото идва отдолу.
 */
export const SEAMS = { bed: [1.7, 2.55], fence: [F - 0.12, F + 0.72], stairs: [R - 0.12, R + 0.72] } as const;
/** Екранът се реже, разтваря, затваря, заварява и шлифова: „Режем, заваряваме, шлифоваме.“ */
export const CUT = { cut: [P + 0.05, P + 0.5], open: [P + 0.5, P + 1.0], close: [P + 1.45, P + 1.95], weld: [P + 1.95, P + 2.5], grind: [P + 2.5, P + 2.9] } as const;

const span = ([a, b]: readonly [number, number] | readonly number[], u: number) => Math.min(Math.max((u - a) / (b - a), 0), 1);
export { span };

/** 0 = светло, 1 = тъмно, при дадена точка от екрана (x, y от 0 до 1). По него логото и бутонът сменят цвета си. */
export function darkAt(u: number, x = 0.5, y = 0.05) {
  const bed = span(SEAMS.bed, u), fence = span(SEAMS.fence, u), up = span(SEAMS.stairs, u);
  if (u < SEAMS.bed[1]) return u > SEAMS.bed[0] && x < bed ? 1 : 0;
  if (u < SEAMS.fence[0]) return 1;
  if (u < SEAMS.fence[1]) return x > 1 - fence ? 0 : 1;
  if (u < CUT.open[0]) return 0;
  if (u < CUT.close[1]) { const o = u < CUT.close[0] ? span(CUT.open, u) : 1 - span(CUT.close, u); return o * 0.5 > 0.5 - y ? 1 : 0; }
  if (u < SEAMS.stairs[0]) return 0;
  if (u < SEAMS.stairs[1]) return y > 1 - up ? 1 : 0;
  return u > WHITE[0] + 0.25 && u < G ? 0 : 1;
}
/** Стълбището свършва в светлина: екранът избелява и от него започва следващата секция */
export const WHITE = [R + 2.75, R + 3.22] as const;

/** Колко може да се завърти моделът с мишка или пръст, в радиани */
export function spinLimit(u: number) {
  const zone = (a: number, b: number, max: number) => max * smooth(a, a + 0.15, u) * (1 - smooth(b - 0.15, b, u));
  return zone(1.2, 2.7, 1.2) + zone(2.7, 3.4, 0.35) + zone(3.45, T + 0.05, 1.3) + zone(T + 0.95, F - 0.1, 1.5) + zone(F + 1.3, P, 1) + zone(S + 1.2, R, 1.2) + zone(R + 1.0, R + 1.75, 0.45) + zone(G + 0.9, G + 9, 0.5);
}

/** Дял на снимката върху екрана: 0 няма, 1 стои */
export function photoAt(u: number) {
  for (const { key: k, photo } of SCENES) {
    if (!hasPhoto(photo)) continue;
    const v = u - START[k], [a, b, c, d] = WIPE[k];
    if (v > a && v < d) return smooth(a, b, v) * (1 - smooth(c, d, v));
  }
  return 0;
}
