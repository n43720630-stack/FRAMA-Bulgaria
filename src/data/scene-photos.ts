import { DRAFT } from "@/lib/site";

/**
 * Реална снимка, в която преминава всяка 3D сцена.
 * Сложете файла в /public/images/<папка>/ и попълнете `src`, например "/images/ogradi/ograda-1.webp".
 * Докато `src` е празно, 3D моделът остава на екрана и до него стои само текстът с бутона.
 */
export type ScenePhoto = { src?: string; alt: string };

export const scenePhotos = {
  legla: { alt: "готова рамка за легло, общ план" },
  "masi-stolove": { alt: "маса с метални крака, общ план" },
  ogradi: { alt: "монтирана ограда или порта, общ план" },
  navesi: { alt: "готов навес или конструкция, общ план" },
  stalbishta: { alt: "готово стълбище с парапет, общ план" },
} satisfies Record<string, ScenePhoto>;

export const hasPhoto = (id: keyof typeof scenePhotos) => DRAFT || !!(scenePhotos[id] as ScenePhoto).src;
