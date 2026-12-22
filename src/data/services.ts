/** Услугите, както се избират във формата */
export const SERVICES = {
  "zavarachni-uslugi": "Заваръчни услуги",
  legla: "Стоманени рамки за легла",
  "masi-stolove": "Крака за маси и столове",
  ogradi: "Огради и порти",
  konstrukcii: "Метални конструкции",
  navesi: "Навеси",
  stalbishta: "Стълбища и парапети",
} as const;
export type ServiceId = keyof typeof SERVICES;
