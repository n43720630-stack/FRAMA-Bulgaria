"use client";
import { useEffect, useId, useRef, useState } from "react";
import { SERVICES, type ServiceId } from "@/data/services";
import { asText, check, EMPTY, FILE_TYPES, LIMIT, type Fields } from "@/lib/form";
import { setInquiry, useInquiry } from "@/lib/inquiry";
import { href, NO_SERVER, SITE } from "@/lib/site";

type Status = { kind: "idle" | "busy" | "ok" } | { kind: "fail"; text: string } | { kind: "own"; via: "viber" | "sms"; copied: boolean };

/** Снимките от телефон се смаляват преди изпращане: по-бързо при слаба мрежа */
async function shrink(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 700_000) return file;
  try {
    const img = await createImageBitmap(file, { imageOrientation: "from-image" }), k = Math.min(1, 1800 / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); img.close();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file;
  } catch { return file; }
}

export function InquiryForm({ service }: { service?: ServiceId }) {
  const picked = useInquiry(), id = useId(), form = useRef<HTMLFormElement>(null), done = useRef<HTMLDivElement>(null);
  const [f, setF] = useState<Fields>({ ...EMPTY, service: service ?? "" }), [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState<Partial<Record<keyof Fields | "files", string>>>({}), [status, setStatus] = useState<Status>({ kind: "idle" });

  /* изборът от сцените и конфигуратора попълва услугата, размерите и описанието, без да трие написаното */
  const auto = useRef({ size: "", text: "" });
  useEffect(() => {
    if (!picked.service) return;
    const note = picked.note ? picked.note[0].toUpperCase() + picked.note.slice(1) + "." : "", was = auto.current;
    auto.current = { size: picked.size ?? "", text: note };
    setF((o) => ({ ...o, service: picked.service!, size: !o.size || o.size === was.size ? picked.size ?? "" : o.size, text: !o.text || o.text === was.text ? note : o.text }));
    setErr((e) => ({ ...e, service: undefined }));
  }, [picked]);

  /* на телефон съобщението е под екрана: показваме го */
  const alertBox = useRef<HTMLDivElement>(null);
  useEffect(() => { if (status.kind === "fail" || status.kind === "own") alertBox.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [status]);

  const set = (k: keyof Fields) => (e: { target: { value: string } }) => { setF((o) => ({ ...o, [k]: e.target.value })); if (err[k]) setErr((o) => ({ ...o, [k]: undefined })); };
  const blur = (k: keyof Fields) => () => { if (f[k]) setErr((o) => ({ ...o, [k]: check(f)[k] })); };
  const add = (list: FileList | null) => {
    const next = [...files], bad: string[] = [];
    for (const x of list ?? []) {
      if (!FILE_TYPES.includes(x.type) && !/\.(jpe?g|png|webp|hei[cf]|pdf)$/i.test(x.name)) bad.push(`${x.name}: приемаме снимки и PDF.`);
      else if (x.size > LIMIT.fileMb * 1e6 && !/^image\/(jpeg|png|webp)$/.test(x.type)) bad.push(`${x.name}: файлът е над ${LIMIT.fileMb} MB.`);
      else if (next.length >= LIMIT.files) { bad.push(`Най-много ${LIMIT.files} файла.`); break; }
      else next.push(x);
    }
    setFiles(next); setErr((o) => ({ ...o, files: bad.join(" ") || undefined }));
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const bad = check(f); setErr(bad);
    const first = (Object.keys(bad) as (keyof Fields)[])[0];
    if (first) { form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }
    setStatus({ kind: "busy" });
    try {
      const d = new FormData();
      (Object.keys(f) as (keyof Fields)[]).forEach((k) => d.set(k, f[k]));
      d.set("website", new FormData(form.current!).get("website") ?? "");
      for (const x of await Promise.all(files.map(shrink))) d.append("files", x);
      const r = await fetch("/api/zapitvane", { method: "POST", body: d }), j = await r.json().catch(() => ({}));
      if (r.ok) { setStatus({ kind: "ok" }); setInquiry({}); requestAnimationFrame(() => done.current?.focus()); return; }
      if (j.errors) { setErr(j.errors); setStatus({ kind: "idle" }); return; }
      setStatus({ kind: "fail", text: j.message ?? "Запитването не беше изпратено. Опитайте пак след малко." });
    } catch { setStatus({ kind: "fail", text: "Няма връзка с интернет и запитването не беше изпратено. Написаното е запазено тук." }); }
  };

  /* без сървър: съобщението се подрежда тук, а посетителят го праща от своя телефон */
  const own = (via: "viber" | "sms") => async () => {
    const bad = check(f); setErr(bad);
    const first = (Object.keys(bad) as (keyof Fields)[])[0];
    if (first) { form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }
    const text = asText(f), q = encodeURIComponent(text);
    const copied = await navigator.clipboard?.writeText(text).then(() => true, () => false) ?? false;
    setStatus({ kind: "own", via, copied });
    window.location.href = via === "sms" ? `sms:${SITE.tel.slice(4)}?body=${q}` : `${SITE.viber}&draft=${q}`;
  };
  const copy = async () => { const ok = await navigator.clipboard?.writeText(asText(f)).then(() => true, () => false) ?? false; if (status.kind === "own") setStatus({ ...status, copied: ok }); };

  if (status.kind === "ok")
    return (
      <div className="form-done" ref={done} tabIndex={-1} role="status">
        <h3>Получихме запитването</h3>
        <p>Ще Ви се обадим на {f.phone}. Ако бързате, наберете {SITE.phone}.</p>
        <button type="button" className="btn btn-line" onClick={() => { setF({ ...EMPTY, name: f.name, phone: f.phone }); setFiles([]); setStatus({ kind: "idle" }); }}>Ново запитване</button>
      </div>
    );

  const field = (k: keyof Fields, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div className={`field f-${k}`}>
      <label htmlFor={id + k}>{label}{extra.required ? "" : <small> по желание</small>}</label>
      <input id={id + k} name={k} value={f[k]} onChange={set(k)} onBlur={blur(k)} aria-invalid={!!err[k]} aria-describedby={err[k] ? id + k + "e" : undefined} {...extra} />
      {err[k] && <p className="field-err" id={id + k + "e"}>{err[k]}</p>}
    </div>
  );
  return (
    <form ref={form} className="form" onSubmit={NO_SERVER ? (e) => { e.preventDefault(); void own("viber")(); } : send} noValidate aria-label="Запитване">
      {field("name", "Име", { required: true, autoComplete: "name" })}
      {field("phone", "Телефон", { required: true, type: "tel", inputMode: "tel", autoComplete: "tel" })}
      <div className="field f-service">
        <label htmlFor={id + "service"}>Услуга</label>
        <select id={id + "service"} name="service" required value={f.service} onChange={set("service")} aria-invalid={!!err.service} aria-describedby={err.service ? id + "se" : undefined}>
          <option value="" disabled>Изберете</option>
          {Object.entries(SERVICES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        {err.service && <p className="field-err" id={id + "se"}>{err.service}</p>}
      </div>
      {field("size", "Размери", { placeholder: "например 160 × 200 см" })}
      {field("city", "Град", { autoComplete: "address-level2" })}
      <div className="field f-text">
        <label htmlFor={id + "text"}>Описание<small> по желание</small></label>
        <textarea id={id + "text"} name="text" rows={3} value={f.text} onChange={set("text")} aria-invalid={!!err.text} />
        {err.text && <p className="field-err">{err.text}</p>}
      </div>
      {!NO_SERVER && <div className="field f-files">
        <label className="drop" htmlFor={id + "files"} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); add(e.dataTransfer.files); }}>
          <input id={id + "files"} type="file" accept="image/*,application/pdf" multiple onChange={(e) => { add(e.target.files); e.target.value = ""; }} aria-describedby={err.files ? id + "fe" : undefined} />
          <span><b>Прикачете снимка или скица</b><small>До {LIMIT.files} файла, снимки или PDF</small></span>
        </label>
        {files.length > 0 && <ul>{files.map((x, i) => <li key={x.name + i}><span>{x.name}</span><button type="button" onClick={() => setFiles(files.filter((_, n) => n !== i))} aria-label={`Махни ${x.name}`}>Махни</button></li>)}</ul>}
        {err.files && <p className="field-err" id={id + "fe"} role="alert">{err.files}</p>}
      </div>}
      {/* капан за роботи: хората не го виждат */}
      <input className="trap" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      {NO_SERVER ? (
        <div className="form-end">
          {/* type="button": в някои вградени рамки браузърът спира submit */}
          <button type="button" className="btn btn-white" onClick={own("viber")}>Изпратете във Viber</button>
          <button type="button" className="btn btn-line" onClick={own("sms")}>Изпратете като SMS</button>
          <p className="wide">Съобщението се подрежда на Вашето устройство и го изпращате Вие. Снимка или скица добавете в чата.</p>
        </div>
      ) : (
        <div className="form-end">
          <button type="submit" className="btn btn-white" disabled={status.kind === "busy"}>{status.kind === "busy" ? "Изпращаме…" : "Изпратете запитването"}</button>
          <p>Ползваме данните само за да Ви отговорим. <a href={href("/poveritelnost")}>Поверителност</a></p>
        </div>
      )}
      <div role="alert" ref={alertBox}>{status.kind === "own" && (
        <div className="form-own">
          <h3>Остава да го изпратите</h3>
          <p>{status.via === "viber" ? "Отваряме Viber с нашия номер." : "Отваряме съобщенията с готов текст."} {status.copied ? "Текстът е и копиран: ако чатът е празен, задръжте пръст в полето и го поставете." : "Ако чатът е празен, копирайте текста оттук."}</p>
          <pre>{asText(f)}</pre>
          <div><button type="button" className="btn btn-ink" onClick={copy}>{status.copied ? "Копирано" : "Копирайте текста"}</button><a className="btn btn-line" href={SITE.tel}>Обадете се</a></div>
        </div>
      )}{status.kind === "fail" && <p className="form-fail">{status.text} Може и да се обадите на <a href={SITE.tel}>{SITE.phone}</a> или да пишете във <a href={SITE.viber}>Viber</a>.</p>}</div>
    </form>
  );
}
