import type { MetadataRoute } from "next";
import { PROJECTS } from "@/data/projects";
import { SERVICE_PAGES } from "@/data/service-pages";
import { ORIGIN, route } from "@/lib/site";

export const dynamic = "force-static";
/** Празна, докато няма домейн (NEXT_PUBLIC_SITE_URL) */
export default function sitemap(): MetadataRoute.Sitemap {
  return ORIGIN ? ["/", ...SERVICE_PAGES.map((p) => `/${p.slug}`), ...(PROJECTS.length ? ["/proekti"] : [])].map((p) => ({ url: ORIGIN + route(p) })) : [];
}
