"use client";
import gsap from "gsap";
import { useEffect, useState } from "react";
import type { TableShape } from "@/scene/layouts";
import { emitScroll, onScroll, scroll } from "@/lib/scroll";
import { SHAPES, choose, pick, scrollShape } from "@/scene/shape";

export const SHAPE_NAME: Record<TableShape, string> = { x: "X", u: "U", trapec: "Трапец", payak: "Паяк" };

/** При скрол формата се сменя сама. Щом посетителят избере, изборът му остава. */
export function ShapePicker() {
  const [now, setNow] = useState<TableShape>("x");
  useEffect(() => onScroll(() => setNow(pick.shape ?? scrollShape(scroll.u))), []);
  const set = (s: TableShape) => {
    choose(s);
    setNow(s);
    gsap.killTweensOf(pick);
    gsap.to(pick, { t: 1, duration: 0.8, ease: "none", onUpdate: emitScroll });
  };
  return (
    <div className="shapes" role="group" aria-label="Форма на краката">
      {SHAPES.map((s) => (
        <button key={s} type="button" aria-pressed={now === s} onClick={() => set(s)}>{SHAPE_NAME[s]}</button>
      ))}
    </div>
  );
}
