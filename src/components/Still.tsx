import { asset } from "@/lib/site";

/** Кадър от 3D сцената на цяла ширина. Телефонът получава свой, изправен кадър, а не изрязан широк. */
export function Still({ src, small, alt, eager }: { src: string; small?: string; alt: string; eager?: boolean }) {
  return (
    <picture className="still">
      <source media="(max-width: 819px) and (min-height: 501px), (max-width: 559px)" srcSet={asset(small ?? src.replace(".webp", "-s.webp"))} />
      <img src={asset(src)} alt={alt} width={1920} height={1200} {...(eager ? { fetchPriority: "high" as const } : { loading: "lazy" as const })} decoding="async" />
    </picture>
  );
}
