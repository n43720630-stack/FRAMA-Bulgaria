import { CallBig } from "./CallBig";
import { Still } from "./Still";

/** Краят на всяка страница: една покана, да се обадят, под името FRAMA от стомана. На началната то е живо 3D, на другите е кадър от него. */
export function Contact({ home }: { home?: boolean }) {
  return (
    <section id="kontakt" className={home ? "contact contact-home" : "contact"} data-dark aria-labelledby="kontakt-h">
      <Still src="/media/static/ime.webp" alt="" />
      <div className="contact-in">
        <h2 id="kontakt-h">Кажете ни какво да изработим</h2>
        <p>Размерите и подробностите уточняваме по телефона.</p>
        <CallBig />
      </div>
    </section>
  );
}
