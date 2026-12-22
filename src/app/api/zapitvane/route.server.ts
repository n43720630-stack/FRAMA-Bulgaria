import { createTransport } from "nodemailer";
import { check, EMPTY, LIMIT, serviceName, type Fields } from "@/lib/form";

/**
 * Приема запитването и го праща по имейл. Настройва се с променливи на средата (виж .env.example).
 * Докато те липсват, отговаря с ясна грешка: никога не казва „получихме“, ако нищо не е изпратено.
 */
export const runtime = "nodejs";
const seen = new Map<string, number[]>();
const fail = (status: number, message: string) => Response.json({ message }, { status });
const line = (s: string) => s.replace(/[\r\n]+/g, " ").trim();

/** Истинският вид на файла по първите му байтове, не по името */
function kind(b: Buffer) {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b.subarray(0, 4).toString("latin1") === "\x89PNG") return "png";
  if (b.subarray(0, 4).toString("latin1") === "RIFF" && b.subarray(8, 12).toString("latin1") === "WEBP") return "webp";
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "pdf";
  if (b.subarray(4, 8).toString("latin1") === "ftyp" && /^(hei[cfx]|mif1|msf1)/.test(b.subarray(8, 12).toString("latin1"))) return "heic";
  return null;
}

export async function POST(req: Request) {
  if (+(req.headers.get("content-length") ?? 0) > (LIMIT.files * LIMIT.fileMb + 1) * 1e6) return fail(413, "Файловете са твърде големи.");
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?", now = Date.now(), last = (seen.get(ip) ?? []).filter((t) => now - t < 600_000);
  if (last.length >= 5) return fail(429, "Изпратихте няколко запитвания за кратко. Опитайте пак след 10 минути.");

  let data: FormData;
  try { data = await req.formData(); } catch { return fail(400, "Запитването не се прочете. Опитайте пак."); }
  if (data.get("website")) return Response.json({ ok: true }); /* робот */
  const f = Object.fromEntries((Object.keys(EMPTY) as (keyof Fields)[]).map((k) => [k, String(data.get(k) ?? "").slice(0, LIMIT.text + 1)])) as Fields;
  const errors = check(f);
  if (Object.keys(errors).length) return Response.json({ errors }, { status: 422 });

  const attachments: { filename: string; content: Buffer }[] = [];
  for (const x of data.getAll("files").filter((v): v is File => v instanceof File && v.size > 0)) {
    if (attachments.length >= LIMIT.files || x.size > LIMIT.fileMb * 1e6) return Response.json({ errors: { files: `Най-много ${LIMIT.files} файла по ${LIMIT.fileMb} MB.` } }, { status: 422 });
    const content = Buffer.from(await x.arrayBuffer()), ext = kind(content);
    if (!ext) return Response.json({ errors: { files: "Приемаме снимки и PDF." } }, { status: 422 });
    attachments.push({ filename: `prilozhenie-${attachments.length + 1}.${ext}`, content });
  }

  const { INQUIRY_TO: to, SMTP_HOST: host, SMTP_PORT: port = "465", SMTP_USER: user, SMTP_PASS: pass } = process.env;
  if (!to || !host) { console.error("Формата не е настроена: липсват INQUIRY_TO или SMTP_HOST"); return fail(503, "Формата още не е свързана с имейл и запитването не беше изпратено."); }
  seen.set(ip, [...last, now]); if (seen.size > 5000) seen.clear();
  try {
    await createTransport({ host, port: +port, secure: port === "465", auth: user ? { user, pass } : undefined }).sendMail({
      from: { name: "Сайт FRAMA", address: process.env.INQUIRY_FROM || user || to }, to,
      subject: line(`Запитване: ${serviceName(f.service)}, ${f.name}`),
      text: [`Име: ${line(f.name)}`, `Телефон: ${line(f.phone)}`, `Услуга: ${serviceName(f.service)}`, `Размери: ${line(f.size) || "не са посочени"}`, `Град: ${line(f.city) || "не е посочен"}`, "", f.text.trim() || "Без описание.", "", `Приложени файлове: ${attachments.length}`].join("\n"),
      attachments,
    });
  } catch (e) { console.error("Имейлът не тръгна:", e instanceof Error ? e.message : e); return fail(502, "Запитването не беше изпратено заради проблем с пощата."); }
  return Response.json({ ok: true });
}
