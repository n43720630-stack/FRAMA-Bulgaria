export const SITE = {
  name: "FRAMA",
  city: "София",
  phone: "0877\u00a0754\u00a0211",
  tel: "tel:+359877754211",
  viber: "viber://chat?number=%2B359877754211",
};
/** Пътища към файлове в /public. NEXT_PUBLIC_BASE се ползва само за статичното копие. */
export const asset = (path: string) => `${process.env.NEXT_PUBLIC_BASE ?? ""}${path}`;
/** Връзка към друга страница. В статичното копие страниците са отделни .html файлове. */
export const href = (path: string) => (process.env.NEXT_PUBLIC_BASE ? (path === "/" ? "./index.html" : `.${path}.html`) : path);
/** Адресът на сайта; докато няма домейн, е празен */
export const ORIGIN = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
/** Снимките от /media/static имат и половин размер за телефон */
export const still = (path: string) => ({ src: asset(path), ...(path.includes("/static/") ? { srcSet: `${asset(path.replace(".webp", "-s.webp"))} 780w, ${asset(path)} 1560w`, sizes: "(min-width: 900px) 52vw, 92vw" } : {}) });
/** Общото за картичката при споделяне; всяка страница добавя своето заглавие */
export const SHARE = { type: "website" as const, locale: "bg_BG", siteName: "FRAMA", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "FRAMA: стомана по Вашата мярка" }] };
