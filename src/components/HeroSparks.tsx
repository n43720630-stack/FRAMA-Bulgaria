"use client";
import { useEffect, useRef } from "react";
import { isFullMotion, isPortrait, scroll, smooth } from "@/lib/scroll";

type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; w: number };

/** Живият първи екран: дъгата трепти и пръска искри, докато посетителят още не е превъртял. */
export function HeroSparks() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!, full = isFullMotion();
    let W = 0, H = 0, raf = 0, last = 0, due = 0, burst = 0, sparks: Spark[] = [], seen = true;
    const size = () => { const k = Math.min(window.devicePixelRatio || 1, 1.5); W = c.clientWidth; H = c.clientHeight; c.width = W * k; c.height = H * k; g.setTransform(k, 0, 0, k, 0, 0); };
    /** къде е дъгата от видеото върху екрана: кадърът е изрязан като background-size: cover */
    const arc = () => {
      const tall = isPortrait(), [ax, ay] = tall ? [0.573, 0.341] : [0.659, 0.225], iw = tall ? 720 : 1600, ih = tall ? 1280 : 900, s = Math.max(W / iw, H / ih), t = full ? smooth(0, 1, scroll.hero / 0.96) : 0;
      return { x: (W - iw * s) / 2 + (ax + (0.5 - ax) * t) * iw * s, y: (H - ih * s) / 2 + (ay + (0.42 - ay) * t) * ih * s };
    };
    /* заглавието взима светлината си от същото място */
    const title = document.querySelector<HTMLElement>(".hero h1");
    const lit = () => { if (!title) return; const r = title.getBoundingClientRect(), o = c.getBoundingClientRect(), p = arc(); title.style.setProperty("--ax", `${(p.x + o.left - r.left).toFixed(0)}px`); title.style.setProperty("--ay", `${(p.y + o.top - r.top).toFixed(0)}px`); };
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
      const h = full ? scroll.hero : 0, live = 1 - smooth(0.5, 0.66, h);
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      const p = arc();
      if (live > 0) {
        burst = Math.max(0, burst - dt * 2.2); if (Math.random() < dt * 1.1) burst = 1;
        due += dt * (16 + burst * 150); const n = Math.floor(due); due -= n; spray(p.x, p.y, n, Math.min(W, 1400) * 0.42);
        glow(p.x, p.y, Math.min(W, H) * (0.3 + 0.08 * Math.random()), (0.1 + 0.16 * Math.random() * (0.4 + burst)) * live);
      }
      g.lineCap = "round";
      sparks = sparks.filter((q) => (q.age += dt) < q.life && q.y < H + 20);
      for (const q of sparks) {
        q.vy += 950 * dt; q.x += q.vx * dt; q.y += q.vy * dt;
        const k = 1 - q.age / q.life;
        g.strokeStyle = `rgba(255,${Math.round(150 + 100 * k)},${Math.round(60 + 170 * k * k)},${Math.min(1, k * 1.6) * live})`; g.lineWidth = q.w * (0.5 + k * 0.6);
        g.beginPath(); g.moveTo(q.x, q.y); g.lineTo(q.x - q.vx * 0.026, q.y - q.vy * 0.026); g.stroke();
      }
      g.globalCompositeOperation = "source-over";
      raf = seen && h < 0.68 ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const back = () => { if (!full || scroll.hero < 0.6) wake(); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) back(); });
    const fit = () => { size(); if (!full || scroll.hero < 0.02) lit(); };
    fit(); wake(); io.observe(c);
    window.addEventListener("resize", fit); window.addEventListener("scroll", back, { passive: true });
    return () => { cancelAnimationFrame(raf); io.disconnect(); window.removeEventListener("resize", fit); window.removeEventListener("scroll", back); };
  }, []);

  return <canvas ref={ref} className="hero-sparks" aria-hidden="true" />;
}
