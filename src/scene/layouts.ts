/**
 * „Един профил, всичко възможно“
 * Всяко изделие е подредба на едни и същи 40 профила. Мерките са в метри.
 * Профил = отсечка a→b със сечение s. `order` (0..1) е редът на сглобяване.
 */
export const COUNT = 40;

export type V3 = [number, number, number];
export type Profile = { a: V3; b: V3; s: number; order: number };
export type TableShape = "x" | "u" | "trapec" | "payak";
export type BedParams = { width: number; length: number; height: number; headboard: number };

const p = (a: V3, b: V3, s: number, order = 0): Profile => ({ a, b, s, order });
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/**
 * Легло: 4 крака, 3 + 2 напречни, 2 страници, греда + 2 крачета, 2 ъгъла, 24 ламела.
 */
export function bed({ width: w, length: l, height: h, headboard: top }: BedParams): Profile[] {
  const s = 0.05, x = w / 2, z = l / 2, foot = h + 0.18, slats = 24;
  const slat = (i: number) => {
    const zi = -z + 0.075 + (i * (l - 0.15)) / (slats - 1);
    return p([-x + 0.02, h + 0.015, zi], [x - 0.02, h + 0.015, zi], 0.03, 0.5 + (i / slats) * 0.5);
  };
  return [
    p([-x, 0, -z], [-x, top, -z], s, 0), p([x, 0, -z], [x, top, -z], s, 0.03),
    p([-x, 0, z], [-x, foot, z], s, 0.06), p([x, 0, z], [x, foot, z], s, 0.09),
    p([-x, top - s / 2, -z], [x, top - s / 2, -z], s, 0.2),
    p([-x, top - 0.24, -z], [x, top - 0.24, -z], s, 0.24),
    p([-x, h, -z], [x, h, -z], s, 0.16),
    p([-x, foot - s / 2, z], [x, foot - s / 2, z], s, 0.28),
    p([-x, h, z], [x, h, z], s, 0.18),
    p([-x, h, -z], [-x, h, z], s, 0.32), p([x, h, -z], [x, h, z], s, 0.36),
    p([0, h - 0.02, -z], [0, h - 0.02, z], 0.04, 0.42),
    p([0, 0, -0.4], [0, h - 0.04, -0.4], 0.04, 0.46), p([0, 0, 0.4], [0, h - 0.04, 0.4], 0.04, 0.48),
    p([-x + 0.04, h - 0.01, -z], [-x + 0.04, h - 0.01, z], 0.025, 0.44),
    p([x - 0.04, h - 0.01, -z], [x - 0.04, h - 0.01, z], 0.025, 0.46),
    ...range(slats).map(slat),
  ];
}

function chair(cx: number, cz: number, dir: 1 | -1, o: number): Profile[] {
  const w = 0.21, d = 0.21, seat = 0.45, back = 0.84, s = 0.025, f = cz - dir * d, b = cz + dir * d;
  return [
    p([cx - w, 0, f], [cx - w, seat, f], s, o), p([cx + w, 0, f], [cx + w, seat, f], s, o),
    p([cx - w, 0, b], [cx - w, back, b], s, o), p([cx + w, 0, b], [cx + w, back, b], s, o),
    p([cx - w, seat, f], [cx + w, seat, f], s, o + 0.1), p([cx - w, seat, b], [cx + w, seat, b], s, o + 0.1),
    p([cx - w, seat, f], [cx - w, seat, b], s, o + 0.1), p([cx + w, seat, f], [cx + w, seat, b], s, o + 0.1),
    p([cx - w, back, b], [cx + w, back, b], s, o + 0.2), p([cx - w, 0.68, b], [cx + w, 0.68, b], s, o + 0.2),
    p([cx - w, 0.16, f], [cx - w, 0.16, b], s, o + 0.15), p([cx + w, 0.16, f], [cx + w, 0.16, b], s, o + 0.15),
    p([cx - w, 0.22, f], [cx + w, 0.22, f], s, o + 0.15), p([cx - w, 0.22, b], [cx + w, 0.22, b], s, o + 0.15),
  ];
}

/** Маса (12) + 2 стола по 14. Формата сменя само осемте профила на краката. */
export function table(shape: TableShape): Profile[] {
  const s = 0.06, h = 0.71, X = 0.66, d = 0.34;
  const legs = [-1, 1].flatMap((k) => {
    const x = k * X, o = k < 0 ? 0 : 0.12;
    const top = p([x, h, -d], [x, h, d], s, o + 0.1);
    if (shape === "x")
      return [p([x, 0.03, -d], [x, h, d], s, o), p([x, 0.03, d], [x, h, -d], s, o), top, p([x, 0.03, -d], [x, 0.03, d], s, o + 0.05)];
    if (shape === "u")
      return [p([x, 0, -d], [x, h, -d], s, o), p([x, 0, d], [x, h, d], s, o), top, p([x, 0.03, -d], [x, 0.03, d], s, o + 0.05)];
    if (shape === "trapec")
      return [p([x, 0, -d * 0.62], [x, h, -d], s, o), p([x, 0, d * 0.62], [x, h, d], s, o), top, p([x, 0.03, -d * 0.62], [x, 0.03, d * 0.62], s, o + 0.05)];
    return [
      p([k * 0.05, 0.36, -0.03], [x, h, -d], s, o), p([k * 0.05, 0.36, 0.03], [x, h, d], s, o),
      p([k * 0.05, 0.36, -0.03], [x, 0.02, -d], s, o + 0.1), p([k * 0.05, 0.36, 0.03], [x, 0.02, d], s, o + 0.1),
    ];
  });
  return [
    ...legs,
    p([-X, h, -d], [X, h, -d], 0.04, 0.3), p([-X, h, d], [X, h, d], 0.04, 0.32),
    p([-0.22, h, -d], [-0.22, h, d], 0.04, 0.36), p([0.22, h, -d], [0.22, h, d], 0.04, 0.38),
    /* столовете са зад масата, за да не закриват краката */
    ...chair(-0.36, -0.72, -1, 0.5), ...chair(0.38, -0.8, -1, 0.65),
  ];
}

/** Ограда: 4 колони, 6 хоризонтала, 30 вертикала. Светъл отвор между тях: ~11 см. Расте отдясно наляво, за да остане място за текста. */
export function fence(): Profile[] {
  const bay = 1.5, x0 = -2.25, at = (x: number) => ((x0 + 4.5 - x) / 4.5) * 0.92;
  return [
    ...range(4).map((i) => p([x0 + i * bay, 0, 0], [x0 + i * bay, 1.65, 0], 0.08, at(x0 + i * bay))),
    ...range(3).flatMap((i) => {
      const a = x0 + i * bay, b = a + bay;
      return [p([a, 0.2, 0], [b, 0.2, 0], 0.04, at(a) + 0.02), p([a, 1.42, 0], [b, 1.42, 0], 0.04, at(a) + 0.03)];
    }),
    ...range(30).map((i) => {
      const x = x0 + Math.floor(i / 10) * bay + ((i % 10) + 1) * (bay / 11);
      return p([x, 0.1, 0], [x, 1.56, 0], 0.025, at(x) + 0.05);
    }),
  ];
}

/** Конструкция и навес: 6 колони, 4 + 3 греди, 6 укосини, 21 ламела */
export function structure(): Profile[] {
  const X = 3, Z = 1.7, h = 2.7, cols = [-X, 0, X].flatMap((x) => [[x, -Z], [x, Z]] as const);
  return [
    ...cols.map(([x, z], i) => p([x, 0, z], [x, h, z], 0.1, i * 0.04)),
    ...[-Z, Z].flatMap((z, i) => [p([-X, h, z], [0, h, z], 0.1, 0.32 + i * 0.04), p([0, h, z], [X, h, z], 0.1, 0.36 + i * 0.04)]),
    ...[-X, 0, X].map((x, i) => p([x, h, -Z], [x, h, Z], 0.1, 0.46 + i * 0.03)),
    ...cols.map(([x, z], i) => { const k = x > 0 ? -1 : 1; return p([x, h - 0.5, z], [x + k * 0.5, h, z], 0.05, 0.54 + i * 0.01); }),
    ...range(21).map((i) => { const x = -X + 0.13 + (i * (2 * X - 0.26)) / 20; return p([x, h + 0.08, -Z - 0.15], [x, h + 0.08, Z + 0.15], 0.05, 0.6 + (i / 20) * 0.4); }),
  ];
}

export const STAIR = { steps: 12, rise: 0.18, run: 0.28, width: 1, x0: -1.7 };
/** Стълбище: 2 рамена, 12 носача на стъпала, 10 стойки, 2 ръкохватки, 10 пълнежа, 4 за площадката */
export function stairs(): Profile[] {
  const { steps, rise, run, width, x0 } = STAIR, z = width / 2, L = steps * run, H = steps * rise;
  const y = (x: number) => ((x - x0) / L) * H;
  const along = (off: number, zz: number, s: number, o: number) => p([x0, off, zz], [x0 + L, H + off, zz], s, o);
  return [
    along(-0.02, -z, 0.1, 0), along(-0.02, z, 0.1, 0.04),
    ...range(steps).map((i) => { const x = x0 + (i + 0.5) * run, yy = (i + 1) * rise - 0.05; return p([x, yy, -z], [x, yy, z], 0.05, 0.1 + (i / (steps - 1)) * 0.5); }),
    ...[-z, z].flatMap((zz, k) => range(5).map((i) => { const x = x0 + (i * L) / 4; return p([x, y(x), zz], [x, y(x) + 1, zz], 0.04, 0.55 + i * 0.05 + k * 0.02); })),
    along(1, -z, 0.045, 0.82), along(1, z, 0.045, 0.84),
    ...[-z, z].flatMap((zz) => range(5).map((i) => along(0.2 + i * 0.145, zz, 0.018, 0.86 + i * 0.03))),
    p([x0 + L, H, -z], [x0 + L + 0.9, H, -z], 0.08, 0.6), p([x0 + L, H, z], [x0 + L + 0.9, H, z], 0.08, 0.62),
    p([x0 + L + 0.9, 0, -z], [x0 + L + 0.9, H, -z], 0.08, 0.05), p([x0 + L + 0.9, 0, z], [x0 + L + 0.9, H, z], 0.08, 0.07),
  ];
}

/** Финал: FRAMA от 20 дебели профила, държани отзад от още 20 тънки, като истинска стоманена табела */
export function sign(): Profile[] {
  const s = 0.125, y0 = 0.42, out: Profile[] = []; let x = -1.44;
  const bar = (a: [number, number], b: [number, number], o: number) => out.push(p([x + a[0], y0 + a[1], 0], [x + b[0], y0 + b[1], 0], s, o));
  const l = 0.0625, top = 1 - l;
  /* F */ bar([l, l], [l, top], 0); bar([l + 0.06, top], [0.35, top], 0.05); bar([l + 0.06, 0.53], [0.31, 0.53], 0.08); x += 0.5;
  /* R */ bar([l, l], [l, top], 0.12); bar([l + 0.06, top], [0.4, top], 0.16); bar([0.4, top - 0.06], [0.4, 0.56], 0.2); bar([l + 0.06, 0.5], [0.4, 0.5], 0.23); bar([0.24, 0.44], [0.4, l], 0.26); x += 0.575;
  /* A */ bar([l, l], [0.19, top], 0.3); bar([0.43, l], [0.302, top], 0.34); bar([0.2, top], [0.29, top], 0.38); bar([0.13, 0.31], [0.36, 0.31], 0.4); x += 0.6;
  /* M */ bar([l, l], [l, top], 0.44); bar([0.505, l], [0.505, top], 0.48); bar([l + 0.035, top - 0.055], [0.284, 0.34], 0.52); bar([0.47, top - 0.055], [0.284, 0.34], 0.55); x += 0.675;
  /* A */ bar([l, l], [0.19, top], 0.58); bar([0.43, l], [0.302, top], 0.62); bar([0.2, top], [0.29, top], 0.66); bar([0.13, 0.31], [0.36, 0.31], 0.68);
  const z = -0.2, X = 1.5, t2 = 0.035;
  for (const y of [y0 + 0.2, y0 + 0.8]) for (const k of [-1, 1]) out.push(p([k * X, y, z], [0, y, z], t2, 0.72 + y * 0.05));
  for (const k of [-1.44, -0.48, 0.48, 1.44]) { out.push(p([k, 0, z], [k, y0 + 0.92, z], t2, 0.78)); out.push(p([k, y0 + 0.72, z], [k, 0, z - 0.62], t2, 0.86)); }
  for (const k of [-0.96, 0.96]) { out.push(p([k - 0.48, y0 + 0.2, z], [k + 0.48, y0 + 0.8, z], t2 * 0.8, 0.9)); out.push(p([k + 0.48, y0 + 0.2, z], [k - 0.48, y0 + 0.8, z], t2 * 0.8, 0.92)); }
  for (const k of [-1.2, -0.62, 0, 0.66]) out.push(p([k, y0 + 0.8, z], [k, y0 + 0.8, -0.05], t2, 0.95));
  return out;
}

/** Изходно състояние: профилите излитат от светлината на дъгата */
export function burst(): Profile[] {
  const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  return range(COUNT).map((i) => {
    const t = rnd(i) * Math.PI * 2, r = 0.5 + rnd(i + 50) * 2.4, len = 0.5 + rnd(i + 99) * 0.9;
    const c: V3 = [Math.cos(t) * r, 0.9 + Math.sin(t) * r * 0.6, -1.5 + rnd(i + 150) * 3.4];
    const d = [rnd(i + 200) - 0.5, rnd(i + 250) - 0.5, rnd(i + 300) - 0.5], n = Math.hypot(...d) || 1;
    const q = d.map((k) => (k / n) * (len / 2));
    return p([c[0] - q[0], c[1] - q[1], c[2] - q[2]], [c[0] + q[0], c[1] + q[1], c[2] + q[2]], 0.05, rnd(i + 400));
  });
}

export const DEFAULT_BED: BedParams = { width: 1.6, length: 2, height: 0.3, headboard: 0.95 };
