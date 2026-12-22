"use client";
import { useEffect, type ReactNode } from "react";
import { CallBar } from "./CallBar";
import { Header } from "./Header";

/** Обвивка на вътрешните страници: горна лента, която сменя цвета си според секцията под нея */
export function Shell({ children, ask }: { children: ReactNode; ask?: string }) {
  useEffect(() => {
    const root = document.documentElement;
    const tone = () => { const e = document.elementsFromPoint(8, 60).find((n) => n.closest("main > *"))?.closest("main > *"); root.dataset.tone = e?.matches("[data-dark]") ? "dark" : "light"; root.toggleAttribute("data-end", window.scrollY > 24); };
    tone(); window.addEventListener("scroll", tone, { passive: true }); window.addEventListener("resize", tone);
    return () => { window.removeEventListener("scroll", tone); window.removeEventListener("resize", tone); root.removeAttribute("data-end"); };
  }, []);
  return (
    <>
      <a href="#sadarzhanie" className="btn btn-white fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">Към съдържанието</a>
      <Header home={false} ask={ask} />
      <main id="sadarzhanie" className="page">{children}</main>
      <CallBar />
    </>
  );
}
