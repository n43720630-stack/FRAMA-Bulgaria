"use client";
import gsap from "gsap";
import { useEffect, useMemo, useRef, useState } from "react";
import { setInquiry } from "@/lib/inquiry";
import { emitScroll, isFullMotion, onScroll, scroll, smooth, yOf } from "@/lib/scroll";
import { cfg, COLORS, describe, HEADBOARDS, LIMITS, setBed, setColor, type ColorId, type Dim } from "@/scene/bed-config";
import { bed, type Headboard } from "@/scene/layouts";
import { START } from "@/scene/timing";

const DIMS: { id: Dim; label: string }[] = [{ id: "width", label: "Ширина" }, { id: "length", label: "Дължина" }, { id: "height", label: "Височина" }];
const cm = (m: number) => Math.round(m * 100);

/** Чертеж на същите 40 профила, за посетителите без 3D */
function Drawing({ version, color }: { version: number; color: string }) {
  const lines = useMemo(() => {
    void version;
    const to = ([x, y, z]: readonly number[]) => [(x * 0.86 - z * 0.62) * 100, (x * 0.3 + z * 0.42 - y) * 100];
    return bed(cfg.params).map((p) => [to(p.a), to(p.b), p.s * 100] as const);
  }, [version]);
  return (
    <svg className="config-draw" viewBox="-170 -120 340 210" role="img" aria-label={`Чертеж: рамка за легло ${describe().size}`}>
      {lines.map(([a, b, s], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="#23292e" strokeWidth={s + 1.2} strokeLinecap="square" />)}
      {lines.map(([a, b, s], i) => <line key={i} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={s} strokeLinecap="square" />)}
    </svg>
  );
}

/** Конфигуратор: променя леглото в общата 3D сцена. Без цени, изборът отива във формата. */
export function Configurator() {
  const root = useRef<HTMLElement>(null), panel = useRef<HTMLDivElement>(null);
  const [, redraw] = useState(0);
  const p = cfg.params, color = COLORS.find((c) => c.id === cfg.color)!;
  const update = () => { redraw((n) => n + 1); emitScroll(); };

  /* на нисък екран панелът е по-висок от прозореца: залепва за долния си край */
  useEffect(() => {
    const pin = root.current!.querySelector<HTMLElement>(".config-pin")!, ro = new ResizeObserver(() => pin.style.setProperty("--h", `${pin.offsetHeight}px`));
    ro.observe(pin);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!isFullMotion()) return;
    const el = panel.current!, render = () => {
      const u = scroll.u - START.config, v = smooth(0.02, 0.2, u) * (1 - smooth(1.02, 1.2, u));
      el.style.opacity = v.toFixed(3);
      el.style.transform = `translateY(${((1 - v) * 30).toFixed(1)}px)`;
      el.style.pointerEvents = v > 0.4 ? "auto" : "none";
    };
    render();
    return onScroll(render);
  }, []);

  const size = (id: Dim, v: number) => { setBed({ [id]: v / 100 }); update(); };
  const head = (id: Headboard) => {
    setBed({ head: id }, true); update();
    gsap.killTweensOf(cfg, "t"); gsap.to(cfg, { t: 1, duration: 1, ease: "none", onUpdate: emitScroll });
  };
  const paint = (id: ColorId) => {
    setColor(id); update();
    gsap.killTweensOf(cfg, "tint"); gsap.to(cfg, { tint: 1, duration: 0.5, ease: "power1.inOut", onUpdate: emitScroll });
  };
  const reveal = () => {
    const u = scroll.u - START.config;
    if (isFullMotion() && !(u > 0.15 && u < 1)) window.scrollTo({ top: yOf(START.config + 0.5) });
  };

  return (
    <section ref={root} className="config" data-key="config" aria-labelledby="konfigurator-h">
      <span id="konfigurator" className="anchor" />
      <div className="config-pin">
        <div className="config-view">
          <Drawing version={cfg.v} color={color.swatch.startsWith("#") ? color.swatch : "#a7aeb4"} />
        </div>
        <div ref={panel} className="config-panel" onFocus={reveal}>
          <h2 id="konfigurator-h">Сглобете Вашата рамка</h2>
          <div className="config-dims">
            {DIMS.map(({ id, label }) => {
              const [min, max] = LIMITS[id], v = cm(p[id]);
              return (
                <label key={id}>
                  <span>{label}</span><output>{v} см</output>
                  <input type="range" min={min} max={max} step={5} value={v} aria-valuetext={`${v} сантиметра`} style={{ "--p": `${((v - min) / (max - min)) * 100}%` } as React.CSSProperties} onChange={(e) => size(id, +e.target.value)} />
                </label>
              );
            })}
          </div>
          <div className="opt" role="radiogroup" aria-labelledby="tabla-h">
            <p id="tabla-h">Табла</p>
            <div className="chips">
              {HEADBOARDS.map((h) => <label key={h.id}><input type="radio" name="tabla" checked={(p.head ?? "gredi") === h.id} onChange={() => head(h.id)} /><span>{h.label}</span></label>)}
            </div>
          </div>
          <div className="opt" role="radiogroup" aria-labelledby="cvyat-h">
            <p id="cvyat-h">Цвят: {color.label}</p>
            <div className="swatches">
              {COLORS.map((c) => <label key={c.id} title={c.label}><input type="radio" name="cvyat" checked={cfg.color === c.id} onChange={() => paint(c.id)} aria-label={c.label} /><span style={{ background: c.swatch }} /></label>)}
            </div>
          </div>
          <a href="#zapitvane" className="btn btn-ink" onClick={() => setInquiry({ service: "legla", ...describe() })}>Искам тази рамка</a>
        </div>
      </div>
    </section>
  );
}
