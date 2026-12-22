import { SERVICES, type ServiceId } from "@/data/services";

/** Едни и същи правила в браузъра и на сървъра */
export type Fields = { name: string; phone: string; service: string; size: string; city: string; text: string };
export const LIMIT = { files: 3, fileMb: 8, text: 3000 };
export const EMPTY: Fields = { name: "", phone: "", service: "", size: "", city: "", text: "" };

export function check(f: Fields): Partial<Record<keyof Fields, string>> {
  const e: Partial<Record<keyof Fields, string>> = {}, digits = f.phone.replace(/\D/g, "");
  if (f.name.trim().length < 2) e.name = "Напишете името си, за да знаем кого да търсим.";
  if (!digits) e.phone = "Напишете телефон, на който да Ви се обадим.";
  else if (digits.length < 8 || digits.length > 15 || /[^\d\s()+\-./]/.test(f.phone)) e.phone = "Телефонът изглежда непълен. Пример: 0888 123 456.";
  if (!(f.service in SERVICES)) e.service = "Изберете услуга.";
  if (f.text.length > LIMIT.text) e.text = `Описанието е твърде дълго. Най-много ${LIMIT.text} знака.`;
  return e;
}
export const serviceName = (id: string) => SERVICES[id as ServiceId] ?? id;
/** Запитването като обикновен текст: за Viber и SMS, когато сайтът няма сървър */
export const asText = (f: Fields) => [
  `Запитване от сайта: ${serviceName(f.service)}`,
  f.size.trim() && `Размери: ${f.size.trim()}`,
  f.city.trim() && `Град: ${f.city.trim()}`,
  f.text.trim(),
  `${f.name.trim()}, ${f.phone.trim()}`,
].filter(Boolean).join("\n");
export const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];
