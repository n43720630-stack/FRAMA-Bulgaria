"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { PROJECTS, type Project, type ProjectPhoto } from "@/data/projects";
import { SERVICES, type ServiceId } from "@/data/services";
import { asset } from "@/lib/site";

function Picture({ photo, big }: { photo: ProjectPhoto; big?: boolean }) {
  return photo.src
    ? <img src={asset(photo.src)} alt={photo.alt} loading={big ? "eager" : "lazy"} decoding="async" />
    : <span className="photo-slot"><span>Снимка: [{photo.alt}]</span></span>;
}
/** Плавен преход, когато браузърът го поддържа; иначе направо */
const morph = (go: () => void) => {
  const d = document as Document & { startViewTransition?: (f: () => void) => unknown };
  if (d.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) d.startViewTransition(() => flushSync(go)); else go();
};

/** Проекти: филтър по услуга, лек 3D наклон с мишката, снимка на цял екран */
export function Projects({ only, heading = "Проекти" }: { only?: ServiceId; heading?: string }) {
  const list = only ? PROJECTS.filter((p) => p.service === only) : PROJECTS;
  const kinds = [...new Set(list.map((p) => p.service))];
  const [filter, setFilter] = useState<ServiceId | null>(null), [open, setOpen] = useState<{ p: Project; n: number } | null>(null), [from, setFrom] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const shown = list.filter((p) => !filter || p.service === filter);

  const show = (p: Project) => { flushSync(() => setFrom(p.id)); morph(() => { setOpen({ p, n: 0 }); dialog.current?.showModal(); }); };
  const close = useCallback(() => morph(() => { dialog.current?.close(); setOpen(null); }), []);
  const step = useCallback((d: number) => setOpen((o) => o && { ...o, n: (o.n + d + o.p.photos.length) % o.p.photos.length }), []);
  useEffect(() => {
    document.documentElement.classList.toggle("locked", !!open);
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, step]);

  const tilt = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    e.currentTarget.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`); e.currentTarget.style.setProperty("--ry", `${(x * 7).toFixed(2)}deg`);
  };
  const flat = (e: React.PointerEvent<HTMLElement>) => { e.currentTarget.style.setProperty("--rx", "0deg"); e.currentTarget.style.setProperty("--ry", "0deg"); };

  if (!list.length) return null;
  return (
    <section className="projects" aria-labelledby="proekti-h">
      <span id="proekti" className="anchor" />
      <div className="projects-head">
        <h2 id="proekti-h">{heading}</h2>
        {kinds.length > 1 && (
          <div className="chips" role="group" aria-label="Филтър по услуга">
            {[null, ...kinds].map((k) => <button key={k ?? "all"} type="button" aria-pressed={filter === k} onClick={() => morph(() => setFilter(k))}>{k ? SERVICES[k] : "Всички"}</button>)}
          </div>
        )}
      </div>
      <ul className="projects-grid" data-count={shown.length}>
        {shown.map((p) => (
          <li key={p.id} style={{ viewTransitionName: `p-${p.id}` }}>
            <button type="button" onClick={() => show(p)} onPointerMove={tilt} onPointerLeave={flat}>
              <span className="shot" style={{ viewTransitionName: !open && from === p.id ? "shot" : undefined }}><Picture photo={p.photos[0]} /></span>
              <span className="cap"><b>{p.title}</b><span>{p.city}, {p.size}</span><span className="sr-only">Отвори снимките</span></span>
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="viewer" onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => e.target === dialog.current && close()} aria-label={open?.p.title}>
        {open && (
          <>
            <figure>
              <div className="viewer-shot" style={{ viewTransitionName: "shot" }}><Picture photo={open.p.photos[open.n]} big /></div>
              <figcaption><b>{open.p.title}</b><span>{SERVICES[open.p.service]}, {open.p.city}, {open.p.size}</span><span aria-live="polite">Снимка {open.n + 1} от {open.p.photos.length}</span></figcaption>
            </figure>
            <div className="viewer-bar">
              <button type="button" onClick={() => step(-1)}>Предишна</button>
              <button type="button" onClick={() => step(1)}>Следваща</button>
              <button type="button" autoFocus onClick={close}>Затвори</button>
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
