/**
 * Общо състояние на скрола. Не е React state: 3D сцената, кадрите и шевът
 * го четат директно, за да няма рендериране на компоненти при скрол.
 */
export const scroll = {
  /** 0..1 през видеото със заваряването */
  hero: 0,
  /** позиция в 3D сценария, в екрани (виж scene/timeline.ts) */
  u: 0,
  /** 0..1 през цялата страница */
  page: 0,
  /** колко пиксела е една единица u */
  unit: 1,
  /** къде на страницата започва всяка 3D сцена; между тях има обикновени секции и u стои */
  track: [] as { top: number; px: number; from: number; len: number }[],
  /** вижда ли се 3D сцената изобщо */
  stage: true,
  /** скорост на скрола в пиксели за кадър */
  v: 0,
  /** само за scripts/stills.cjs: камера от друг момент */
  cam: null as number | null,
  /** минали ли сме обикновените секции след стълбището: тогава следва финалът */
  late: false,
};

/** Скрол в пиксели → u */
export const uAt = (y: number) => {
  let u = 0;
  for (const k of scroll.track) { if (y < k.top) break; u = k.from + Math.min((y - k.top) / k.px, 1) * k.len; }
  return u;
};
/** u → скрол в пиксели */
export const yOf = (u: number) => {
  const k = [...scroll.track].reverse().find((t) => u >= t.from) ?? scroll.track[0];
  return k ? k.top + ((u - k.from) / k.len) * k.px : 0;
};

const listeners = new Set<() => void>();
export const onScroll = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const emitScroll = () => listeners.forEach((fn) => fn());

export const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Появява се между a и b, изчезва между c и d */
export const windowed = (x: number, a: number, b: number, c: number, d: number) => smooth(a, b, x) * (1 - smooth(c, d, x));

/** Пълен режим = има WebGL. Задава се в <head>. */
export const isFullMotion = () => typeof document !== "undefined" && document.documentElement.dataset.motion === "full";
export const isPortrait = () => window.innerWidth / window.innerHeight < 0.85;

/**
 * Предпазител: ако 3D частта се срине (няма памет, драйверът отказва), страницата минава
 * на статичната версия, вместо да изчезне. Слуша го components/MotionRoot.tsx.
 */
let toStatic: (() => void) | undefined;
export const onStaticFallback = (fn: () => void) => { toStatic = fn; return () => { if (toStatic === fn) toStatic = undefined; }; };
export const fallBackToStatic = () => {
  if (!isFullMotion()) return;
  document.documentElement.dataset.motion = "static";
  toStatic?.();
};
