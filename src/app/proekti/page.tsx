import type { Metadata } from "next";
import { BeforeAfter } from "@/components/BeforeAfter";
import { Contact } from "@/components/Contact";
import { Projects } from "@/components/Projects";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = { title: "Проекти: метални изделия по поръчка, София | FRAMA", description: "Рамки за легла, крака за маси, огради, навеси и стълбища, изработени от FRAMA в София.", alternates: { canonical: "/proekti" } };
export default function Page() {
  return <Shell><h1 className="sr-only">Проекти на FRAMA</h1><Projects /><BeforeAfter /><Contact /></Shell>;
}
