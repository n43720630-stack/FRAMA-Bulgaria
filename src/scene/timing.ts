/** Моменти от сценария, без зависимост от three: ползват ги текстът, скролът и 3D сцената. */
import { hasPhoto } from "@/data/scene-photos";
import { SCENES } from "@/data/scenes";
import { smooth } from "@/lib/scroll";

/** Дължина на всяка сцена в единици u (1 = един екран на компютър, около 0,7 на телефон). */
export const LEN = { bed: 3.75, config: 1, table: 3.7, fence: 2.95, pause: 1.6, structure: 3.2, stairs: 3.05, portal: 1.1 } as const;
type Key = keyof typeof LEN;

/** Начало на всяка сцена: сборът от предишните */
export const START = (() => {
  let u = 0;
  return Object.fromEntries((Object.keys(LEN) as Key[]).map((k) => { const s = u; u = +(u + LEN[k]).toFixed(3); return [k, s]; })) as Record<Key, number>;
})();
export const END = START.portal + LEN.portal + 1;

/** Спрямо началото на сцената: снимката влиза, стои, излиза */
export type Wipe = readonly [number, number, number, number];
export const WIPE: Record<"bed" | "table" | "fence" | "structure" | "stairs", Wipe> = {
  bed: [2.95, 3.3, 3.55, 3.75], table: [2.8, 3.1, 3.5, 3.7], fence: [2.1, 2.4, 2.75, 2.95],
  structure: [2.35, 2.65, 3.0, 3.2], stairs: [2.2, 2.5, 2.85, 3.05],
};
export const BED = { assembled: 1.35, dims: [1.3, 1.6, 1.95, 2.1], weld: [2.15, 2.5] } as const;
/** Сглобяване спрямо началото на сцената */
export const BUILD = { table: [0.05, 1.05], fence: [0.05, 1.55], structure: [0.45, 1.75], stairs: [0.05, 1.8], portal: [0, 1.05] } as const;
/** Кога масата минава през четирите форми при скрол */
export const SHAPE_AT = [1.4, 1.85, 2.3] as const;

/** 0 = показното легло от сцената, 1 = леглото от конфигуратора */
export const own = (u: number) => smooth(WIPE.bed[1] + 0.1, WIPE.bed[3], u);

/** Конфигураторът: боята се появява с него и изчезва, когато леглото се разглоби */
export const paintAt = (u: number) => own(u) * (1 - smooth(START.table + 0.05, START.table + 0.6, u));

/** 0 = светла секция, 1 = тъмна */
export function darkAt(u: number) {
  const { table: T, fence: F, stairs: R } = START;
  return smooth(T - 0.02, T + 0.4, u) * (1 - smooth(F - 0.02, F + 0.4, u)) + smooth(R - 0.02, R + 0.4, u);
}

/** Колко може да се завърти моделът с мишка или пръст, в радиани */
export function spinLimit(u: number) {
  const { config: C, table: T, fence: F, structure: S, stairs: R } = START, zone = (a: number, b: number, max: number) => max * smooth(a, a + 0.15, u) * (1 - smooth(b - 0.15, b, u));
  return zone(1.25, 2.2, 1.5) + zone(2.2, 2.8, 0.35) + zone(2.8, C, 1.5) + zone(C, T + 0.05, 1.5) + zone(T + 0.95, F, 1.5) + zone(F + 1.5, F + 3.6, 1.1) + zone(S + 1.6, R, 1.3) + zone(R + 0.7, R + 1.35, 0.5);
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
