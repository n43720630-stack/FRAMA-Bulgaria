import { href, SITE } from "@/lib/site";

export function Header({ home = true, ask = "#zapitvane" }: { home?: boolean; ask?: string }) {
  return (
    <header className="top">
      <a href={home ? "#nachalo" : href("/")} className="mark" aria-label="FRAMA, към началото">FRAMA</a>
      <div className="flex items-center gap-6">
        <a href={SITE.tel} className="phone font-bold tabular-nums">{SITE.phone}</a>
        <a href={ask} className="btn btn-small">Поискайте оферта</a>
      </div>
    </header>
  );
}
