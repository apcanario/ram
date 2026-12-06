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

async function newPage({ native = false, init = null, arg = null } = {}) {
  const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin: BASE });
  if (native) await context.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
  if (init) await context.addInitScript(init, arg);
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

/** Waits until no render is in flight (app.js marks body[data-busy] while one is). */
const settled = (page) => page.waitForFunction(() => !document.body.dataset.busy && document.body.dataset.ready === "1");

async function tab(page, name) {
  await page.click(`#tab-${name}`);
  await page.waitForSelector(`#view-${name}:not([hidden])`);
  await settled(page);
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

  // ---------------- S2: capture and Parked ----------------
  await s2();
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
