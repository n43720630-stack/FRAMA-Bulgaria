import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Shell } from "@/components/Shell";
import { href } from "@/lib/site";

export const metadata: Metadata = { title: "Няма такава страница | FRAMA" };
export default function NotFound() {
  return (
    <Shell ask={href("/zapitvane")}>
      <section className="lead" data-dark><div><h1>Няма такава страница</h1><p>Адресът е сгрешен или страницата е преместена. Услугите са в списъка долу.</p><div className="mt-8"><a href={href("/")} className="btn btn-tone">Към началото</a></div></div></section>
      <div data-dark className="legal-foot"><Footer /></div>
    </Shell>
  );
}
