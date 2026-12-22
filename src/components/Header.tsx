import { href, SITE } from "@/lib/site";

export function Header({ home = true }: { home?: boolean }) {
  return (
    <header className="top">
      <a href={home ? "#nachalo" : href("/")} className="mark" aria-label="FRAMA, към началото">FRAMA</a>
      <a href={SITE.tel} className="btn btn-small call-desk">Обадете се <span>{SITE.phone}</span></a>
    </header>
  );
}
