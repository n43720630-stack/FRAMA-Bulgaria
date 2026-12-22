"use client";
import { useEffect, useRef, useState } from "react";
import { isFullMotion, onScroll, scroll, smooth, windowed } from "@/lib/scroll";
import { BED } from "@/scene/timing";

/** Колко близо сме до горяща дъга: началото и заваряването в ъгъла на леглото */
const arc = () => Math.max(0.55 * (1 - smooth(0.7, 0.92, scroll.hero)) + 0.45 * windowed(scroll.hero, 0.3, 0.6, 0.7, 0.9), 0.8 * windowed(scroll.u, BED.weld[0] - 0.03, BED.weld[0], BED.weld[1], BED.weld[1] + 0.05));

/** Звукът на заваряване се прави в браузъра, без файл. Изключен е, докато посетителят не го пусне. */
export function Sound() {
  const [on, setOn] = useState(false), [near, setNear] = useState(true), ctx = useRef<{ ac: AudioContext; gain: GainNode } | null>(null);
  useEffect(() => onScroll(() => {
    setNear(isFullMotion() && scroll.u < BED.weld[1] + 0.3);
    const c = ctx.current; if (c) c.gain.gain.setTargetAtTime(arc() * 0.2, c.ac.currentTime, 0.12);
  }), []);
  useEffect(() => {
    const hide = () => { const ac = ctx.current?.ac; if (ac) void (document.hidden ? ac.suspend() : ac.resume()); };
    document.addEventListener("visibilitychange", hide);
    return () => { document.removeEventListener("visibilitychange", hide); void ctx.current?.ac.close(); ctx.current = null; };
  }, []);

  const toggle = () => {
    if (on) { void ctx.current?.ac.close(); ctx.current = null; return setOn(false); }
    const ac = new AudioContext(), gain = ac.createGain(), n = ac.sampleRate * 3, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    /* пращене: шум, накъсан на къси изблици, върху тихо бръмчене на 100 Hz */
    let e = 0;
    for (let i = 0; i < n; i++) { if (Math.random() < 0.0011) e = 0.35 + Math.random() * 0.65; e *= 0.9986; d[i] = (Math.random() * 2 - 1) * (0.1 + e) + Math.sign(Math.sin((i / ac.sampleRate) * 628.3)) * 0.035; }
    for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); }
    const src = ac.createBufferSource(), hi = ac.createBiquadFilter(), lo = ac.createBiquadFilter();
    src.buffer = buf; src.loop = true; src.loopEnd = (n - 2000) / ac.sampleRate; hi.type = "highpass"; hi.frequency.value = 90; lo.type = "lowpass"; lo.frequency.value = 6200;
    gain.gain.value = 0; src.connect(hi).connect(lo).connect(gain).connect(ac.destination); src.start();
    gain.gain.setTargetAtTime(arc() * 0.2, ac.currentTime, 0.2);
    ctx.current = { ac, gain }; setOn(true);
  };
  return (
    <button type="button" className="sound" data-near={near || undefined} aria-pressed={on} tabIndex={near ? 0 : -1} onClick={toggle}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />{on ? <path d="M16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12" fill="none" stroke="currentColor" strokeWidth="2" /> : <path d="m16.500 9 5 6m0-6-5 6" fill="none" stroke="currentColor" strokeWidth="2" />}</svg>
      <span>Звук: {on ? "включен" : "изключен"}</span>
    </button>
  );
}
