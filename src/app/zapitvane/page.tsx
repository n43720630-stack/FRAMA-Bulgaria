import type { Metadata } from "next";
import { Contact } from "@/components/Contact";
import { Shell } from "@/components/Shell";

export const metadata: Metadata = { title: "Запитване за оферта, София | FRAMA", description: "Изпратете размери, снимка или скица и ще Ви се обадим с въпроси и оферта. София, 0877 754 211.", alternates: { canonical: "/zapitvane" } };
export default function Page() { return <Shell><Contact as="h1" /></Shell>; }
