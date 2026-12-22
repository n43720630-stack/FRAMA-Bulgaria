import type { WIPE } from "@/scene/timing";
import type { ServiceId } from "./services";
import type { scenePhotos } from "./scene-photos";

/** Прозорец за текст спрямо началото на сцената: появява се a-b, изчезва c-d */
type Win = readonly [number, number, number, number];
export type SceneDef = {
  id: string;
  key: keyof typeof WIPE;
  /** името в менюто по шева */
  label: string;
  dark?: boolean;
  /** заглавието стои пред стоманата, когато през него минават много профили */
  over?: boolean;
  title: readonly [string, string];
  titleWin: Win;
  beats: readonly { title?: string; text: string; win: Win; shapes?: boolean }[];
  last: { title: string; text: string };
  service: ServiceId;
  photo: keyof typeof scenePhotos;
  still: { src: string; alt: string };
  /** къде спира страницата при избор от менюто, спрямо началото на сцената */
  at: number;
};

export const SCENES: readonly SceneDef[] = [
  {
    id: "legla", at: 1.7, key: "bed", label: "Легла", title: ["Легло по", "Вашия размер"], titleWin: [0.34, 0.82, 2.02, 2.25],
    beats: [
      { text: "Стоманена рамка по размерите на Вашия матрак и Вашата стая.", win: [0.62, 0.86, 1.2, 1.32] },
      { text: "Вие избирате ширина, дължина и височина.", win: [1.36, 1.52, 1.96, 2.1] },
      { title: "Едно цяло", text: "Профилите се заваряват един за друг в ъглите.", win: [2.22, 2.36, 2.62, 2.76] },
    ],
    last: { title: "Легло като това?", text: "Изпратете ни размерите или скица. Ще Ви се обадим с въпроси и оферта." },
    service: "legla", photo: "legla",
    still: { src: "/media/static/leglo.webp", alt: "3D модел на стоманена рамка за легло с размери 1600 на 2000 мм" },
  },
  {
    id: "masi", at: 1.25, key: "table", label: "Маси и столове", dark: true, title: ["Крака за маси", "и столове"], titleWin: [0.5, 0.98, 2.55, 2.78],
    beats: [{ text: "Изберете форма. Размерите са по Вашия плот.", win: [0.95, 1.15, 2.6, 2.78], shapes: true }],
    last: { title: "Крака като тези?", text: "Кажете ни размера на плота и формата. Ще Ви се обадим с въпроси и оферта." },
    service: "masi-stolove", photo: "masi-stolove",
    still: { src: "/media/static/masa.webp", alt: "3D модел на маса с метални крака и два стола" },
  },
  {
    id: "ogradi", at: 1.75, key: "fence", label: "Огради", title: ["Огради", "и порти"], titleWin: [0.42, 0.9, 1.9, 2.1],
    beats: [
      { text: "Вертикалите застават една по една, на равни разстояния.", win: [0.7, 0.9, 1.3, 1.42] },
      { text: "Дължината и височината са по Вашия имот.", win: [1.48, 1.62, 1.95, 2.08] },
    ],
    last: { title: "Ограда като тази?", text: "Кажете ни дължината, височината и броя на портите. Ще Ви се обадим с въпроси и оферта." },
    service: "ogradi", photo: "ogradi",
    still: { src: "/media/static/ograda.webp", alt: "3D модел на метална ограда с вертикални профили" },
  },
  {
    id: "navesi", at: 2.02, key: "structure", label: "Навеси", title: ["Конструкции", "и навеси"], titleWin: [0.85, 1.3, 2.15, 2.35],
    beats: [
      { text: "Колоните се издигат, гредите лягат върху тях.", win: [1.0, 1.2, 1.55, 1.68] },
      { text: "Ламелите пазят сянка, докато слънцето се мести.", win: [1.75, 1.9, 2.2, 2.33] },
    ],
    last: { title: "Навес като този?", text: "Изпратете ни размерите и снимка на мястото. Ще Ви се обадим с въпроси и оферта." },
    service: "navesi", photo: "navesi",
    still: { src: "/media/static/naves.webp", alt: "3D модел на навес с шест колони и ламели" },
  },
  {
    id: "stalbishta", at: 1.15, key: "stairs", label: "Стълбища", dark: true, over: true, title: ["Стълбища", "и парапети"], titleWin: [0.42, 0.88, 1.32, 1.52],
    beats: [
      { text: "Стъпало по стъпало, до височината на Вашия етаж.", win: [0.7, 0.9, 1.28, 1.42] },
      { text: "Парапетът следва наклона на стълбището.", win: [1.55, 1.7, 2.08, 2.2] },
    ],
    last: { title: "Стълбище като това?", text: "Кажете ни височината между етажите. Ще Ви се обадим с въпроси и оферта." },
    service: "stalbishta", photo: "stalbishta",
    still: { src: "/media/static/stalbishte.webp", alt: "3D модел на метално стълбище с парапет" },
  },
];
export const PAUSE = "Режем, заваряваме, шлифоваме.";
