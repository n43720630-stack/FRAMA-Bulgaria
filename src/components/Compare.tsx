"use client";
import { useEffect, useRef, useState } from "react";
import { BEFORE_AFTER, DRAWING, HAS_BEFORE_AFTER } from "@/data/projects";
import { isCalm } from "@/lib/scroll";
import { asset } from "@/lib/site";

/** Плъзгач със заваръчен шев: чертеж и готово изделие, а щом има снимки, и преди и след. */
function Slider({ id, title, note, names, before, after }: { id: string; title: string; note: string; names: [string, string]; before: { src?: string; alt: string }; after: { src?: string; alt: string } }) {
  const [v, setV] = useState(50), frame = useRef<HTMLDivElement>(null), touched = useRef(false);
  /* при първата поява шевът се размърдва сам, за да се види, че се дърпа */
  useEffect(() => {
    if (isCalm()) return;
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now(), run = (now: number) => {
        const t = (now - t0) / 2200;
        if (touched.current || t >= 1) return;
        setV(50 + Math.sin(t * Math.PI * 2) * 26 * (1 - t * 0.4)); raf = requestAnimationFrame(run);
      };
      raf = requestAnimationFrame(run);
    }, { threshold: 0.55 });
    io.observe(frame.current!);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, []);
  return (
    <section className="ba" aria-labelledby={`${id}-h`}>
      <span id={id} className="anchor" />
      <div className="ba-head"><h2 id={`${id}-h`}>{title}</h2><p>{note}</p></div>
      <div ref={frame} className="ba-frame" style={{ "--x": `${v}%` } as React.CSSProperties}>
        <div className="ba-side ba-after"><img src={asset(after.src!)} alt={after.alt} loading="lazy" decoding="async" /><b>{names[1]}</b></div>
        <div className="ba-side ba-before"><img src={asset(before.src!)} alt={before.alt} loading="lazy" decoding="async" /><b>{names[0]}</b></div>
        <i className="ba-edge" aria-hidden="true"><span>↔</span></i>
        <input type="range" min={0} max={100} value={Math.round(v)} onPointerDown={() => { touched.current = true; }} onChange={(e) => { touched.current = true; setV(+e.target.value); }} aria-label={`Плъзнете между „${names[0]}“ и „${names[1]}“`} aria-valuetext={`${Math.round(v)} процента ${names[0].toLowerCase()}`} />
      </div>
    </section>
  );
}
export const DrawingSlider = () => <Slider id="chertezh" title="От чертеж до изделие" note="Хванете шева и дръпнете." names={["Чертеж", "Изделие"]} before={DRAWING.before} after={DRAWING.after} />;
export const BeforeAfter = () => (HAS_BEFORE_AFTER ? <Slider id="predi-sled" title="Преди и след" note={BEFORE_AFTER.title} names={["Преди", "След"]} before={BEFORE_AFTER.before} after={BEFORE_AFTER.after} /> : null);
