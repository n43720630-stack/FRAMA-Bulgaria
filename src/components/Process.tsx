"use client";
import { useEffect, useRef } from "react";
import { onScroll } from "@/lib/scroll";
import { Tape } from "./Tape";

const STEPS = [
  { title: "Размери и идея", text: "Обаждате се и ни казвате размерите и идеята си. Каквото липсва, го уточняваме заедно." },
  { title: "Оферта", text: "Даваме Ви цена за Вашето изделие." },
  { title: "Изработка", text: "Режем, заваряваме и шлифоваме по уговорените размери." },
  { title: "Монтаж", text: "Уговаряме ден и поставяме готовото изделие на мястото му." },
];

/** Ролетката се изтегля със скрола и отмерва четирите стъпки: на компютър настрани, на телефон надолу. */
export function Process() {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = root.current!, pin = el.querySelector<HTMLElement>(".process-pin")!, tape = el.querySelector<HTMLElement>(".tape")!, items = [...el.querySelectorAll<HTMLElement>("li")];
    let was = -1;
    const render = () => {
      const r = el.getBoundingClientRect(), H = window.innerHeight;
      if (r.top > H || r.bottom < 0) return;
      const t = tape.getBoundingClientRect(), down = t.height > t.width;
      const p = down ? Math.min(Math.max((H * 0.62 - t.top) / t.height, 0), 1) : Math.min(Math.max((H * 0.35 - r.top) / Math.max(1, r.height - pin.offsetHeight + H * 0.1), 0), 1);
      if (Math.abs(p - was) < 0.0004) return;
      was = p; const L = down ? t.height : t.width, x = Math.max(0, p * (L - 40)); el.style.setProperty("--x", `${x.toFixed(1)}px`); el.style.setProperty("--roll", `${(-x * 0.9).toFixed(1)}deg`);
      items.forEach((li) => { const q = li.getBoundingClientRect(), at = down ? q.top - t.top + 24 : q.left - t.left + 40; li.toggleAttribute("data-on", x > at); });
    };
    render();
    window.addEventListener("scroll", render, { passive: true }); window.addEventListener("resize", render);
    const off = onScroll(render);
    return () => { off(); window.removeEventListener("scroll", render); window.removeEventListener("resize", render); };
  }, []);
  return (
    <section ref={root} className="process" aria-labelledby="proces-h">
      <span id="proces" className="anchor" />
      <div className="process-pin">
        <h2 id="proces-h">От идея до монтаж</h2>
        <div className="process-line"><Tape /><ol>{STEPS.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}</ol></div>
      </div>
    </section>
  );
}
