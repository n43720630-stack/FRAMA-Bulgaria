/**
 * Всяко изделие има свой свят: своя светлина, под, цвят на метала и дума зад него.
 * Световете се делят по шев (виж SEAMS) и всеки се рисува само в своята част от екрана.
 */
import { smooth } from "@/lib/scroll";
import type { V3 } from "./layouts";
import { BED, CUT, SEAMS, span, START, WHITE } from "./timing";

const { table: T, fence: F, structure: S, stairs: R, sign: G } = START;
export type WordKey = "bed" | "table" | "fence" | "structure" | "stairs";
export type Cookie = "plain" | "window" | "lamp";
export type Look = {
  /** 1 = чертеж с туш, без светлина и материал */
  ink: 0 | 1;
  /** отраженията по метала: тъмно студио или небе */
  sky: boolean; env: number;
  set: { color: string; scale: number; refl: number; /** колко е матово отражението */ blur?: number };
  amb: { sky: string; ground: string; i: number };
  key: { p: V3; t: V3; ang: number; pen: number; color: string; i: number; cookie: Cookie; soft: number; /** каква част от снопа хвърля сенки */ focus?: number };
  steel: { color: string; metal: number; rough: number; raw: number };
  /** думата зад изделието: rise 0 = под пода, 1 = изправена */
  word: { key: WordKey; rise: number; color: string; metal: number; rough: number }[];
  lamp: number;
  room: number;
  /** колко е отворена вратата на върха на стълбището */
  door?: number;
};
export type World = (u: number) => Look;

/** Хартия: изделието е още чертеж */
export const paper: World = (u) => ({
  ink: 1, sky: true, env: 1, set: { color: "#ffffff", scale: 1, refl: 0 }, amb: { sky: "#ffffff", ground: "#ffffff", i: 1 },
  key: { p: [3, 6, 4], t: [0, 0, 0], ang: 0.5, pen: 0.5, color: "#ffffff", i: 0, cookie: "plain", soft: 2 },
  steel: { color: "#ffffff", metal: 0, rough: 1, raw: 0 },
  word: [{ key: "bed", rise: smooth(0.55, 1.5, u), color: "#ffffff", metal: 0, rough: 1 }], lamp: 0, room: 0,
});

/** Светлината, на която се сглобява масата */
const WORK = 5;
/** Работилницата: тъмно, свети само дъгата. После светва прозорецът и леглото вече е в стая. */
export const shop: World = (u) => {
  /* зад шева работилницата вече е осветена, в близкия план остава само дъгата, после светва прозорецът */
  const near = smooth(2.5, 2.9, u) * (1 - smooth(BED.light[0], BED.light[1], u)), off = smooth(T - 0.12, T + 0.3, u), day = (1 - 0.93 * near) * (1 - off), side = smooth(3.1, 3.3, u);
  return {
    ink: 0, sky: false, env: 0.42 + 0.5 * day, set: { color: "#43474b", scale: 0.62, refl: 0.6, blur: 2.1 },
    amb: { sky: "#b4c0cd", ground: "#202326", i: 0.1 + 0.42 * day },
    key: { p: side > 0.5 ? [4.4, 4.4, 3.8] : [-3.9, 4.5, 4.2], t: side > 0.5 ? [-0.1 + 0.1 * off, 0.6 - 0.25 * off, -1.1 + 0.5 * off] : [0.4, 0.3, -0.7], ang: 0.5, pen: 0.25, color: "#eaf1f8", i: Math.max(17 * day, WORK * off), cookie: off > 0.5 ? "plain" : "window", soft: 2.4 },
    steel: { color: "#adb3b8", metal: 0.9, rough: 0.36, raw: 0 },
    word: [{ key: "bed", rise: 1 - smooth(T, T + 0.45, u), color: "#7f868c", metal: 0.55, rough: 0.55 }], lamp: 0, room: 0,
  };
};

/** Една лампа над масата. Докато масата се сглобява, свети само работната светлина; тя угасва и лампата светва. */
export const lamp: World = (u) => {
  const on = smooth(T + 0.78, T + 1.05, u), work = 1 - smooth(T + 0.6, T + 0.78, u), warm = smooth(T + 0.5, T + 0.8, u);
  return {
    ink: 0, sky: false, env: 0.6 - 0.04 * on, set: { color: warm > 0.5 ? "#4d4844" : "#43474b", scale: 0.62, refl: 0.75 },
    amb: { sky: "#b9a68e", ground: "#1c1a18", i: 0.1 + 0.2 * on },
    key: work > 0 ? { p: [4.4, 4.4, 3.8], t: [0, 0.35, -0.6], ang: 0.46, pen: 0.6, color: "#eaf1f8", i: WORK * work, cookie: "plain", soft: 2.6 }
      : { p: [0, 2.02, 0], t: [0, 0, 0], ang: 1.08, pen: 0.45, color: "#ffd9a6", i: 15 * on, cookie: "lamp", soft: 2.4 },
    steel: { color: "#a7a9ab", metal: 0.88, rough: 0.38, raw: 0 },
    word: [{ key: "table", rise: smooth(T + 0.4, T + 1.0, u), color: "#aaa197", metal: 0.42, rough: 0.55 }], lamp: smooth(T + 0.35, T + 0.78, u), room: 0,
  };
};

/** Силно слънце върху бяло: рисуват сенките */
export const sun: World = (u) => {
  const day = smooth(S + 0.7, S + 2.6, u), low = smooth(F + 0.9, F + 2.5, u) * (1 - smooth(S, S + 0.6, u));
  return {
    ink: 0, sky: true, env: 0.85, set: { color: "#eceeef", scale: 2.7, refl: 0 },
    amb: { sky: "#dfe6ed", ground: "#d3d6d8", i: 1.5 },
    key: { p: [15 - 5 * low - 17 * day, 17 - 7 * low + 1 * day, -11 + 2 * low + 4 * day], t: [0, 0, 0], ang: 0.8, pen: 0.1, color: "#fff5e8", i: 4.3, cookie: "plain", soft: 1.5, focus: 0.46 },
    steel: { color: "#2b3035", metal: 0.45, rough: 0.46, raw: 0 },
    word: [
      { key: "fence", rise: smooth(F + 0.35, F + 1.1, u) * (1 - smooth(S - 0.02, S + 0.35, u)), color: "#eef1f3", metal: 0, rough: 0.9 },
      { key: "structure", rise: smooth(S + 0.55, S + 1.25, u), color: "#eef1f3", metal: 0, rough: 0.9 },
    ], lamp: 0, room: 0,
  };
};

/** Стълбище към светлината */
export const well: World = (u) => {
  const up = smooth(R + 0.9, R + 2.7, u), open = smooth(R + 1.25, R + 2.3, u), low = smooth(R + 1.3, R + 2.1, u);
  return {
    ink: 0, sky: false, env: 0.55 + 0.3 * up, set: { color: "#3f454a", scale: 1.6, refl: 0.7 },
    amb: { sky: "#a9bdd4", ground: "#1b2025", i: 0.2 + 0.15 * up },
    key: { p: [4.6 + 2 * low, 6.2 - 1.5 * low, 1.6 - 1.45 * low], t: [0.2 - 0.9 * low, 0.7, -0.1 + 0.1 * low], ang: 0.55, pen: 0.6, color: "#e8f1fb", i: 13 + 5 * up, cookie: "plain", soft: 3 },
    door: open,
    steel: { color: "#a9b0b6", metal: 0.9, rough: 0.36, raw: 0 },
    word: [{ key: "stairs", rise: smooth(R + 0.4, R + 1.1, u), color: "#8d959c", metal: 0.55, rough: 0.55 }], lamp: 0, room: 0,
  };
};

/** Финалът: името, сглобено от същите 40 профила */
export const finale: World = (u) => {
  const on = smooth(G + 0.75, G + 1.1, u);
  return {
    ink: 0, sky: false, env: 0.5 + 0.35 * on, set: { color: "#33393f", scale: 1.1, refl: 1 },
    amb: { sky: "#9fb4cc", ground: "#14181c", i: 0.1 + 0.2 * on },
    key: { p: [-3.2, 4.6, 5.2], t: [0, 0.9, -0.2], ang: 0.5, pen: 0.8, color: "#eaf2fb", i: 1.5 + 9 * on, cookie: "plain", soft: 3.4 },
    steel: { color: "#aab1b7", metal: 0.9, rough: 0.36, raw: 0 }, word: [], lamp: 0, room: 1,
  };
};

export type Dir = "right" | "left" | "up";
export type View =
  | { kind: "one"; a: World }
  | { kind: "split"; a: World; b: World; t: number; dir: Dir }
  | { kind: "halves"; a: World; open: number }
  | { kind: "none" };

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
export function viewAt(u: number): View {
  const split = (s: readonly [number, number], a: World, b: World, dir: Dir): View => ({ kind: "split", a, b, t: span(s, u), dir });
  if (u <= SEAMS.bed[0]) return { kind: "one", a: paper };
  if (u < SEAMS.bed[1]) return split(SEAMS.bed, paper, shop, "right");
  if (u < T + 0.5) return { kind: "one", a: shop };
  if (u <= SEAMS.fence[0]) return { kind: "one", a: lamp };
  if (u < SEAMS.fence[1]) return split(SEAMS.fence, lamp, sun, "left");
  if (u <= CUT.open[0]) return { kind: "one", a: sun };
  if (u < CUT.open[1]) return { kind: "halves", a: sun, open: ease(span(CUT.open, u)) };
  if (u <= CUT.close[0]) return { kind: "none" };
  if (u < CUT.close[1]) return { kind: "halves", a: sun, open: 1 - ease(span(CUT.close, u)) };
  if (u <= SEAMS.stairs[0]) return { kind: "one", a: sun };
  if (u < SEAMS.stairs[1]) return split(SEAMS.stairs, sun, well, "up");
  if (u < G) return { kind: "one", a: well };
  return { kind: "one", a: finale };
}
/** Колко е избелял екранът: в началото от светлината на дъгата, в края на стълбището от дневната светлина */
export const whiteAt = (u: number) => Math.max(1 - smooth(0.02, 0.85, u), u < G ? smooth(WHITE[0], WHITE[1], u) : 0);
