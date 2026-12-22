"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { darkAt, END, LEN, START } from "@/scene/timing";
import { clamp01, emitScroll, isFullMotion, isPortrait, scroll, smooth, uAt } from "@/lib/scroll";

/** Единственото място, което слуша скрола. Нищо не се „залепва“ със скрипт: секциите стоят с position: sticky. */
export function ScrollDriver() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    const root = document.documentElement, full = isFullMotion(), $ = (s: string) => document.querySelector<HTMLElement>(s);
    const media = $("[data-hero-media]"), scrim = $("[data-hero-scrim]"), copy = $(".hero-copy");
    let tone = "", atEnd = false, lastY = 0, floor = "";

    /* границите се мерят само при промяна на размера, а прогресът се смята наведнъж, за да не се разминават текст и 3D */
    const hero = $("#nachalo"), first = $(".scene"), pause = $("[data-pause]"), all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
    const box = { heroH: 1, vh: 1, contactY: 1e9, late: 1e9, w: 1, tall: false };
    /** cover = непрозрачни секции върху 3D сцената; tone = кое е тъмно, когато няма 3D */
    let cover: { a: number; b: number; dark: boolean; open: boolean }[] = [], tones: { a: number; b: number; dark: boolean }[] = [];
    /** слети съседни непрозрачни секции */
    let solid: [number, number][] = [];
    const measure = () => {
      const y = window.scrollY, rect = (e: HTMLElement | null) => e?.getBoundingClientRect(), top = (e: HTMLElement | null) => (rect(e)?.top ?? 0) + y;
      box.vh = rect(hero?.querySelector<HTMLElement>(".hero-copy") ?? null)?.height || window.innerHeight;
      box.w = window.innerWidth;
      box.heroH = rect(hero)?.height || 1;
      box.tall = isPortrait();
      scroll.unit = Math.max(1, ((rect(first)?.height ?? 0) - box.vh) / LEN.bed);
      scroll.track = all("[data-key]").map((e) => {
        const key = e.dataset.key as keyof typeof LEN;
        const len = key === "sign" ? END - START.sign : LEN[key];
        return { top: top(e), px: len * scroll.unit, from: START[key], len };
      });
      const range = (e: HTMLElement, pad = 0) => ({ a: top(e) + pad, b: top(e) + e.offsetHeight, dark: e.matches("[data-dark], [data-pause], #nachalo, #kontakt"), open: e.matches("[data-pause]") });
      cover = [...(pause && !full ? [range(pause)] : []), ...all(".flow > *").map((e) => range(e))];
      solid = cover.reduce<[number, number][]>((m, c) => { const l = m[m.length - 1]; if (l && c.a - l[1] < 2) l[1] = c.b; else m.push([c.a, c.b]); return m; }, []);
      tones = full ? [] : all("#nachalo, .scene, #kontakt").map((e) => range(e));
      box.contactY = top($("#kontakt"));
      box.late = top($(".flow")) + 1;
    };
    const apply = (s: ScrollTrigger) => {
      const y = s.scroll();
      scroll.page = s.progress;
      if (full) {
        scroll.hero = clamp01(y / box.heroH);
        scroll.u = uAt(y); scroll.late = y > box.late; scroll.v = y - lastY; lastY = y;
        /* докато непрозрачна секция е на целия екран, 3D сцената не се рисува */
        const ground = scroll.u < 0.9 ? "#fffaf0" : darkAt(scroll.u, 0.5, 0.7) > 0.5 ? "#0b0d0f" : "#e8ecef";
        /* цветът под картината: докато 3D частта се зарежда, текстът пак се чете */
        if (ground !== floor) document.body.style.backgroundColor = floor = ground;
        const stage = !solid.some(([a, b]) => y >= a && y + box.vh <= b);
        if (stage !== scroll.stage) {
          scroll.stage = stage;
          document.querySelectorAll<HTMLElement>(".stage").forEach((e) => (e.style.visibility = stage ? "" : "hidden"));
        }
        if (media && scrim && copy) {
          /* заглавието изгасва, преди да стигне логото, а на телефон и дъгата */
          const c = 1 - (box.tall ? smooth(0.1, 0.2, scroll.hero) : smooth(0.26, 0.37, scroll.hero));
          copy.style.opacity = String(c);
          copy.style.pointerEvents = c < 0.4 ? "none" : "";
          const o = 1 - smooth(0.92, 0.99, scroll.hero);
          media.style.opacity = String(o);
          media.style.visibility = o === 0 ? "hidden" : "visible";
          scrim.style.opacity = String(1 - smooth(0.36, 0.72, scroll.hero));
        }
      }
      const head = y + 40, on = (c: { a: number; b: number }) => head >= c.a && head < c.b;
      const over = cover.find(on);
      const dark = (x: number) => (over ? over.dark : full ? scroll.hero < 0.77 || darkAt(scroll.u, x, 36 / box.vh) > 0.5 : (tones.find(on)?.dark ?? false)), side = Math.min(0.2, 90 / box.w);
      const next = `${dark(side) ? "dark" : "light"} ${dark(1 - side) ? "dark" : "light"}`;
      if (next !== tone) { tone = next; [root.dataset.tone, root.dataset.toneR] = next.split(" "); }
      const end = y > box.contactY - 70 || (!!over && !over.open);
      if (end !== atEnd) { atEnd = end; root.toggleAttribute("data-end", end); }
      emitScroll();
    };

    measure();
    const trigger = ScrollTrigger.create({ start: 0, end: "max", onUpdate: apply, onRefresh: (s) => { measure(); apply(s); } });
    let lenis: Lenis | undefined, tick: ((t: number) => void) | undefined;
    if (full) {
      lenis = new Lenis({ lerp: 0.12, anchors: true });
      lenis.on("scroll", ScrollTrigger.update);
      tick = (t) => lenis!.raf(t * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
    }
    ScrollTrigger.refresh();
    return () => { document.body.style.backgroundColor = ""; trigger.kill(); if (tick) gsap.ticker.remove(tick); lenis?.destroy(); };
  }, []);
  return null;
}
