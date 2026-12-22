/** Избраното в конфигуратора. Без three: зарежда се с текста, преди 3D сцената. */
import type { BedParams, Headboard } from "./layouts";
import { DEFAULT_BED } from "./layouts";

export const HEADBOARDS: { id: Headboard; label: string }[] = [
  { id: "gredi", label: "Две греди" },
  { id: "vertikali", label: "Вертикали" },
  { id: "krast", label: "Кръст" },
  { id: "bez", label: "Без табла" },
];
/** paint = боя; null = металът остава видим под лака */
export const COLORS = [
  { id: "cheren", label: "Черен мат", swatch: "#1b1d1f", paint: [0.012, 0.013, 0.015], rough: 0.72 },
  { id: "byal", label: "Бял", swatch: "#f6f6f3", paint: [0.86, 0.86, 0.83], rough: 0.5 },
  { id: "grafit", label: "Графит", swatch: "#4a4f55", paint: [0.062, 0.07, 0.08], rough: 0.58 },
  { id: "surov", label: "Суров метал с лак", swatch: "linear-gradient(115deg,#8d959c,#c3c9ce 45%,#868e95)", paint: null, rough: 0.3 },
] as const;
export type ColorId = (typeof COLORS)[number]["id"];

/** Граници в сантиметри */
export const LIMITS = { width: [80, 200], length: [180, 220], height: [20, 50] } as const;
export type Dim = keyof typeof LIMITS;

/** `t` е преходът при смяна на табла, `v` расте при всяка промяна, `fly` показва дали профилите прелитат */
export const cfg = { params: { ...DEFAULT_BED } as BedParams, color: "surov" as ColorId, v: 0, fly: false, t: 1, tint: 1, prev: "surov" as ColorId };

export function setBed(next: Partial<BedParams>, fly = false) {
  cfg.params = { ...cfg.params, ...next };
  cfg.params.headboard = cfg.params.height + 0.65;
  cfg.fly = fly; cfg.t = fly ? 0 : 1; cfg.v++;
}
export function setColor(id: ColorId) { cfg.prev = cfg.color; cfg.color = id; cfg.tint = 0; }

const cm = (m: number) => Math.round(m * 100);
export function describe() {
  const { width, length, height, head } = cfg.params;
  return {
    size: `${cm(width)} × ${cm(length)} см, височина ${cm(height)} см`,
    note: `табла: ${HEADBOARDS.find((h) => h.id === head)!.label.toLowerCase()}, цвят: ${COLORS.find((c) => c.id === cfg.color)!.label.toLowerCase()}`,
  };
}
