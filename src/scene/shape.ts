/** Изборът на форма за краката. Без three: файлът се зарежда с текста, преди 3D сцената. */
import type { TableShape } from "./layouts";
import { SHAPE_AT, START } from "./timing";

export const SHAPES = ["x", "u", "trapec", "payak"] as const satisfies readonly TableShape[];

/**
 * При скрол краката минават през четирите форми. Щом посетителят избере форма с бутон, изборът му остава.
 * `t` е преходът към избраното, `v` расте при всяко натискане, `prev` е състоянието точно преди него.
 */
type State = { shape: TableShape | null; t: number };
export const pick: State & { v: number; prev: State } = { shape: null, t: 1, v: 0, prev: { shape: null, t: 1 } };

export function choose(shape: TableShape) {
  pick.prev = { shape: pick.shape, t: pick.t };
  pick.shape = shape; pick.t = 0; pick.v++;
}

/** Коя форма се вижда при този скрол, ако няма избор */
export function scrollShape(u: number): TableShape {
  const v = u - START.table; let k = 0;
  SHAPE_AT.forEach((s, i) => { if (v > s + 0.12) k = i + 1; });
  return SHAPES[k];
}
