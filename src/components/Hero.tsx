import { asset, SITE } from "@/lib/site";
import { CalmNote } from "./CalmNote";
import { FrameSequence } from "./FrameSequence";
import { HeroSparks } from "./HeroSparks";

export function Hero() {
  return (
    <section id="nachalo" className="hero" aria-label="Начало">
      <div className="hero-media" data-hero-media>
        <picture>
          <source media="(max-aspect-ratio: 17/20)" srcSet={asset("/media/h1/phone/001.webp")} />
          {/* първият кадър е обикновена снимка: вижда се преди скрипта */}
          <img src={asset("/media/h1/desktop/001.webp")} alt="" width={1600} height={900} fetchPriority="high" decoding="async" />
        </picture>
        <FrameSequence />
        <div className="hero-scrim" data-hero-scrim />
        <HeroSparks />
      </div>
      <div className="hero-hold">
        <div className="hero-copy">
          <h1>Стомана по<br />Вашата мярка</h1>
          <p className="mt-6 max-w-[34ch] text-[19px] leading-snug text-mist md:text-[23px]">
            Легла, маси, огради, навеси и стълбища по поръчка. Заваръчни услуги в {SITE.city}.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#zapitvane" className="btn btn-white">Поискайте оферта</a>
            <a href={SITE.tel} className="btn btn-line">Обадете се</a>
          </div>
          <CalmNote />
          <a href="#legla" className="cue" aria-label="Превъртете към първото изделие"><span>Превъртете</span><i aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  );
}
