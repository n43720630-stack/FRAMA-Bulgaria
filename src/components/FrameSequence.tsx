"use client";
import { useEffect, useRef } from "react";
import { asset } from "@/lib/site";
import { isFullMotion, isPortrait, onScroll, scroll } from "@/lib/scroll";

/**
 * H1 като поредица от кадри. Файловете се теглят на все по-ситна стъпка (8, 4, 2, 1),
 * затова превъртането работи още с първите. В паметта стоят декодирани само
 * кадрите около текущия.
 */
const SETS = { desktop: { count: 120, keep: 22 }, phone: { count: 60, keep: 14 } } as const;

export function FrameSequence() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext("2d", { alpha: true });
    if (!canvas || !ctx || !isFullMotion()) return;
    const kind = isPortrait() ? "phone" : "desktop", { count, keep } = SETS[kind];
    const blobs: (Blob | undefined)[] = Array(count), live = new Map<number, ImageBitmap>(), busy = new Set<number>(), stop = new AbortController();
    let drawn = -1;

    const size = () => {
      const k = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * k);
      canvas.height = Math.round(canvas.clientHeight * k);
      drawn = -1; draw();
    };
    const target = () => Math.round(Math.min(scroll.hero / 0.96, 1) * (count - 1));
    const draw = () => {
      let best = -1;
      const t = target();
      for (const i of live.keys()) if (best < 0 || Math.abs(i - t) < Math.abs(best - t)) best = i;
      if (best < 0 || best === drawn) return;
      const img = live.get(best)!, s = Math.max(canvas.width / img.width, canvas.height / img.height), w = img.width * s, h = img.height * s;
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
      drawn = best;
    };
    const decode = () => {
      if (scroll.hero >= 1 && scroll.u > 0.6) return;
      const t = target(), want: number[] = [];
      for (let d = 0; d < count && want.length < keep; d++) for (const i of d ? [t + d, t - d] : [t]) if (blobs[i]) want.push(i);
      for (const [i, b] of live) if (!want.includes(i) && live.size > keep && i !== drawn) { b.close(); live.delete(i); }
      for (const i of want) {
        if (live.has(i) || busy.has(i) || busy.size > 5) continue;
        busy.add(i);
        createImageBitmap(blobs[i]!).then((b) => { if (stop.signal.aborted) b.close(); else live.set(i, b); }).catch(() => {}).finally(() => { busy.delete(i); if (!stop.signal.aborted) { draw(); decode(); } });
      }
    };
    const load = async () => {
      const order: number[] = [];
      /* бавна мрежа или „пестене на данни“: стигат по-малко кадри */
      const net = (navigator as { connection?: { saveData?: boolean; effectiveType?: string } }).connection, lean = net?.saveData || /2g|3g/.test(net?.effectiveType ?? "");
      for (const step of lean ? [8, 4] : [8, 4, 2, 1]) for (let i = 0; i < count; i += step) if (!order.includes(i)) order.push(i);
      order.unshift(count - 1);
      let next = 0;
      const worker = async () => {
        while (next < order.length && !stop.signal.aborted) {
          const i = order[next++];
          if (blobs[i]) continue;
          try {
            const r = await fetch(asset(`/media/h1/${kind}/${String(i + 1).padStart(3, "0")}.webp`), { signal: stop.signal, priority: "low" });
            if (r.ok) { blobs[i] = await r.blob(); decode(); }
          } catch { /* липсващ кадър: рисува се най-близкият */ }
        }
      };
      await Promise.all(Array.from({ length: 6 }, worker));
    };

    size();
    const off = onScroll(() => { draw(); decode(); });
    window.addEventListener("resize", size);
    if (document.readyState === "complete") load(); else window.addEventListener("load", load, { once: true });
    return () => { stop.abort(); off(); window.removeEventListener("resize", size); window.removeEventListener("load", load); live.forEach((b) => b.close()); };
  }, []);

  return <canvas ref={ref} aria-hidden="true" />;
}
