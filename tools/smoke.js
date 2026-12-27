// npm run smoke (docs/SPEC.md section 12): Playwright against www/ at 360x740 with the demo seed.
// S1 cases: no horizontal overflow on any screen; the three tabs and Settings open; the bundled fonts are the ones
// rendered (SHŌMEN, Tomás); no parked title and no number next to "parked" on Today or the Plan board; the look
// (no radius, no shadow, only the palette, 44 px targets, shrink-to-fit floor); the API key field only in the APK
// and never in a backup; a baseline edit survives a reload and Paste backup brings the old name back.
// S2 cases: the mic bar opens the capture sheet listening; a pause keeps listening and the pieces are joined; Stop
// files; Cancel discards; typed captures with mocked Haiku replies land under the right group in Parked or in
// Unfiltered; the two toasts, Undo and the slot pick; the Parked tab's groups, "+N older", a row opening in place and
// "Move to"; the Capture shortcut cold and warm; the web preview never calls the API; nothing parked on Today (title
// or number), on the mic bar or in the capture sheet after captures.
// S4 cases (with a fake clock): the empty state and "Plan today"; boards of 1 to 4 slots fill the board with equal tiles;
// ticks on items and baseline chips, in place, surviving a reload and shared with the focus view; no counter and nothing
// parked on Today, the focus view or a past day; the next day (foreground and midnight) sends an unticked pulled task
// back to Parked and puts yesterday one "‹" away, read-only but for ticks and with no mic bar; the baseline snapshot.
// S5 cases: Settings shows "Copy export" next to "Copy backup"; with a fixture (two planned days, ticks, the seed's
// parked tasks and capture, a key set in the APK) the clipboard text has the done and not-done marks, every planned day
// newest first, the parked titles, the capture, the baseline list and the CSV, and no key; the copy changes nothing in
// the store, on Today, the Plan board or Parked; with no clipboard the text is shown in the fallback box.
// S3 cases: Plan opens on tomorrow with its default, steps one day at a time and never before today, shows one day
// and no list; the chips re-apply; the cap through typing, a chip and a pulled task; no parked title or count on the
// board, the picker or a collapsed slot sheet; "Look in parked" lists only that slot type's parked tasks; a swap and
// swap-back restores the items; a pulled task leaves the Parked tab and comes back when removed; remove slot; + person;
// every change survives a reload; Save day stamps savedAt and goes to Today.
// S7 cases: Parked's opened Unfiltered row shows the error line ("Not filed: 400 · ...") at 360 px with no overflow;
// Settings' Categories at 360 px with no overflow and in the look; a long-press opens Edit/Delete on Today, the focus
// view, the slot sheet and Parked, and a delete there has Undo; a category added in Settings with fixed items appears in
// the picker and its sheet (chips); a deleted category's past day still renders in its hue; rules 2 and 4 on every
// screen S7 touches. The retaken Play shots pass S6's cases (S6 runs them from tools/play-fixture.json).
// S6 cases: tools/play-shots.js takes the six Play screenshots (Today, the focus view, Plan, a slot sheet, Parked,
// Settings without a key) from the fixture; each file is 1080x1920; no request leaves the page; no key is set or shown;
// rule 2 and rule 4 hold on the screens they cover; only invented names appear. The privacy page (www/privacy.html)
// opens at 360 px with no overflow, in the look, with the bundled fonts and no outside request.
// The S6 cases drive the media kit's Play and case screens (media.toml, tools/media/harness.js) and check the committed PNGs.
// Writes its own 720 px screenshots (360 css px at 2x) to .gate/shots/, for looking only: the committed store and case
// shots come from the media kit (see media.toml), never from here.
import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { serve } from "./serve.js";
import { css } from "./css.js";
import { buildMediaApp } from "./media/build.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SHOTS = `${ROOT}.gate/shots/`;
const PLAY_SHOTS = ["1-today", "2-focus", "3-plan", "4-slot-sheet", "5-parked", "6-settings"];
const seed = JSON.parse(readFileSync(`${ROOT}tools/seed-demo.json`, "utf8"));
// RA-13: the four words of the first default list. They stand only in the database that the first version of ram wrote; no picture may show one.
const OLD_WORDS = JSON.parse(readFileSync(`${ROOT}test/data/fixtures/v1-new.json`, "utf8")).stores.find((s) => s.name === "settings").rows[0][1].baseline.map((b) => b.label);
const NEUTRAL = ["plants", "tidy up", "read", "post"]; // the chips of every picture
const parkedTitles = seed.tasks.map((t) => t.title);
const KEY = "test-key-not-real";
const REPLIES = JSON.parse(readFileSync(`${ROOT}test/fixtures/haiku-replies.json`, "utf8"));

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

async function newPage({ native = false, init = null, arg = null, clockAt = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  if (clockAt) await context.clock.install({ time: clockAt }); // S4: a fake clock for the rollover and history
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  if (native) await context.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
  if (init) await context.addInitScript(init, arg);
  const page = await context.newPage();
  page.outside = [];
  page.errors = [];
  page.said = [];
  page.on("request", (r) => {
    if (!r.url().startsWith(BASE)) page.outside.push(r.url());
  });
  page.on("pageerror", (e) => page.errors.push(String(e)));
  page.on("console", (m) => { (m.type() === "error" ? page.errors : page.said).push(m.text()); });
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

/** Waits until no render is in flight (app.js marks body[data-busy] while one is). */
const settled = (page) => page.waitForFunction(() => !document.body.dataset.busy && document.body.dataset.ready === "1");

async function tab(page, name) {
  await page.click(`#tab-${name}`);
  await page.waitForSelector(`#view-${name}:not([hidden])`);
  await settled(page);
  ok(await page.locator(`#tab-${name}`).getAttribute("aria-selected") === "true", `${name} tab opens`);
  await page.evaluate(() => document.fonts.ready);
}

/** RA-49: a field beside a button leaves it room. "Paste", "Clear" and each "Add" of Settings are whole at each phone width and with larger text. */
async function wholeWords() {
  for (const native of [true, false]) {
    const { context, page } = await newPage({ native });
    await loadSeed(page);
    await page.click("#tab-parked");
    await page.click("#open-settings");
    await page.waitForSelector(native ? "#api-key" : "#baseline-list [data-el=add]");
    await settled(page);
    await page.evaluate(() => document.fonts.ready);
    // the phone's larger text makes each size of the text larger, and no space
    const sizes = await page.evaluate(() => [...document.styleSheets].flatMap((s) => [...s.cssRules]).filter((r) => r.selectorText === ":root")
      .flatMap((r) => [...r.style].filter((k) => k.startsWith("--text-")).map((k) => [k, parseFloat(r.style.getPropertyValue(k))])));
    ok(sizes.length > 10 && sizes.every(([, n]) => n > 0), `RA-49: the sizes of the text are read (${sizes.length})`);
    for (const width of [360, 375, 393, 414, 430]) for (const larger of [1, 1.3, 2]) {
      await page.setViewportSize({ width, height: 740 });
      const got = await page.evaluate(async ([list, by]) => {
        for (const [k, n] of list) document.documentElement.style.setProperty(k, `${n * by}px`);
        const { fitAll } = await import("./js/fit.js");
        fitAll();
        return [...document.querySelectorAll("#settings .row > .field ~ .btn.fit")].filter((e) => e.clientWidth).map((e) => {
          const words = document.createRange(), s = getComputedStyle(e);
          words.selectNodeContents(e);
          const row = e.parentElement.getBoundingClientRect(), own = e.getBoundingClientRect();
          return { text: e.textContent, wide: words.getBoundingClientRect().width, room: e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight),
            size: parseFloat(s.fontSize), inside: own.right <= row.right + 0.5, field: e.parentElement.querySelector(".field").getBoundingClientRect().width };
        });
      }, [sizes, larger]);
      const where = `RA-49 ${native ? "APK" : "web"} ${width} px, text x${larger}`, names = new Set(got.map((x) => x.text));
      ok(names.has("Add") && (!native || (names.has("Paste") && names.has("Clear"))), `${where}: the buttons are there (${[...names].join(", ")})`);
      const cut = got.filter((x) => x.wide > x.room + 0.5 || x.size < 18 * larger - 0.01);
      ok(cut.length === 0, `${where}: whole, at the size of a button${cut.length ? ` (${cut.slice(0, 3).map((x) => `${x.text} ${x.size}px: ${x.wide.toFixed(1)} in ${x.room.toFixed(1)}`).join("; ")})` : ""}`);
      ok(got.every((x) => x.inside && x.field >= 44), `${where}: the field keeps a place, and nothing leaves the row`);
    }
    await context.close();
  }
}

const shot = (page, name) => page.screenshot({ path: `${SHOTS}${name}.png` });

try {
  mkdirSync(SHOTS, { recursive: true });
  const { context, page } = await newPage();
  await loadSeed(page);
  // Two page loads so far. The emulator check of a release waits for this line (scripts/release/smoke.sh).
  ok(page.said.join("|") === "release: page ready|release: page ready", `start: each load says once that the page is drawn (${page.said.join("|")})`);

  // Today
  await tab(page, "today");
  // S1's case was "the static 2x2 placeholder"; S4 replaced the placeholder (row S4: "S1's static placeholder goes"), so
  // the case now checks what is there instead: with nothing planned, the empty state and no tile.
  ok(await page.locator("#view-today .board .tile").count() === 0 && (await page.locator("#today-board").innerText()).includes("Nothing planned for today."),
    "today: no placeholder tiles; with nothing planned, the empty state");
  await noOverflow(page, "today");
  await look(page, "today");
  await nothingParked(page, "#view-today", "today");
  await shot(page, "today");

  // Plan
  await tab(page, "plan");
  ok(await page.locator("#plan-sub").innerText() === "tomorrow", "plan: opens on tomorrow");
  ok(await page.locator("#plan-board > .tile").count() === 4, "plan: four positions");
  // S3: the first open applies the date's default; the Trip chip leaves four open positions (S1's case, kept).
  await page.click("#plan-presets [data-preset=trip]");
  await page.waitForFunction(() => document.querySelectorAll("#plan-board .tile.open").length === 4);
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
  await settled(page);
  ok(true, "settings opens");
  ok(await page.locator("#api-key").count() === 0, "settings (web): no API key field");
  ok((await page.locator("#key-body").innerText()).includes("Capture files in the installed app."), "settings (web): the line of 8.6");
  await page.waitForFunction(() => [...document.querySelectorAll("#chips-family input")].some((e) => e.value === "Tomás"), null, { timeout: 3000 }).catch(() => {});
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
  // S7: wait for the write itself, not only the field, before the reload (a race seen once while building S7).
  await page.waitForFunction(async () => {
    const { openStore } = await import("./js/store.js");
    const s = await openStore();
    try { return (await s.baseline()).some((b) => b.label === "renamed item"); } finally { s.close(); }
  });
  await page.reload();
  await page.waitForSelector("body[data-ready='1']");
  await page.click("#tab-parked");
  await page.click("#open-settings");
  await settled(page);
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
  await wholeWords();

  // ---------------- S2: capture and Parked ----------------
  await s2();

  // ---------------- S3: Plan ----------------
  await s3();

  // ---------------- S4: Today and history ----------------
  await s4();

  // ---------------- S5: Full export ----------------
  await s5();

  // ---------------- S6: the Play screenshots and the privacy page ----------------
  await s6();

  // ---------------- S7: the error line, categories, fixed items, edit and delete ----------------
  await s7();
} catch (err) {
  console.error(err);
  failures++;
} finally {
  await browser.close();
  server.close();
}

console.log(failures ? `smoke: ${failures} failed` : "smoke: all passed");
process.exit(failures ? 1 : 0);

// ---- S2 helpers and cases (called from the main run above) ----


/** A stand-in for Chrome's webkitSpeechRecognition, driven from the test: __say(text), __pause() (the recogniser
 *  ends by itself, as Android's does after a silence). It counts its starts in __starts. */
function fakeWebSpeech() {
  window.__starts = 0;
  window.__live = null;
  class R {
    start() { window.__starts++; window.__live = this; this.said = []; }
    stop() { setTimeout(() => this.onend?.(), 20); }
    abort() { window.__live = null; }
  }
  window.webkitSpeechRecognition = R;
  window.__say = (t) => {
    const r = window.__live;
    r.said.push(t);
    r.onresult?.({ results: r.said.map((x) => [{ transcript: x }]) });
  };
  window.__pause = () => { const r = window.__live; r.onerror?.({ error: "no-speech" }); r.onend?.(); };
}

/** The APK's injected bridge with the App plugin (@capacitor/app): getLaunchUrl answers `launch`. */
function fakeNative(opts) {
  const { launch = null, speech = false } = opts ?? {};
  const listeners = {};
  window.__appListeners = listeners;
  window.__speechStarts = 0;
  const plugins = {};
  if (speech) {
    plugins.SpeechRecognition = {
      available: async () => ({ available: true }),
      checkPermissions: async () => ({ speechRecognition: "granted" }),
      requestPermissions: async () => ({ speechRecognition: "granted" }),
      start: async () => { window.__speechStarts++; },
      stop: async () => {},
      isListening: async () => ({ listening: true }),
      addListener: () => ({ remove: async () => {} }),
    };
  }
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: {
      ...plugins,
      App: {
        addListener: (ev, cb) => { (listeners[ev] ??= []).push(cb); return { remove: async () => {} }; },
        getLaunchUrl: async () => (launch ? { url: launch } : {}),
      },
    },
  };
}

async function toastSays(page, text) {
  await page.waitForFunction((t) => { const b = document.getElementById("toast"); return !b.hidden && b.textContent.replace(/\s+/g, " ").toLowerCase().includes(t.toLowerCase()); }, text, { timeout: 5000 });
  return true;
}

async function swipeToast(page) {
  const b = await page.locator("#toast").boundingBox();
  await page.mouse.move(b.x + 40, b.y + 12);
  await page.mouse.down();
  await page.mouse.move(b.x + 200, b.y + 12, { steps: 5 });
  await page.mouse.up();
  await page.waitForSelector("#toast", { state: "hidden" });
}

async function typedCapture(page, text) {
  await tab(page, "today");
  await page.click("#micbar");
  await page.waitForSelector("#capture:not([hidden])");
  if (await page.locator("#cap-type").isVisible()) await page.click("#cap-type");
  await page.waitForSelector("#cap-typed:not([hidden])");
  await page.fill("#cap-input", text);
  await page.click("#cap-park");
  await page.waitForSelector("#capture", { state: "hidden" });
}

async function groupTitles(page) {
  await settled(page);
  return page.evaluate(() => Object.fromEntries([...document.querySelectorAll("#parked-body .pgroup")].map((g) =>
    [g.dataset.group, [...g.querySelectorAll(".prow-title")].map((e) => e.textContent)])));
}

async function s2() {
  // ---- Web preview: speech through webkitSpeechRecognition, filed as unplaced, no API call ----
  const web = await newPage({ init: fakeWebSpeech });
  const page = web.page;
  await loadSeed(page);
  await tab(page, "today");
  ok((await page.locator("#micbar").innerText()).trim().toLowerCase() === "park something", "today: the mic bar reads \"Park something\"");
  const mic = await page.locator("#micbar").boundingBox();
  const tabs = await page.locator(".tabs").boundingBox();
  ok(Math.abs(mic.y + mic.height - tabs.y) < 3, "today: the mic bar sits right above the tab bar");
  await page.click("#micbar");
  await page.waitForSelector("#capture:not([hidden])");
  ok((await page.locator("#cap-head").innerText()).toLowerCase().startsWith("listening"), "capture: opens listening on one tap");
  ok(await page.locator("#cap-stop").isVisible() && await page.locator("#cap-cancel").isVisible() && await page.locator("#cap-type").isVisible(), "capture: Stop, Cancel and Type instead");
  await page.evaluate(() => window.__say("Ask Sofia about the gi"));
  await page.evaluate(() => window.__pause());
  await page.waitForFunction(() => window.__starts === 2);
  ok(await page.locator("#capture").isVisible(), "capture: a pause keeps listening (the recogniser is started again)");
  await page.evaluate(() => window.__say("samples for spring"));
  await page.waitForFunction(() => document.getElementById("cap-text").textContent === "Ask Sofia about the gi samples for spring");
  ok(true, "capture: the pieces are joined as they arrive");
  await nothingParked(page, "#capture", "capture sheet (listening)");
  await noOverflow(page, "capture sheet");
  await look(page, "capture sheet");
  await shot(page, "capture");
  await page.click("#cap-stop");
  await page.waitForSelector("#capture", { state: "hidden" });
  ok(await toastSays(page, "Couldn't place this"), "web preview: a capture is saved as unplaced with the \"Couldn't place this\" toast (8.6)");
  ok((await page.locator("#toast").innerText()).includes("Ask Sofia about the gi samples for spring"), "toast: the title and a slot dropdown");
  ok(await page.locator("#toast select").count() === 1, "toast: one slot dropdown");
  await noOverflow(page, "toast (couldn't place)");
  await look(page, "toast (couldn't place)");
  // With "Couldn't place this" up (it has no timer), the mic bar and Parked's Settings stay reachable (review S1).
  const free = async (sel) => page.evaluate((q) => {
    const e = document.querySelector(q);
    e.scrollIntoView({ block: "nearest" });
    const b = e.getBoundingClientRect();
    const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return !!hit && e.contains(hit);
  }, sel);
  ok(await free("#micbar"), "toast up: the mic bar is not covered");
  const tb = await page.locator("#toast").boundingBox();
  const mb = await page.locator("#micbar").boundingBox();
  ok(mb.y + mb.height <= tb.y + 1, "toast up: it sits under the mic bar, above the tab bar");
  await tab(page, "parked");
  ok(await free("#open-settings"), "toast up: Parked's Settings is not covered");
  await page.click("#open-settings", { timeout: 3000 });
  await page.waitForSelector("#settings:not([hidden])");
  await page.click("#close-settings");
  await tab(page, "today");
  await page.click("#micbar", { timeout: 3000 });
  await page.waitForSelector("#capture[data-mode=listening]:not([hidden])");
  ok(true, "toast up: the mic bar still opens the capture sheet");
  await page.click("#cap-cancel");
  ok(await page.locator("#toast").isVisible(), "toast: stays until a pick or a swipe");
  await tab(page, "parked");
  ok((await groupTitles(page)).unfiltered?.[0] === "Ask Sofia about the gi samples for spring", "parked: the unplaceable capture is the newest in Unfiltered");
  await tab(page, "today");
  await swipeToast(page);
  ok(true, "toast: swiped away");

  // Cancel discards; a forgotten sheet stops itself (60 s, with a fast clock) and files what it heard.
  await page.click("#micbar");
  await page.waitForSelector("#capture:not([hidden])");
  await page.evaluate(() => window.__say("this one is cancelled"));
  await page.click("#cap-cancel");
  await page.waitForSelector("#capture", { state: "hidden" });
  ok(!(await page.evaluate(async () => { const { openStore } = await import("./js/store.js"); const s = await openStore(); const t = await s.tasks(); s.close(); return t.some((x) => x.transcript.includes("cancelled")); })), "capture: Cancel discards");
  ok(page.outside.length === 0, `web preview: no request leaves www/, no API call${page.outside.length ? ` (${page.outside.join(", ")})` : ""}`);
  ok(page.errors.length === 0, `web capture: no page errors${page.errors.length ? ` (${page.errors.join(" | ")})` : ""}`);
  await web.context.close();

  // The 60 s safety stop, with Playwright's clock.
  const fast = await newPage({ init: fakeWebSpeech });
  await fast.page.clock.install();
  await fast.page.reload();
  await fast.page.waitForSelector("body[data-ready='1']");
  await fast.page.click("#micbar");
  await fast.page.waitForSelector("#capture:not([hidden])");
  await fast.page.evaluate(() => window.__say("forgotten note about the roster"));
  await fast.page.clock.runFor(61000);
  await fast.page.waitForSelector("#capture", { state: "hidden" });
  ok(await toastSays(fast.page, "Couldn't place this"), "capture: the 60 s safety stop files what was heard");
  await fast.context.close();

  // ---- The APK: typed captures with mocked Haiku replies, the toasts, Undo, the pick ----
  const apk = await newPage({ native: true, init: fakeNative, arg: null });
  const p = apk.page;
  await loadSeed(p);
  const sent = [];
  let reply = "placed-coaching";
  await p.route("https://api.anthropic.com/**", async (route) => {
    const r = route.request();
    sent.push({ headers: r.headers(), body: r.postDataJSON(), method: r.method() });
    const f = REPLIES[reply];
    await route.fulfill({ status: f.status, contentType: "application/json", body: JSON.stringify(f.body) });
  });
  await tab(p, "parked");
  await p.click("#open-settings");
  await p.waitForSelector("#api-key");
  await p.fill("#api-key", KEY);
  await p.locator("#api-key").dispatchEvent("change");
  await p.waitForTimeout(100);
  await p.click("#close-settings");

  // No speech plugin in this bridge: the sheet opens on the typed field and says why.
  await tab(p, "today");
  await p.click("#micbar");
  await p.waitForSelector("#cap-typed:not([hidden])");
  ok((await p.locator("#cap-line").innerText()) === "No speech recogniser on this phone.", "capture (APK, no recogniser): opens on the typed field with one line saying why");
  await p.click("#cap-cancel");

  await typedCapture(p, "Tomás needs the Venice roster by Thursday for the federation");
  ok(await toastSays(p, "Parked in Coaching"), "typed capture, mocked reply: toast \"Parked in Coaching · Undo\"");
  const h = sent[0]?.headers ?? {};
  ok(sent.length === 1 && sent[0].method === "POST" && h.authorization === `Bearer ${KEY}` && h["anthropic-version"] === "2026-10-21"
    && h["anthropic-dangerous-direct-browser-access"] === "true", "the request: POST, Bearer key, anthropic-version, the browser header");
  ok(sent[0]?.body?.model === "claude-haiku-5-5" && sent[0].body.max_tokens === 300
    && sent[0].body.messages[0].content === "Tomás needs the Venice roster by Thursday for the federation"
    && sent[0].body.output_config.format.type === "json_schema", "the request body: model, max_tokens, the transcript, json_schema");
  await tab(p, "parked");
  ok((await groupTitles(p)).coaching?.[0] === "Send Tomás the Venice roster", "parked: the capture is the newest under Coaching");
  await tab(p, "today");

  // Undo within 6 s removes it.
  reply = "placed-upper-case-slot";
  await typedCapture(p, "Order the new gi samples from Sofia");
  await toastSays(p, "Parked in Shōmen");
  await p.click("#toast .toast-undo");
  await tab(p, "parked");
  ok(!(await groupTitles(p)).shomen?.includes("Order the new gi samples"), "Undo within 6 s removes the task");
  await tab(p, "today");

  // Could not place: Unfiltered at once; pick a slot from the toast.
  reply = "unplaced-null-slot";
  await typedCapture(p, "Look into the thing Leo said");
  ok(await toastSays(p, "Couldn't place this"), "unplaceable capture: toast \"Couldn't place this\"");
  await tab(p, "parked");
  ok((await groupTitles(p)).unfiltered?.[0] === "Look into the thing Leo said", "parked: an unplaceable capture lands in Unfiltered");
  await tab(p, "today");
  await p.selectOption("#toast select", "family");
  ok(await toastSays(p, "Parked in Family"), "the toast's pick parks it there: \"Parked in Family · Undo\"");
  await tab(p, "parked");
  const afterPick = await groupTitles(p);
  ok(afterPick.family?.[0] === "Look into the thing Leo said" && !(afterPick.unfiltered ?? []).includes("Look into the thing Leo said"), "parked: picked, it left Unfiltered for Family");

  // Offline-shaped reply (503 family): saved, files later; a rejected key says so.
  reply = "http-529";
  await typedCapture(p, "Book a court for the sparring session");
  ok(await toastSays(p, "Saved · files when online"), "a 5xx reply: toast \"Saved · files when online\"");
  reply = "http-401";
  await typedCapture(p, "Reply to the federation about the trip");
  ok(await toastSays(p, "API key rejected · check Settings"), "a 401 reply: toast \"API key rejected · check Settings\"");
  await tab(p, "parked");
  const titlesNow = JSON.stringify(await groupTitles(p));
  ok(!titlesNow.includes("Book a court") && !titlesNow.includes("Reply to the federation"), "pending tasks are shown nowhere");
  reply = "placed-bad-due";
  await p.evaluate(() => window.dispatchEvent(new Event("online")));
  await p.waitForFunction(() => [...document.querySelectorAll("#parked-body [data-group=sports] .prow-title")].some((e) => e.textContent === "Book the swim session"));
  ok(true, "retry on the online event files pending tasks silently");

  // Nothing parked on Today after captures: no title, no number (toast put away first; the toasts are the exception).
  await tab(p, "today");
  if (await p.locator("#toast").isVisible()) await swipeToast(p);
  const parkedNow = await p.evaluate(async () => { const { openStore } = await import("./js/store.js"); const s = await openStore(); const t = await s.tasks(); s.close(); return t.map((x) => x.title); });
  const todayText = await p.locator("#view-today").innerText();
  ok(!parkedNow.some((t) => todayText.includes(t)), "today after captures: no parked title");
  ok(!/\d\s*parked|parked\s*[·:(]?\s*\d/i.test(todayText) && !/\d/.test(await p.locator("#micbar").innerText()), "today after captures: no number next to \"parked\", none on the mic bar");
  await p.click("#micbar");
  await p.waitForSelector("#capture:not([hidden])");
  const capText = await p.locator("#capture").innerText();
  ok(!parkedNow.some((t) => capText.includes(t)) && !/\d/.test(capText), "capture sheet: no parked title, no number");
  await p.click("#cap-cancel");

  // ---- Parked tab (9): order, Unfiltered last, newest 5 and "+N older", a row opening in place, Move to ----
  await p.evaluate(async () => {
    const { openStore } = await import("./js/store.js");
    const s = await openStore();
    for (let i = 0; i < 7; i++) {
      await s.putTask({ id: crypto.randomUUID(), slot: "apps", title: `Older apps idea ${i + 1}`, who: null, why: null, due: null,
        transcript: `older apps idea ${i + 1}`, createdAt: new Date(Date.UTC(2026, 10, 10 + i)).toISOString(), status: "parked", day: null, attempts: 0 });
    }
    s.close();
  });
  await tab(p, "parked");
  const order = await p.evaluate(() => [...document.querySelectorAll("#parked-body .pgroup")].map((g) => g.dataset.group));
  ok(JSON.stringify(order) === JSON.stringify(["work", "personal", "family", "sports", "shomen", "coaching", "apps", "unfiltered"]), `parked: groups in section 3's order, Unfiltered last (${order.join(", ")})`);
  const heads = await p.evaluate(() => [...document.querySelectorAll("#parked-body .ptile")].map((e) => getComputedStyle(e).backgroundColor));
  ok(heads[0] === "rgb(182, 219, 63)" && heads.at(-1) === "rgb(241, 233, 218)", "parked: hue tiles head the groups; Unfiltered is cream");
  const apps = p.locator("#parked-body [data-group=apps]");
  ok(await apps.locator(".prow").count() === 5 && (await apps.locator(".more").innerText()).toLowerCase() === "+3 older", "parked: newest 5 shown, \"+3 older\"");
  ok((await apps.locator(".prow-title").first().innerText()) === "Try the new icon on the groove app", "parked: newest first");
  await apps.locator(".more").click();
  await settled(p);
  ok(await p.locator("#parked-body [data-group=apps] .prow").count() === 8, "parked: \"+N older\" shows the rest");
  const work = p.locator("#parked-body [data-group=work] .prow", { hasText: "Send the roadmap draft to Marta" });
  ok((await work.innerText()).includes("Marta"), "parked row: title, age, who");
  await work.locator(".prow-head").click();
  await settled(p);
  const open = p.locator("#parked-body .prow.open");
  const openText = await open.innerText();
  ok(openText.includes("before the planning review") && openText.toLowerCase().includes("thu 10 dec") && openText.includes("send the roadmap draft"), "parked row opens in place: why, due, the transcript");
  ok(await open.locator("select").count() === 1, "parked row: a \"Move to\" dropdown");
  await noOverflow(p, "parked (open row)");
  await look(p, "parked (open row)");
  await shot(p, "parked");
  // Move an Unfiltered task to a slot.
  const uf = p.locator("#parked-body [data-group=unfiltered] .prow").first();
  const ufTitle = await uf.locator(".prow-title").innerText();
  await uf.locator(".prow-head").click();
  await settled(p);
  await p.selectOption("#parked-body .prow.open select", "personal");
  await p.waitForFunction((t) => [...document.querySelectorAll("#parked-body [data-group=personal] .prow-title")].some((e) => e.textContent === t), ufTitle);
  ok(true, "Move to: an Unfiltered task moves under its slot");
  ok(await p.locator("#open-settings").isVisible(), "parked: Settings still at the foot");
  // The browser itself reports the 529 and 401 the mocked API answered; those are the test's, not the app's.
  p.errors = p.errors.filter((e) => !/^Failed to load resource: the server responded with a status of (529|401)\b/.test(e));
  ok(p.errors.length === 0, `APK capture: no page errors${p.errors.length ? ` (${p.errors.join(" | ")})` : ""}`);
  await apk.context.close();

  // ---- The Capture shortcut: cold (the launch URL) and warm (appUrlOpen) ----
  const cold = await newPage({ native: true, init: fakeNative, arg: { launch: "com.apcanario.ram://capture", speech: true } });
  await cold.page.waitForSelector("#capture[data-mode=listening]:not([hidden])");
  await cold.page.waitForFunction(() => window.__speechStarts === 1);
  ok(true, "shortcut, cold start: the app opens on the capture sheet, listening");
  await cold.context.close();
  const warm = await newPage({ native: true, init: fakeNative, arg: { speech: true } });
  ok(await warm.page.locator("#capture").isHidden(), "plain open: no capture sheet");
  const fire = () => warm.page.evaluate(() => window.__appListeners.appUrlOpen.forEach((cb) => cb({ url: "com.apcanario.ram://capture" })));
  await fire();
  await warm.page.waitForSelector("#capture[data-mode=listening]:not([hidden])");
  await warm.page.waitForFunction(() => window.__speechStarts === 1);
  ok(true, "shortcut, already open: appUrlOpen opens the capture sheet, listening");
  // Fired again while the sheet is on "Type instead": the typed text stays.
  await warm.page.click("#cap-type");
  await warm.page.fill("#cap-input", "half a thought about the roster");
  await fire();
  await warm.page.waitForTimeout(200);
  ok(await warm.page.inputValue("#cap-input") === "half a thought about the roster" && await warm.page.getAttribute("#capture", "data-mode") === "typed",
    "shortcut while typing: the typed text is kept");
  await warm.context.close();
}

// ---- S3 helpers and cases ----

/** The store, read from the page (the test's eyes on what was written at once). */
function readStore(page, what, arg = null) {
  return page.evaluate(async ([w, a]) => {
  const { openStore } = await import("./js/store.js");
  const s = await openStore();
  const out = w === "day" ? await s.day(a) : w === "task" ? await s.task(a) : w === "tasks" ? await s.tasks() : await s.slotTypes();
  s.close();
  return out;
}, [what, arg]);
}

function headText(page) { return page.evaluate(() => document.getElementById("slot-head")?.textContent ?? ""); }
function waitHead(page, n) { return page.waitForFunction((k) => (document.getElementById("slot-head")?.textContent ?? "").endsWith(`${k} of 3`), n); }
function boardTypes(page) { return page.evaluate(() => [...document.querySelectorAll("#plan-board .tile.set")].map((t) => t.dataset.type)); }
function planSub(page) { return page.evaluate(() => document.getElementById("plan-sub").textContent); }

async function openSheet(page, type) {
  await page.click(`#plan-board .tile.set[data-type="${type}"] .tile-main`);
  await page.waitForSelector("#slot:not([hidden])");
  await settled(page);
}

async function closeSheet(page) {
  await page.click("#slot-done");
  await page.waitForSelector("#slot", { state: "hidden" });
  await settled(page);
}

/** Types into the first empty field, or "+ add item" then its field. */
async function typeItem(page, words, n) {
  if (await page.locator("#slot-body input[data-new]").count() === 0) await page.click("#slot-body .textbtn.add");
  const f = page.locator("#slot-body input[data-new]").first();
  await f.fill(words);
  await f.press("Enter");
  await waitHead(page, n);
  await settled(page);
}

/** A click the app must ignore: dispatched straight to the element, past Playwright's enabled check. */
function forceClick(loc) { return loc.evaluate((e) => e.click()); }

async function pickType(page, type) {
  await page.waitForSelector("#picker:not([hidden])");
  await settled(page);
  await page.click(`#picker-grid [data-type=${type}]`);
  await page.waitForSelector("#picker", { state: "hidden" });
  await settled(page);
}

async function parkedHas(page, title) {
  await tab(page, "parked");
  return page.evaluate((t) => [...document.querySelectorAll("#parked-body .prow-title")].some((e) => e.textContent === t), title);
}

async function s3() {
  // A Monday: on a real Friday or Saturday "tomorrow" is a weekend, and the cases below begin from Weekday.
  const { context, page: p } = await newPage({ clockAt: new Date(2026, 11, 7, 9, 0, 0) });
  await loadSeed(p);
  // More sports tasks, so "Look in parked" shows 5 and "+N older", and "+ add" can read "full".
  await p.evaluate(async () => {
    const { openStore } = await import("./js/store.js");
    const s = await openStore();
    for (let i = 0; i < 6; i++) {
      await s.putTask({ id: crypto.randomUUID(), slot: "sports", title: `Older sports plan ${i + 1}`, who: null, why: null, due: null,
        transcript: `older sports plan ${i + 1}`, createdAt: new Date(Date.UTC(2026, 9, 1 + i)).toISOString(), status: "parked", day: null, attempts: 0 });
    }
    s.close();
  });
  const allTitles = (await readStore(p, "tasks")).map((t) => t.title);
  const rules = await p.evaluate(async () => {
    const r = await import("./js/rules.js");
    const today = r.localDateKey();
    const tomorrow = r.addDays(today, 1);
    let wed = r.addDays(today, 1);
    while (r.dateFromKey(wed).getDay() !== 3) wed = r.addDays(wed, 1);
    return { today, tomorrow, wed, preset: r.presetFor(tomorrow), types: r.defaultTypes(r.presetFor(tomorrow)),
      labels: { today: r.dayLabel(today), tomorrow: r.dayLabel(tomorrow), wed: r.dayLabel(wed) } };
  });
  const noParked = async (sel, where) => {
    const t = await p.locator(sel).innerText();
    const shown = allTitles.filter((x) => t.includes(x));
    ok(shown.length === 0, `${where}: no parked title${shown.length ? ` (${shown.join(", ")})` : ""}`);
    ok(!/\d\s*parked|parked\s*[·:(]?\s*\d/i.test(t), `${where}: no number next to "parked"`);
  };

  // ---- 6.1 the board: tomorrow, its default, four positions, the stepper and its floor ----
  await tab(p, "plan");
  ok(await planSub(p) === "tomorrow" && (await p.locator("#plan-date").textContent()) === rules.labels.tomorrow, `plan: opens on tomorrow (${rules.labels.tomorrow})`);
  ok(JSON.stringify(await boardTypes(p)) === JSON.stringify(rules.types), `plan: the ${rules.preset} default applied on first open (${rules.types.join(", ") || "4 open"})`);
  ok(await p.locator(`#plan-presets [data-preset=${rules.preset}]`).getAttribute("aria-pressed") === "true", "plan: the chip shows the default the day carries");
  ok(JSON.stringify((await readStore(p, "day", rules.tomorrow))?.slots.map((x) => x.type)) === JSON.stringify(rules.types), "plan: the default is written at once");
  await p.click("#plan-prev");
  await p.waitForFunction(() => document.getElementById("plan-sub").textContent === "today");
  ok((await p.locator("#plan-date").textContent()) === rules.labels.today, "plan: ‹ steps back to today, labelled \"today\"");
  ok(await p.locator("#plan-prev").isDisabled(), "plan: ‹ is off on today");
  await forceClick(p.locator("#plan-prev"));
  await settled(p);
  ok((await p.locator("#plan-date").textContent()) === rules.labels.today, "plan: never before today");
  await p.click("#plan-next");
  await p.waitForFunction(() => document.getElementById("plan-sub").textContent === "tomorrow");
  await p.click("#plan-next");
  await p.waitForFunction(() => document.getElementById("plan-sub").textContent === "");
  ok(true, "plan: › one day ahead; nothing under a later date");
  // Step to next Wednesday: one day on screen, no other date, no list or count of planned days (rule 3).
  await p.click("#tab-plan");
  await settled(p);
  for (let i = 0; i < 7 && (await p.locator("#plan-date").textContent()) !== rules.labels.wed; i++) {
    await p.click("#plan-next");
    await settled(p);
  }
  ok((await p.locator("#plan-date").textContent()) === rules.labels.wed, `plan: stepped to next Wednesday (${rules.labels.wed})`);
  const wedText = await p.locator("#view-plan").innerText();
  const otherDays = ["MON", "TUE", "THU", "FRI", "SAT", "SUN"].filter((w) => wedText.includes(w));
  ok(otherDays.length === 0 && !/\bWEEK\b/i.test(wedText), `plan: one day on screen, no other day listed${otherDays.length ? ` (${otherDays})` : ""}`);

  // A weekend day: Personal alone; the chip Weekday brings Work in after it, for a slot that is in both defaults keeps its place (section 4).
  for (let i = 0; i < 7 && !/^SAT/i.test(await p.locator("#plan-date").textContent()); i++) {
    await p.click("#plan-next");
    await settled(p);
  }
  ok(JSON.stringify(await boardTypes(p)) === "[\"personal\"]" && await p.locator("#plan-presets [data-preset=weekend]").getAttribute("aria-pressed") === "true", "plan: Saturday has the weekend default");
  await p.click("#plan-presets [data-preset=weekday]");
  await p.waitForFunction(() => document.querySelector("#plan-presets [data-preset=weekday]").getAttribute("aria-pressed") === "true");
  await settled(p);
  ok(JSON.stringify(await boardTypes(p)) === "[\"personal\",\"work\"]", "chips: Weekday on a weekend day keeps Personal in its place");

  // ---- Section 4 chips ----
  await p.click("#tab-plan");
  await settled(p);
  await p.click("#plan-presets [data-preset=weekday]");
  await p.waitForFunction(() => document.querySelector("#plan-presets [data-preset=weekday]").getAttribute("aria-pressed") === "true");
  await settled(p);
  ok(JSON.stringify(await boardTypes(p)) === "[\"work\",\"personal\"]" && await p.locator("#plan-board .tile.open").count() === 2, "chips: Weekday is work + personal, 2 open");
  ok(!(await p.locator("#save-day").isDisabled()), "Save day: enabled from one slot");
  await noParked("#view-plan", "plan board");
  const tileText = await p.locator("#plan-board .tile.set[data-type=work]").innerText();
  ok(/WORK/.test(tileText) && /0 of 3/.test(tileText) && /SWAP/.test(tileText), "plan tile: name, \"N of 3\" and swap");
  ok((await p.locator("#plan-board .tile.open").first().innerText()).replace(/\s+/g, " ").trim() === "+ SLOT optional", "plan: an open position reads \"+ Slot · optional\"");

  // ---- The cap through typing (work: three numbered fields) ----
  await openSheet(p, "work");
  ok(await headText(p) === "Big 3 · 0 of 3", "work sheet: \"Big 3 · 0 of 3\"");
  ok(await p.locator("#slot-body .num").count() === 3, "work sheet: three numbered fields");
  await noParked("#slot", "work sheet (collapsed)");
  for (const [i, w] of ["Ship the roadmap", "Hiring panel notes", "Review Marta's deck"].entries()) await typeItem(p, w, i + 1);
  ok(await headText(p) === "Big 3 · 3 of 3", "work sheet: three typed, \"3 of 3\"");
  ok(await p.locator("#slot-body input[data-new]").count() === 0 && await p.locator("#slot-body .textbtn.add").count() === 0, "cap (typing): no field left to type a fourth");
  ok((await p.locator("#slot-full").textContent()) === "Slot full", "cap (typing): \"Slot full\"");
  ok(await p.locator(".look-row").isDisabled(), "at 3 of 3: \"Look in parked\" is dimmed");
  await forceClick(p.locator(".look-row"));
  await settled(p);
  ok(await p.locator(".look .plist").count() === 0, "at 3 of 3: \"Look in parked\" does not open");
  ok((await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "work").items.length === 3, "cap (typing): three in the store");
  await noOverflow(p, "slot sheet (work)");
  await look(p, "slot sheet (work)");
  // An emptied field removes the item.
  const second = p.locator("#slot-body input[data-item]").nth(1);
  await second.fill("");
  await second.press("Enter");
  await waitHead(p, 2);
  ok(JSON.stringify((await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "work").items.map((i) => i.text)) === "[\"Ship the roadmap\",\"Review Marta's deck\"]", "an emptied field removes the item");
  await typeItem(p, "Hiring panel notes", 3);
  await closeSheet(p);

  // ---- The cap through a chip (personal), the collapsed sheet, then "Look in parked" ----
  await openSheet(p, "personal");
  ok(await headText(p) === "Fixed items · 0 of 3", "personal sheet: \"Fixed items · 0 of 3\" (S7: it read \"Baked in\")");
  ok(await p.locator(".look-row").getAttribute("aria-expanded") === "false", "Look in parked: collapsed on open");
  ok((await p.locator(".look-row").textContent()) === "Look in parked ›", "Look in parked: a plain row, no count");
  await noParked("#slot", "personal sheet (collapsed)");
  for (const [i, label] of ["partner", "house", "meals"].entries()) {
    await p.click(`#slot-body .chips .chip:text-is("${label}")`);
    await waitHead(p, i + 1);
  }
  await settled(p);
  ok(await p.locator("#slot-body .chips .chip[aria-pressed=true]").count() === 3, "personal: three chips included");
  const offChips = p.locator("#slot-body .chips .chip[aria-pressed=false]");
  ok(await offChips.count() === 2 && await offChips.evaluateAll((els) => els.every((e) => e.disabled)), "cap (chip): the chips not included are dimmed and do not respond");
  await forceClick(offChips.first());
  await settled(p);
  ok(await headText(p) === "Fixed items · 3 of 3" && (await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "personal").items.length === 3, "cap (chip): a fourth chip is refused");
  ok((await p.locator("#slot-full").textContent()) === "Slot full: untick a chip to add" && await p.locator("#slot-body .textbtn.add").count() === 0, "cap (chip): \"Slot full: untick a chip to add\", no \"+ add item\"");
  await p.click("#slot-body .chips .chip:text-is(\"meals\")");
  await waitHead(p, 2);
  await settled(p);
  await p.click(".look-row");
  await p.waitForSelector(".look .plist");
  await settled(p);
  const personalLook = await p.locator(".look").innerText();
  ok(personalLook.includes("Fix the leaking kitchen tap") && !personalLook.includes("Look into the thing Tomás mentioned")
    && !personalLook.includes("Send the roadmap draft to Marta"), "Look in parked: this slot type's parked tasks only, never Unfiltered");
  await p.click(".look-task .look-add");
  await waitHead(p, 3);
  await settled(p);
  ok((await readStore(p, "tasks")).find((t) => t.title === "Fix the leaking kitchen tap").status === "pulled", "pulling a parked task: it is pulled into the day");
  await closeSheet(p);
  await openSheet(p, "personal");
  ok(await p.locator(".look-row").getAttribute("aria-expanded") === "false", "Look in parked: collapsed again on the next open");
  await closeSheet(p);

  // ---- "+ Slot": the picker; then the cap through a pulled task (sports) ----
  await p.click("#plan-board .tile.open");
  await p.waitForSelector("#picker:not([hidden])");
  await settled(p);
  ok(await p.locator("#picker-grid .pick").count() === 7, "picker: the seven hue tiles");
  const taken = await p.evaluate(() => [...document.querySelectorAll("#picker-grid .pick.taken")].map((e) => [e.dataset.type, e.disabled, getComputedStyle(e).textDecorationLine]));
  ok(JSON.stringify(taken) === JSON.stringify([["work", true, "line-through"], ["personal", true, "line-through"]]), "picker: the day's types struck through, not responding");
  ok(await p.locator("#remove-slot").count() === 0 && await p.locator("#picker-cancel").isVisible(), "picker from + Slot: Cancel, no Remove slot");
  const cols = await p.evaluate(() => getComputedStyle(document.getElementById("picker-grid")).gridTemplateColumns.split(" ").length);
  ok(cols === 2, "picker: a 2-column grid");
  await noParked("#picker", "picker");
  await noOverflow(p, "picker");
  await look(p, "picker");
  await shot(p, "picker");
  await forceClick(p.locator("#picker-grid [data-type=work]"));
  await settled(p);
  ok(await p.locator("#picker").isVisible(), "picker: a struck-through type does not respond");
  await p.click("#picker-cancel");
  await p.waitForSelector("#picker", { state: "hidden" });
  await p.click("#plan-board .tile.open");
  await pickType(p, "sports");
  ok(JSON.stringify(await boardTypes(p)) === "[\"work\",\"personal\",\"sports\"]", "+ Slot: the picked type takes the open position");
  // Section 4 (review): tapping the chip the day already carries does not re-apply it; sports stays.
  await p.click("#plan-presets [aria-pressed=true]");
  await settled(p);
  ok(JSON.stringify(await boardTypes(p)) === "[\"work\",\"personal\",\"sports\"]", "chips: re-tapping the chip the day carries changes nothing");
  await openSheet(p, "sports");
  ok(await headText(p) === "Tomorrow · 0 of 3", "free-text sheet: \"Tomorrow · 0 of 3\"");
  await typeItem(p, "Easy run", 1);
  await typeItem(p, "Stretch", 2);
  await p.click(".look-row");
  await p.waitForSelector(".look .plist");
  await settled(p);
  ok(await p.locator(".look-task").count() === 5 && (await p.locator(".look .more").textContent()) === "+2 older", "Look in parked: newest 5 and \"+2 older\"");
  ok((await p.locator(".look-task .prow-title").first().textContent()) === "Book a swim session for Tuesday", "Look in parked: newest first");
  await p.click(".look .more");
  await settled(p);
  ok(await p.locator(".look-task").count() === 7, "Look in parked: \"+N older\" shows the rest");
  await p.click(".look-task:first-child .look-add");
  await waitHead(p, 3);
  await settled(p);
  const adds = p.locator(".look-task .look-add");
  ok(await adds.count() === 6 && (await adds.allTextContents()).every((t) => t === "full") && await adds.evaluateAll((els) => els.every((e) => e.disabled)), "at 3 of 3 with the list open: each \"+ add\" reads \"full\"");
  await forceClick(adds.first());
  await settled(p);
  ok(await headText(p) === "Tomorrow · 3 of 3" && (await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "sports").items.length === 3, "cap (pulled task): a fourth is refused");
  await noOverflow(p, "slot sheet (sports, parked open)");
  await look(p, "slot sheet (sports, parked open)");
  await closeSheet(p);

  // A pulled task leaves the Parked tab; removing it from the day brings it back.
  ok(!(await parkedHas(p, "Book a swim session for Tuesday")), "Parked tab: a pulled task is gone from there");
  await tab(p, "plan");
  await openSheet(p, "sports");
  await p.click("#slot-body .task-item .btn.sq");
  await waitHead(p, 2);
  await closeSheet(p);
  ok(await parkedHas(p, "Book a swim session for Tuesday"), "Parked tab: removed from the day, the task is back");
  ok((await readStore(p, "tasks")).find((t) => t.title === "Book a swim session for Tuesday").status === "parked", "removed: the task is parked again");

  // ---- Swap and swap back: the items return; no confirm ----
  await tab(p, "plan");
  const workBefore = (await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "work").items;
  p.lastDialog = null;
  await p.click("#plan-board .tile.set[data-type=work] .tag");
  await page2Picker(p);
  ok(await p.locator("#remove-slot").isVisible(), "picker from swap: Remove slot is offered");
  await pickType(p, "coaching");
  ok(JSON.stringify(await boardTypes(p)) === "[\"coaching\",\"personal\",\"sports\"]" && /0 of 3/.test(await p.locator("#plan-board [data-type=coaching]").innerText()), "swap: coaching takes work's position, empty");
  ok(JSON.stringify((await readStore(p, "day", rules.tomorrow)).stash.work) === JSON.stringify(workBefore), "swap: work's items wait in the day's stash");
  await p.click("#plan-board .tile.set[data-type=coaching] .tag");
  await pickType(p, "work");
  const workAfter = (await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "work").items;
  ok(JSON.stringify(workAfter) === JSON.stringify(workBefore) && /3 of 3/.test(await p.locator("#plan-board [data-type=work]").innerText()), "swap back: the items return");
  ok(p.lastDialog === null, "swap: no confirm");
  // Swapping personal away returns its pulled task to Parked.
  await p.click("#plan-board .tile.set[data-type=personal] .tag");
  await pickType(p, "family");
  ok(await parkedHas(p, "Fix the leaking kitchen tap"), "swap: the outgoing slot's pulled task is back in Parked");
  await tab(p, "plan");

  // ---- + person (family) ----
  await openSheet(p, "family");
  await p.click("#slot-body .person-add");
  await p.fill("#slot-body .field.person", "Leo");
  await p.press("#slot-body .field.person", "Enter");
  await waitHead(p, 1);
  await settled(p);
  ok(await p.locator("#slot-body .chips .chip[aria-pressed=true]").allTextContents().then((l) => l.includes("Leo")), "+ person: the name is an included chip now");
  ok((await readStore(p, "slotTypes")).find((t) => t.id === "family").bakedIn.some((c) => c.label === "Leo"), "+ person: and a baked-in chip from then on");
  await noOverflow(p, "slot sheet (family)");
  await look(p, "slot sheet (family)");
  await closeSheet(p);
  // Back to personal for the board's shot: swap family → personal, its stashed chips return.
  await p.click("#plan-board .tile.set[data-type=family] .tag");
  await pickType(p, "personal");
  ok((await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "personal").items.map((i) => i.text).join() === "partner,house", "swap back: the chips return");

  // ---- Remove slot ----
  await p.click("#plan-board .tile.set[data-type=sports] .tag");
  await page2Picker(p);
  await p.click("#remove-slot");
  await p.waitForSelector("#picker", { state: "hidden" });
  await settled(p);
  ok(JSON.stringify(await boardTypes(p)) === "[\"work\",\"personal\"]" && await p.locator("#plan-board .tile.open").count() === 2, "Remove slot: the position is open again");
  ok(p.lastDialog === null, "remove: no confirm");
  await noOverflow(p, "plan");
  await look(p, "plan");
  await noParked("#view-plan", "plan board (planned)");
  await shot(p, "plan");
  await openSheet(p, "work");
  await shot(p, "slot");
  await closeSheet(p);

  // ---- 6.2 (review): typed words are written at once, not only on Enter or blur ----
  await openSheet(p, "work");
  const firstField = p.locator("#slot-body input[data-item]").first();
  await firstField.fill("Ship the roadmap v2"); // typing, no Enter, no blur
  await p.waitForFunction(async (d) => {
    const { openStore } = await import("./js/store.js");
    const s = await openStore();
    const day = await s.day(d);
    s.close();
    return day.slots.find((x) => x.type === "work").items[0].text === "Ship the roadmap v2";
  }, rules.tomorrow, { timeout: 3000 }).then(() => true, () => false).then((r) => ok(r, "typing: an edited item is written after a pause, with no Enter or blur"));
  await firstField.fill("Ship the roadmap");
  await p.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await p.waitForFunction(async (d) => {
    const { openStore } = await import("./js/store.js");
    const s = await openStore();
    const day = await s.day(d);
    s.close();
    return day.slots.find((x) => x.type === "work").items[0].text === "Ship the roadmap";
  }, rules.tomorrow, { timeout: 3000 }).then(() => true, () => false).then((r) => ok(r, "typing: an edit is written when the app is put away"));
  await p.evaluate(() => { delete document.visibilityState; });
  await closeSheet(p);
  await openSheet(p, "personal");
  await p.click("#slot-body .textbtn.add");
  await p.locator("#slot-body input[data-new]").fill("Half typed");
  await p.evaluate(() => window.dispatchEvent(new Event("pagehide")));
  await p.waitForFunction(async (d) => {
    const { openStore } = await import("./js/store.js");
    const s = await openStore();
    const day = await s.day(d);
    s.close();
    return day.slots.find((x) => x.type === "personal").items.some((i) => i.text === "Half typed");
  }, rules.tomorrow, { timeout: 3000 }).then(() => true, () => false).then((r) => ok(r, "typing: a new item half typed is written when the app is put away"));
  await closeSheet(p);
  ok((await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "personal").items.filter((i) => i.text === "Half typed").length === 1, "typing: written once, not again on blur");

  // ---- Written at once: a reload keeps it all; Save day stamps savedAt and goes to Today ----
  await p.reload();
  await p.waitForSelector("body[data-ready='1']");
  await tab(p, "plan");
  ok(JSON.stringify(await boardTypes(p)) === "[\"work\",\"personal\"]" && /3 of 3/.test(await p.locator("#plan-board [data-type=work]").innerText()), "every change is written at once: the day survives a reload unsaved");
  await p.click("#save-day");
  await p.waitForSelector("#view-today:not([hidden])");
  await settled(p);
  ok(await p.locator("#tab-today").getAttribute("aria-selected") === "true", "Save day: switches to Today");
  ok(typeof (await readStore(p, "day", rules.tomorrow)).savedAt === "string", "Save day: savedAt stamped");
  ok((await readStore(p, "day", rules.tomorrow)).slots.find((x) => x.type === "personal").items.some((i) => i.text === "Half typed"), "typing: the half-typed item survived the reload");
  // Section 4 and 6.4 (review): Trip would leave a saved day with no slot, so it is dimmed and does nothing.
  await tab(p, "plan");
  ok(await p.locator("#plan-presets [data-preset=trip]").isDisabled(), "saved day: Trip is dimmed");
  await forceClick(p.locator("#plan-presets [data-preset=trip]"));
  await settled(p);
  ok(JSON.stringify(await boardTypes(p)) === "[\"work\",\"personal\"]" && (await readStore(p, "day", rules.tomorrow)).slots.length === 2, "saved day: Trip does not empty it");

  // Remove slot is not offered on the only slot of a saved day.
  await tab(p, "plan");
  await p.click("#plan-next");
  await settled(p);
  await p.click("#plan-presets [data-preset=weekend]");
  await p.waitForFunction(() => document.querySelectorAll("#plan-board .tile.set").length === 1);
  await p.click("#save-day");
  await p.waitForSelector("#view-today:not([hidden])");
  await tab(p, "plan");
  await p.click("#plan-next");
  await settled(p);
  await p.click("#plan-board .tile.set .tag");
  await page2Picker(p);
  ok(await p.locator("#remove-slot").count() === 0, "picker from swap on a saved day's only slot: no Remove slot");
  await p.click("#picker-cancel");
  await p.waitForSelector("#picker", { state: "hidden" });

  ok(p.outside.length === 0, `plan: no request leaves www/${p.outside.length ? ` (${p.outside.join(", ")})` : ""}`);
  ok(p.errors.length === 0, `plan: no page errors${p.errors.length ? ` (${p.errors.join(" | ")})` : ""}`);
  await context.close();
}

async function page2Picker(page) {
  await page.waitForSelector("#picker:not([hidden])");
  await settled(page);
}

// ---- S4 helpers and cases ----

/** Runs `fn(store, rules, arg)` in the page against its own store, and returns what it returns. */
function inStore(page, fn, arg = null) {
  return page.evaluate(async ([src, a]) => {
    const { openStore } = await import("./js/store.js");
    const rules = await import("./js/rules.js");
    const s = await openStore();
    try {
      // eslint-disable-next-line no-new-func
      return await new Function("s", "r", "a", `return (${src})(s, r, a);`)(s, rules, a);
    } finally {
      s.close();
    }
  }, [fn.toString(), arg]);
}

/** Writes a saved day for `date` with these slot types and items, as Plan would leave it. Items: text, or {chip}, or {task}. */
function putPlannedDay(page, date, slots) {
  return inStore(page, async (s, r, { date, slots }) => {
    const types = await s.slotTypes();
    const day = { ...r.makeDay(date, "weekday", slots.map((x) => x.type)), baseline: r.baselineSnapshot(await s.baseline()) };
    const put = await s.putDay(day);
    if (!put.ok) throw new Error(put.reason);
    for (const { type, items = [] } of slots) {
      for (const it of items) {
        let item;
        if (typeof it === "string") item = { kind: "text", text: it };
        else if (it.chip) {
          const c = types.find((t) => t.id === type).bakedIn.find((x) => x.label === it.chip);
          item = { kind: "chip", chipId: c.id, text: c.label };
        } else {
          const t = (await s.tasks()).find((x) => x.title === it.task);
          item = { kind: "task", taskId: t.id };
        }
        const a = await s.addItem(date, type, item);
        if (!a.ok) throw new Error(`${type}: ${a.reason}`);
      }
    }
    await s.saveDay(date);
    return true;
  }, { date, slots });
}

/** The board's tiles: their boxes, and the board's. */
function tiles(page) {
  return page.evaluate(() => {
    const box = (e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; };
    const board = document.getElementById("today-board");
    return { board: box(board), tiles: [...board.querySelectorAll(".day-tile")].map(box), open: board.querySelectorAll(".tile.open").length,
      micTop: document.getElementById("micbar").hidden ? null : document.getElementById("micbar").getBoundingClientRect().top };
  });
}

/**
 * Rule 4: no counter, streak or "N of 3"; rule 2: no title of a task now parked or unplaced (read from the store at the
 * time of the check) and no number next to "parked". `titles`, when given, are also looked for.
 */
async function noCounter(page, selector, where, extra = []) {
  const text = await page.locator(selector).innerText();
  const titles = [...extra, ...(await readStore(page, "tasks")).filter((t) => t.status === "parked" || t.status === "unplaced").map((t) => t.title)];
  ok(!/\d\s*(\/|of)\s*\d/i.test(text) && !/streak/i.test(text), `${where}: no counter, streak or "N of 3"`);
  const shown = titles.filter((t) => text.includes(t));
  ok(shown.length === 0, `${where}: no parked title${shown.length ? ` (${shown.join(", ")})` : ""}`);
  ok(!/parked/i.test(text), `${where}: the word "parked" is not there, so no count of it`);
}

async function foreground(page) {
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.visibilityState;
  });
  await page.waitForTimeout(50);
  await settled(page);
}

function doneOf(page, sel) { return page.locator(sel).evaluateAll((els) => els.map((e) => e.classList.contains("done"))); }

async function s4() {
  // Monday 7 Dec 2026, 09:00 local: the fake clock (the real date is not used here).
  const MON = new Date(2026, 11, 7, 9, 0, 0);
  const { context, page: p } = await newPage({ clockAt: MON });
  await loadSeed(p);
  await settled(p);
  const R = await inStore(p, (s, r) => {
    const today = r.localDateKey();
    return { today, tue: r.addDays(today, 1), wed: r.addDays(today, 2), labels: [0, 1, 2].map((n) => r.dayLabel(r.addDays(today, n))) };
  });
  ok(R.today === "2026-12-07", `S4: the fake clock reads Monday (${R.today})`);
  const titles = (await readStore(p, "tasks")).map((t) => t.title);

  // ---- 7.1 the empty state: no day planned for today ----
  await tab(p, "today");
  ok((await p.locator("#today-date").textContent()) === R.labels[0], "today: the date");
  ok((await p.locator("#today-board").innerText()).includes("Nothing planned for today.") && await p.locator("#plan-today").isVisible(), "today, nothing planned: \"Nothing planned for today.\" and \"Plan today\"");
  ok(await p.locator("#plan-today").evaluate((e) => getComputedStyle(e).backgroundColor) === "rgb(11, 11, 11)", "\"Plan today\" is black");
  ok(await p.locator("#today-board").evaluate((e) => getComputedStyle(e).backgroundColor) === "rgb(241, 233, 218)", "the empty board is cream");
  ok(await p.locator("#today-baseline .chip").count() === 4 && await p.locator("#micbar").isVisible(), "empty state: the baseline chips and the mic bar are there");
  ok(await p.locator("#today-prev").isHidden(), "history: \"‹\" hidden with no earlier day");
  await p.locator("#today-baseline .chip").nth(1).click();
  await settled(p);
  ok((await readStore(p, "day", R.today)).baseline[1].done === true, "empty state: a baseline chip still ticks");
  await p.locator("#today-baseline .chip").nth(1).click();
  await settled(p);
  await noOverflow(p, "today (empty)");
  await look(p, "today (empty)");
  await noCounter(p, "#view-today", "today (empty)", titles); // nothing is planned yet: no task title at all

  // "Plan today" opens Plan on today; the default it writes is not a plan, so Today stays empty (S4's decision).
  await p.click("#plan-today");
  await p.waitForSelector("#view-plan:not([hidden])");
  await settled(p);
  ok(await planSub(p) === "today" && (await p.locator("#plan-date").textContent()) === R.labels[0], "\"Plan today\" opens Plan on today");
  await tab(p, "today");
  ok(await p.locator("#plan-today").isVisible(), "an untouched default written by Plan does not show as planned");

  // ---- 7.1 boards of 1, 2, 3 and 4 slots fill the board with equal tiles, no placeholders ----
  const sets = [
    [{ type: "personal", items: ["Groceries"] }],
    [{ type: "work", items: ["Ship the roadmap"] }, { type: "personal", items: [] }],
    [{ type: "work", items: ["Ship the roadmap"] }, { type: "personal" }, { type: "sports", items: ["Easy run"] }],
    [{ type: "work", items: ["Ship the roadmap"] }, { type: "personal" }, { type: "sports" }, { type: "apps" }],
  ];
  for (const slots of sets) {
    const n = slots.length;
    await putPlannedDay(p, R.today, slots);
    await tab(p, "today");
    const t = await tiles(p);
    const w = t.tiles.map((x) => x.w);
    const h = t.tiles.map((x) => x.h);
    const equal = Math.max(...w) - Math.min(...w) < 1.5 && Math.max(...h) - Math.min(...h) < 1.5;
    const cols = n === 4 ? 2 : 1;
    const rows = n === 4 ? 2 : n;
    const fills = Math.abs(cols * w[0] + (cols - 1) * 2 - t.board.w) < 2 && Math.abs(rows * h[0] + (rows - 1) * 2 - t.board.h) < 3;
    ok(t.tiles.length === n && t.open === 0, `today, ${n} slot${n > 1 ? "s" : ""}: ${n} tile${n > 1 ? "s" : ""}, no placeholder`);
    ok(equal && fills, `today, ${n} slot${n > 1 ? "s" : ""}: equal tiles fill the board (${cols}×${rows}; ${w.map(Math.round).join("/")} × ${h.map(Math.round).join("/")})`);
    ok(t.micTop !== null && Math.abs(t.board.y + t.board.h - t.micTop) < 3 && t.board.h > 300, `today, ${n} slot${n > 1 ? "s" : ""}: the board reaches the mic bar`);
    await noOverflow(p, `today (${n} slots)`);
  }
  const names = await p.locator("#today-board .tile-name").allTextContents();
  ok(JSON.stringify(names) === JSON.stringify(["Work ›", "Personal ›", "Sports ›", "Apps ›"]), "tile: the slot name with \" ›\"");
  ok(await p.locator("#today-board [data-type=apps] .item").count() === 0 && (await p.locator("#today-board [data-type=apps]").textContent()).trim() === "Apps ›",
    "a slot with no items shows only its name");

  // The fullest board that has three rows: three slots of three items each; every row is whole, no tile scrolls.
  await putPlannedDay(p, R.today, ["work", "sports", "apps"].map((type) => ({ type, items: ["First thing to do", "Second thing to do", "Third thing to do"] })));
  await tab(p, "today");
  const whole = await p.evaluate(() => [...document.querySelectorAll("#today-board .day-tile")].map((t) => {
    const tb = t.getBoundingClientRect();
    const rows = [...t.querySelectorAll(".item")].every((i) => { const b = i.getBoundingClientRect(); return b.top >= tb.top - 0.5 && b.bottom <= tb.bottom + 0.5 && b.height >= 43.5; });
    return t.scrollHeight <= t.clientHeight && rows;
  }));
  ok(whole.length === 3 && whole.every(Boolean), "today, 3 slots of 3 items at 360×740: every item row whole (44 px), no tile scrolls");

  // ---- The day of the phone check: three slots with items, a pulled task and a chip ----
  await putPlannedDay(p, R.today, [
    { type: "work", items: ["Ship the roadmap", "Hiring panel notes", "Review Marta's deck"] },
    { type: "personal", items: [{ chip: "partner" }, { task: "Fix the leaking kitchen tap" }] },
    { type: "sports", items: ["Easy run", "Stretch"] },
  ]);
  await tab(p, "today");
  ok((await readStore(p, "tasks")).find((t) => t.title === "Fix the leaking kitchen tap").status === "pulled", "the kitchen tap task is pulled into today");
  await noOverflow(p, "today (3 slots)");
  await look(p, "today (3 slots)");
  await noCounter(p, "#view-today", "today (planned)");
  await shot(p, "today");

  // ---- 7.2 ticks: two items and a baseline chip ----
  await p.click("#today-board [data-type=work] .item >> nth=0");
  await p.click("#today-board [data-type=personal] .item:has-text('Fix the leaking kitchen tap')");
  await p.click("#today-baseline .chip:text-is('tidy up')");
  await settled(p);
  const ticked = p.locator("#today-board .item.done");
  ok(await ticked.count() === 2, "tick: two items crossed out");
  const style = await ticked.first().evaluate((e) => {
    const t = e.querySelector(".t");
    const after = getComputedStyle(t, "::after");
    return { opacity: getComputedStyle(t).opacity, line: after.transform, height: after.height, color: after.backgroundColor };
  });
  ok(style.opacity === "0.5" && (style.line === "none" || style.line === "matrix(1, 0, 0, 1, 0, 0)") && style.height === "2px" && style.color === "rgb(11, 11, 11)",
    `tick: a strikethrough line and the text at 50 % (${JSON.stringify(style)})`);
  const chip = p.locator("#today-baseline .chip:text-is('tidy up')");
  ok(await chip.evaluate((e) => getComputedStyle(e).backgroundColor) === "rgb(11, 11, 11)" && await chip.evaluate((e) => getComputedStyle(e).color) === "rgb(241, 233, 218)",
    "baseline chip ticked: black fill, cream text");
  ok((await readStore(p, "tasks")).find((t) => t.title === "Fix the leaking kitchen tap").status === "done", "ticking a pulled task item: pulled → done");
  ok(p.lastDialog == null || p.lastDialog === undefined, "tick: no confirm");
  await noCounter(p, "#view-today", "today (crossed out)");
  await look(p, "today (crossed out)");
  await shot(p, "crossed");
  // Without reduced motion the line draws in about 250 ms.
  const motion = await p.evaluate(() => getComputedStyle(document.querySelector("#today-board .item .t"), "::after").transitionDuration);
  ok(motion === "0s", `reduced motion: no draw (${motion})`);
  ok(/\.item \.t::after \{[^}]*transition: transform \.25s/.test(css()), "the strikethrough draws in 250 ms when motion is allowed");

  // A tick survives a reload and shows in the focus view.
  await p.reload();
  await p.waitForSelector("body[data-ready='1']");
  await settled(p);
  ok(JSON.stringify(await doneOf(p, "#today-board [data-type=work] .item")) === "[true,false,false]" && await p.locator("#today-board .item.done").count() === 2
    && await p.locator("#today-baseline .chip[aria-pressed=true]").count() === 1, "a reload: the ticks are all still there");
  await p.click("#today-board [data-type=work] .tile-name");
  await p.waitForSelector("#focus:not([hidden])");
  await settled(p);
  ok(JSON.stringify(await doneOf(p, "#focus-items .frow")) === "[true,false,false]", "focus view: the tick from the board is there");
  const focus = await p.evaluate(() => {
    const f = document.getElementById("focus");
    const box = f.querySelector(".frow .box").getBoundingClientRect();
    return { bg: getComputedStyle(f).backgroundColor, name: document.getElementById("focus-name").textContent, size: parseFloat(getComputedStyle(document.getElementById("focus-name")).fontSize),
      back: document.getElementById("focus-back").textContent, square: Math.abs(box.width - box.height) < 0.5, full: f.getBoundingClientRect().height >= 739,
      tick: f.querySelector(".frow.done .box").textContent, boxFill: getComputedStyle(f.querySelector(".frow.done .box")).backgroundColor };
  });
  ok(focus.bg === "rgb(182, 219, 63)" && focus.full && focus.name === "Work" && focus.size >= 60 && focus.back === "‹ Today", `focus view: full screen in the hue, the name huge, "‹ Today" (${focus.size}px)`);
  ok(focus.square && focus.tick === "✓" && focus.boxFill === "rgb(11, 11, 11)", "focus view: a square tick box, black with ✓ when done");
  await noOverflow(p, "focus view");
  await look(p, "focus view");
  await noCounter(p, "#focus", "focus view");
  await p.click("#focus-items .frow >> nth=2");
  await settled(p);
  await p.click("#focus-back");
  await p.waitForSelector("#focus", { state: "hidden" });
  await settled(p);
  ok(JSON.stringify(await doneOf(p, "#today-board [data-type=work] .item")) === "[true,false,true]", "a tick in the focus view: the board agrees (the same data)");
  // Untick the task: done → pulled; then leave it unticked for the next day.
  await p.click("#today-board [data-type=personal] .item:has-text('Fix the leaking kitchen tap')");
  await settled(p);
  ok((await readStore(p, "tasks")).find((t) => t.title === "Fix the leaking kitchen tap").status === "pulled", "unticking a task item: done → pulled");
  // A second pulled task, ticked: it stays done across the rollover.
  await inStore(p, async (s, r, date) => {
    const t = (await s.tasks()).find((x) => x.title === "Book a swim session for Tuesday");
    await s.addItem(date, "sports", { kind: "task", taskId: t.id });
  }, R.today);
  await tab(p, "today");
  await p.click("#today-board [data-type=sports] .item:has-text('Book a swim session for Tuesday')");
  await settled(p);

  // ---- 7.4 the snapshot: a Settings edit does not rewrite the day already shown ----
  await tab(p, "parked");
  await p.click("#open-settings");
  await settled(p);
  const second = p.locator("#baseline-list input").nth(1);
  await second.fill("laundry");
  await second.press("Enter");
  await p.waitForFunction(() => document.querySelectorAll("#baseline-list input")[1]?.value === "laundry");
  await p.click("#close-settings");
  await tab(p, "today");
  ok(JSON.stringify(await p.locator("#today-baseline .chip").allTextContents()) === JSON.stringify(["plants", "tidy up", "read", "post"]),
    "a baseline edit in Settings does not rewrite today's snapshot");

  // ---- 7.3 the date changes: Tuesday, on coming to the foreground ----
  await p.clock.setSystemTime(new Date(2026, 11, 8, 8, 0, 0));
  await foreground(p);
  ok((await p.locator("#today-date").textContent()) === R.labels[1], `foreground on the next day: Today shows ${R.labels[1]}`);
  ok(await p.locator("#plan-today").isVisible(), "the new day has no plan: the empty state");
  ok(JSON.stringify(await p.locator("#today-baseline .chip").allTextContents()) === JSON.stringify(["plants", "laundry", "read", "post"]),
    "the new day's snapshot is taken from Settings when it is first shown as today");
  const after = await readStore(p, "tasks");
  ok(after.find((t) => t.title === "Fix the leaking kitchen tap").status === "parked", "the rollover: yesterday's unticked pulled task is back to parked");
  ok(after.find((t) => t.title === "Book a swim session for Tuesday").status === "done", "the rollover: a ticked one stays done");
  ok(await parkedHas(p, "Fix the leaking kitchen tap"), "with the clock moved a day: the unticked task is back in Parked");
  ok(!(await parkedHas(p, "Book a swim session for Tuesday")), "the ticked task is not in Parked");

  // ---- 7.4 history: yesterday is one "‹" away; read-only but for ticks; no mic bar; "Today" returns ----
  await tab(p, "today");
  ok(await p.locator("#today-prev").isVisible(), "history: \"‹\" shows when an earlier day exists");
  await p.click("#today-prev");
  await settled(p);
  ok((await p.locator("#today-date").textContent()) === R.labels[0], "history: one \"‹\" and yesterday is on screen");
  ok(await p.locator("#micbar").isHidden() && await p.locator("#plan-today").count() === 0, "past day: no mic bar, no \"Plan today\"");
  ok(await p.locator("#today-back").isVisible() && await p.locator("#today-prev").isHidden(), "past day: a \"Today\" button; no earlier day, so no \"‹\"");
  ok(await p.locator("#today-board .item.done").count() === 3, "past day: as it ended");
  ok(await p.locator("#view-today input, #view-today textarea, #view-today .tag, #view-today .tile.open").count() === 0, "past day: nothing to edit, only ticks");
  ok(JSON.stringify(await p.locator("#today-baseline .chip").allTextContents()) === JSON.stringify(["plants", "tidy up", "read", "post"]),
    "past day: its own baseline snapshot, not the Settings list");
  const forward = await p.evaluate(() => [...document.querySelectorAll("#view-today button")].filter((b) => !b.hidden && /›$/.test(b.textContent) && !b.classList.contains("tile-name")).length);
  ok(forward === 0, "history: no forward step");
  await noCounter(p, "#view-today", "past day", ["Fix the leaking kitchen tap"]);
  await noOverflow(p, "past day");
  await look(p, "past day");
  // A forgotten tick, fixed: an item and a baseline chip.
  await p.click("#today-board [data-type=sports] .item >> nth=1");
  await p.click("#today-baseline .chip:text-is('post')");
  await settled(p);
  const mon = await readStore(p, "day", R.today);
  ok(mon.slots.find((x) => x.type === "sports").items[1].done === true && mon.baseline.find((c) => c.label === "post").done, "past day: ticks are taken (items and baseline)");
  await p.click("#today-board [data-type=work] .tile-name");
  await p.waitForSelector("#focus:not([hidden])");
  await settled(p);
  await noCounter(p, "#focus", "focus view (past day)", ["Fix the leaking kitchen tap"]);
  await p.click("#focus-back");
  await p.waitForSelector("#focus", { state: "hidden" });
  await settled(p);
  ok((await p.locator("#today-date").textContent()) === R.labels[0], "focus view closes back to the past day");
  await p.click("#today-back");
  await settled(p);
  ok((await p.locator("#today-date").textContent()) === R.labels[1] && await p.locator("#micbar").isVisible() && await p.locator("#today-back").isHidden(), "\"Today\" returns to today, with the mic bar");
  // The Today tab also returns from a past day.
  await p.click("#today-prev");
  await settled(p);
  await tab(p, "today");
  ok((await p.locator("#today-date").textContent()) === R.labels[1], "the Today tab returns from a past day");

  // ---- 7.3 at local midnight while open ----
  await p.clock.setSystemTime(new Date(2026, 11, 8, 23, 59, 30));
  await foreground(p); // re-arms the midnight timer for the new time
  ok((await p.locator("#today-date").textContent()) === R.labels[1], "23:59:30: still Tuesday");
  await p.clock.runFor(31000);
  await p.waitForFunction((l) => document.getElementById("today-date").textContent === l, R.labels[2], { timeout: 5000 }).then(() => true, () => false)
    .then((r) => ok(r, `at midnight with the app open: Today shows ${R.labels[2]}`));
  await settled(p);
  ok(await p.locator("#today-prev").isVisible(), "after midnight: \"‹\" leads back");
  await p.click("#today-prev");
  await settled(p);
  ok((await p.locator("#today-date").textContent()) === R.labels[0], "Tuesday was never planned, so \"‹\" goes straight to Monday");

  // Review minor 1: a slot sheet left open across midnight writes what was typed and closes; Plan moves to the new
  // tomorrow, so nothing more is written to the day that just passed.
  await p.clock.setSystemTime(new Date(2026, 11, 9, 23, 59, 30));
  await foreground(p);
  await tab(p, "plan");
  await openSheet(p, "personal");
  await p.click("#slot-body .textbtn.add");
  await p.locator("#slot-body input[data-new]").fill("Typed before midnight");
  await p.clock.runFor(31000);
  await p.waitForSelector("#slot", { state: "hidden", timeout: 5000 }).then(() => true, () => false)
    .then((r) => ok(r, "midnight with a slot sheet open: the sheet closes"));
  await settled(p);
  ok((await readStore(p, "day", "2026-12-10")).slots.find((x) => x.type === "personal").items.some((i) => i.text === "Typed before midnight"),
    "midnight with a slot sheet open: what was typed is written first");
  ok(await planSub(p) === "tomorrow" && (await p.locator("#plan-date").textContent()) === await p.evaluate(async () => (await import("./js/rules.js")).dayLabel("2026-12-11")),
    "midnight on Plan: \"tomorrow\" moves with the date");
  await tab(p, "today");

  ok(p.outside.length === 0, `today: no request leaves www/${p.outside.length ? ` (${p.outside.join(", ")})` : ""}`);
  ok(p.errors.length === 0, `today: no page errors${p.errors.length ? ` (${p.errors.join(" | ")})` : ""}`);
  await context.close();

  // ---- On app open: a reload on the next day runs the rollover before Today is drawn ----
  const { context: c2, page: q } = await newPage({ clockAt: MON });
  await loadSeed(q);
  await putPlannedDay(q, R.today, [{ type: "personal", items: [{ task: "Fix the leaking kitchen tap" }] }]);
  await q.clock.setSystemTime(new Date(2026, 11, 8, 7, 0, 0));
  await q.reload();
  await q.waitForSelector("body[data-ready='1']");
  await settled(q);
  ok((await readStore(q, "tasks")).find((t) => t.title === "Fix the leaking kitchen tap").status === "parked", "on app open the next day: the unticked pulled task is back to parked");
  ok(await q.locator("#today-prev").isVisible(), "on app open the next day: yesterday is one \"‹\" away");
  await c2.close();
}

// ---- S5: Full export ----

/** The whole database as Copy backup reads it, without its timestamp, plus the meta rows: for "nothing changed". */
function storeState(page) {
  return inStore(page, async (s) => {
    const b = await s.exportBackup(new Date(0));
    const shown = await s._read(["meta"], (tx) => new Promise((res) => { tx.objectStore("meta").get("shown").onsuccess = (e) => res(e.target.result ?? null); }));
    return JSON.stringify({ b, key: await s.apiKey(), meta: await s.meta(), shown });
  });
}

/** PL-8: the one link of Settings, by a tap and by keyboard. The page itself is played here: no request leaves the test. */
async function privacyLink(page, context, where) {
  const URL_ = "https://apcanario.github.io/ram/privacy.html", link = page.locator("#settings").getByRole("link");
  ok(await link.count() === 1 && (await link.getAttribute("href")) === URL_, `PL-8 ${where}: Settings has one link, the privacy policy`);
  await context.route(URL_, (r) => r.fulfill({ contentType: "text/html", body: "<title>policy</title>" }));
  await link.scrollIntoViewIfNeeded();
  const box = await link.boundingBox();
  ok(box.height >= 44 && box.width >= 44, `PL-8 ${where}: the link is a target of 44 px (${Math.round(box.width)}x${Math.round(box.height)})`);
  const opens = async (act) => {
    const [tab] = await Promise.all([context.waitForEvent("page", { timeout: 5000 }), act()]);
    await tab.waitForLoadState();
    const got = tab.url();
    await tab.close();
    return got === URL_ && await page.locator("#settings").isVisible();
  };
  ok(await opens(() => link.click()), `PL-8 ${where}: a tap opens the policy beside ram; Settings stays open`);
  await page.locator("#paste-backup").focus();
  for (let i = 0; i < 4 && !(await link.evaluate((n) => n === document.activeElement)); i++) await page.keyboard.press("Tab");
  ok(await link.evaluate((n) => n === document.activeElement && getComputedStyle(n).outlineStyle === "solid"), `PL-8 ${where}: Tab comes to the link and shows it`);
  ok(await opens(() => page.keyboard.press("Enter")), `PL-8 ${where}: Enter opens it`);
}

async function s5() {
  const MON = new Date(2026, 11, 7, 9, 0, 0); // Monday 7 Dec 2026, the fake clock
  const { context, page: p } = await newPage({ native: true, clockAt: MON });
  await loadSeed(p);
  await settled(p);
  // A fixture: yesterday and today planned and saved, with ticks on items and a baseline chip; one task pulled.
  await putPlannedDay(p, "2026-12-06", [{ type: "sports", items: ["Swim 2 km", "Stretch"] }]);
  await putPlannedDay(p, "2026-12-07", [
    { type: "work", items: ["Draft the brief", "Call the printer"] },
    { type: "personal", items: [{ chip: "partner" }, { task: "Fix the leaking kitchen tap" }] },
  ]);
  await inStore(p, async (s) => {
    const sun = await s.day("2026-12-06");
    await s.tickItem("2026-12-06", "sports", sun.slots[0].items[0].id, "2026-12-07");
    const mon = await s.day("2026-12-07");
    await s.tickItem("2026-12-07", "work", mon.slots[0].items[0].id, "2026-12-07");
    await s.tickItem("2026-12-07", "personal", mon.slots[1].items[0].id, "2026-12-07");
    await s.tickBaseline("2026-12-07", mon.baseline[1].id, "2026-12-07");
  });
  await p.reload();
  await p.waitForSelector("body[data-ready='1']");
  await settled(p);

  const board = async () => ({
    today: await p.locator("#view-today").innerText(),
    // Review minor 5: the focus view of a slot and the past day ("‹") too.
    focus: await (async () => {
      await p.click("#today-board [data-type=work] .tile-name");
      await p.waitForSelector("#focus:not([hidden])");
      await settled(p);
      const t = await p.locator("#focus").innerText();
      await p.click("#focus-back");
      await p.waitForSelector("#focus", { state: "hidden" });
      return t;
    })(),
    past: await (async () => {
      await p.click("#today-prev");
      await p.waitForSelector("#today-back:not([hidden])");
      await settled(p);
      const t = await p.locator("#view-today").innerText();
      await p.click("#today-back");
      await p.waitForSelector("#today-back", { state: "hidden" });
      await settled(p);
      return t;
    })(),
    parked: await (async () => { await tab(p, "parked"); return p.locator("#view-parked").innerText(); })(),
    plan: await (async () => { await tab(p, "plan"); return p.locator("#plan-board").innerText(); })(),
  });
  await tab(p, "today");
  const screensBefore = await board();

  await tab(p, "parked");
  await p.click("#open-settings");
  await p.waitForSelector("#settings:not([hidden])");
  await settled(p);
  await p.fill("#api-key", KEY);
  await p.locator("#api-key").dispatchEvent("change");
  await p.waitForTimeout(100);
  const before = await storeState(p);
  ok(await p.locator("#copy-export").isVisible() && (await p.locator("#copy-export").innerText()).trim().toLowerCase() === "copy export", "S5 settings: \"Copy export\" is there");
  const near = await p.evaluate(() => document.getElementById("copy-export").parentElement === document.getElementById("copy-backup").parentElement
    && document.getElementById("copy-backup").nextElementSibling === document.getElementById("copy-export"));
  ok(near, "S5 settings: \"Copy export\" sits next to \"Copy backup\"");
  ok(await p.locator("#view-today, #view-plan, #view-parked").evaluateAll((els) => els.every((e) => !e.querySelector("#copy-export"))), "S5: the export lives only in Settings");
  await p.click("#copy-export");
  await p.waitForFunction(() => document.getElementById("backup-status").textContent.startsWith("Export copied"));
  const clip = await p.evaluate(() => navigator.clipboard.readText());
  ok(clip.startsWith("# ram export"), "S5 copy export: the readable export is on the clipboard");
  ok(clip.includes("- [x] Draft the brief") && clip.includes("- [ ] Call the printer"), "S5 copy export: done and not-done marks on items");
  ok(clip.includes("- [x] partner · chip") && clip.includes("- [ ] Fix the leaking kitchen tap · parked task"), "S5 copy export: a chip and a pulled task, with their marks");
  ok(/Baseline: \[ \] plants · \[x\] tidy up/.test(clip), "S5 copy export: the baseline chips, ticked or not");
  ok(clip.indexOf("· 2026-12-07") < clip.indexOf("· 2026-12-06") && clip.includes("- [x] Swim 2 km") && clip.includes("- [ ] Stretch"), "S5 copy export: every planned day, newest first");
  const tasks = await readStore(p, "tasks");
  const missing = tasks.filter((t) => !clip.includes(t.title));
  ok(missing.length === 0, `S5 copy export: every task listed (parked, pulled and the capture)${missing.length ? ` (missing ${missing.map((t) => t.title).join(", ")})` : ""}`);
  ok(clip.includes("Look into the thing Tomás mentioned (unplaced"), "S5 copy export: the unplaced capture");
  ok(/## Baseline list\n\n- plants\n- tidy up\n- read\n- post/.test(clip), "S5 copy export: the baseline list");
  ok(clip.includes("date,slot,text,kind,done") && clip.includes("2026-12-07,Work,Draft the brief,text,yes") && clip.includes("2026-12-07,Work,Call the printer,text,no"), "S5 copy export: the CSV of every item");
  ok(!clip.includes(KEY) && !/apiKey/i.test(clip) && !/sk-ant-/.test(clip), "S5 copy export (APK, key set): no key in it");
  ok(await storeState(p) === before, "S5 copy export: nothing in the store changed");
  await noOverflow(p, "S5 settings");
  await look(p, "S5 settings");
  await privacyLink(p, context, "APK");
  await p.click("#close-settings");
  await settled(p);
  await tab(p, "today");
  const screensAfter = await board();
  ok(screensBefore.past.includes("Swim 2 km") && screensBefore.focus.includes("Draft the brief"), "S5: the past day and the focus view were read");
  ok(JSON.stringify(screensAfter) === JSON.stringify(screensBefore), "S5: Today, the focus view, the past day, Parked and the Plan board are as they were");
  for (const name of ["today", "plan", "parked"]) {
    await tab(p, name);
    ok(!/export/i.test(await p.locator(`#view-${name}`).innerText()), `S5 ${name}: nothing about the export`);
  }
  ok(p.errors.length === 0, `S5: no page errors${p.errors.length ? ` (${p.errors.join(" | ")})` : ""}`);
  await context.close();

  // No clipboard at all (both ways refused): the export is shown in the fallback box to copy by hand.
  const blocked = () => {
    Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("no")), readText: () => Promise.reject(new Error("no")) }, configurable: true });
    document.execCommand = () => false;
  };
  const { context: c2, page: q } = await newPage({ clockAt: MON, init: blocked });
  await loadSeed(q);
  await putPlannedDay(q, "2026-12-07", [{ type: "work", items: ["Draft the brief", "Call the printer"] }]);
  await inStore(q, async (s) => { const d = await s.day("2026-12-07"); await s.tickItem("2026-12-07", "work", d.slots[0].items[0].id, "2026-12-07"); });
  await tab(q, "parked");
  await q.click("#open-settings");
  await q.waitForSelector("#settings:not([hidden])");
  await settled(q);
  ok(await q.locator("#export-fallback").isHidden(), "S5 fallback: the box is hidden until needed");
  await q.click("#copy-export");
  await q.waitForSelector("#export-fallback:not([hidden])");
  const box = await q.locator("#export-area").inputValue();
  ok(box.includes("- [x] Draft the brief") && box.includes("- [ ] Call the printer") && !/apiKey/i.test(box), "S5 fallback: no clipboard, the export is in the box with its marks");
  ok((await q.locator("#backup-status").innerText()).startsWith("Could not reach the clipboard"), "S5 fallback: the status says so");
  await noOverflow(q, "S5 settings (fallback box)");
  await look(q, "S5 settings (fallback box)");
  await privacyLink(q, c2, "web");
  ok(q.errors.length === 0, `S5 fallback: no page errors${q.errors.length ? ` (${q.errors.join(" | ")})` : ""}`);
  await c2.close();
}

// ---- S7 ----

/** A long-press: the pointer held down on the element's centre for more than 500 ms, then let go. */
async function longPressOn(page, loc) {
  await loc.scrollIntoViewIfNeeded();
  const b = await loc.boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + Math.min(b.height / 2, 20));
  await page.mouse.down();
  await page.waitForTimeout(650);
  await page.mouse.up();
  await page.waitForSelector("#act:not([hidden])");
  await settled(page);
}

async function actButtons(page) {
  return page.evaluate(() => [...document.querySelectorAll("#act-buttons button")].filter((b) => b.offsetParent).map((b) => b.textContent));
}

async function s7() {
  const MON = new Date(2026, 11, 7, 9, 0, 0);
  const { context, page: p } = await newPage({ native: true, clockAt: MON });
  await loadSeed(p);
  await settled(p);
  // A note the silent path sent to Unfiltered, as the S6 APK did on Pedro's phone, with the error S7 keeps.
  await inStore(p, async (s, r) => {
    const t = r.makePending("buying cat food", new Date(2026, 11, 6, 20));
    await s.putTask({ ...t, status: "unplaced", error: r.replyError(400, { type: "error", error: { type: "invalid_request_error",
      message: "This API key is not scoped to a workspace, so this request must include the anthropic-workspace-id header with the ID of the workspace to use." } }) });
    return true;
  });

  // ---- Parked: the opened Unfiltered row shows the error line, under the words; nothing else shows it ----
  await tab(p, "parked");
  const row = p.locator('.pgroup[data-group=unfiltered] .prow:has-text("buying cat food")');
  ok(!(await p.locator("#view-parked").innerText()).includes("Not filed"), "S7 Parked: the error line is not on a closed row");
  await row.locator(".prow-head").click();
  await settled(p);
  const line = await row.locator(".prow-error").innerText();
  ok(line.startsWith("Not filed: 400 · invalid_request_error"), `S7 Parked: the opened row shows "Not filed: 400 · invalid_request_error" (${line.slice(0, 60)})`);
  const order = await row.evaluate((r) => { const dd = [...r.querySelectorAll("dd")].pop(); const e = r.querySelector(".prow-error"); return !!(dd.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING); });
  ok(order, "S7 Parked: the line sits under the transcript");
  ok(await row.locator(".prow-acts [data-act=edit]").isVisible() && await row.locator(".prow-acts [data-act=delete]").isVisible(), "S7 Parked: the opened row has Edit and Delete");
  await noOverflow(p, "S7 parked (error line)");
  await look(p, "S7 parked (error line)");
  await row.locator(".prow-error").scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${SHOTS}parked-error.png` });
  for (const t of ["today", "plan"]) {
    await tab(p, t);
    ok(!(await p.locator(`#view-${t}`).innerText()).includes("Not filed"), `S7 ${t}: no error line`);
  }

  // ---- Parked: a long-press on a row opens Edit/Delete; Delete, Undo; Edit renames ----
  await tab(p, "parked");
  const tap = p.locator('.prow-head:has-text("Fix the leaking kitchen tap")');
  await longPressOn(p, tap);
  ok(JSON.stringify(await actButtons(p)) === JSON.stringify(["Edit", "Delete"]), "S7 Parked: long-press opens Edit and Delete");
  ok(await p.locator(".prow.open").count() === 1 && await p.locator('.prow.open:has-text("buying cat food")').count() === 1, "S7 Parked: the long-press did not open or close a row");
  await p.click("#act-delete");
  await settled(p);
  ok(await p.locator('.prow-head:has-text("Fix the leaking kitchen tap")').count() === 0, "S7 Parked: Delete removes the task, no confirm");
  ok((await p.locator("#toast").innerText()).toUpperCase().includes("DELETED"), "S7 Parked: toast \"Deleted · Undo\"");
  await p.click("#toast .toast-undo");
  await settled(p);
  await p.waitForSelector('.prow-head:has-text("Fix the leaking kitchen tap")');
  ok(true, "S7 Parked: Undo puts it back");
  await longPressOn(p, p.locator('.prow-head:has-text("Fix the leaking kitchen tap")'));
  await p.click("#act-edit-btn");
  await p.fill("#act-input", "Fix the kitchen tap");
  await p.click("#act-save");
  await settled(p);
  ok(await p.locator('.prow-head:has-text("Fix the kitchen tap")').count() === 1, "S7 Parked: Edit renames the task in place");
  await noOverflow(p, "S7 parked (after edit)");

  // ---- Settings: Categories at 360 px; add Garden with two fixed items ----
  await p.click("#open-settings");
  await p.waitForSelector("#settings:not([hidden])");
  await settled(p);
  ok(await p.locator("#cat-list .cat[data-cat]").count() === 7, "S7 Settings: the seven seeded categories are rows");
  await noOverflow(p, "S7 settings (categories)");
  await look(p, "S7 settings (categories)");
  await p.locator("#cat-new").scrollIntoViewIfNeeded();
  await p.fill('#cat-new input[aria-label="New category: name"]', "Garden");
  await p.fill('#cat-new input[aria-label="New category: description"]', "the garden: plants, watering, the tomatoes");
  await p.click('#cat-new .hue[data-hue="#3FD0AC"]');
  await settled(p);
  await p.fill('#cat-new input[aria-label="New category: name"]', "Garden");
  await p.fill('#cat-new input[aria-label="New category: description"]', "the garden: plants, watering, the tomatoes");
  await p.click("#cat-add");
  await p.waitForFunction(() => [...document.querySelectorAll("#cat-list .cat[data-cat] .cat-name")].some((e) => e.value === "Garden"));
  await settled(p);
  const garden = (await readStore(p, "types")).find((t) => t.name === "Garden");
  ok(!!garden && garden.hue === "#3FD0AC" && garden.description.startsWith("the garden"), "S7 Settings: a new category with its hue and description");
  for (const label of ["water", "weed"]) {
    await settled(p);
    const add = p.locator(`#chips-${garden.id} input[placeholder=Add]`);
    await add.fill(label);
    await add.press("Enter");
    await p.waitForFunction(([id, l]) => [...document.querySelectorAll(`#chips-${id} input`)].some((e) => e.value === l), [garden.id, label], { timeout: 5000 })
      .catch(async () => { console.log("S7 debug:", label, await p.evaluate((id) => document.getElementById(`chips-${id}`)?.outerHTML.slice(0, 600), garden.id), JSON.stringify((await readStore(p, "types")).find((t) => t.id === garden.id))); throw new Error("fixed item not shown"); });
  }
  await settled(p);
  ok((await readStore(p, "types")).find((t) => t.id === garden.id).bakedIn.map((c) => c.label).join() === "water,weed", "S7 Settings: its two fixed items");
  // Review should-fix 1: removing a fixed item has Undo for 6 s.
  await p.click(`#chips-${garden.id} button[aria-label="Remove weed"]`);
  await settled(p);
  ok((await readStore(p, "types")).find((t) => t.id === garden.id).bakedIn.map((c) => c.label).join() === "water"
    && (await p.locator("#toast").innerText()).toUpperCase().includes("DELETED"), "S7 Settings: × removes a fixed item, toast \"Deleted · Undo\"");
  await p.click("#toast .toast-undo");
  await settled(p);
  await p.waitForFunction((id) => [...document.querySelectorAll(`#chips-${id} input`)].some((e) => e.value === "weed"), garden.id);
  ok((await readStore(p, "types")).find((t) => t.id === garden.id).bakedIn.map((c) => c.label).join() === "water,weed", "S7 Settings: Undo puts the fixed item back");
  await noOverflow(p, "S7 settings (a new category)");
  await look(p, "S7 settings (a new category)");
  await p.screenshot({ path: `${SHOTS}settings-categories.png` });
  await p.click("#close-settings");
  await settled(p);

  // ---- Plan: Garden in the picker and its sheet, with its fixed items as chips; rules 2 and 4 ----
  await tab(p, "plan");
  await p.click("#plan-presets [data-preset=trip]");
  await settled(p);
  await p.click("#plan-board .tile.open >> nth=0");
  await p.waitForSelector("#picker:not([hidden])");
  await settled(p);
  ok(await p.locator(`#picker-grid [data-type="${garden.id}"]`).innerText() === "GARDEN" || (await p.locator(`#picker-grid [data-type="${garden.id}"]`).innerText()).toUpperCase() === "GARDEN", "S7 picker: Garden is there");
  await noOverflow(p, "S7 picker (eight categories)");
  await nothingParked(p, "#picker", "S7 picker");
  await p.click(`#picker-grid [data-type="${garden.id}"]`);
  await p.waitForSelector("#picker", { state: "hidden" });
  await settled(p);
  await openSheet(p, garden.id);
  const chipsText = await p.locator("#slot-body .chips").innerText();
  ok(/water/i.test(chipsText) && /weed/i.test(chipsText) && (await headText(p)).startsWith("Fixed items"), "S7 sheet: Garden's fixed items as chips");
  await nothingParked(p, "#slot", "S7 Garden sheet (collapsed)");
  await p.click('#slot-body .chips .chip:text-is("water")');
  await waitHead(p, 1);
  await typeItem(p, "Water the tomatoes", 2);
  // Long-press in the sheet: on a typed field, Edit/Delete; Delete with Undo.
  await longPressOn(p, p.locator("#slot-body input.item-field:not([data-new])").first());
  ok(JSON.stringify(await actButtons(p)) === JSON.stringify(["Edit", "Delete"]), "S7 sheet: long-press on an item opens Edit and Delete");
  await p.click("#act-delete");
  await waitHead(p, 1);
  ok(true, "S7 sheet: Delete takes the item off the day");
  await p.click("#toast .toast-undo");
  await waitHead(p, 2);
  ok(true, "S7 sheet: Undo brings it back");
  await closeSheet(p);
  await nothingParked(p, "#view-plan", "S7 plan board");

  // ---- Today and the focus view: long-press on an item; rules 2 and 4 ----
  await putPlannedDay(p, "2026-12-07", [{ type: "work", items: ["Draft the brief"] }, { type: "personal", items: ["Buy cat food"] }]);
  await tab(p, "today");
  await settled(p);
  await longPressOn(p, p.locator('#today-board .item:has-text("Draft the brief")'));
  ok(JSON.stringify(await actButtons(p)) === JSON.stringify(["Edit", "Delete"]), "S7 Today: long-press on an item opens Edit and Delete");
  ok(!(await p.locator('#today-board .item:has-text("Draft the brief")').evaluate((e) => e.classList.contains("done"))), "S7 Today: the long-press did not tick it");
  await noCounter(p, "#view-today", "S7 Today with the Edit/Delete sheet");
  await noCounter(p, "#act", "S7 the Edit/Delete sheet on Today");
  await p.click("#act-edit-btn");
  await p.fill("#act-input", "Draft the quarterly brief");
  await p.click("#act-save");
  await settled(p);
  ok(await p.locator('#today-board .item:has-text("Draft the quarterly brief")').count() === 1, "S7 Today: Edit changes the words in place");
  await p.click("#today-board [data-type=personal] .tile-name");
  await p.waitForSelector("#focus:not([hidden])");
  await settled(p);
  await longPressOn(p, p.locator('#focus-items .frow:has-text("Buy cat food")'));
  ok(JSON.stringify(await actButtons(p)) === JSON.stringify(["Edit", "Delete"]), "S7 focus view: long-press opens Edit and Delete");
  await p.click("#act-delete");
  await settled(p);
  ok(await p.locator('#focus-items .frow:has-text("Buy cat food")').count() === 0, "S7 focus view: Delete removes the item");
  await noCounter(p, "#focus", "S7 focus view (after a delete)");
  await p.click("#toast .toast-undo");
  await settled(p);
  await p.waitForSelector('#focus-items .frow:has-text("Buy cat food")');
  ok(true, "S7 focus view: Undo brings it back");
  await p.click("#focus-back");
  await settled(p);
  await noCounter(p, "#view-today", "S7 Today");
  await noOverflow(p, "S7 today");

  // ---- A deleted category's past day still renders in its hue ----
  await putPlannedDay(p, "2026-12-04", [{ type: "sports", items: ["Swim 2 km"] }, { type: "work", items: ["Ship"] }]);
  await p.click("#tab-parked");
  await p.click("#open-settings");
  await settled(p);
  await p.click('#cat-list .cat[data-cat=sports] [data-delete=sports]');
  await p.waitForSelector("#confirm:not([hidden])");
  ok((await p.locator("#confirm-text").innerText()) === "Delete Sports? Its parked tasks go to Unfiltered. Past days keep it.", "S7 Settings: the confirm sheet says what happens");
  await p.click("#confirm-yes");
  await settled(p);
  ok(await p.locator("#cat-list .cat[data-cat=sports]").count() === 0, "S7 Settings: Sports is gone from the list");
  ok((await p.locator("#toast").innerText()).toUpperCase().includes("DELETED SPORTS"), "S7 Settings: toast \"Deleted Sports · Undo\"");
  const sportsTasks = (await readStore(p, "tasks")).filter((t) => t.transcript && t.slot === "sports" && t.status === "parked");
  ok(sportsTasks.length === 0, "S7: Sports' parked tasks are no longer parked under it");
  await p.click("#close-settings");
  await settled(p);
  await tab(p, "parked");
  ok((await p.locator(".pgroup[data-group=unfiltered]").innerText()).length > 0 && await p.locator(".pgroup[data-group=sports]").count() === 0, "S7 Parked: no Sports group; its tasks under Unfiltered");
  await tab(p, "today");
  await p.click("#today-prev");
  await settled(p);
  ok(await p.locator("#today-date").innerText() !== "", "S7 history: one step back");
  await p.waitForSelector("#today-board [data-type=sports]");
  const hue = await p.locator("#today-board [data-type=sports]").evaluate((e) => getComputedStyle(e).backgroundColor);
  const name = await p.locator("#today-board [data-type=sports] .tile-name").innerText();
  ok(hue === "rgb(90, 167, 242)" && /SPORTS/i.test(name), `S7 history: the deleted category's past day renders in its hue (${hue}, ${name})`);
  await noCounter(p, "#view-today", "S7 past day");
  await look(p, "S7 past day (deleted category)");
  // Review minor 6: a long-press on a past day's item opens Edit/Delete; Delete, then Undo.
  await longPressOn(p, p.locator('#today-board .item:has-text("Ship")'));
  ok(JSON.stringify(await actButtons(p)) === JSON.stringify(["Edit", "Delete"]), "S7 past day: long-press on an item opens Edit and Delete");
  await p.click("#act-delete");
  await settled(p);
  ok(await p.locator('#today-board .item:has-text("Ship")').count() === 0, "S7 past day: Delete removes the item");
  await p.click("#toast .toast-undo");
  await settled(p);
  await p.waitForSelector('#today-board .item:has-text("Ship")');
  ok(true, "S7 past day: Undo brings it back");

  ok(p.outside.length === 0, `S7: no request leaves www/${p.outside.length ? ` (${p.outside.join(", ")})` : ""}`);
  ok(p.errors.length === 0, `S7: no page errors${p.errors.length ? ` (${p.errors.join(" | ")})` : ""}`);
  await context.close();
}

// ---- S6 ----

/** Width and height from a PNG's IHDR, and whether it has alpha (colour type 6). */
function pngSize(path) {
  const b = readFileSync(path);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 };
}

/** The kit's screens and sizes, from media.toml (Python reads the TOML; node has no reader). */
function media() {
  return JSON.parse(execFileSync("python3", ["-c", "import json,tomllib;print(json.dumps(tomllib.load(open('media.toml','rb'))))"], { cwd: ROOT, encoding: "utf8" }));
}

/** Drives each Play and case screen as the kit does (same harness, clicks, wait and fixed Date); returns text and requests. */
async function kitScreens() {
  const cfg = media();
  const app = await serve(0, buildMediaApp());
  const base = `http://127.0.0.1:${app.address().port}`;
  const out = { shots: [], cases: [], all: [], outside: [], errors: [], keyField: null, storedKey: undefined };
  try {
    for (const s of cfg.screens) {
      const play = s.sizes.includes("play");
      const size = cfg.sizes[play ? "play" : "case"];
      const context = await browser.newContext({ viewport: { width: size.width, height: size.height }, deviceScaleFactor: size.scale, reducedMotion: "reduce", timezoneId: "UTC", locale: "en-US" });
      const page = await context.newPage();
      await page.clock.setFixedTime(cfg.time.fixed);
      page.on("request", (r) => { if (!r.url().startsWith(base)) out.outside.push(r.url()); });
      page.on("pageerror", (e) => out.errors.push(String(e)));
      await page.goto(base + s.route);
      for (const sel of s.clicks ?? []) await page.click(sel);
      await page.waitForSelector(s.wait);
      await page.evaluate(() => document.fonts.ready);
      // Each screen: all its words, and those in its fields; and the chips of the list on Today.
      const all = await page.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll("input, textarea")].map((f) => f.value)].join("\n").toLowerCase());
      out.all.push({ name: s.name, play, text: all, chips: await page.locator("#today-baseline .chip:visible").allTextContents() });
      if (!play) out.cases.push({ name: s.name });
      else out.shots.push({ name: s.name, file: `${ROOT}${cfg.out.store}/${s.name}-play.png`, text: await page.locator(s.text).innerText() });
      if (s.name === "6-settings") {
        out.keyField = await page.locator("#api-key").inputValue();
        out.storedKey = await page.evaluate(async () => { const { openStore } = await import("./js/store.js"); const st = await openStore(); const k = await st.apiKey(); st.close(); return k; });
      }
      await context.close();
    }
  } finally {
    app.close();
  }
  return out;
}

async function s6() {
  const r = await kitScreens();
  ok(JSON.stringify(r.shots.map((x) => x.name)) === JSON.stringify(PLAY_SHOTS), `S6 play shots: the six screens (${r.shots.map((x) => x.name).join(", ")})`);
  for (const x of r.shots) {
    const d = pngSize(x.file);
    ok(d.w === 1080 && d.h === 1920 && !d.alpha, `S6 play shot ${x.name}: 1080x1920, no alpha (${d.w}x${d.h})`);
    ok(!/sk-ant-/.test(x.text) && !x.text.includes(KEY), `S6 play shot ${x.name}: no key on screen`);
  }
  // RA-9 (item 50), RA-13: no picture shows a word about health. Neither the case shots (portfolio/shots/) nor the store pictures show a word of the
  // first default list, also not in a field, and the chips on Today are the four neutral words, each and in order.
  ok(OLD_WORDS.length === 4 && OLD_WORDS.every((w) => !NEUTRAL.includes(w)), "S6 shots: the four words of the first default list are known, and none is a neutral word");
  ok(r.cases.length === 6, `S6 case shots: the six screens (${r.cases.map((x) => x.name).join(", ")})`);
  for (const x of r.all) {
    const what = `S6 ${x.play ? "play" : "case"} shot ${x.name}`, shown = OLD_WORDS.filter((label) => new RegExp(`\\b${label}\\b`).test(x.text));
    ok(shown.length === 0, `${what}: no word of the first default list${shown.length ? ` (${shown.length} shown)` : ""}`);
    ok(x.chips.length === 0 || JSON.stringify(x.chips) === JSON.stringify(NEUTRAL), `${what}: only neutral words in the chips of Today (${x.chips.length} chips)`);
  }
  const withChips = r.all.filter((x) => x.chips.length).map((x) => x.name).join();
  ok(["1-today", "today", "crossed"].every((n) => withChips.split(",").includes(n)), `S6 shots: the chips of Today were seen in the pictures of Today (${withChips})`);
  ok(r.outside.length === 0, `S6 play and case shots: no request left the page${r.outside.length ? ` (${r.outside.join(", ")})` : ""}`);
  ok(r.errors.length === 0, `S6 play and case shots: no page errors${r.errors.length ? ` (${r.errors.join(" | ")})` : ""}`);
  ok(r.keyField === "" && r.storedKey === null, `S6 play shots: Settings without a key (field ${JSON.stringify(r.keyField)}, stored ${JSON.stringify(r.storedKey)})`);
  const text = Object.fromEntries(r.shots.map((x) => [x.name, x.text]));
  const parked = seed.tasks.filter((t) => t.title !== "Fix the leaking kitchen tap").map((t) => t.title); // that one is pulled onto today
  for (const name of ["1-today", "2-focus", "3-plan", "4-slot-sheet"]) {
    const shown = parked.filter((t) => text[name].includes(t));
    ok(shown.length === 0, `S6 play shot ${name}: no parked title${shown.length ? ` (${shown.join(", ")})` : ""}`);
    ok(!/\d\s*parked|parked\s*[·:(]?\s*\d/i.test(text[name]), `S6 play shot ${name}: no number next to "parked"`);
  }
  for (const name of ["1-today", "2-focus"]) {
    ok(!/\d\s*(\/|of)\s*\d/i.test(text[name]) && !/streak/i.test(text[name]), `S6 play shot ${name}: no counter (rule 4)`);
  }
  ok(text["5-parked"].includes("Send the roadmap draft to Marta"), "S6 play shot 5-parked: the parked tasks are there");
  // Invented names only (SPEC rule 7): every capitalised word that is not a UI word, a slot or a sentence start is one
  // of the seed's invented people.
  const people = new Set(["Sofia", "Marta", "Leo", "Tomás"]);
  const names = new Set();
  for (const x of r.shots) for (const m of x.text.matchAll(/(?<=[a-z,] )([A-Z][a-zá-ú]+)/g)) names.add(m[1]);
  const unknown = [...names].filter((n) => !people.has(n) && !["Tuesday", "Shōmen", "Big"].includes(n));
  ok(unknown.length === 0, `S6 play shots: only invented names (${[...names].join(", ")})${unknown.length ? `; unknown: ${unknown.join(", ")}` : ""}`);

  // The privacy page on Pages.
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.outside = [];
  page.errors = [];
  page.on("request", (q) => { if (!q.url().startsWith(BASE)) page.outside.push(q.url()); });
  page.on("pageerror", (e) => page.errors.push(String(e)));
  const res = await page.goto(`${BASE}privacy.html`);
  await page.evaluate(() => document.fonts.ready);
  ok(res.status() === 200 && (await page.locator("h1").textContent()).includes("Privacy policy"), "S6 privacy page: opens");
  const body = await page.locator("main").innerText();
  ok(body.includes("https://api.anthropic.com/v1/messages") && body.includes("Uninstall ram"), "S6 privacy page: names the call and uninstall");
  await noOverflow(page, "S6 privacy page");
  await look(page, "S6 privacy page");
  const fonts = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family));
  ok(fonts.includes("Anton") && fonts.includes("Newsreader"), `S6 privacy page: the bundled fonts (${[...new Set(fonts)].join(", ")})`);
  ok(page.outside.length === 0 && page.errors.length === 0, `S6 privacy page: no outside request, no error${page.outside.length ? ` (${page.outside.join(", ")})` : ""}`);
  await context.close();
}
