import type { Metadata } from "next";
import { BeforeAfter } from "@/components/BeforeAfter";
import { Contact } from "@/components/Contact";
import { Projects } from "@/components/Projects";
import { Shell } from "@/components/Shell";
import { HAS_BEFORE_AFTER, PROJECTS } from "@/data/projects";

export const metadata: Metadata = { title: "Проекти: метални изделия по поръчка, София | FRAMA", description: "Рамки за легла, крака за маси, огради, навеси и стълбища, изработени от FRAMA в София.", alternates: { canonical: "/proekti" }, robots: { index: PROJECTS.length > 0 } };
export default function Page() {
  if (!PROJECTS.length)
    return <Shell><section className="lead"><div><h1>Проекти</h1><p>Снимките на готовите изделия се подготвят. Попитайте ни за примери по телефона или във Viber.</p></div></section><Contact /></Shell>;
  return <Shell><h1 className="sr-only">Проекти на FRAMA</h1><Projects />{HAS_BEFORE_AFTER && <BeforeAfter />}<Contact /></Shell>;
}
