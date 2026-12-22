"use client";
import { useEffect, useRef, useState } from "react";
import { heatRgb } from "@/lib/heat";
import { isCalm, isFullMotion, isPortrait, scroll, smooth } from "@/lib/scroll";

type Bead = { x: number; y: number; a: number; born: number };
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; w: number };
const STEP = 6.5, KEEP = 11;

/**
 * Живият първи екран: дъгата пръска искри, а посетителят може сам да заварява.
 * Натиска и плъзга по метала; остава шев, който свети и изстива през цветовете на стоманата.
 */
export function HeroWeld() {
  const ref = useRef<HTMLCanvasElement>(null), [used, setUsed] = useState(false);

  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!, area = c.closest("section")!, calm = isCalm(), full = isFullMotion();
    let W = 0, H = 0, raf = 0, last = 0, due = 0, burst = 0, tip: { x: number; y: number; id: number } | null = null, beads: Bead[] = [], sparks: Spark[] = [], seen = true;
    const size = () => { const k = Math.min(window.devicePixelRatio || 1, 1.5); W = c.clientWidth; H = c.clientHeight; c.width = W * k; c.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); };
    /** къде е дъгата от видеото върху екрана: кадърът е изрязан като background-size: cover */
    const arc = () => {
      const tall = isPortrait(), [ax, ay] = tall ? [0.573, 0.341] : [0.659, 0.225], iw = tall ? 720 : 1600, ih = tall ? 1280 : 900, s = Math.max(W / iw, H / ih), t = full ? smooth(0, 1, scroll.hero / 0.96) : 0;
      return { x: (W - iw * s) / 2 + (ax + (0.5 - ax) * t) * iw * s, y: (H - ih * s) / 2 + (ay + (0.42 - ay) * t) * ih * s };
    };
    const spray = (x: number, y: number, n: number, power: number) => {
      for (let i = 0; i < n && sparks.length < 420; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.7, v = power * (0.35 + Math.random() ** 2 * 1.3);
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.3 + Math.random() * 0.75, w: 0.8 + Math.random() * 1.5 });
      }
    };
    const glow = (x: number, y: number, R: number, a: number) => {
      const r = g.createRadialGradient(x, y, 0, x, y, R);
      r.addColorStop(0, `rgba(255,255,255,${a})`); r.addColorStop(0.12, `rgba(225,238,255,${a * 0.75})`); r.addColorStop(0.4, `rgba(140,180,255,${a * 0.2})`); r.addColorStop(1, "rgba(90,130,255,0)");
      g.fillStyle = r; g.fillRect(x - R, y - R, R * 2, R * 2);
    };
    const frame = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05); last = now;
      const h = full ? scroll.hero : 0, live = 1 - smooth(0.5, 0.66, h), R = W < 700 ? 9 : 11.5;
      g.clearRect(0, 0, W, H);
      /* шевът на посетителя */
      const s = now / 1000, show = 1 - smooth(0.05, 0.2, h);
      beads = beads.filter((b) => s - b.born < KEEP);
      if (show > 0) for (const b of beads) {
        const age = s - b.born, t = Math.exp(-age / 1.7), hot = heatRgb(t), m = Math.min(1, t * 6), col = [146, 153, 160].map((v, i) => Math.round(v + (hot[i] - v) * m)), out = show * Math.min(1, (KEEP - age) / 2);
        g.save(); g.translate(b.x, b.y); g.rotate(b.a); g.globalAlpha = out;
        g.fillStyle = "rgba(4,5,7,.5)"; g.beginPath(); g.ellipse(0, 1, STEP * 1.1, R * 1.28, 0, 0, 7); g.fill();
        g.fillStyle = `rgb(${col.map((v) => Math.round(v * (t > 0.5 ? 0.95 : 0.55))).join()})`; g.beginPath(); g.ellipse(0, 0, STEP * 0.95, R, 0, 0, 7); g.fill();
        g.fillStyle = `rgb(${col.join()})`; g.beginPath(); g.ellipse(-1.6, 0, STEP * 0.6, R * 0.84, 0, 0, 7); g.fill();
        g.restore();
      }
      g.globalCompositeOperation = "lighter";
      const p = arc();
      if (!calm && live > 0) {
        burst = Math.max(0, burst - dt * 2.2); if (Math.random() < dt * 1.1) burst = 1;
        due += dt * (16 + burst * 150); const n = Math.floor(due); due -= n; spray(p.x, p.y, n, Math.min(W, 1400) * 0.42);
        glow(p.x, p.y, Math.min(W, H) * (0.3 + 0.08 * Math.random()), (0.1 + 0.16 * Math.random() * (0.4 + burst)) * live);
      }
      if (tip) { glow(tip.x, tip.y, 150 + Math.random() * 40, 0.85 + Math.random() * 0.15); spray(tip.x, tip.y, calm ? 1 : 1 + Math.floor(Math.random() * 4), 460); }
      g.lineCap = "round";
      sparks = sparks.filter((q) => (q.age += dt) < q.life && q.y < H + 20);
      for (const q of sparks) {
        q.vy += 950 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        const k = 1 - q.age / q.life;
        g.strokeStyle = `rgba(255,${Math.round(150 + 100 * k)},${Math.round(60 + 170 * k * k)},${Math.min(1, k * 1.6) * (tip ? 1 : live)})`; g.lineWidth = q.w * (0.5 + k * 0.6);
        g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 0.026, q.y - q.vy * 0.026); g.stroke();
      }
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      raf = seen && h < 0.68 && (!calm || tip || beads.length || sparks.length) ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };

    const at = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const lay = (x: number, y: number, a: number) => { beads.push({ x, y, a, born: performance.now() / 1000 }); if (beads.length > 460) beads.shift(); };
    const down = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest("a,button") || (full && scroll.hero > 0.3)) return;
      const q = at(e); tip = { ...q, id: e.pointerId }; lay(q.x, q.y, 0); spray(q.x, q.y, 16, 520); area.classList.add("welding"); setUsed(true); wake();
    };
    const move = (e: PointerEvent) => {
      if (!tip || e.pointerId !== tip.id) return;
      const q = at(e), dx = q.x - tip.x, dy = q.y - tip.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (d < STEP) return;
      const n = Math.floor(d / STEP); for (let i = 1; i <= n; i++) lay(tip.x + (dx / d) * STEP * i, tip.y + (dy / d) * STEP * i, a);
      tip.x += (dx / d) * STEP * n; tip.y += (dy / d) * STEP * n;
    };
    const up = () => { tip = null; area.classList.remove("welding"); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); });
    const back = () => { if ((!full || scroll.hero < 0.6) && !calm) wake(); };
    size(); wake(); io.observe(c);
    window.addEventListener("resize", size); window.addEventListener("scroll", back, { passive: true });
    area.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", size); window.removeEventListener("scroll", back); area.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
  }, []);

  return (
    <>
      <canvas ref={ref} className="hero-weld" aria-hidden="true" />
      <p className="weld-hint" data-used={used || undefined} aria-hidden="true">Натиснете и плъзнете по метала. Заварете сами.</p>
    </>
  );
}
