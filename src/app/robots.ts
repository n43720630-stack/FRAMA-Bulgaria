import type { MetadataRoute } from "next";
import { ORIGIN } from "@/lib/site";

export const dynamic = "force-static";
/** Докато няма домейн, сайтът не се индексира, за да не влезе пробен адрес в Google */
export default function robots(): MetadataRoute.Robots {
  return ORIGIN ? { rules: { userAgent: "*", allow: "/", disallow: "/api/" }, sitemap: `${ORIGIN}/sitemap.xml` } : { rules: { userAgent: "*", disallow: "/" } };
}
