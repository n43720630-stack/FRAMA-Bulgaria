"use client";
import { useEffect, useState } from "react";
import { isFullMotion, onScroll, scroll } from "@/lib/scroll";
import { START } from "@/scene/timing";

/** Подсказва, че моделът се върти. Изчезва завинаги, щом посетителят го завърти. */
export function SpinHint() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!isFullMotion()) return;
    let done = false;
    const near = (a: number, b: number) => scroll.u > a && scroll.u < b;
    const off = onScroll(() => setOn(!done && scroll.stage && (near(1.45, 2.05) || near(START.config + 0.3, START.config + 0.95) || near(START.table + 1.2, START.table + 2.6) || near(START.structure + 1.9, START.structure + 2.4))));
    const spun = () => { done = true; setOn(false); };
    window.addEventListener("frama:spun", spun);
    return () => { off(); window.removeEventListener("frama:spun", spun); };
  }, []);
  return (
    <div className="spin-hint" data-on={on || undefined} aria-hidden="true">
      <svg viewBox="0 0 34 18" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M9 3 3 9l6 6M25 3l6 6-6 6M4 9h26" /></svg>Завъртете модела
    </div>
  );
}
