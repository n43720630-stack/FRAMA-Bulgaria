import { DRAFT } from "@/lib/site";
import type { ServiceId } from "./services";

/**
 * Завършени проекти. Един запис = един проект; снимките са в /public/images/<папка>/.
 * Проект без нито една снимка (`src`) не се показва на пуснатия сайт. Галерията се появява сама с първия готов запис.
 * Данните в [скоби] чакат истинските.
 */
export type ProjectPhoto = { src?: string; alt: string };
export type Project = { id: string; title: string; service: ServiceId; city: string; size: string; photos: ProjectPhoto[] };

const ALL: Project[] = [
  { id: "leglo-1", title: "[Рамка за легло]", service: "legla", city: "[град]", size: "[размери]", photos: [{ alt: "готова рамка за легло, общ план" }, { alt: "заварен ъгъл на рамката, отблизо" }] },
  { id: "ograda-1", title: "[Ограда]", service: "ogradi", city: "[град]", size: "[размери]", photos: [{ alt: "монтирана ограда, по дължината" }, { alt: "детайл на ограда" }] },
  { id: "masa-1", title: "[Крака за маса]", service: "masi-stolove", city: "[град]", size: "[размери]", photos: [{ alt: "маса с метални крака" }, { alt: "краката отблизо" }] },
  { id: "naves-1", title: "[Навес]", service: "navesi", city: "[град]", size: "[размери]", photos: [{ alt: "готов навес в двор" }, { alt: "връзка между колона и греда" }] },
  { id: "stalbi-1", title: "[Стълбище с парапет]", service: "stalbishta", city: "[град]", size: "[размери]", photos: [{ alt: "стълбище с парапет, общ план" }, { alt: "парапет отблизо" }] },
  { id: "porta-1", title: "[Порта]", service: "ogradi", city: "[град]", size: "[размери]", photos: [{ alt: "порта, затворена" }, { alt: "панта или брава, отблизо" }] },
  { id: "konstr-1", title: "[Метална конструкция]", service: "konstrukcii", city: "[град]", size: "[размери]", photos: [{ alt: "конструкция по време на монтаж" }, { alt: "готова конструкция" }] },
];

export const PROJECTS = ALL.filter((p) => DRAFT || p.photos.some((x) => x.src));

/** Преди и след: появява се, когато има и двете снимки. Само истински снимки от едно и също място, снети от една и съща точка. */
export const BEFORE_AFTER: { title: string; before: ProjectPhoto; after: ProjectPhoto } = {
  title: "[Какво и къде]",
  before: { alt: "мястото преди монтажа" },
  after: { alt: "същото място с готовото изделие" },
};
export const HAS_BEFORE_AFTER = !!(BEFORE_AFTER.before.src && BEFORE_AFTER.after.src);

/** Плъзгачът без снимки: един и същ 3D модел като чертеж и като готово изделие. Не е снимка на изпълнен проект. */
export const DRAWING = {
  before: { src: "/media/chertezh/chertezh.webp", alt: "чертеж на рамка за легло с размери 1600 на 2000 на 950 мм" },
  after: { src: "/media/chertezh/gotovo.webp", alt: "3D модел на същата рамка, черен мат" },
};
