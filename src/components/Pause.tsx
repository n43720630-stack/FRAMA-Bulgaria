"use client";
import { useEffect, useRef } from "react";
import { PAUSE } from "@/data/scenes";
import { isFullMotion, onScroll, scroll, smooth } from "@/lib/scroll";
import { asset, href } from "@/lib/site";
import { CUT, LEN, span, START } from "@/scene/timing";

const P = START.pause, IN = [P + 0.08, CUT.weld[0] + 0.04, CUT.grind[0] + 0.02] as const, OUT = [P + 2.86, P + 3.0] as const;

/**
 * „Режем, заваряваме, шлифоваме.“ се случва върху самия екран: картината се разрязва и в разреза се виждат искрите (H2),
 * после половините се събират, заваряват се и шевът се изглажда. Рязането рисува scene/Experience.tsx, тук са видеото и думите.
 */
export function Pause() {
  const root = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current!, el = root.current!;
    const play = (on: boolean) => {
      if (!on) return v.pause();
      if ((navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
      if (!v.src) v.src = asset(window.innerWidth / window.innerHeight < 0.85 ? "/media/h2/iskri-s.mp4" : "/media/h2/iskri.mp4");
      v.muted = true;
      v.play().catch(() => { /* браузърът пести батерия: остава постерът */ });
    };
    if (!isFullMotion()) {
      const io = new IntersectionObserver(([e]) => play(e.isIntersecting), { rootMargin: "60% 0px" });
      io.observe(v);
      return () => io.disconnect();
    }
    const layers = [...el.querySelectorAll<HTMLElement>("[data-side]")]; let near = false, seen = false;
    const render = () => {
      const u = scroll.u, close = u > P - 1.2 && u < CUT.close[1] + 0.1, open = u > CUT.cut[0] && u < CUT.close[1];
      if (close !== near) { near = close; play(near); }
      if (open !== seen) { seen = open; v.style.visibility = open ? "visible" : "hidden"; }
      const on = u > P - 0.1 && u < P + 3.2; el.style.setProperty("--on", on ? "1" : "0");
      if (!on) return;
      /* долната половина на картината се плъзга надолу: над ръба ѝ думите са бели, под него тъмни */
      const k = u < CUT.close[0] ? span(CUT.open, u) : 1 - span(CUT.close, u), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, y = 50 + e * 50;
      layers[0].style.clipPath = `inset(${k > 0 ? y.toFixed(2) : 0}% 0 0 0)`; layers[1].style.clipPath = `inset(0 0 ${k > 0 ? (100 - y).toFixed(2) : 100}% 0)`;
      const out = 1 - smooth(OUT[0], OUT[1], u);
      for (const l of layers) [...l.querySelectorAll<HTMLElement>("[data-verb]")].forEach((w, i) => { const from = IN[Math.min(i, 2)] + (i > 2 ? 0.12 : 0), t = smooth(from, from + 0.22, u); w.style.opacity = (t * out).toFixed(3); w.style.transform = `translateY(${((1 - t) * 0.5).toFixed(3)}em)`; });
    };
    render();
    return onScroll(render);
  }, []);
  const verbs = PAUSE.map((w) => <span key={w} data-verb>{w}</span>);
  return (
    <section ref={root} className="pause" aria-label="Как работим" data-pause data-key="pause" style={{ "--len": LEN.pause } as React.CSSProperties}>
      <video ref={video} muted loop playsInline preload="none" poster={asset("/media/h2/iskri.webp")} aria-hidden="true" tabIndex={-1} />
      <div className="pause-pin">
        <div className="verbs ink" data-side><p>{verbs}</p><a href={href("/zavarachni-uslugi")} className="more" data-verb>Повече за заваряването</a></div>
        <div className="verbs lite" data-side aria-hidden="true"><p>{verbs}</p></div>
      </div>
    </section>
  );
}
