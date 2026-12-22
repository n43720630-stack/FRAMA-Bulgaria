import { SITE } from "@/lib/site";

export function CallBar() {
  return (
    <nav className="callbar" aria-label="Бърза връзка">
      <a href={SITE.tel}>Обадете се</a>
      <a href={SITE.viber}>Viber</a>
    </nav>
  );
}
