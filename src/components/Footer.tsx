import { PROJECTS } from "@/data/projects";
import { SERVICE_PAGES } from "@/data/service-pages";
import { SERVICES } from "@/data/services";
import { href, SITE } from "@/lib/site";
import { MotionSwitch } from "./MotionSwitch";

export function Footer({ home }: { home?: boolean }) {
  return (
    <footer className="foot">
      <nav aria-label="Услуги">{SERVICE_PAGES.map((p) => <a key={p.slug} href={href(`/${p.slug}`)}>{SERVICES[p.id]}</a>)}</nav>
      <div>
        <span>{SITE.name}, {SITE.city}</span>
        <a href={SITE.tel}>{SITE.phone}</a>
        {PROJECTS.length > 0 && <a href={href("/proekti")}>Проекти</a>}
        <a href={href("/poveritelnost")}>Поверителност</a>
        <MotionSwitch />
        <a href={home ? "#nachalo" : href("/")}>Към началото</a>
      </div>
    </footer>
  );
}
