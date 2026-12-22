"use client";
import { useEffect, useRef } from "react";
import type { SceneDef } from "@/data/scenes";
import { hasPhoto, scenePhotos } from "@/data/scene-photos";
import { isFullMotion, onScroll, scroll, smooth, windowed, yOf } from "@/lib/scroll";
import { href, SITE } from "@/lib/site";
import { LEN, START, WIPE } from "@/scene/timing";
import { Photo } from "./Photo";
import { Still } from "./Still";
import { ShapePicker } from "./ShapePicker";

/** Една 3D сцена: текстът се появява, когато светлината покаже готовото изделие. Когато има реална снимка, моделът минава в нея. */
export function Scene({ scene }: { scene: SceneDef }) {
  const root = useRef<HTMLElement>(null);
  const start = START[scene.key], wipe = WIPE[scene.key], photoOn = hasPhoto(scene.photo);

  useEffect(() => {
    const el = root.current;
    if (!el || !isFullMotion()) return;
    const says = [...el.querySelectorAll<HTMLElement>("[data-say]")];
    const photo = el.querySelector<HTMLElement>(".scene-full [data-photo]"), edge = el.querySelector<HTMLElement>("[data-edge]"), [w0, w1, x0, x1] = wipe;
    let live: boolean | undefined;
    const render = () => {
      let u = scroll.u - start;
      const on = u > -0.2 && u < LEN[scene.key] + 0.1;
      if (!on) {
        /* извън сцената: още едно изчисление в крайната точка скрива всичко, после не правим нищо */
        if (live === false) return;
        u = u < 0 ? -1 : LEN[scene.key] + 1;
      }
      live = on;
      says.forEach((e, i) => {
        const [a, b, c, d] = scene.says[i].win, rows = e.children;
        /* редовете влизат един след друг и излизат заедно */
        for (let k = 0; k < rows.length; k++) {
          const row = rows[k] as HTMLElement, lag = k * 0.05, v = windowed(u, a + lag, b + lag, c, d);
          row.style.opacity = v.toFixed(3);
          row.style.transform = `translateY(${((1 - smooth(a + lag, b + lag, u)) * 34 - smooth(c, d, u) * 20).toFixed(1)}px)`;
        }
        const v = windowed(u, a, b, c, d); e.style.setProperty("--v", v.toFixed(3));
        /* бутоните остават достъпни с Tab, затова се скриват само блокове без тях */
        if (scene.says[i].act || scene.says[i].shapes) e.style.pointerEvents = v > 0.5 ? "auto" : "none"; else e.style.visibility = v < 0.01 ? "hidden" : "visible";
      });
      if (photo && edge) {
        const w = smooth(w0, w1, u) * (1 - smooth(x0, x1, u)), x = (1 - w) * 100;
        photo.style.clipPath = `inset(0 0 0 ${x.toFixed(2)}%)`; photo.style.visibility = w === 0 ? "hidden" : "visible";
        edge.style.transform = `translateX(${x.toFixed(2)}%)`; edge.style.opacity = String(windowed(w, 0, 0.04, 0.93, 1));
      }
    };
    render();
    return onScroll(render);
  }, [scene, start, wipe]);

  /* При Tab към бутон, до който сцената още не е стигнала: отиваме там, където се вижда. */
  const reveal = (a: number, b: number) => () => {
    const u = scroll.u - start;
    if (isFullMotion() && !(u > a && u < b)) window.scrollTo({ top: yOf(start + (a + b) / 2) });
  };
  const act = (
    <div className="act">
      <a href={SITE.tel} className="btn btn-tone call-desk">Обадете се</a>
      {scene.more.map((m) => <a key={m.page} href={href(m.page)} className="more">{m.label}</a>)}
    </div>
  );
  const named = scene.says.findIndex((s) => !s.title);

  return (
    <section ref={root} className="scene" data-key={scene.key} data-dark={scene.dark || undefined} style={{ "--len": LEN[scene.key], "--at": scene.at } as React.CSSProperties} aria-labelledby={`${scene.id}-h`}>
      <span id={scene.id} className="anchor" />
      {photoOn && <Photo photo={scenePhotos[scene.photo]} className="scene-static-photo aspect-[16/9]" />}
      <div className="scene-static">
        <div>
          <h2>{scene.title}</h2>
          {scene.says.filter((s) => !s.act || s.shapes || scene.says.length === 1).map((s) => <p key={s.text}>{s.shapes ? "Формите са X, U, трапец и паяк. Размерите са по Вашия плот." : s.text}</p>)}
          {act}
        </div>
        <Still {...scene.still} />
      </div>

      <div className="scene-full">
        <div className="pin">
          {photoOn && <><Photo photo={scenePhotos[scene.photo]} /><div className="wipe-edge" data-edge aria-hidden="true" /></>}
          {scene.says.map((s, i) => (
            <div key={s.text} className={`say ${s.tone}`} data-say data-dark={s.tone === "lite" || undefined} data-top={s.top || undefined}>
              {i === named ? <h2 id={`${scene.id}-h`}>{scene.title}</h2> : <strong>{s.title}</strong>}
              <p>{s.text}</p>
              {s.shapes && <div onFocus={reveal(s.win[1], s.win[2])}><ShapePicker /></div>}
              {s.act && <div onFocus={reveal(s.win[1], s.win[2])}>{act}</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
