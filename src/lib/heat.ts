/** Цветове на нагрята стомана, от студено към горещо. Едни и същи в шева, шейдъра и CSS. */
export const HEAT = ["#5f7f9d", "#4d5f9a", "#7a4a86", "#a8622f", "#e0a94a", "#fff6dc"] as const;

const rgb = HEAT.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));

export function heatRgb(t: number): [number, number, number] {
  const k = Math.min(Math.max(t, 0), 1) * (rgb.length - 1), i = Math.min(Math.floor(k), rgb.length - 2), f = k - i;
  return [0, 1, 2].map((n) => Math.round(rgb[i][n] + (rgb[i + 1][n] - rgb[i][n]) * f)) as [number, number, number];
}
