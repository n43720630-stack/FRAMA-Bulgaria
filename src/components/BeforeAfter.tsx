"use client";
import { useState } from "react";
import { BEFORE_AFTER as D, type ProjectPhoto } from "@/data/projects";
import { asset } from "@/lib/site";

const Side = ({ photo, name }: { photo: ProjectPhoto; name: string }) => photo.src
  ? <img src={asset(photo.src)} alt={`${name}: ${photo.alt}`} loading="lazy" decoding="async" />
  : <span className="photo-slot"><span>Снимка: [{photo.alt}]</span></span>;

/** Преди и след. Плъзгачът е обикновен range: работи с мишка, пръст и клавиатура. */
export function BeforeAfter() {
  const [v, setV] = useState(50);
  return (
    <section className="ba" data-dark aria-labelledby="predi-sled-h">
      <div className="ba-head"><h2 id="predi-sled-h">Преди и след</h2><p>{D.title}</p></div>
      <div className="ba-frame" style={{ "--x": `${v}%` } as React.CSSProperties}>
        <div className="ba-side ba-after"><Side photo={D.after} name="След" /><b>След</b></div>
        <div className="ba-side ba-before"><Side photo={D.before} name="Преди" /><b>Преди</b></div>
        <i className="ba-edge" aria-hidden="true" />
        <input type="range" min={0} max={100} value={v} onChange={(e) => setV(+e.target.value)} aria-label="Плъзнете, за да сравните преди и след" aria-valuetext={`${v} процента от снимката преди`} />
      </div>
    </section>
  );
}
