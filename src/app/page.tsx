import { Fragment } from "react";
import { CallBar } from "@/components/CallBar";
import { BeforeAfter, DrawingSlider } from "@/components/Compare";
import { Configurator } from "@/components/Configurator";
import { Contact } from "@/components/Contact";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { MotionRoot } from "@/components/MotionRoot";
import { Pause } from "@/components/Pause";
import { Process } from "@/components/Process";
import { Projects } from "@/components/Projects";
import { Scene } from "@/components/Scene";
import { Schema } from "@/components/Schema";
import { ScrollDriver } from "@/components/ScrollDriver";
import { Seam } from "@/components/Seam";
import { Sound } from "@/components/Sound";
import { SpinHint } from "@/components/SpinHint";
import { Stage } from "@/components/Stage";
import { SCENES } from "@/data/scenes";
import { LEN } from "@/scene/timing";

export default function Home() {
  return (
    <MotionRoot>
      <a href="#sadarzhanie" className="btn btn-white fixed left-4 top-4 z-50 -translate-y-24 focus:translate-y-0">Към съдържанието</a>
      <Header />
      <Seam />
      <main id="sadarzhanie">
        <Hero />
        {SCENES.map((s) => (
          <Fragment key={s.id}>
            {s.key === "structure" && <Pause />}
            <Scene scene={s} />
            {s.key === "bed" && <Configurator />}
          </Fragment>
        ))}
        <div className="flow">
          <DrawingSlider />
          <Projects />
          <BeforeAfter />
          <Process />
        </div>
        <div className="portal-space" data-key="portal" style={{ "--len": LEN.portal } as React.CSSProperties} />
        <Contact home />
      </main>
      <CallBar />
      <Stage />
      <Sound />
      <SpinHint />
      <ScrollDriver />
      <Schema />
    </MotionRoot>
  );
}
