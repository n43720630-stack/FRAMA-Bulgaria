"use client";
import { useEffect, useRef } from "react";
import { PAUSE } from "@/data/scenes";
import { asset, href } from "@/lib/site";
import { LEN } from "@/scene/timing";

/** Пауза на цяла ширина с искрите (H2). Видеото се тегли чак когато наближи и спира извън екрана. */
export function Pause() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return v.pause();
      if (!v.src) v.src = asset(window.innerWidth / window.innerHeight < 0.85 ? "/media/h2/iskri-s.mp4" : "/media/h2/iskri.mp4");
      v.muted = true;
      v.play().catch(() => { /* браузърът пести батерия: остава постерът */ });
    }, { rootMargin: "60% 0px" });
    io.observe(v);
    return () => io.disconnect();
  }, []);
  return (
    <section className="pause" aria-label="Как работим" data-pause data-key="pause" style={{ "--len": LEN.pause } as React.CSSProperties}>
      <div className="pause-hold">
        <video ref={video} muted loop playsInline preload="none" poster={asset("/media/h2/iskri.webp")} aria-hidden="true" tabIndex={-1} />
        <div className="pause-line"><p>{PAUSE}</p><a href={href("/zavarachni-uslugi")} className="more">Повече за заваряването</a></div>
      </div>
    </section>
  );
}
