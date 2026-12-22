"use client";
import { useEffect, useRef } from "react";
import { SITE } from "@/lib/site";

const wave = () => window.dispatchEvent(new Event("frama:wave"));

/** Големият бутон в края. Посочването му нагрява стоманеното име над него; на телефон това става веднъж, щом бутонът се покаже. */
export function CallBig() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | undefined;
    const io = new IntersectionObserver(([e]) => { clearTimeout(t); if (e.isIntersecting) t = setTimeout(wave, 900); }, { threshold: 0.9 });
    io.observe(ref.current!);
    return () => { io.disconnect(); clearTimeout(t); };
  }, []);
  return <a ref={ref} href={SITE.tel} className="btn btn-white call-big" onPointerEnter={(e) => e.pointerType === "mouse" && wave()} onFocus={wave}><span>Обадете се</span><b>{SITE.phone}</b></a>;
}
