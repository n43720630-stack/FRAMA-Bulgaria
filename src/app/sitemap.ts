import type { MetadataRoute } from "next";
import { SERVICE_PAGES } from "@/data/service-pages";
import { ORIGIN } from "@/lib/site";

export const dynamic = "force-static";
/** Празна, докато няма домейн (NEXT_PUBLIC_SITE_URL) */
export default function sitemap(): MetadataRoute.Sitemap {
  return ORIGIN ? ["", ...SERVICE_PAGES.map((p) => `/${p.slug}`), "/proekti", "/zapitvane"].map((p) => ({ url: ORIGIN + p })) : [];
}
