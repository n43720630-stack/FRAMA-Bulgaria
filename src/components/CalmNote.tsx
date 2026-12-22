"use client";
import { useEffect, useState } from "react";
import { setMotion } from "./MotionSwitch";

/** Когато 3D сценарият е изключен, казваме защо и даваме бутон да се пусне. */
export function CalmNote() {
  const [why, setWhy] = useState<"calm" | "no3d" | null>(null);
  useEffect(() => { const d = document.documentElement.dataset; if (d.motion !== "full") setWhy(d.calm !== undefined ? "calm" : "no3d"); }, []);
  if (!why) return null;
  return (
    <div className="calm" role="note">
      {why === "calm"
        ? <><p>Гледате версията без анимации.</p><button type="button" className="btn btn-white" onClick={() => setMotion(true)}>Пуснете 3D версията</button></>
        : <p>Този браузър не показва 3D и виждате версията със снимки. В Chrome или Safari с включено хардуерно ускорение моделите оживяват.</p>}
    </div>
  );
}
