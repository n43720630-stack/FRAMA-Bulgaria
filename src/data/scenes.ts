import type { WIPE } from "@/scene/timing";
import type { scenePhotos } from "./scene-photos";

/** Прозорец за текст спрямо началото на сцената: появява се a-b, изчезва c-d */
type Win = readonly [number, number, number, number];
/** Текст върху сцената. Без свое заглавие носи заглавието на сцената. ink = тъмен текст върху светъл свят, lite = светъл върху тъмен. */
export type Say = { title?: string; text: string; win: Win; tone: "ink" | "lite"; top?: boolean; shapes?: boolean; act?: boolean };
export type SceneDef = {
  id: string;
  key: keyof typeof WIPE;
  /** името в менюто по шева */
  label: string;
  title: string;
  says: readonly Say[];
  /** страниците на услугата с повече подробности */
  more: readonly { page: string; label: string }[];
  photo: keyof typeof scenePhotos;
  still: { src: string; alt: string };
  /** фонът на неподвижната картина, когато няма 3D */
  dark?: boolean;
  /** къде спира страницата при избор от менюто, спрямо началото на сцената */
  at: number;
};

export const SCENES: readonly SceneDef[] = [
  {
    id: "legla", at: 4.05, key: "bed", label: "Легла", dark: true, title: "Легло по Вашия размер",
    says: [
      { text: "Стоманена рамка по размерите на Вашия матрак и Вашата стая.", win: [0.6, 0.9, 1.52, 1.68], tone: "ink" },
      { title: "Едно цяло", text: "Профилите се заваряват един за друг в ъглите.", win: [2.88, 3.02, 3.36, 3.5], tone: "lite" },
      { title: "Легло като това?", text: "Обадете се и ни кажете размерите на матрака.", win: [3.72, 3.92, 4.36, 4.52], tone: "lite", act: true },
    ],
    more: [{ page: "/legla", label: "Повече за леглата" }], photo: "legla",
    still: { src: "/media/static/leglo.webp", alt: "3D модел на стоманена рамка за легло в стая с прозорец" },
  },
  {
    id: "masi", at: 1.4, key: "table", label: "Маси и столове", dark: true, title: "Крака за маси и столове",
    says: [{ text: "Изберете форма. Размерите са по Вашия плот.", win: [1.0, 1.2, 2.95, 3.12], tone: "lite", shapes: true, act: true }],
    more: [{ page: "/masi-i-stolove", label: "Повече за масите и столовете" }], photo: "masi-stolove",
    still: { src: "/media/static/masa.webp", alt: "3D модел на маса с метални крака и два стола под лампа" },
  },
  {
    id: "ogradi", at: 1.9, key: "fence", label: "Огради", title: "Огради и порти",
    says: [{ text: "Обадете се и ни кажете дължината, височината и броя на портите.", win: [1.35, 1.6, 2.45, 2.6], tone: "ink", act: true }],
    more: [{ page: "/ogradi-i-porti", label: "Повече за оградите и портите" }], photo: "ogradi",
    still: { src: "/media/static/ograda.webp", alt: "3D модел на метална ограда с вертикални профили и дълги сенки" },
  },
  {
    id: "navesi", at: 1.8, key: "structure", label: "Навеси", title: "Конструкции и навеси",
    says: [{ text: "Ламелите пазят сянка, докато слънцето се мести.", win: [1.25, 1.5, 2.32, 2.46], tone: "ink", act: true }],
    more: [{ page: "/navesi", label: "Повече за навесите" }, { page: "/metalni-konstrukcii", label: "Повече за конструкциите" }], photo: "navesi",
    still: { src: "/media/static/naves.webp", alt: "3D модел на навес с шест колони и ламели, които хвърлят сянка" },
  },
  {
    id: "stalbishta", at: 1.5, key: "stairs", label: "Стълбища", dark: true, title: "Стълбища и парапети",
    says: [{ text: "Стъпало по стъпало, до височината на Вашия етаж.", win: [0.95, 1.2, 1.74, 1.9], tone: "lite", act: true }],
    more: [{ page: "/stalbishta-i-parapeti", label: "Повече за стълбищата" }], photo: "stalbishta",
    still: { src: "/media/static/stalbishte.webp", alt: "3D модел на метално стълбище с парапет" },
  },
];
/** Трите глагола се случват върху самия екран: той се реже, заварява и шлифова */
export const PAUSE = ["Режем,", "заваряваме,", "шлифоваме."] as const;
