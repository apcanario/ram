// npm run smoke (docs/SPEC.md section 12): Playwright against www/ at 360x740 with the demo seed.
// S1 cases: no horizontal overflow on any screen; the three tabs and Settings open; the bundled fonts are the ones
// rendered (SHŌMEN, Tomás); no parked title and no number next to "parked" on Today or the Plan board; the look
// (no radius, no shadow, only the palette, 44 px targets, shrink-to-fit floor); the API key field only in the APK
// and never in a backup; a baseline edit survives a reload and Paste backup brings the old name back.
// Writes 720 px screenshots (360 css px at 2x) to portfolio/shots/.
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SHOTS = `${ROOT}portfolio/shots/`;
const seed = JSON.parse(readFileSync(`${ROOT}tools/seed-demo.json`, "utf8"));
const parkedTitles = seed.tasks.map((t) => t.title);
const KEY = "test-key-not-real";

let failures = 0;
const ok = (cond, what) => {
  console.log(`${cond ? "ok  " : "FAIL"} ${what}`);
  if (!cond) failures++;
};

async function launch() {
  const tries = [
    process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : null,
    {},
    { channel: "chrome" },
  ].filter(Boolean);
  let last;
  for (const opts of tries) {
    try {
      return await chromium.launch(opts);
    } catch (err) {
      last = err;
    }
  }
  throw last;
}

const server = await serve(0);
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await launch();

async function newPage({ native = false } = {}) {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  if (native) await context.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
  const page = await context.newPage();
  page.outside = [];
  page.errors = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(BASE)) page.outside.push(r.url());
  });
  page.on("pageerror", (e) => page.errors.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") page.errors.push(m.text()); });
  page.on("dialog", (d) => {
    page.lastDialog = d.message();
    d.accept();
  });
  await page.goto(BASE);
  await page.waitForSelector("body[data-ready='1']");
  return { context, page };
}

async function loadSeed(page) {
  await page.evaluate(async (data) => {
    const { openStore } = await import("./js/store.js");
    const s = await openStore();
    const r = await s.importBackup(data);
    s.close();
    if (!r.ok) throw new Error(r.reason);
  }, seed);
  await page.reload();
  await page.waitForSelector("body[data-ready='1']");
}

/** Every visible element inside the 360 px width, and nothing scrolls sideways. */
async function noOverflow(page, where) {
  const r = await page.evaluate(() => {
    const W = document.documentElement.clientWidth;
    const bad = [];
    for (const e of document.querySelectorAll("body *")) {
      const b = e.getBoundingClientRect();
      if (b.width === 0 && b.height === 0) continue;
      if (b.right > W + 0.5 || b.left < -0.5) bad.push(`${e.tagName}.${e.className}#${e.id} ${Math.round(b.left)}..${Math.round(b.right)}`);
    }
    const scrollers = [document.documentElement, document.body, ...document.querySelectorAll(".view, .sheet")];
    for (const s of scrollers) if (s.scrollWidth > s.clientWidth + 0.5) bad.push(`scrolls: ${s.tagName}.${s.className}#${s.id}`);
    return bad;
  });
  ok(r.length === 0, `${where}: no horizontal overflow${r.length ? ` (${r.slice(0, 4).join("; ")})` : ""}`);
}

/** Section 11 on what is on screen: palette only, no radius or shadow, 44 px targets, fitted text >= 12 px. */
async function look(page, where) {
  const r = await page.evaluate(() => {
    const ALLOWED = new Set(["rgb(241, 233, 218)", "rgb(11, 11, 11)", "rgb(182, 219, 63)", "rgb(255, 143, 128)", "rgb(169, 139, 240)",
      "rgb(90, 167, 242)", "rgb(242, 80, 63)", "rgb(255, 194, 51)", "rgb(63, 208, 172)", "rgba(0, 0, 0, 0)"]);
    const bad = [];
    const visible = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
    for (const e of document.querySelectorAll("body *")) {
      if (!visible(e)) continue;
      const cs = getComputedStyle(e);
      const name = `${e.tagName}#${e.id}.${e.className}`;
      for (const p of ["color", "background-color", "border-top-color"]) if (!ALLOWED.has(cs[p])) bad.push(`${name} ${p} ${cs[p]}`);
      if (cs.borderTopLeftRadius !== "0px" || cs.borderBottomRightRadius !== "0px") bad.push(`${name} radius`);
      if (cs.boxShadow !== "none" || cs.textShadow !== "none") bad.push(`${name} shadow`);
      if (cs.backgroundImage !== "none") bad.push(`${name} background image`);
      if (e.matches("button, input, textarea, [role=tab]")) {
        const b = e.getBoundingClientRect();
        if (b.height < 43.5 || b.width < 43.5) bad.push(`${name} target ${Math.round(b.width)}x${Math.round(b.height)}`);
      }
      if (e.classList.contains("fit") && parseFloat(cs.fontSize) < 12) bad.push(`${name} font ${cs.fontSize}`);
    }
    return bad;
  });
  ok(r.length === 0, `${where}: the look${r.length ? ` (${r.slice(0, 4).join("; ")})` : ""}`);
}

/** Rule 2: no parked title, and no number next to the word "parked". */
async function nothingParked(page, selector, where) {
  const text = await page.locator(selector).innerText();
  const shown = parkedTitles.filter((t) => text.includes(t));
  ok(shown.length === 0, `${where}: no parked title${shown.length ? ` (${shown.join(", ")})` : ""}`);
  ok(!/\d\s*parked|parked\s*[·:(]?\s*\d/i.test(text), `${where}: no number next to "parked"`);
}

async function tab(page, name) {
  await page.click(`#tab-${name}`);
  await page.waitForSelector(`#view-${name}:not([hidden])`);
  ok(await page.locator(`#tab-${name}`).getAttribute("aria-selected") === "true", `${name} tab opens`);
  await page.evaluate(() => document.fonts.ready);
}

const shot = (page, name) => page.screenshot({ path: `${SHOTS}${name}.png` });

try {
  mkdirSync(SHOTS, { recursive: true });
  const { context, page } = await newPage();
  await loadSeed(page);

  // Today
  await tab(page, "today");
  ok(await page.locator("#view-today .board .tile").count() === 4, "today: the static 2x2 placeholder");
  await noOverflow(page, "today");
  await look(page, "today");
  await nothingParked(page, "#view-today", "today");
  await shot(page, "today");

  // Plan
  await tab(page, "plan");
  ok(await page.locator("#plan-sub").innerText() === "tomorrow", "plan: opens on tomorrow");
  ok(await page.locator("#plan-board .tile.open").count() === 4, "plan: four open positions");
  await noOverflow(page, "plan");
  await look(page, "plan");
  await nothingParked(page, "#view-plan", "plan board");
  await shot(page, "plan");

  // Parked
  await tab(page, "parked");
  ok(await page.locator("#open-settings").isVisible(), "parked: Settings at the foot");
  await noOverflow(page, "parked");
  await look(page, "parked");
  await shot(page, "parked");

  // Settings (web preview: no key field)
  await page.click("#open-settings");
  await page.waitForSelector("#settings:not([hidden])");
  ok(true, "settings opens");
  ok(await page.locator("#api-key").count() === 0, "settings (web): no API key field");
  ok((await page.locator("#key-body").innerText()).includes("Capture files in the installed app."), "settings (web): the line of 8.6");
  ok(await page.locator("#chips-family input").evaluateAll((els) => els.some((e) => e.value === "Tomás")), "settings: family chips from the seed");
  await page.evaluate(() => document.fonts.ready);
  await noOverflow(page, "settings");
  await look(page, "settings");
  await shot(page, "settings");

  // Shrink-to-fit on a button in a row (SPEC 11): a long label shrinks, then ends in an ellipsis; the row holds.
  const shrink = await page.evaluate(async () => {
    const { fit } = await import("./js/fit.js");
    const btn = document.querySelector("#baseline-list .row:last-child .btn");
    const was = btn.textContent;
    btn.textContent = "Add this to the baseline list now please";
    fit(btn);
    const row = btn.parentElement;
    const r = { size: parseFloat(getComputedStyle(btn).fontSize), fits: row.scrollWidth <= row.clientWidth, ellipsis: btn.scrollWidth > btn.clientWidth };
    btn.textContent = was;
    fit(btn);
    return r;
  });
  ok(shrink.size === 12 && shrink.fits && shrink.ellipsis, `shrink-to-fit: a long row button ends at 12 px with an ellipsis (${JSON.stringify(shrink)})`);

  // Fonts: the faces actually used to draw the glyphs are the bundled ones.
  await page.evaluate(() => {
    const a = document.createElement("h3");
    a.id = "probe-anton"; a.className = "band"; a.textContent = "SHŌMEN";
    const n = document.createElement("p");
    n.id = "probe-news"; n.textContent = "Tomás, Shōmen";
    document.querySelector("#settings .sec").append(a, n);
  });
  await page.evaluate(() => document.fonts.ready);
  const cdp = await context.newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
  for (const [id, family] of [["#probe-anton", "Anton"], ["#probe-news", "Newsreader"]]) {
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: id });
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    const names = fonts.map((f) => `${f.familyName}${f.isCustomFont ? " (bundled)" : ""}`);
    // The platform name of a bundled face can carry its optical size ("Newsreader 16pt").
    ok(fonts.length === 1 && fonts[0].familyName.startsWith(family) && fonts[0].isCustomFont,
      `fonts: "${id === "#probe-anton" ? "SHŌMEN" : "Tomás, Shōmen"}" in bundled ${family} (${names.join(", ")})`);
  }
  await page.evaluate(() => { document.getElementById("probe-anton").remove(); document.getElementById("probe-news").remove(); });
  // Chrome may draw "Ō" from the Latin face as O + combining macron, so the Latin Extended faces are also loaded on
  // their own: each must load from www/fonts/ and be the face that answers for a character only it has.
  const ext = await page.evaluate(async () => {
    const out = {};
    for (const fam of ["Anton", "Newsreader"]) {
      const faces = await document.fonts.load(`20px ${fam}`, "ŌŁ");
      out[fam] = faces.map((f) => `${f.status} ${f.unicodeRange.slice(0, 9)}`);
    }
    out.urls = performance.getEntriesByType("resource").map((e) => e.name).filter((n) => n.endsWith("-latin-ext-400-normal.woff2"));
    return out;
  });
  for (const fam of ["Anton", "Newsreader"]) {
    ok(ext[fam].some((f) => f.startsWith("loaded U+100-2BA")), `fonts: ${fam} Latin Extended loads (${ext[fam].join(", ")})`);
    ok(ext.urls.includes(`${BASE}fonts/${fam.toLowerCase()}-latin-ext-400-normal.woff2`), `fonts: ${fam} Latin Extended from www/fonts/`);
  }

  // Phone check, scripted: copy, rename, reload (still renamed), paste and confirm (old name back).
  const first = page.locator("#baseline-list input").first();
  const original = await first.inputValue();
  await page.click("#copy-backup");
  await page.waitForFunction(() => document.getElementById("backup-status").textContent.startsWith("Copied"));
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  ok(JSON.parse(clip).app === "ram" && !clip.includes("apiKey"), "copy backup: a ram backup without apiKey");
  await first.fill("renamed item");
  await first.press("Enter");
  await first.blur();
  await page.waitForFunction(() => document.querySelector("#baseline-list input").value === "renamed item");
  await page.reload();
  await page.waitForSelector("body[data-ready='1']");
  await page.click("#tab-parked");
  await page.click("#open-settings");
  await page.waitForFunction(() => document.querySelector("#baseline-list input")?.value === "renamed item");
  ok(true, "a baseline rename survives a reload");
  await page.click("#paste-backup");
  await page.waitForFunction(() => document.getElementById("backup-status").textContent === "Backup restored.");
  ok(page.lastDialog === "Replace everything on this phone?", "paste backup: one confirm");
  ok(await page.locator("#baseline-list input").first().inputValue() === original, "paste backup: the old name is back");
  await page.click("#close-settings");
  ok(await page.locator("#settings").isHidden(), "settings closes");

  ok(page.outside.length === 0, `no request leaves www/${page.outside.length ? ` (${page.outside.join(", ")})` : ""}`);
  ok(page.errors.length === 0, `no page errors${page.errors.length ? ` (${page.errors.join(" | ")})` : ""}`);
  await context.close();

  // The APK: the key field is there, the key is kept, never copied, never replaced by a paste.
  const apk = await newPage({ native: true });
  await loadSeed(apk.page);
  await apk.page.click("#tab-parked");
  await apk.page.click("#open-settings");
  await apk.page.waitForSelector("#api-key");
  ok(await apk.page.locator("#api-key").getAttribute("type") === "password", "settings (APK): the key field, shown as dots");
  await apk.page.fill("#api-key", KEY);
  await apk.page.locator("#api-key").dispatchEvent("change");
  await apk.page.waitForTimeout(100);
  await apk.page.click("#copy-backup");
  await apk.page.waitForFunction(() => document.getElementById("backup-status").textContent.startsWith("Copied"));
  const apkClip = await apk.page.evaluate(() => navigator.clipboard.readText());
  ok(!apkClip.includes(KEY) && !apkClip.includes("apiKey"), "settings (APK): the backup has no key");
  await apk.page.click("#paste-backup");
  await apk.page.waitForFunction(() => document.getElementById("backup-status").textContent === "Backup restored.");
  ok(await apk.page.locator("#api-key").inputValue() === KEY, "settings (APK): paste backup keeps the key");
  await noOverflow(apk.page, "settings (APK)");
  await look(apk.page, "settings (APK)");
  ok(apk.page.errors.length === 0, `APK: no page errors${apk.page.errors.length ? ` (${apk.page.errors.join(" | ")})` : ""}`);
  await apk.context.close();
} catch (err) {
  console.error(err);
  failures++;
} finally {
  await browser.close();
  server.close();
}

console.log(failures ? `smoke: ${failures} failed` : "smoke: all passed");
process.exit(failures ? 1 : 0);
