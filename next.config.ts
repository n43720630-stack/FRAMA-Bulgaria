import type { NextConfig } from "next";

/** PREVIEW=1 прави статично копие за преглед; обикновеният build остава сървърен заради формата. */
const preview = process.env.PREVIEW === "1";

const config: NextConfig = {
  reactStrictMode: true,
  /* *.server.ts са сървърните адреси (формата): в статичното копие ги няма */
  pageExtensions: preview ? ["tsx", "ts"] : ["server.ts", "tsx", "ts"],
  ...(preview ? {} : {
    async headers() {
      return [
        /* кадри, видео и текстури: при второ посещение не се теглят наново */
        { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
        { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }] },
      ];
    },
  }),
  ...(preview ? { output: "export", images: { unoptimized: true }, distDir: ".next-preview" } : {}),
};
export default config;
