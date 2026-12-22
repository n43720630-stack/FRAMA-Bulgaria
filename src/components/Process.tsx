"use client";
import { useEffect, useRef } from "react";
import { onScroll } from "@/lib/scroll";

const STEPS = [
  { title: "Размери и идея", text: "Изпращате размери, снимка или скица. Каквото липсва, го уточняваме по телефона." },
  { title: "Оферта", text: "Обаждаме се с въпросите си и Ви даваме цена за Вашето изделие." },
  { title: "Изработка", text: "Режем, заваряваме и шлифоваме по уговорените размери." },
  { title: "Монтаж", text: "Уговаряме ден и поставяме готовото изделие на мястото му." },
];

/** Четирите стъпки са върху един шев. Той се заварява със скрола и всяка стъпка светва, когато стигне до нея. */
export function Process() {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { el.style.setProperty("--p", "1"); el.dataset.done = "4"; return; }
    let was = -1;
    const render = () => {
      const r = el.getBoundingClientRect(), H = window.innerHeight;
      if (r.top > H || r.bottom < 0) return;
      const tall = r.height > r.width * 0.9, p = Math.min(Math.max(tall ? (H * 0.68 - r.top) / r.height : (H * 0.86 - r.top) / (H * 0.5), 0), 1);
      if (Math.abs(p - was) < 0.001) return;
      was = p; el.style.setProperty("--p", p.toFixed(4)); el.dataset.done = String(STEPS.filter((_, i) => p > i / STEPS.length + 0.02).length);
    };
    render();
    window.addEventListener("scroll", render, { passive: true });
    const off = onScroll(render);
    return () => { off(); window.removeEventListener("scroll", render); };
  }, []);
  return (
    <section className="process" aria-labelledby="proces-h">
      <span id="proces" className="anchor" />
      <h2 id="proces-h">От идея до монтаж</h2>
      <div ref={root} className="process-line">
        <i className="process-seam" aria-hidden="true" /><i className="process-tip" aria-hidden="true" />
        <ol>{STEPS.map((s, i) => <li key={s.title} data-i={i}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol>
      </div>
    </section>
  );
}
