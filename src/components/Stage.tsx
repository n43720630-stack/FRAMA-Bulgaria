"use client";
import dynamic from "next/dynamic";
import { Component, useEffect, useState, type ReactNode } from "react";
import { fallBackToStatic, isFullMotion, onScroll, scroll } from "@/lib/scroll";

const Experience = dynamic(() => import("@/scene/Experience"), { ssr: false });

/** Срив в 3D частта не бива да повлича текста, телефона и бутоните. */
class Guard extends Component<{ children: ReactNode }, { down: boolean }> {
  state = { down: false };
  static getDerivedStateFromError() { return { down: true }; }
  componentDidCatch() { fallBackToStatic(); }
  render() { return this.state.down ? null : this.props.children; }
}

/** 3D сцената се тегли след текста: при първия скрол или когато браузърът се освободи. */
export function Stage() {
  const [go, setGo] = useState(false);
  useEffect(() => {
    if (!isFullMotion()) return;
    const start = () => setGo(true);
    const off = onScroll(() => scroll.page > 0 && start());
    const idle = () => setTimeout(start, 900);
    let t: ReturnType<typeof setTimeout> | undefined;
    const onLoad = () => { t = idle(); };
    if (document.readyState === "complete") onLoad(); else window.addEventListener("load", onLoad, { once: true });
    return () => { off(); clearTimeout(t); window.removeEventListener("load", onLoad); };
  }, []);
  return go ? <Guard><div aria-hidden="true"><Experience /></div></Guard> : null;
}
