"use client";
import { useEffect, useState } from "react";
import { SITE } from "@/lib/site";

/** Лентата за обаждане на телефон. Прибира се, докато на екрана е големият бутон в края. */
export function CallBar() {
  const [off, setOff] = useState(false);
  useEffect(() => {
    const big = document.querySelector(".call-big");
    if (!big) return;
    const io = new IntersectionObserver(([e]) => setOff(e.isIntersecting), { threshold: 0.6 });
    io.observe(big);
    return () => io.disconnect();
  }, []);
  return <nav aria-label="Бърза връзка"><a href={SITE.tel} className="callbar" data-off={off || undefined}>Обадете се <span>{SITE.phone}</span></a></nav>;
}
