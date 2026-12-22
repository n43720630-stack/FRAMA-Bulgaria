import type { NextConfig } from "next";

/** PREVIEW=1 = копие за преглед, PAGES=1 = сайт без сървър за GitHub Pages; обикновеният build е за хостинг с Node.js. */
const pages = process.env.PAGES === "1", preview = process.env.PREVIEW === "1" || pages;

const config: NextConfig = {
  reactStrictMode: true,
  /* scripts/zip.sh: всяка страница е папка с index.html, така сайтът тръгва на всеки хостинг без настройки */
  trailingSlash: process.env.NEXT_PUBLIC_SLASH === "1",
  ...(preview ? {} : {
    async headers() {
      return [
        /* кадри, видео и текстури: при второ посещение не се теглят наново */
        { source: "/media/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
        { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }] },
      ];
    },
  }),
  ...(preview ? { output: "export", images: { unoptimized: true }, distDir: pages ? ".next-pages" : ".next-preview", ...(pages ? { basePath: process.env.NEXT_PUBLIC_BASE } : {}) } : {}),
};
export default config;
