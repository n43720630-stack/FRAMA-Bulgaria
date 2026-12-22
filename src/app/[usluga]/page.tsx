import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Contact } from "@/components/Contact";
import { Projects } from "@/components/Projects";
import { Schema } from "@/components/Schema";
import { Shell } from "@/components/Shell";
import { SERVICE_PAGES } from "@/data/service-pages";
import { href, ready, SHARE, SITE, still } from "@/lib/site";

export const dynamicParams = false;
export const generateStaticParams = () => SERVICE_PAGES.map((p) => ({ usluga: p.slug }));
type Props = { params: Promise<{ usluga: string }> };
const find = async (params: Props["params"]) => { const { usluga } = await params; return SERVICE_PAGES.find((p) => p.slug === usluga); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params);
  return p ? { title: p.title, description: p.description, alternates: { canonical: `/${p.slug}` }, openGraph: { ...SHARE, title: p.title, description: p.description, url: `/${p.slug}` } } : {};
}

export default async function ServicePage({ params }: Props) {
  const p = await find(params);
  if (!p) notFound();
  return (
    <Shell>
      <section className="lead" data-dark={p.dark || undefined} data-photo={p.slug === "zavarachni-uslugi" || undefined}>
        <div>
          <h1>{p.h1}</h1>
          <p>{p.lead}</p>
          <div className="mt-8 flex flex-wrap gap-3"><a href="#zapitvane" className="btn btn-tone">Поискайте оферта</a><a href={SITE.tel} className="btn btn-line">Обадете се</a></div>
        </div>
        <img {...still(p.image.src)} alt={p.image.alt} width={1560} height={990} fetchPriority="high" />
      </section>
      <section className="need">
        <h2>Какво да ни изпратите</h2>
        <ul>{p.send.map((s) => <li key={s}>{s}</li>)}</ul>
        <div>{p.body.filter(ready).map((b) => <p key={b}>{b}</p>)}{p.scene && <a href={`${href("/")}#${p.scene}`}>Вижте го в 3D</a>}</div>
      </section>
      <Projects only={p.id} heading="Наши проекти" />
      <Contact service={p.id} />
      <Schema page={p} />
    </Shell>
  );
}
