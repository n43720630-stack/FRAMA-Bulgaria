"use client";
import { useEffect, useRef } from "react";
import type { SceneDef } from "@/data/scenes";
import { hasPhoto, scenePhotos } from "@/data/scene-photos";
import { setInquiry } from "@/lib/inquiry";
import { isFullMotion, onScroll, scroll, smooth, windowed, yOf } from "@/lib/scroll";
import { still } from "@/lib/site";
import { LEN, START, WIPE } from "@/scene/timing";
import { pick, scrollShape } from "@/scene/shape";
import { Photo } from "./Photo";
import { SHAPE_NAME, ShapePicker } from "./ShapePicker";

const NARROW = "(max-width: 819px) and (min-height: 501px), (max-width: 559px)"; /* същото условие като в globals.css */

/** Една 3D сцена: текстът върви със скрола, накрая моделът минава в реална снимка с бутон. */
export function Scene({ scene }: { scene: SceneDef }) {
  const root = useRef<HTMLElement>(null);
  const start = START[scene.key], wipe = WIPE[scene.key], full = scene.title.join(" "), photoOn = hasPhoto(scene.photo);

  useEffect(() => {
    const el = root.current;
    if (!el || !isFullMotion()) return;
    const q = <T extends HTMLElement>(s: string) => [...el.querySelectorAll<T>(s)];
    const lines = q("[data-line]"), beats = q("[data-beat]"), last = q("[data-last]")[0];
    const photo = q(".scene-full [data-photo]").at(0), edge = q("[data-edge]").at(0), pin = q(".layer-over .pin")[0];
    const narrow = window.matchMedia(NARROW), [w0, w1, x0, x1] = wipe, [ta, tb, tc, td] = scene.titleWin;
    let live: boolean | undefined;
    const render = () => {
      let u = scroll.u - start;
      const on = u > -0.2 && u < LEN[scene.key] + 0.1;
      if (!on) {
        /* извън сцената: още едно изчисление в крайната точка скрива всичко, после не правим нищо. Бутоните остават достъпни с Tab. */
        if (live === false) return;
        u = u < 0 ? -1 : LEN[scene.key] + 1;
      }
      live = on;
      lines.forEach((l, i) => { l.style.transform = `translateY(${((1 - smooth(ta + i * 0.1, tb - 0.1 + i * 0.1, u)) * 135 - smooth(tc + i * 0.05, td - 0.05 + i * 0.05, u) * 135).toFixed(2)}%)`; });
      /* на телефон: плътен фон под текста, докато стоманата е в едър план */
      pin.style.setProperty("--fade", (smooth(ta + 0.15, ta + 0.45, u) * (1 - smooth(x0, x1, u))).toFixed(2));
      beats.forEach((b, i) => {
        const v = windowed(u, ...(scene.beats[i].win as [number, number, number, number]));
        b.style.opacity = v.toFixed(3);
        b.style.transform = `translateY(${((1 - v) * 26).toFixed(1)}px)`;
        /* изборът на форма остава достъпен с клавиатура */
        if (scene.beats[i].shapes) b.style.pointerEvents = v > 0.5 ? "auto" : "none";
        else b.style.visibility = v < 0.01 ? "hidden" : "visible";
      });
      const w = smooth(w0, w1, u) * (1 - smooth(x0, x1, u)), x = (1 - w) * 100;
      if (photo && edge) {
        photo.style.clipPath = `inset(0 0 0 ${x.toFixed(2)}%)`;
        photo.style.visibility = w === 0 ? "hidden" : "visible";
        edge.style.transform = `translateX(${x.toFixed(2)}%)`;
        edge.style.opacity = String(windowed(w, 0, 0.04, 0.93, 1));
      }
      /* последният блок остава достъпен с клавиатура, затова не е visibility: hidden */
      const v = smooth(w0 + 0.05, w1 - 0.08, u) * (1 - smooth(x0 - 0.02, x0 + 0.12, u));
      last.style.opacity = v.toFixed(3);
      pin.style.setProperty("--more", `${photo ? 0 : Math.round(v * 130)}px`);
      last.style.transform = `translateY(calc(${narrow.matches ? "0px" : "-50%"} + ${((1 - v) * 26).toFixed(1)}px))`;
      last.style.pointerEvents = v > 0.5 ? "auto" : "none";
    };
    render();
    return onScroll(render);
  }, [scene, start, wipe]);

  /* При Tab към елемент, до който сцената още не е стигнала: отиваме там, където се вижда. */
  const reveal = (a: number, b: number) => () => {
    const u = scroll.u - start;
    if (isFullMotion() && !(u > a && u < b)) window.scrollTo({ top: yOf(start + (a + b) / 2) });
  };
  const ask = () => setInquiry({ service: scene.service, note: scene.key === "table" ? `форма на краката: ${SHAPE_NAME[pick.shape ?? scrollShape(scroll.u)]}` : undefined });

  const title = (
    <h2 id={`${scene.id}-h`} className="scene-title" aria-label={full}>
      {scene.title.map((l) => <span key={l} className="mask" aria-hidden="true"><span data-line>{l}</span></span>)}
    </h2>
  );

  return (
    <section ref={root} className="scene" data-key={scene.key} data-dark={scene.dark || undefined} style={{ "--len": LEN[scene.key], "--at": scene.at } as React.CSSProperties} aria-labelledby={`${scene.id}-h`}>
      <span id={scene.id} className="anchor" />
      <div className="scene-static md:grid-cols-2 md:items-center">
        <div>
          <h2 className="scene-title mb-6">{full}</h2>
          {scene.beats.map((b) => <div key={b.text} className="beat"><p>{b.shapes ? "Формите са X, U, трапец и паяк. Размерите са по Вашия плот." : b.text}</p></div>)}
          <a href="#zapitvane" className="btn btn-tone mt-8" onClick={ask}>Искам подобно</a>
        </div>
        <img {...still(scene.still.src)} width={1560} height={990} loading="lazy" alt={scene.still.alt} />
        {photoOn && <Photo photo={scenePhotos[scene.photo]} className="aspect-[16/9] md:col-span-2" />}
      </div>

      <div className="scene-full">
        {!scene.over && <div className="layer layer-under"><div className="pin">{title}</div></div>}
        <div className="layer layer-over">
          <div className="pin">
            {scene.over && title}
            {scene.beats.map((b) => (
              <div key={b.text} className="beat" data-beat>{b.title && <h3>{b.title}</h3>}<p>{b.text}</p>{b.shapes && <div onFocus={reveal(b.win[1], b.win[2])}><ShapePicker /></div>}</div>
            ))}
            {photoOn && <><Photo photo={scenePhotos[scene.photo]} /><div className="wipe-edge" data-edge aria-hidden="true" /></>}
            <div className="beat beat-last" data-last>
              <h3>{scene.last.title}</h3>
              <p>{scene.last.text}</p>
              <a href="#zapitvane" className="btn btn-tone mt-7" onFocus={reveal(wipe[1] - 0.08, wipe[2])} onClick={ask}>Искам подобно</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
