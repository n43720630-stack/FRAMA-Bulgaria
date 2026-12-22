import type { ServiceId } from "@/data/services";
import { SITE } from "@/lib/site";
import { Footer } from "./Footer";
import { InquiryForm } from "./InquiryForm";

/** На началната страница стои в първата рамка на 3D портала, на другите е обикновена тъмна секция. */
export function Contact({ service, home, as: H = "h2" }: { service?: ServiceId; home?: boolean; as?: "h1" | "h2" }) {
  return (
    <section id="zapitvane" className={home ? "contact contact-home" : "contact"} data-dark aria-labelledby="zapitvane-h">
      <div className="contact-in">
        <div className="contact-say">
          <H id="zapitvane-h">Кажете ни какво да изработим</H>
          <p>Попълнете формата или направо се обадете.</p>
          <div className="contact-call"><a href={SITE.tel} className="btn btn-line tabular-nums">{SITE.phone}</a><a href={SITE.viber} className="btn btn-line">Viber</a></div>
        </div>
        <InquiryForm service={service} />
      </div>
      <Footer home={home} />
    </section>
  );
}
