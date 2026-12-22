"use client";
import { useEffect, useState } from "react";

/** Когато браузърът няма 3D, казваме защо се виждат снимки. */
export function CalmNote() {
  const [show, setShow] = useState(false);
  useEffect(() => setShow(document.documentElement.dataset.motion !== "full"), []);
  return show && <p className="calm" role="note">Този браузър не показва 3D и виждате версията със снимки. В Chrome или Safari с включено хардуерно ускорение моделите оживяват.</p>;
}
