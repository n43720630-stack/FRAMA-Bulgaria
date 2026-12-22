"use client";
import { useEffect, useRef, useState } from "react";
import { PROJECTS } from "@/data/projects";
import { SCENES } from "@/data/scenes";
import { heatRgb } from "@/lib/heat";
import { isCalm, onScroll, scroll } from "@/lib/scroll";

const CHAPTERS = [
  { id: "nachalo", label: "Начало" },
  ...SCENES.flatMap(({ id, label }) => (id === "legla" ? [{ id, label }, { id: "konfigurator", label: "Конфигуратор" }] : [{ id, label }])),
  { id: "chertezh", label: "От чертеж до изделие" },
  ...(PROJECTS.length ? [{ id: "proekti", label: "Проекти" }] : []),
  { id: "proces", label: "Как работим" },
  { id: "zapitvane", label: "Запитване" },
];
const STEP = 4.6;

/** Заваръчен шев = напредък на страницата. Върхът свети, а щом скролът спре, металът изстива. */
export function Seam() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [marks, setMarks] = useState<number[]>([]);

  useEffect(() => {
    const c = canvas.current, g = c?.getContext("2d");
    if (!c || !g) return;
    const still = isCalm();
    let W = 0, H = 0, k = 1, energy = 0.3, last = 0, raf = 0, prev = -1, points: number[] = [];

    const measure = () => {
      k = Math.min(window.devicePixelRatio || 1, 2);
      W = c.clientWidth; H = c.clientHeight;
      c.width = W * k; c.height = H * k;
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      points = CHAPTERS.map(({ id }) => Math.min(1, ((document.getElementById(id)?.getBoundingClientRect().top ?? 0) + window.scrollY) / max));
      setMarks(points);
      draw();
    };
    const draw = () => {
      const vertical = H > W, L = vertical ? H : W, x0 = vertical ? 22 : 0, r = vertical ? 5 : 3.4, mid = vertical ? x0 : 5;
      const tip = Math.max(scroll.page * L, 1), dark = document.documentElement.dataset.tone === "dark";
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, W, H);
      if (vertical) g.translate(mid, 0); else { g.translate(0, mid); g.transform(0, 1, 1, 0, 0, 0); }
      /* незаварената фуга */
      g.fillStyle = dark ? "rgba(255,255,255,.26)" : "rgba(17,19,22,.24)";
      g.fillRect(-0.5, tip, 1, L - tip);
      points.forEach((p) => { if (p * L > tip + 8) g.fillRect(-5, Math.min(p * L, L - 1), 10, 1); });
      /* капките на шева */
      const reach = 40 + energy * 300;
      for (let y = STEP / 2; y < tip; y += STEP) {
        const t = Math.max(0, 1 - (tip - y) / reach) * energy, wob = Math.sin(y * 1.7) * 0.35;
        const base = [132, 140, 147], hot = heatRgb(Math.min(1, t * 1.05)), m = Math.min(1, t * 7);
        const col = base.map((b, i) => Math.round(b + (hot[i] - b) * m));
        g.fillStyle = `rgb(${col.map((v) => Math.round(v * (t > 0.6 ? 0.92 : 0.62))).join()})`;
        g.beginPath(); g.ellipse(wob, y, r, STEP * 0.95, 0, 0, 7); g.fill();
        g.fillStyle = `rgb(${col.join()})`;
        g.beginPath(); g.ellipse(wob, y - 0.9, r * 0.86, STEP * 0.62, 0, 0, 7); g.fill();
      }
      /* светещ връх */
      const R = 10 + energy * 22, halo = g.createRadialGradient(0, tip, 0, 0, tip, R);
      halo.addColorStop(0, `rgba(255,250,235,${0.75 + energy * 0.25})`);
      halo.addColorStop(0.22, `rgba(255,214,140,${0.35 + energy * 0.5})`);
      halo.addColorStop(1, "rgba(255,180,90,0)");
      g.fillStyle = halo; g.fillRect(-R, tip - R, R * 2, R * 2);
      g.fillStyle = "#fffdf6"; g.beginPath(); g.arc(0, tip, r * 0.62, 0, 7); g.fill();
    };
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1); last = now;
      energy = Math.max(0.3, energy * Math.exp(-dt / 0.9));
      draw();
      raf = energy > 0.302 ? requestAnimationFrame(loop) : 0;
    };
    const off = onScroll(() => {
      const d = Math.abs(scroll.page - prev); prev = scroll.page;
      if (still) return draw();
      energy = Math.min(1, energy + d * 60);
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body); ro.observe(c);
    return () => { off(); ro.disconnect(); cancelAnimationFrame(raf); };
  }, []);

  return (
    <nav className="seam" aria-label="Раздели на страницата">
      <canvas ref={canvas} aria-hidden="true" />
      {CHAPTERS.map((c, i) => (
        <a key={c.id} href={`#${c.id}`} style={{ top: `clamp(104px, ${((marks[i] ?? 0) * 100).toFixed(2)}%, calc(100% - 22px))` }}><span>{c.label}</span></a>
      ))}
    </nav>
  );
}
