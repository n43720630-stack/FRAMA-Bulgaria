import type { ScenePhoto } from "@/data/scene-photos";
import { asset } from "@/lib/site";

export function Photo({ photo, className = "" }: { photo: ScenePhoto; className?: string }) {
  return (
    <figure className={`photo ${className}`} data-photo>
      {photo.src ? <img src={asset(photo.src)} alt={photo.alt} loading="lazy" decoding="async" /> : <div className="photo-slot"><span>Снимка: [{photo.alt}]</span></div>}
    </figure>
  );
}
