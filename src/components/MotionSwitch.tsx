"use client";
import { useEffect, useState } from "react";
import { isCalm } from "@/lib/scroll";

/** Помни избора и отваря страницата отначало в новия режим */
export function setMotion(on: boolean) {
  try { if (on) localStorage.removeItem("frama3d"); else localStorage.setItem("frama3d", "off"); } catch { /* частен режим: няма къде да се запомни */ }
  history.replaceState(null, "", location.pathname + location.search);
  window.scrollTo(0, 0);
  location.reload();
}

/** За хора, на които движението им пречи: спира 3D сценария и анимациите */
export function MotionSwitch() {
  const [calm, setCalm] = useState(false);
  useEffect(() => setCalm(isCalm()), []);
  return <button type="button" onClick={() => setMotion(calm)}>{calm ? "Пуснете анимациите" : "Спрете анимациите"}</button>;
}
