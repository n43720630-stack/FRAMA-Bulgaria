"use client";
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { SCENES } from "@/data/scenes";
import { onStaticFallback, scroll } from "@/lib/scroll";
import { START } from "@/scene/timing";

/** При срив на 3D частта сглобява страницата наново в статичен режим и оставя посетителя на същата секция. */
export function MotionRoot({ children }: { children: ReactNode }) {
  const [run, setRun] = useState(0), place = useRef("");
  useEffect(() => onStaticFallback(() => {
    const flow = document.querySelector(".flow")?.getBoundingClientRect(), mid = window.innerHeight / 2;
    const here = SCENES.filter((s) => scroll.u > START[s.key]).pop();
    place.current = flow && flow.top < mid && flow.bottom > mid ? "#proekti" : scroll.u > START.config && scroll.u < START.table ? "#konfigurator" : scroll.u >= START.portal ? "#zapitvane" : here ? `#${here.id}` : "";
    scroll.stage = true; scroll.hero = scroll.u = 0;
    setRun((r) => r + 1);
  }), []);
  useLayoutEffect(() => {
    if (run && place.current) document.querySelector(place.current)?.scrollIntoView({ behavior: "instant" });
  }, [run]);
  return <Fragment key={run}>{children}</Fragment>;
}
