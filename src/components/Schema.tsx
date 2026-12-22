import { SERVICE_PAGES, type ServicePage } from "@/data/service-pages";
import { ORIGIN, route, SITE } from "@/lib/site";

/** Данни за търсачките. Само това, което знаем: без адрес, работно време и оценки, докато не ги получим. */
export function Schema({ page }: { page?: ServicePage }) {
  const id = `${ORIGIN}/#firma`;
  const firm = {
    "@type": "LocalBusiness", "@id": id, name: SITE.name, telephone: "+359877754211", ...(ORIGIN ? { url: ORIGIN, image: `${ORIGIN}/og.jpg` } : {}),
    address: { "@type": "PostalAddress", addressLocality: SITE.city, addressCountry: "BG" }, areaServed: { "@type": "City", name: SITE.city },
    makesOffer: SERVICE_PAGES.map((p) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: p.h1, ...(ORIGIN ? { url: ORIGIN + route(`/${p.slug}`) } : {}) } })),
  };
  const graph = page ? [firm, { "@type": "Service", name: page.h1, description: page.lead, serviceType: page.h1, areaServed: { "@type": "City", name: SITE.city }, provider: { "@id": id } }] : [firm];
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c") }} />;
}
