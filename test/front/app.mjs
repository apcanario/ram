// Serve the app and open it on a phone or a desk, with time held still (still.js) and an invented database (db.mjs).
// From apcanario/rdr tests/front/app.mjs, commit db0bd61, with the way of ram: www/ as it is, and a database in the place of the storage.
import { createServer } from "node:http";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../browser.mjs";
import { full, NOW, rows } from "./db.mjs";

export const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = resolve(HERE, "../..");
const STILL = readFileSync(join(HERE, "still.js"), "utf8"), PARTS = readFileSync(join(HERE, "../data/parts.js"));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
export const SCREENS = { p390: phone, dark: { ...phone, colorScheme: "dark" }, desk: { viewport: { width: 1280, height: 800 } }, d900: { viewport: { width: 900, height: 700 } }, d1024: { viewport: { width: 1024, height: 768 } }, d1440: { viewport: { width: 1440, height: 900 } }, d1920: { viewport: { width: 1920, height: 1080 } }, small: { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true } };

const git = (...a) => execFileSync("git", a, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 });
/** from: a folder with www/ in it, or "git:<commit>". plant: { file: text => text }, a change of the app that is not on the disk. */
export async function serve(from = ROOT, plant = {}) {
  const kept = new Map(), root = resolve(from, "www"), commit = from.startsWith("git:") ? from.slice(4) : null;
  if (commit) try { git("cat-file", "-e", `${commit}^{commit}`); } catch { git("fetch", "--depth=1", "origin", commit); } // a shallow clone (the nightly run)
  const read = (file) => {
    if (kept.has(file)) return kept.get(file);
    let body;
    if (commit) body = git("show", `${commit}:www/${file}`);
    else { const path = resolve(root, file); if (!path.startsWith(root + sep)) throw new Error("outside"); body = readFileSync(path); }
    if (plant[file]) { const text = body.toString(), next = plant[file](text); if (next === text) throw new Error(`the plant in ${file} changes nothing`); body = Buffer.from(next); }
    kept.set(file, body); return body;
  };
  for (const file of Object.keys(plant)) read(file);
  const server = createServer((req, res) => { // the site is not at the root of its host: it is under /ram/
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    try {
      if (path === "/blank") { res.writeHead(200, { "content-type": "text/html" }); return res.end("<!doctype html><title>blank</title>"); }
      if (path === "/parts.js") { res.writeHead(200, { "content-type": "text/javascript" }); return res.end(PARTS); }
      if (!path.startsWith("/ram/")) throw new Error("not of the app");
      const file = path.slice(5) || "index.html", body = read(file); res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" }); res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

// One raster thread and no partial tiles: without these a picture of the same page differs by some edge pixels.
export const browser = () => launch({ args: ["--disable-partial-raster", "--num-raster-threads=1", "--disable-gpu", "--disable-lcd-text", "--disable-skia-runtime-opts", "--font-render-hinting=none"] });

/**
 * The app on one screen, ready, 1 s after its start. db: false for no database, or a change of the invented one.
 * native: as in the APK. speech: true, or the answer of the permission. set: names for the window before the app starts
 * (__broken: "clipboard", "full", "no database"; __offline, __no, __clip, __launch). answers: what the network says.
 */
export async function open(b, url, screen, { db = (d) => d, low, native, speech, set = {}, answers = [], names = {}, start = true } = {}) {
  const context = await b.newContext({ ...SCREENS[screen], timezoneId: "Europe/Lisbon", locale: "en-GB", reducedMotion: low ? "reduce" : "no-preference" }), page = await context.newPage();
  const cdp = await context.newCDPSession(page), touch = !!SCREENS[screen].hasTouch, at = { x: 0, y: 0 }, extra = [];
  await cdp.send("Animation.enable"); await cdp.send("Animation.setPlaybackRate", { playbackRate: 0 });
  if (db) {
    const d = full(); await page.goto(`${url}blank`);
    await page.evaluate(async (fx) => { const { load } = await import("/parts.js"); await load(indexedDB, "ram", fx); }, rows(db(d) ?? d));
  }
  await page.addInitScript(`Object.assign(window, ${JSON.stringify({ __now: NOW, __names: names, __native: !!native, __speech: speech === true ? "granted" : speech, ...set })});`);
  await page.addInitScript(STILL); if (answers.length) await page.addInitScript(`window.__still.answers.push(...${JSON.stringify(answers)});`);
  page.on("pageerror", (e) => extra.push(["error", `${e.name}: ${e.message}`]));
  page.on("console", (m) => { if (!m.text().startsWith("[DOM]")) extra.push([m.type() === "error" ? "error" : "says", m.text()]); }); // a hint of Chromium itself, on real time: a chance
  page.on("request", (r) => { if (!r.url().startsWith(url) && !r.url().startsWith("data:")) extra.push(["error", `asks ${r.url()}`]); });
  const run = (ms) => page.evaluate((n) => window.__still.run(n), ms);
  const arrived = async () => { await page.evaluate(() => window.__still.frames()); await run(0); };
  const finger = (type, on = true) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: on ? [{ x: at.x, y: at.y }] : [] });
  // where: "css", or "css|words": the first one in view that has these words. It scrolls there as a person does, and it is an error when another part lies over it.
  const go = async (where, part = [0.5, 0.5]) => {
    const got = await page.evaluate(([w, p]) => {
      const [css, words] = w.split("|"), el = [...document.querySelectorAll(css)].find((e) => e.checkVisibility() && (!words || (e.getAttribute("aria-label") ?? e.textContent).includes(words) || e.textContent.includes(words)));
      if (!el) return `${w} is not there`;
      const spot = () => { const r = el.getBoundingClientRect(); return [r.x + r.width * p[0], r.y + r.height * p[1]]; }, free = () => { const [x, y] = spot(), top = document.elementFromPoint(x, y); return !!top && (el.contains(top) || top.contains(el)); };
      if (!free()) el.scrollIntoView({ block: "center", behavior: "instant" });
      return free() || el.disabled ? spot() : `${w} is under another part`;
    }, [where, part]);
    if (typeof got === "string") throw new Error(got);
    [at.x, at.y] = got;
  };
  // What is under a mouse that stands still while the page changes, the browser finds out on real time: look() moves it to where it is, and then it is known.
  // :active goes away on real time, about 0.1 s after a tap; Playwright's own wait would use the clock that is held
  const calm = async () => { for (let i = 0; i < 100 && await page.evaluate(() => !!document.querySelector("button:active, input:active")); i++) await new Promise((ok) => setTimeout(ok, 5)); };
  const app = {
    page, cdp, run, arrived,
    down: async (where, part) => { await go(where, part); if (touch) await finger("touchStart"); else { await page.mouse.move(at.x, at.y); await page.mouse.down(); } await arrived(); },
    by: async (dx, dy) => { at.x += dx; at.y += dy; if (touch) await finger("touchMove"); else await page.mouse.move(at.x, at.y); await arrived(); },
    up: async () => { if (touch) await finger("touchEnd", false); else await page.mouse.up(); await arrived(); },
    over: async (where) => { await go(where); await page.mouse.move(at.x, at.y); await arrived(); },
    tap: async (where, part) => { await app.down(where, part); await app.up(); await run(300); },
    hold: async (where) => { await app.down(where); await run(550); await app.up(); await run(300); },
    key: async (k) => { await page.keyboard.press(k); await arrived(); await run(100); },
    // the step to the field may draw the sheet again, and the focus is lost: then the letters go nowhere, as with a person (select() would bring the focus back)
    type: async (where, words) => { if (where) { await page.focus(where); await arrived(); await page.evaluate((s) => { const e = document.activeElement; if (e.matches(s)) e.select?.(); }, where); } if (words) await page.keyboard.insertText(words); else await page.keyboard.press("Delete"); await arrived(); await run(50); },
    choose: async (where, v) => { await page.selectOption(where, v); await arrived(); await run(100); },
    ear: async (what, v) => { await page.evaluate(([k, x]) => { const e = window.__ear; if (k === "hears") { e.heard.push(x); e.onresult({ results: e.heard.map((y) => [{ transcript: y }]) }); } else if (k === "error") e.onerror({ error: x }); else e.onend(); }, [what, v]); await arrived(); await run(50); },
    phone: async (what, v) => { await page.evaluate(([k, x]) => { for (const fn of window.__app[k] ?? []) fn(x); }, [what, v]); await arrived(); await run(100); },
    front: async (on) => { await page.evaluate((x) => window.__still.front(x), on); await arrived(); await run(100); },
    look: async () => { if (touch) await calm(); else if (at.x || at.y) { await page.mouse.move(at.x, at.y); await arrived(); } return page.evaluate(() => window.__still.look()); }, state: () => page.evaluate(() => window.__still.state()), stored: () => page.evaluate(() => window.__still.stored()),
    log: async () => [...await page.evaluate(() => window.__still.log()), ...extra.splice(0)],
    tree: (s = "body") => page.locator(s).ariaSnapshot(),
    picture: () => page.screenshot(),
    close: () => context.close(),
  };
  const ready = async () => {
    await page.evaluate(() => Promise.all([...document.fonts].map((f) => f.load()))); await arrived();
    if (start) await run(1000); app.loaded = await app.log();
  };
  app.reload = async () => { await page.reload({ waitUntil: "load" }); await ready(); };
  await page.goto(`${url}ram/`, { waitUntil: "load" }); await ready();
  return app;
}

/** n at a time; the order of the results is that of the jobs. */
export async function pool(jobs, n, work) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: n }, async () => { while (i < jobs.length) { const k = i++; out[k] = await work(jobs[k]); } }));
  return out;
}
