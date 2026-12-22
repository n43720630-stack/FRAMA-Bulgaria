import { SITE } from "@/lib/site";

/** Краят на всяка страница: една покана, да се обадят. На началната стои в първата рамка на 3D портала. */
export function Contact({ home }: { home?: boolean }) {
  return (
    <section id="kontakt" className={home ? "contact contact-home" : "contact"} data-dark aria-labelledby="kontakt-h">
      <div className="contact-in">
        <h2 id="kontakt-h">Кажете ни какво да изработим</h2>
        <p>Размерите и подробностите уточняваме по телефона.</p>
        <a href={SITE.tel} className="btn btn-white call-big"><span>Обадете се</span><b>{SITE.phone}</b></a>
      </div>
    </section>
  );
}
