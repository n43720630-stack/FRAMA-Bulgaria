"use client";
import { useEffect, useState } from "react";

/** Когато 3D сценарият е изключен, казваме защо и даваме бутон да се пусне. */
export function CalmNote() {
  const [why, setWhy] = useState<"calm" | "no3d" | null>(null);
  useEffect(() => { const d = document.documentElement.dataset; if (d.motion !== "full") setWhy(d.calm !== undefined ? "calm" : "no3d"); }, []);
  if (!why) return null;
  const start = () => { try { localStorage.setItem("frama3d", "on"); } catch { /* частен режим: изборът важи само за този път */ } location.hash = ""; location.reload(); };
  return (
    <div className="calm" role="note">
      {why === "calm"
        ? <><p>Анимациите на устройството са изключени.</p><button type="button" className="btn btn-white" onClick={start}>Пуснете 3D версията</button></>
        : <p>Този браузър не показва 3D и виждате версията със снимки. В Chrome или Safari с включено хардуерно ускорение моделите оживяват.</p>}
    </div>
  );
}
