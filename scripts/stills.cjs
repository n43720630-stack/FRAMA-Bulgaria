/*
 * Неподвижните картини в public/media/static: кадри от самите 3D сцени, без текста върху тях.
 *   npx next dev -p 3101      (в друг прозорец)
 *   node scripts/stills.cjs desk leglo masa     или     node scripts/stills.cjs phone
 *   node scripts/stills.cjs og                  картинката при споделяне, 1200 x 630
 * Иска Playwright. После PNG файловете се превръщат в WebP.
 */
const { chromium } = require("playwright");
const URL = process.env.URL || "http://localhost:3101/", OUT = process.env.OUT || ".";
/** секция, момент от сценария, момент за камерата */
const SHOTS = { leglo: ["bed", 4.05], masa: ["table", 1.5], ograda: ["fence", 1.95], naves: ["structure", 1.85], stalbishte: ["stairs", 1.62, 1.35], delba: ["bed", 2.22], ime: ["sign", 1.7] };
const [mode = "desk", ...names] = process.argv.slice(2), phone = mode === "phone", og = mode === "og"; if (og) names.push("delba");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const c = await b.newContext({ viewport: og ? { width: 1200, height: 630 } : phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: og ? 1 : phone ? 2 : 1.5, isMobile: phone, hasTouch: phone });
  const p = await c.newPage(); await p.goto(URL); await p.waitForSelector("html[data-ready]", { timeout: 40000 }); await p.waitForTimeout(6000);
  await p.addStyleTag({ content: ".top,.seam,.say,.spin-hint,.callbar,nextjs-portal,.verbs,.contact{visibility:hidden!important}" });
  if (og) await p.evaluate(() => {
    const e = document.createElement("div"); e.innerHTML = "<b>FRAMA</b><span>Стомана по<br>Вашата мярка</span>"; document.body.append(e);
    e.style.cssText = "position:fixed;z-index:99;inset:0;padding:44px 56px;display:flex;flex-direction:column;justify-content:space-between;color:#fff;font-family:var(--font-display);font-weight:800;line-height:.9";
    e.firstChild.style.fontSize = "64px"; e.lastChild.style.fontSize = "92px"; e.lastChild.style.textShadow = "0 2px 24px #000";
  });
  for (const n of names.length ? names : Object.keys(SHOTS)) {
    const [key, at, cam] = SHOTS[n];
    await p.evaluate(([key, at, cam]) => {
      const s = window.frama, t = s.track[[...document.querySelectorAll("[data-key]")].findIndex((e) => e.dataset.key === key)];
      s.cam = cam === undefined ? null : t.from + cam; scrollTo(0, t.top + (at / t.len) * t.px);
    }, [key, at, cam]);
    await p.waitForTimeout(4000);
    /* името се снима, докато по него минава топлината */
    if (n === "ime") { await p.evaluate(() => window.dispatchEvent(new Event("frama:wave"))); await p.waitForTimeout(+(process.env.WAVE || 1500)); }
    await p.screenshot({ path: `${OUT}/${og ? "og" : n}${phone ? "-s" : ""}.png` });
  }
  await b.close();
})().catch((e) => { console.error(e.message.split("\n")[0]); process.exit(1); });
