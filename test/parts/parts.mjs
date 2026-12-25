// The parts of the library that came from ram (www/lib/) on their bare markup (docs/plans/ram-2/lib/parts/), and the words that a person types in the app:
// every way out of a sheet, the app put away, the shortcut of the phone, a full disk, an old page from a cache beside new files.
//   node test/parts/parts.mjs [words of a name]      npm run parts
//   node test/parts/parts.mjs plant [words]          planted faults (full.mjs): each one must be found
import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { launch } from "../browser.mjs";
import { serve } from "../../tools/serve.js";
import { cases as fullDisk, PLANTS } from "./full.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "../.."), read = (f) => readFileSync(join(ROOT, f), "utf8"), plant = process.argv[2] === "plant", only = process.argv[plant ? 3 : 2], planted = new AsyncLocalStorage();
const b = await launch(), site = await serve(), at = `http://127.0.0.1:${site.address().port}/`;
const cases = [], test = (name, run, how = {}) => { if (plant || !only || name.includes(only)) cases.push({ name, run, ...how }); };

// ---- a part on its bare markup ----
const PARTS = ["edit-list", "tick-row", "grouped-list", "long-press", "fit"];
async function part(name, html = read(`docs/plans/ram-2/lib/parts/${name}.html`), clock = false) {
  const c = await b.newContext({ viewport: { width: 390, height: 700 } }), p = await c.newPage(), errors = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.route(`${at}part.html`, (r) => r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="en"><title>${name}</title><link rel="stylesheet" href="lib/lib.css"><main>${html}</main><script type="module">
    ${PARTS.map((n) => `import "./lib/${n}.js";`).join(" ")} import { mount, sync } from "./lib/core.js"; import * as list from "./lib/edit-list.js"; import { fitAll } from "./lib/fit.js";
    window.said = []; window.answer = {}; window.lib = { ...list, sync, fitAll };
    document.addEventListener("partchange", (e) => { const { item, until, ...rest } = e.detail; said.push(rest); if (answer.no) e.preventDefault(); if (answer.until && rest.phase !== "back") e.detail.until = answer.until(); });
    mount(document); window.ready = true;</script></html>` }));
  if (clock) await p.clock.install();
  await p.goto(`${at}part.html`); await p.waitForFunction(() => window.ready);
  return { p, said: () => p.evaluate(() => said.splice(0)), here: () => p.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.textContent.trim()), close: async () => { assert.deepEqual(errors, []); await c.close(); } };
}
const names = (p) => p.locator('[data-el="name"]').evaluateAll((l) => l.map((e) => e.value));
// each write waits until the test ends it
const refuse = (p, how = "Promise.reject(new Error('full'))") => p.evaluate((h) => { window.ends = []; answer.until = () => new Promise((ok) => { ends.push(ok); }).then(() => eval(h)); }, how);
const ended = (p) => p.evaluate(async () => { for (const end of ends.splice(0)) end(); await new Promise((ok) => setTimeout(ok)); });

test("edit-list: rename, move, remove, undo, add; the focus stays with the hand", async () => {
  const { p, said, here, close } = await part("edit-list");
  const by = (n) => p.getByRole("button", { name: n }), field = (n) => p.getByRole("textbox", { name: n });
  assert.deepEqual(await p.locator('[aria-disabled="true"]').evaluateAll((l) => l.map((e) => e.ariaLabel)), ["Move Stretch up", "Move Long run down"]);
  await field("Habit 1").fill("Yoga"); await p.keyboard.press("Enter");
  assert.equal(await here(), "Habit 1"); assert.deepEqual(await said(), [{ what: "rename", value: "a", text: "Yoga", was: "Stretch" }]);
  await field("Habit 2").focus(); assert.deepEqual(await said(), [], "one time, and not again at the step away");
  await by("Move Write up").focus(); await p.keyboard.press("Enter");
  assert.deepEqual(await names(p), ["Write", "Yoga", "Long run"]); assert.equal(await here(), "Move Write up"); assert.deepEqual(await said(), [{ what: "move", value: "b", from: 1, to: 0 }]);
  await p.keyboard.press("Enter"); assert.deepEqual(await said(), [], "the end is off, and has the focus");
  await by("Move Write down").click(); await by("Move Write down").click(); assert.deepEqual(await names(p), ["Yoga", "Long run", "Write"]); assert.equal(await here(), "Move Write down");
  assert.deepEqual(await p.evaluate(() => lib.read(document.querySelector("[data-part]"))), [{ value: "a", text: "Yoga" }, { value: "c", text: "Long run" }, { value: "b", text: "Write" }]); await said();
  await by("Remove Long run").click(); assert.deepEqual(await names(p), ["Yoga", "Write"]); assert.equal(await here(), "Remove Write"); assert.deepEqual(await said(), [{ what: "remove", value: "c", from: 1, by: "tap" }]);
  await p.evaluate(() => lib.undo(document.querySelector("[data-part]"))); assert.deepEqual(await names(p), ["Yoga", "Long run", "Write"]); assert.equal(await here(), "Habit 3");
  await field("Habit 1").fill(" "); await p.keyboard.press("Enter"); assert.deepEqual(await names(p), ["Long run", "Write"]); assert.equal((await said())[0].by, "empty");
  await p.evaluate(() => lib.undo(document.querySelector("[data-part]"))); assert.deepEqual(await names(p), ["Yoga", "Long run", "Write"], "with the words that it had");
  await field("Add a habit").fill("  Swim "); await p.keyboard.press("Enter"); assert.deepEqual(await said(), [{ what: "add", text: "Swim" }]); assert.equal(await here(), "Add a habit"); assert.equal(await field("Add a habit").inputValue(), "");
  await p.keyboard.press("Enter"); assert.deepEqual(await said(), []);
  await close();
});
test("edit-list: a write that is refused goes back, and no word is lost", async () => {
  for (const how of ["Promise.reject(new Error('full'))", "false"]) {
    const { p, close } = await part("edit-list"), by = (n) => p.getByRole("button", { name: n }), field = (n) => p.getByRole("textbox", { name: n });
    await refuse(p, how);
    await by("Move Write up").click(); assert.deepEqual(await names(p), ["Write", "Stretch", "Long run"], "at once"); await ended(p); assert.deepEqual(await names(p), ["Stretch", "Write", "Long run"]);
    await by("Remove Long run").click(); assert.equal((await names(p)).length, 2); await ended(p); assert.deepEqual(await names(p), ["Stretch", "Write", "Long run"]); assert.equal(await by("Move Long run down").getAttribute("aria-disabled"), "true");
    await field("Habit 2").fill("Write a page"); await p.keyboard.press("Enter"); await ended(p); assert.equal(await field("Habit 2").inputValue(), "Write a page"); assert.equal(await p.evaluate(() => lib.unsent(document.querySelector("[data-part]")).length), 1);
    await field("Add a habit").fill("Swim"); await p.keyboard.press("Enter"); await ended(p); assert.equal(await field("Add a habit").inputValue(), "Swim");
    await p.evaluate(() => { answer.until = null; said.length = 0; lib.commit(document.querySelector("[data-part]")); }); assert.deepEqual(await p.evaluate(() => said.map((s) => s.text)), ["Write a page"], "commit() sends it again");
    await close();
  }
});
test("tick-row: at once, and back when the write is refused; the last tap decides", async () => {
  const { p, said, close } = await part("tick-row"), row = p.getByRole("button", { name: "Water" }), on = () => row.getAttribute("aria-pressed");
  await row.click(); assert.equal(await on(), "true"); assert.deepEqual(await said(), [{ on: true, phase: "turn" }]);
  await refuse(p); await row.click(); assert.equal(await on(), "false"); await ended(p); assert.equal(await on(), "true"); assert.deepEqual(await said(), [{ on: false, phase: "turn" }, { on: true, phase: "back" }]);
  await p.evaluate(() => { window.n = 0; }); await refuse(p, "n++ === 0");
  await row.click(); await row.click(); await ended(p); assert.equal(await on(), "false", "the first was written, the second not");
  await p.evaluate(() => { answer.until = null; answer.no = true; }); await row.click(); assert.equal(await on(), "false");
  await close();
});
test("grouped-list: the rest of one group, with the focus on the first row that comes", async () => {
  const { p, said, here, close } = await part("grouped-list");
  assert.deepEqual(await p.locator("li:visible").allTextContents(), ["Fix the tap", "Paint the door", "Answer the letter"]); assert.equal(await p.locator('[data-el="more"]:visible').count(), 1);
  await p.getByRole("button", { name: "+2 older" }).focus(); await p.keyboard.press("Enter");
  assert.equal(await p.locator("li:visible").count(), 5); assert.equal(await here(), "Oil the hinge"); assert.deepEqual(await said(), [{ open: true, value: "house" }]);
  await p.evaluate(() => { document.querySelector("[data-value=post] ul").insertAdjacentHTML("beforeend", "<li data-el=row>a</li><li data-el=row>b</li>"); }); assert.equal(await p.getByRole("button", { name: "+1 older" }).isVisible(), true, "rows that come later count");
  await close();
});
test("long-press: a hold, a key, and what is no hold", async () => {
  const { p, said, close } = await part("long-press", undefined, true), row = p.getByRole("button", { name: "Letter" });
  await p.evaluate(() => { window.taps = 0; document.addEventListener("click", () => { taps++; }); });
  const box = await row.boundingBox(), x = box.x + 10, y = box.y + 5, hold = async (ms, dx = 0) => { await p.mouse.move(x, y); await p.mouse.down(); if (dx) await p.mouse.move(x + dx, y); await p.clock.runFor(ms); await p.mouse.up(); };
  await hold(620); assert.deepEqual(await said(), [{ hold: "press" }]); assert.equal(await p.evaluate(() => taps), 0, "the click at its end reaches nobody");
  await row.click(); assert.equal(await p.evaluate(() => taps), 1, "the next tap is a tap");
  await hold(100); await hold(620, 14); assert.deepEqual(await said(), []);
  for (const k of ["ContextMenu", "Shift+F10"]) { await row.focus(); await p.keyboard.press(k); assert.deepEqual(await said(), [{ hold: "key" }], k); }
  await p.evaluate(() => { taps = 0; answer.no = true; }); await hold(620); assert.equal(await p.evaluate(() => taps), 1, "refused: it was a tap");
  await close();
});
test("fit: smaller until the words are in, never under the floor", async () => {
  const { p, close } = await part("fit", '<style>b { display: block; font: 400 30px sans-serif; white-space: nowrap; overflow: hidden }</style><b id="a" data-fit style="width: 120px">Garden and</b><b id="b" data-fit="20" style="width: 60px">Garden and balcony</b><b id="c" data-fit style="width: 300px">Ok</b>');
  const size = (id) => p.evaluate((i) => { const e = document.getElementById(i); return [parseFloat(getComputedStyle(e).fontSize), e.scrollWidth <= e.clientWidth]; }, id);
  const [a, fits] = await size("a"); assert.ok(a < 30 && a > 12 && fits); assert.deepEqual(await size("b"), [20, false]); assert.equal((await size("c"))[0], 30);
  await p.evaluate(() => { document.getElementById("a").textContent = "Ok"; lib.fitAll(); }); assert.equal((await size("a"))[0], 30);
  await close();
});

test("each example of a guide mounts, with nothing but the library beside it", async () => {
  for (const name of PARTS) for (const { markup } of JSON.parse(read(`docs/plans/ram-2/lib/parts/${name}.guide.json`)).examples) {
    const c = await b.newContext(), p = await c.newPage(), bad = []; p.on("pageerror", (e) => bad.push(String(e)));
    await p.route("http://copy.test/**", (r) => { const f = new URL(r.request().url()).pathname.slice(1);
      if (f === "page.html") return r.fulfill({ contentType: "text/html", body: `<!doctype html><html lang="en"><title>${name}</title>\n${read(`docs/plans/ram-2/lib/parts/${markup}`)}</html>` });
      if (f === "favicon.ico") return r.fulfill({ status: 404 });
      return r.fulfill({ contentType: f.endsWith(".css") ? "text/css" : "text/javascript", body: read(`www/${f}`) }); });
    await p.goto("http://copy.test/page.html", { waitUntil: "load" });
    assert.deepEqual([bad, await p.evaluate((n) => [!!document.querySelector(`[data-part="${n}"]`), globalThis[Symbol.for("toolkit.lib.roots")]?.size], name)], [[], [true, 1]], markup); await c.close();
  }
});

// ---- the app, and the words that a person types ----
const OLD = read("test/parts/page-of-95a79eb.html");
async function app({ old = false, native = false, ear = false, cache = {} } = {}) {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }), first = await c.newPage(), errors = [];
  first.on("pageerror", (e) => errors.push(String(e)));
  const fault = planted.getStore();
  /** What a page of this phone needs before it is opened. */
  const set = async (p) => {
  if (fault) { p.setDefaultTimeout(3000); await p.route((u) => (u.pathname === "/" ? "/index.html" : u.pathname) === `/${fault.file}`, (r) => r.fulfill({ contentType: fault.file.endsWith(".html") ? "text/html" : "text/javascript", body: fault.make(read(`www/${fault.file}`)) })); }
  await p.addInitScript((n) => {
    for (const k of ["webkitSpeechRecognition", "SpeechRecognition"]) Object.defineProperty(window, k, { value: undefined, configurable: true });
    for (const how of ["put", "delete"]) { const real = IDBObjectStore.prototype[how]; IDBObjectStore.prototype[how] = function (...a) { const q = real.apply(this, a); const draft = String(a[how === "put" ? 1 : 0]).startsWith("draft "); /* `skip` counts the writes of the person, and a full disk lets a row go */ if (window.__full && (draft ? how === "put" : !(window.__skip-- > 0))) q.addEventListener("success", () => { try { this.transaction.abort(); } catch { /* it has ended */ } });
      if (window.__cut && !draft) { window.__cut = false; this.transaction.abort(); this.transaction.db.close(); }
      if (window.__hold && JSON.stringify(a[0]).includes(window.__hold)) { window.__held = true; const wait = () => { if (window.__hold) this.get("none").onsuccess = wait; }; wait(); }
      if (window.__slow) { const end = performance.now() + window.__slow, spin = () => { if (performance.now() < end) this.get("none").onsuccess = spin; }; spin(); } return q; }; }
    if (n) { const on = {}; window.__app = on; window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { addListener: (k, fn) => { (on[k] ??= []).push(fn); }, getLaunchUrl: async () => ({}) } } }; }
  }, native);
  if (ear) await p.addInitScript(() => { Object.defineProperty(window, "webkitSpeechRecognition", { configurable: true, value: class { start() { window.ear = this; } abort() {} stop() { setTimeout(() => { this.onresult?.({ results: [Object.assign([{ transcript: "spoken note" }], { isFinal: true })] }); this.onend?.(); }, 150); } } }); });
  for (const [file, body] of Object.entries(cache)) await p.route((u) => u.pathname + u.search === `/${file}`, (r) => r.fulfill({ contentType: "text/javascript", body }));
  if (old) await p.route((u) => u.pathname === "/", (r) => r.fulfill({ contentType: "text/html", body: OLD }));
  };
  await set(first); await first.goto(at); await first.waitForSelector("body[data-ready='1']");
  const on = (p) => { const calm = () => p.waitForFunction(() => !document.body.dataset.busy), rows = (store) => p.evaluate((s) => new Promise((ok, no) => { const o = indexedDB.open("ram"); o.onerror = no; o.onsuccess = () => { const q = o.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => { o.result.close(); ok(q.result); }; }; }), store);
  return { p, errors, calm, rows, set, on, full: (v) => p.evaluate((x) => { window.__full = x; }, v), stored: async (words) => { await calm(); await p.waitForTimeout(60); return JSON.stringify([await rows("days"), await rows("tasks"), await rows("settings"), await rows("slotTypes")]).includes(words); },
    front: (on) => p.evaluate((v) => { Object.defineProperty(document, "visibilityState", { value: v ? "visible" : "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }, on),
    slot: async () => { await p.tap("#tab-plan"); await calm(); await p.tap("[data-preset=weekday]"); await calm(); await p.tap("#save-day"); await calm(); await p.tap("#tab-plan"); await calm(); await p.tap("#plan-board [data-type=work] .tile-main"); /* Work also on a weekend */ await calm(); await p.waitForTimeout(250); },
    settings: async () => { await p.tap("#tab-parked"); await calm(); await p.tap("#open-settings"); await calm(); await p.waitForTimeout(250); }, shortcut: () => p.evaluate(() => { for (const fn of window.__app.appUrlOpen) fn({ url: "com.apcanario.ram://capture" }); }),
    close: () => c.close() }; };
  return on(first);
}
const NEW = "#slot-body [data-new]";
/** Puts the letters in as a keyboard does, with no step away after them. */
const type = async (a, where, words) => { const f = a.p.locator(where).first(); await f.focus(); await f.fill(words); };
const openNew = async (a) => { await a.slot(); if (!await a.p.locator(NEW).count()) { await a.p.tap("#slot-body .add"); await a.p.waitForSelector(NEW); } };

for (const old of [false, true]) for (const [way, out] of Object.entries({
  "Done": (a) => a.p.tap("#slot-done"), "the way back": (a) => a.p.tap("#slot-back"), "Escape": (a) => a.p.keyboard.press("Escape"),
  ...(old ? {} : { "the browser asks it to close": (a) => a.p.evaluate(() => { const s = document.getElementById("slot"); s.requestClose ? s.requestClose() : s.close(); }), "the browser closes it": (a) => a.p.evaluate(() => document.getElementById("slot").close()) }),
})) test(`words: a slot sheet, out by ${way}${old ? ", an old page beside new files" : ""}`, async () => {
  const a = await app({ old }); await openNew(a); await type(a, NEW, "Prune the fig"); await out(a);
  await a.p.waitForSelector("#slot", { state: "hidden" }); assert.ok(await a.stored("Prune the fig")); assert.deepEqual(a.errors, []); await a.close();
});
test("words: the app is put away twice in the middle of one item, and the rest of the words come in", async () => {
  const a = await app(); await openNew(a); await type(a, NEW, "Prune"); await a.front(false); assert.ok(await a.stored("Prune"));
  await a.p.keyboard.type(" the fig"); await a.front(true); await a.calm(); await a.p.keyboard.type(" tree"); await a.front(false); assert.ok(await a.stored("Prune the fig tree"));
  await a.front(true); await a.p.tap("#slot-done"); await a.p.waitForSelector("#slot", { state: "hidden" });
  const days = await a.rows("days"); assert.equal(JSON.stringify(days).split("Prune").length, 2, "one item, not two"); await a.close();
});
test("words: the shortcut of the phone over an open sheet, over Settings and over Edit", async () => {
  const a = await app({ native: true }); await openNew(a); await type(a, NEW, "Prune the fig"); await a.shortcut(); await a.p.waitForSelector("#capture:modal"); assert.ok(await a.stored("Prune the fig"));
  await type(a, "#cap-input", "Order seeds"); await a.shortcut(); await a.p.keyboard.press("Escape"); assert.equal(await a.p.inputValue("#cap-input"), "Order seeds", "Escape does not take a note away");
  await a.p.evaluate(() => document.getElementById("capture").close()); await a.p.waitForSelector("#capture:modal"); assert.equal(await a.p.inputValue("#cap-input"), "Order seeds", "nor the browser");
  await a.p.tap("#cap-park"); await a.p.waitForSelector("#capture", { state: "hidden" }); assert.ok(await a.stored("Order seeds")); await a.p.waitForSelector("#slot:modal"); await a.p.tap("#slot-done"); await a.p.waitForSelector("#slot", { state: "hidden" });
  await a.settings(); await type(a, "#baseline-list [data-el=name]", "tea"); await a.shortcut(); await a.p.waitForSelector("#capture:modal"); assert.ok(await a.stored('"tea"')); assert.ok(await a.p.locator("#settings").isHidden()); assert.deepEqual(a.errors, []); await a.close();
});
test("words: Settings, out by Done, by Escape, and put away", async () => {
  const a = await app(); await a.settings(); await type(a, "#baseline-list [data-el=name]", "tea"); await a.p.tap("#close-settings"); await a.p.waitForSelector("#settings", { state: "hidden" }); assert.ok(await a.stored('"tea"'));
  await a.settings(); await type(a, ".cat-name", "Studio"); await a.p.keyboard.press("Escape"); await a.p.waitForSelector("#settings", { state: "hidden" }); assert.ok(await a.stored("Studio"));
  await a.settings(); await type(a, ".cat-desc", "the big desk"); await a.front(false); assert.ok(await a.stored("the big desk")); await a.front(true); await type(a, "#baseline-list [data-el=field]", "walk"); await a.p.tap("#close-settings"); await a.p.waitForSelector("#settings", { state: "hidden" });
  await a.settings(); assert.equal(await a.p.inputValue("#baseline-list [data-el=field]"), "walk", "a label that is not added waits in its field"); await a.close();
});
test("words: a full disk", async () => {
  const a = await app(); await openNew(a); await a.full(true); await type(a, NEW, "Prune the fig"); await a.p.tap("#slot-done"); await a.p.waitForTimeout(200); await a.calm();
  assert.ok(await a.p.locator("#slot").isVisible(), "the sheet stays"); assert.deepEqual(await a.p.locator("#slot-body .item-field").evaluateAll((l) => l.map((e) => e.value).filter(Boolean)), ["Prune the fig"]);
  await a.full(false); await a.p.tap("#slot-done"); await a.p.waitForSelector("#slot", { state: "hidden" }); assert.ok(await a.stored("Prune the fig"));
  await a.p.tap("#tab-today"); await a.calm(); await a.full(true); await a.p.tap("#micbar"); await a.p.fill("#cap-input", "Order seeds"); await a.p.tap("#cap-park"); await a.p.waitForFunction(() => document.getElementById("cap-input").value === "Order seeds"); assert.ok(await a.p.locator("#capture").isVisible());
  await a.full(false); await a.p.tap("#cap-park"); await a.p.waitForSelector("#capture", { state: "hidden" }); assert.ok(await a.stored("Order seeds")); assert.equal((await a.rows("tasks")).filter((t) => t.transcript === "Order seeds").length, 1);
  await a.settings(); await a.full(true); await type(a, "#baseline-list [data-el=name]", "tea"); await a.p.tap("#close-settings"); await a.p.waitForTimeout(200); assert.ok(await a.p.locator("#settings").isVisible()); assert.equal(await a.p.locator("#baseline-list [data-el=name]").first().inputValue(), "tea");
  await a.full(false); await a.p.tap("#close-settings"); await a.p.waitForSelector("#settings", { state: "hidden" }); assert.ok(await a.stored('"tea"'));
  await a.p.tap("#tab-today"); await a.calm(); const row = a.p.locator("#today-baseline .chip").first(); await a.full(true); await row.tap(); await a.p.waitForTimeout(200); assert.equal(await row.getAttribute("aria-pressed"), "false", "the tick goes back"); await a.close();
});
// ---- what the fresh reader of RAM-2 found ----
const label = (a, n) => a.p.locator("#baseline-list [data-el=name]").nth(n), press = (a, name, n = 0) => a.p.locator(`#baseline-list [data-el=${name}]`).nth(n);
const labels = async (a) => { await a.calm(); await a.p.waitForTimeout(80); await a.calm(); const [s] = await a.rows("settings"), seen = await a.p.locator("#baseline-list [data-el=name]").evaluateAll((l) => l.map((e) => e.value)), kept = s.baseline.map((x) => x.label); assert.deepEqual(seen, kept, "the screen is what is stored"); return kept; };
for (const slow of [0, 250]) test(`lists: a new name and at once a move or a removal in another row${slow ? ", on a slow disk" : ""}`, async () => {
  const a = await app(); await a.settings(); const was = await labels(a); await a.p.evaluate((v) => { window.__slow = v; }, slow);
  await label(a, 0).fill("tea"); await press(a, "up", 2).tap(); assert.deepEqual(await labels(a), ["tea", was[2], was[1], ...was.slice(3)]);
  await label(a, 0).fill("mate"); await press(a, "remove", 1).tap(); assert.deepEqual(await labels(a), ["mate", was[1], ...was.slice(3)]);
  await label(a, 0).fill("one"); await label(a, 1).fill("two"); await press(a, "down", 1).tap(); assert.deepEqual(await labels(a), ["one", was[3], "two", ...was.slice(4)]);
  await label(a, 0).focus(); await a.p.evaluate(() => { window.__hold = "swim"; }); for (const w of ["walk", "swim"]) { await a.p.locator("#baseline-list [data-el=field]").fill(w); await press(a, "add").tap(); await press(a, "add").tap(); }
  await a.p.waitForFunction(() => window.__held); await press(a, "add").tap(); await a.p.evaluate(() => { window.__hold = null; }); // "walk" is stored and "swim" is on its way: one more tap adds nothing
  assert.deepEqual((await labels(a)).slice(3), [...was.slice(4), "walk", "swim"]); assert.deepEqual(a.errors, []); await a.close();
});
// RAM-8, backlog 40: "walk" is on its way and a second tap on Add has begun; the list is drawn with one row more, and × of that row stands where the finger is
for (const by of ["finger", "mouse"]) test(`lists: Add, and the list is drawn under the ${by}: the new label stays`, async () => {
  const a = await app(); await a.settings(); const was = await labels(a), g = await glass(a), field = a.p.locator("#baseline-list [data-el=field]");
  await a.p.evaluate(() => { window.__hold = "walk"; window.clicks = []; addEventListener("click", (e) => clicks.push(e.target.dataset.el ?? ""), true); }); await field.fill("walk"); await press(a, "add").tap(); await a.p.waitForFunction(() => window.__held && clicks.length === 1);
  const box = await press(a, "add").boundingBox(), x = box.x + box.width - 12, y = box.y + box.height / 2;
  if (by === "finger") await g.send("touchStart", x, y); else { await a.p.mouse.move(x, y); await a.p.mouse.down(); }
  await a.p.evaluate(() => { window.__hold = null; }); await a.p.waitForFunction((n) => document.querySelectorAll("#baseline-list [data-el=name]").length === n, was.length + 1);
  assert.equal(await a.p.evaluate(([px, py]) => document.elementFromPoint(px, py).getAttribute("aria-label"), [x, y]), "Remove walk", "× of the new row is under it");
  if (by === "finger") await g.send("touchEnd"); else await a.p.mouse.up();
  if (by === "finger") await a.p.waitForFunction(() => clicks[1] === "remove"); assert.deepEqual(await labels(a), [...was, "walk"]); assert.ok(await a.p.locator("#toast").isHidden(), "nothing was deleted");
  await press(a, "remove", was.length).tap(); assert.deepEqual(await labels(a), was, "a tap that begins on × still removes"); await a.p.tap("#toast .toast-undo"); assert.deepEqual(await labels(a), [...was, "walk"]);
  await field.fill("swim"); await press(a, "add").tap(); assert.deepEqual(await labels(a), [...was, "walk", "swim"], "and one on Add still adds"); assert.deepEqual(a.errors, []); await a.close();
});
test("words: a note on its way is not cancelled by Escape", async () => {
  const a = await app({ ear: true }); await a.p.tap("#micbar"); await a.p.tap("#cap-stop"); await a.p.keyboard.press("Escape"); await a.p.waitForSelector("#capture", { state: "hidden" }); assert.ok(await a.stored("spoken note")); await a.close();
});
test("words: Edit by key over a sheet, and the field shows the edit", async () => {
  const a = await app(); await openNew(a); await type(a, NEW, "AAA"); await a.p.keyboard.press("Enter"); await a.calm(); const f = a.p.locator("#slot-body [data-item]").first(); await f.focus(); await a.p.keyboard.press("Shift+F10"); await a.p.tap("#act-edit-btn"); await a.p.fill("#act-input", "EDITED"); await a.p.tap("#act-save"); await a.calm();
  assert.equal(await f.inputValue(), "EDITED"); assert.ok(await f.evaluate((e) => e === document.activeElement)); await a.close();
});
test("words: let go on a full disk, they do not come back later; a fast second tap does not let go", async () => {
  const a = await app(); await openNew(a); await a.p.evaluate(() => { window.__slow = 120; }); await type(a, NEW, "AAA"); await a.p.keyboard.press("Enter"); await a.calm(); await a.full(true); await type(a, "#slot-body [data-item]", "LETGO"); for (let i = 0; i < 2; i++) { await a.p.tap("#slot-done"); await a.p.waitForTimeout(60); } assert.ok(await a.p.locator("#slot").isVisible());
  await a.p.waitForTimeout(1100); await a.p.tap("#slot-done"); await a.p.waitForSelector("#slot", { state: "hidden" }); await a.full(false); await a.front(false); assert.ok(!await a.stored("LETGO")); assert.ok(await a.stored("AAA")); await a.close();
});
test("words: two fields that a full disk refused, and room again", async () => {
  const a = await app(); await a.slot(); const f = a.p.locator(NEW); await a.full(true); await f.nth(0).fill("Big one"); await f.nth(1).focus(); await a.p.waitForTimeout(100); await a.full(false); await a.p.keyboard.type("Big two"); await a.p.keyboard.press("Enter"); await a.calm(); await a.p.waitForTimeout(100);
  assert.ok(await a.stored("Big two")); assert.ok(await a.stored("Big one")); await a.close();
});
test("words: a person, put away in the middle of the name", async () => {
  const a = await app(); await a.p.evaluate(() => { window.__slow = 120; });
  await a.p.tap("#tab-plan"); await a.calm(); if (!await a.p.locator("#plan-board [data-type=family]").count()) { await a.p.tap("#plan-board .open"); await a.calm(); await a.p.tap("#picker-grid [data-type=family]"); await a.calm(); }
  await a.p.tap("#plan-board [data-type=family] .tile-main"); await a.calm(); await a.p.tap(".person-add"); await a.p.waitForSelector(".person"); await a.p.focus(".person"); await a.p.keyboard.type("Ann"); await a.front(false); await a.calm(); await a.p.keyboard.type("ab"); await a.front(true); await a.calm(); await a.p.keyboard.type("el"); await a.p.keyboard.press("Enter"); await a.calm(); await a.p.waitForTimeout(80); await a.calm();
  const names = (await a.rows("slotTypes")).find((t) => t.id === "family").bakedIn.map((c) => c.label).filter((l) => l.startsWith("Ann")); assert.deepEqual(names, ["Annabel"]); assert.equal(JSON.stringify(await a.rows("days")).split('"text":"Ann').length, 2); assert.equal(await a.p.locator(".person").count(), 0); await a.close();
});
test("words: letters typed while the sheet is drawn again stay", async () => {
  const a = await app(); await openNew(a); const f = a.p.locator(NEW).first(); await f.focus();
  for (const l of "Prune the old fig tree") { await a.p.keyboard.type(l); await a.p.evaluate(() => { document.dispatchEvent(new Event("visibilitychange")); }); }
  await a.calm(); await a.p.tap("#slot-done"); assert.ok(await a.stored("Prune the old fig tree")); await a.close();
});
test("sheets: the page under a sheet is silent, and the small sheet in it is not", async () => {
  const a = await app(); await openNew(a); const cdp = await a.p.context().newCDPSession(a.p);
  const told = async () => (await cdp.send("Accessibility.getFullAXTree")).nodes.filter((n) => !n.ignored).map((n) => (n.name?.value ?? "").toLowerCase());
  let t = await told(); assert.ok(t.includes("done")); assert.ok(!t.some((n) => /^swap |save day|^parked$/.test(n)), "the board is not told");
  await type(a, NEW, "Prune"); await a.p.keyboard.press("Enter"); await a.calm(); await a.p.locator("#slot-body [data-item]").first().focus(); await a.p.keyboard.press("Shift+F10"); await a.p.waitForSelector("#act:not([hidden])");
  t = await told(); assert.ok(t.includes("edit") && t.includes("delete")); await a.p.tap("#act-delete"); await a.calm(); await a.p.tap("#toast .toast-undo"); assert.ok(await a.stored("Prune")); assert.deepEqual(a.errors, []); await a.close();
});

// ---- RAM-9, backlog 32: the phone ends the app, and the words that are in no row yet come back ----
/** The phone ends the app, with no word before it: the page is killed. Then the app is opened again. `away`: it was put to the back first, right after the last letter. */
async function killed(a, { away = false } = {}) {
  if (away) { await a.p.evaluate(() => { window.setTimeout = () => 0; }); await a.front(false); await a.p.waitForTimeout(150); /* at the back a phone holds the timers */ } else { await a.calm(); await a.p.waitForTimeout(600); }
  const c = a.p.context(), cdp = await c.newCDPSession(a.p), gone = a.p.waitForEvent("crash"); cdp.send("Page.crash").catch(() => {}); await gone;
  // a page can hold its locks for some time after its end, and a slow machine shows it: "ended: the old page ends late" is the case for that
  const look = await c.newPage(); await look.goto(`${at}privacy.html`); await look.waitForFunction(async () => !(await navigator.locks.query()).held.some((l) => l.name.startsWith("ram draft "))); await look.close();
  return again(a, c);
}
/** One more page of the same phone or browser. */
async function again(a, c = a.p.context()) {
  const p = await c.newPage(), errors = []; p.on("pageerror", (e) => errors.push(String(e))); await a.set(p); await p.goto(at); await p.waitForSelector("body[data-ready='1']");
  return { ...a.on(p), errors };
}
const drafts = (a) => a.p.evaluate(() => new Promise((ok, no) => { const o = indexedDB.open("ram"); o.onerror = no; o.onsuccess = () => { const q = o.result.transaction("meta").objectStore("meta").getAllKeys(); q.onsuccess = () => { o.result.close(); ok(q.result.filter((k) => k.startsWith("draft ")).length); }; }; }));
/** Waits for the state, not for a time: a machine can be slow. */
const count = async (a, n) => { await a.calm(); for (const end = Date.now() + 5000; await drafts(a) !== n && Date.now() < end;) await a.p.waitForTimeout(30); assert.equal(await drafts(a), n, "the drafts in the database"); };
const none = (a) => count(a, 0);
for (const away of [false, true]) test(`ended: a note in the capture sheet is in it again${away ? ", when the app was put to the back right after the last letter" : ""}`, async () => {
  let a = await app(); await a.p.tap("#micbar"); await a.p.locator("#cap-input").pressSequentially("Order seeds"); a = await killed(a, { away });
  await a.p.waitForSelector("#capture:modal"); assert.equal(await a.p.inputValue("#cap-input"), "Order seeds"); assert.equal(await a.p.textContent("#cap-head"), "Park something"); assert.ok(await a.p.locator("#cap-park").isVisible()); assert.equal((await a.rows("tasks")).length, 0, "nothing is stored that was not parked");
  a = await killed(a); assert.equal(await a.p.inputValue("#cap-input"), "Order seeds", "a second time too");
  await a.p.locator("#cap-input").pressSequentially(" now"); await a.p.tap("#cap-park"); await a.p.waitForSelector("#toast select"); await none(a); a = await killed(a);
  assert.ok(await a.p.locator("#capture").isHidden(), "it is parked, and does not come again"); assert.deepEqual((await a.rows("tasks")).map((t) => t.transcript), ["Order seeds now"]);
  await a.p.tap("#micbar"); await a.p.fill("#cap-input", "Not this"); await count(a, 1); await a.p.tap("#cap-cancel"); await none(a); a = await killed(a); assert.ok(await a.p.locator("#capture").isHidden(), "Cancel lets it go"); assert.deepEqual(a.errors, []); await a.close();
});
test("ended: a note that was heard, before Stop", async () => {
  let a = await app({ ear: true }); await a.p.tap("#micbar"); await a.p.evaluate(() => { window.ear.onresult({ results: [Object.assign([{ transcript: "order the" }], { isFinal: false })] }); }); await a.p.waitForFunction(() => document.getElementById("cap-text").textContent === "order the");
  a = await killed(a); await a.p.waitForSelector("#capture:modal"); assert.equal(await a.p.inputValue("#cap-input"), "order the"); await a.close();
});
test("ended: a note that a full disk refused, and one that waits for the network is there one time", async () => {
  let a = await app(); await a.p.tap("#micbar"); await a.p.fill("#cap-input", "Order seeds"); await a.p.waitForTimeout(500); await a.full(true); await a.p.tap("#cap-park"); await a.p.waitForFunction(() => document.getElementById("cap-input").value === "Order seeds"); a = await killed(a); await a.p.waitForSelector("#capture:modal"); assert.equal(await a.p.inputValue("#cap-input"), "Order seeds"); await a.close();
  a = await app({ native: true }); await a.p.evaluate(async () => { window.fetch = () => new Promise(() => {}); }); await a.settings(); await a.p.fill("#api-key", "test-key-not-real"); await a.p.keyboard.press("Tab"); await a.p.tap("#close-settings"); await a.p.waitForSelector("#settings", { state: "hidden" }); await a.p.tap("#tab-today"); await a.calm();
  await a.p.tap("#micbar"); await a.p.locator("#cap-input").pressSequentially("Order seeds"); await count(a, 1); await a.p.evaluate(() => { window.setTimeout = () => 0; }); /* nothing comes after the write that stores the note */ await a.p.tap("#cap-park"); await a.p.waitForSelector("#capture", { state: "hidden" }); a = await killed(a); assert.ok(await a.p.locator("#capture").isHidden()); assert.deepEqual((await a.rows("tasks")).map((t) => [t.transcript, t.status]), [["Order seeds", "pending"]]); await a.close();
});
for (const native of [false, true]) test(`ended: Park right after the last letter, and the app goes to the back in the same moment: the note is there one time${native ? ", as in the APK" : ""}`, async () => {
  let a = await app({ native }); await a.p.tap("#micbar"); await a.p.fill("#cap-input", "Order seeds"); await a.p.evaluate(() => { window.setTimeout = () => 0; document.getElementById("cap-park").click(); Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await a.p.waitForTimeout(200); a = await killed(a);
  assert.ok(await a.p.locator("#capture").isHidden()); assert.deepEqual((await a.rows("tasks")).map((t) => t.transcript), ["Order seeds"]); await a.close();
});
test("ended: a second note is begun while the first is on its way: one is stored, and one is in the sheet", async () => {
  let a = await app(); await a.p.evaluate(() => { window.__slow = 200; }); await a.p.tap("#micbar"); await a.p.fill("#cap-input", "One");
  await a.p.evaluate(() => { document.getElementById("cap-park").click(); document.getElementById("micbar").click(); document.getElementById("cap-input").value = "Two"; window.setTimeout = () => 0; Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange")); }); await a.p.waitForTimeout(1200); a = await killed(a);
  assert.equal(await a.p.inputValue("#cap-input"), "Two"); assert.deepEqual((await a.rows("tasks")).map((t) => t.transcript), ["One"]); await a.close();
});
test("ended: two pages that open at the same time do not both get the words", async () => {
  for (let i = 0; i < 6; i++) {
    const a = await app(), c = a.p.context(); await a.p.tap("#micbar"); await a.p.fill("#cap-input", "Order seeds"); await count(a, 1); await a.p.close();
    const got = await Promise.all([again(a, c), again(a, c)]); assert.deepEqual((await Promise.all(got.map((x) => x.p.inputValue("#cap-input")))).sort(), ["", "Order seeds"], `open ${i}`); await a.close();
  }
});
test("ended: the old page ends late, when the new one is open already: the words come, beside what was typed since", async () => {
  const a = await app(), c = a.p.context(); await a.p.addInitScript(() => { window.BroadcastChannel = undefined; }); /* a page that is ending answers nobody */ await a.p.reload(); await a.p.waitForSelector("body[data-ready='1']");
  await a.settings(); await type(a, "#baseline-list [data-el=field]", "walk"); await type(a, "#cat-new .cat-name", "Garden"); await a.p.tap("#close-settings"); await a.p.waitForSelector("#settings", { state: "hidden" }); await a.p.tap("#tab-today"); await a.calm(); await a.p.tap("#micbar"); await a.p.fill("#cap-input", "Order seeds"); await count(a, 1);
  const two = await again(a, c); assert.ok(await two.p.locator("#capture").isHidden(), "the old page is still there"); await two.settings(); assert.equal(await two.p.inputValue("#baseline-list [data-el=field]"), ""); await a.p.close();
  await two.p.waitForSelector("#capture:modal", { timeout: 4000 }); assert.equal(await two.p.inputValue("#cap-input"), "Order seeds"); await two.p.tap("#cap-park"); await two.p.waitForSelector("#capture", { state: "hidden" }); await two.calm();
  assert.deepEqual([await two.p.inputValue("#baseline-list [data-el=field]"), await two.p.inputValue("#cat-new .cat-name")], ["walk", "Garden"], "also in Settings, which is drawn by now"); assert.deepEqual((await two.rows("tasks")).map((t) => t.transcript), ["Order seeds"]); assert.deepEqual(two.errors, []); await two.close();
});
test("ended: words of an Edit of a parked note are in its Edit when the note is on a day by then", async () => {
  let a = await app(); await unplaced(a); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.tap("#tab-parked"); await a.calm(); await a.p.tap(".prow-head"); await a.calm(); await a.p.tap("[data-act=edit]"); await a.p.fill("#act-input", "Order bean seeds"); a = await killed(a);
  await a.slot(); await a.p.tap("#slot-body .look-row"); await a.calm(); await a.p.tap("#slot-body .look-add"); await a.calm(); await a.p.locator("#slot-body .task-item .btn").focus(); await a.p.keyboard.press("Shift+F10"); await a.p.tap("#act-edit-btn"); assert.equal(await a.p.inputValue("#act-input"), "Order bean seeds"); await a.p.tap("#act-save"); await a.p.waitForSelector("#act", { state: "hidden" }); assert.equal((await a.rows("tasks"))[0].title, "Order bean seeds"); await none(a); await a.close();
});
test("ended: Edit of an item on its day is open again with the words; Save stores them, Cancel lets them go", async () => {
  let a = await app(); await openNew(a); await type(a, NEW, "Prune the fig"); await a.p.keyboard.press("Enter"); await a.calm(); await a.p.locator("#slot-body [data-item]").first().focus(); const edit = async (w) => { await a.p.keyboard.press("Shift+F10"); await a.p.tap("#act-edit-btn"); await a.p.fill("#act-input", w); };
  await edit("Prune the old fig"); a = await killed(a); await a.p.waitForSelector("#act-edit:visible"); assert.deepEqual([await a.p.inputValue("#act-input"), await a.p.textContent("#act-text")], ["Prune the old fig", "Prune the fig"]);
  a = await killed(a); assert.equal(await a.p.inputValue("#act-input"), "Prune the old fig", "a second time too"); await a.p.tap("#act-save"); await a.p.waitForSelector("#act", { state: "hidden" }); assert.ok(await a.stored("Prune the old fig")); await none(a);
  await a.p.tap("#tab-plan"); await a.calm(); await a.p.tap("#plan-board [data-type=work] .tile-main"); await a.calm(); await a.p.locator("#slot-body [data-item]").first().focus(); await edit("Nothing"); await count(a, 1); await a.p.tap("#act-cancel"); await none(a); a = await killed(a); assert.ok(await a.p.locator("#act").isHidden()); assert.ok(!await a.stored("Nothing")); assert.deepEqual(a.errors, []); await a.close();
});
test("ended: Edit of a parked note shows it to nobody who did not ask, and its words wait in its Edit", async () => {
  let a = await app(); await unplaced(a); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.tap("#tab-parked"); await a.calm(); const row = async () => { await a.p.tap("#tab-parked"); await a.calm(); await a.p.tap(".prow-head"); await a.calm(); await a.p.tap("[data-act=edit]"); };
  await a.p.tap(".prow-head"); await a.calm(); await a.p.tap("[data-act=edit]"); await a.p.fill("#act-input", "Order bean seeds"); a = await killed(a); assert.ok(await a.p.locator("#act").isHidden()); assert.ok(!(await a.p.innerText("body")).toLowerCase().includes("seeds"), "rule 2");
  a = await killed(a); await row(); assert.equal(await a.p.inputValue("#act-input"), "Order bean seeds"); await a.p.tap("#act-save"); await a.p.waitForSelector("#act", { state: "hidden" }); assert.equal((await a.rows("tasks"))[0].title, "Order bean seeds"); await none(a); await a.close();
});
test("ended: labels that are not added, and a category that is not added, are in their fields", async () => {
  let a = await app(); await a.settings(); await type(a, "#baseline-list [data-el=field]", "walk"); await type(a, "#chips-work [data-el=field]", "mail"); await type(a, "#cat-new .cat-name", "Garden"); await type(a, "#cat-new .cat-desc", "what grows");
  const there = async () => { await a.settings(); return [await a.p.inputValue("#baseline-list [data-el=field]"), await a.p.inputValue("#chips-work [data-el=field]"), await a.p.inputValue("#cat-new .cat-name"), await a.p.inputValue("#cat-new .cat-desc")]; };
  a = await killed(a); a = await killed(a); assert.deepEqual(await there(), ["walk", "mail", "Garden", "what grows"], "also when Settings was not opened between two ends");
  await a.p.tap("#baseline-list [data-el=add]"); await a.p.waitForFunction(() => !document.querySelector("#baseline-list [data-el=field]").value); await a.p.tap("#cat-add"); await a.p.waitForFunction(() => !document.querySelector("#cat-new .cat-name").value); a = await killed(a); assert.deepEqual(await there(), ["", "mail", "", ""], "what was added does not come again"); assert.ok(await a.stored('"walk"') && await a.stored('"Garden"'));
  await a.p.fill("#chips-work [data-el=field]", ""); await none(a); assert.deepEqual(a.errors, []); await a.close();
});
test("ended: a page that is open keeps its words for itself, and one that is loaded again has them", async () => {
  const a = await app(); await a.p.tap("#micbar"); await a.p.fill("#cap-input", "Order seeds"); await a.p.waitForTimeout(500);
  const two = await again(a); assert.ok(await two.p.locator("#capture").isHidden(), "the other tab is still there"); await two.p.tap("#micbar"); await two.p.fill("#cap-input", "Call the bank"); await two.p.waitForTimeout(500);
  await a.p.bringToFront(); for (let i = 0; i < 5; i++) { await a.p.reload(); await a.p.waitForSelector("body[data-ready='1']"); await a.p.waitForSelector("#capture:modal", { timeout: 4000 }); assert.equal(await a.p.inputValue("#cap-input"), "Order seeds", `load ${i}`); }
  await two.p.reload(); await two.p.waitForSelector("body[data-ready='1']"); await two.p.waitForSelector("#capture:modal", { timeout: 4000 }); assert.equal(await two.p.inputValue("#cap-input"), "Call the bank"); assert.equal(await drafts(a), 2); assert.deepEqual([...a.errors, ...two.errors], []); await a.close();
});

// backlog 43: a key that is held when the window goes away: its way up never comes, and a screen reader's click has no finger and no key
test("lists: a key that is held while the window loses the focus does not stop the next click from a screen reader; a held one on × removes one label", async () => {
  const a = await app(); await a.settings(); const was = await labels(a), kept = async () => { await a.calm(); await a.p.waitForTimeout(80); return (await a.rows("settings"))[0].baseline.map((c) => c.label); };
  await a.p.locator("#baseline-list [data-el=field]").focus(); await a.p.keyboard.down("Enter"); await a.p.evaluate(() => { window.dispatchEvent(new Event("blur")); document.querySelectorAll("#baseline-list [data-el=up]")[1].click(); });
  assert.deepEqual(await kept(), [was[1], was[0], ...was.slice(2)], "Move up counts"); assert.deepEqual(await labels(a), await kept()); await a.p.keyboard.up("Enter");
  await press(a, "remove", 0).focus(); for (let i = 0; i < 4; i++) await a.p.keyboard.down("Enter"); await a.p.keyboard.up("Enter"); assert.deepEqual(await kept(), [was[0], ...was.slice(2)], "one, and not each that comes under the key"); assert.deepEqual(a.errors, []); await a.close();
});

// ---- RAM-9, backlog 31: two tabs of the web preview, side by side: each shows what was there before the other one wrote ----
test("two tabs: a list in Settings", async () => {
  const a = await app(); await a.settings(); const was = await labels(a), two = await again(a), field = (x) => x.p.locator("#baseline-list [data-el=field]"), kept = async () => { await a.calm(); await two.calm(); await a.p.waitForTimeout(80); return (await a.rows("settings"))[0].baseline.map((c) => c.label); }; await two.settings(); const in1 = () => a.p.bringToFront(), in2 = () => two.p.bringToFront(); // the browser draws the one at the front
  await in1(); await label(a, 0).fill("tea"); await a.p.keyboard.press("Enter"); await a.calm(); await in2(); await field(two).fill("walk"); await press(two, "add").tap(); assert.deepEqual(await kept(), ["tea", ...was.slice(1), "walk"], "a name, and a new one"); assert.deepEqual(await labels(two), await kept(), "and the later tab shows both");
  await in1(); await press(a, "remove", 1).tap(); assert.deepEqual(await kept(), ["tea", ...was.slice(2), "walk"]); await in2(); await field(two).fill("swim"); await press(two, "add").tap(); assert.deepEqual(await kept(), ["tea", ...was.slice(2), "walk", "swim"], "one that went does not come back");
  await in1(); await a.p.tap("#toast .toast-undo"); assert.deepEqual(await kept(), ["tea", ...was.slice(1), "walk", "swim"], "Undo, and the other tab's stays");
  await a.p.evaluate(() => { window.__slow = 150; }); await in2(); await field(two).fill("read"); await press(two, "add").tap(); await two.calm(); await in1(); await label(a, 0).fill("mate"); await press(a, "up", 2).tap(); assert.deepEqual(await kept(), ["mate", was[2], was[1], ...was.slice(3), "walk", "swim", "read"], "two quick changes after it"); assert.deepEqual(await labels(a), await kept());
  // the first write is stored and has read the other tab's label, the second is on its way, and the third is made on a screen that does not show that label
  const quick = (n, words) => a.p.evaluate(([k, w]) => { const f = document.querySelectorAll("#baseline-list [data-el=name]")[k]; f.focus(); f.value = w; f.dispatchEvent(new Event("change", { bubbles: true })); }, [n, words]);
  await in2(); await field(two).fill("sew"); await press(two, "add").tap(); await two.calm(); await in1(); await a.p.evaluate(() => { window.__slow = 800; }); await quick(0, "cocoa"); await quick(1, "juice"); await a.p.waitForFunction(() => document.getElementById("baseline-list")._queue === 1); await quick(2, "milk"); assert.equal(await a.p.evaluate(() => document.getElementById("baseline-list")._queue), 2);
  assert.deepEqual(await kept(), ["cocoa", "juice", "milk", ...was.slice(3), "walk", "swim", "read", "sew"], "three changes, one after the other"); assert.deepEqual(await labels(a), await kept());
  assert.deepEqual([...a.errors, ...two.errors], []); await a.close();
});
test("two tabs: a tick of an item", async () => {
  const a = await app(); await a.p.tap("#tab-plan"); await a.calm(); await a.p.tap("#plan-prev"); await a.calm(); await a.p.tap("[data-preset=weekday]"); await a.calm(); await a.p.tap("#plan-board [data-type=work] .tile-main"); await a.calm(); await type(a, NEW, "Prune the fig"); await a.p.keyboard.press("Enter"); await a.calm(); await a.p.tap("#slot-done"); await a.calm(); await a.p.tap("#tab-today"); await a.calm();
  const two = await again(a), done = async () => JSON.stringify(await a.rows("days")).includes('"text":"Prune the fig","done":true'), item = (x) => x.p.locator("#today-board .item").first();
  await a.p.bringToFront(); await item(a).tap(); await a.calm(); assert.equal(await done(), true); await two.p.bringToFront(); await item(two).tap(); await two.calm(); assert.equal(await done(), true, "ticked in both"); await a.close();
});
test("two tabs: a tick on Today", async () => {
  const a = await app(); await a.p.waitForSelector("#today-baseline .chip"); const two = await again(a), chip = (x) => x.p.locator("#today-baseline .chip").first(), date = await a.p.evaluate(() => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-"); }), done = async () => (await a.rows("days")).find((d) => d.date === date).baseline[0].done;
  await chip(a).tap(); await a.calm(); assert.equal(await done(), true); await chip(two).tap(); await two.calm(); assert.equal(await done(), true, "ticked in both"); assert.equal(await chip(two).getAttribute("aria-pressed"), "true");
  await chip(two).tap(); await two.calm(); assert.equal(await done(), false); await chip(a).tap(); await a.calm(); assert.equal(await done(), false, "and not in both"); assert.deepEqual([...a.errors, ...two.errors], []); await a.close();
});

// ---- a finger that draws on the toast (the one thing in ram that follows a finger) ----
/** Real touches, as Chromium gets them from the glass. busy: the page has work, 12 of 25 ms, as a phone has it. `hits` counts the taps on `where`, and nobody hears them. */
async function glass(a, where, { busy = true } = {}) {
  const cdp = await a.p.context().newCDPSession(a.p), touch = (type, touchPoints) => { clock = Math.max(clock + 0.012, Date.now() / 1000); return cdp.send("Input.dispatchTouchEvent", { type, timestamp: clock, touchPoints }); }, send = (type, x, y) => touch(type, type === "touchEnd" ? [] : [{ x, y }]);
  let clock = 0; // 12 ms between two events, or the speed of the stroke is that of the machine
  if (where) await a.p.evaluate(([w, b]) => { window.hits = { ups: 0, clicks: 0 }; if (b) setInterval(() => { const t = performance.now(); while (performance.now() - t < 12); }, 25);
    addEventListener("pointerup", (e) => { if (e.target.closest?.(w)) hits.ups++; }, true); document.addEventListener("click", (e) => { if (e.target.closest?.(w)) { hits.clicks++; e.stopPropagation(); e.preventDefault(); } }, true); }, [where, busy]); // at the document, after the app: tapsBeside() must hear that the tap is over, or the next stroke goes through the message for 400 ms
  await a.p.evaluate(() => { window.moves = []; window.began = 0; addEventListener("touchstart", (e) => { if (e.target.closest?.("#toast")) began++; }, true); addEventListener("touchmove", (e) => moves.push(e.defaultPrevented)); });
  const at = async (w, dx = 20) => { const r = await a.p.locator(w).first().boundingBox(); return [r.x + dx, r.y + r.height / 2]; };
  return { at, send, touch, moves: () => a.p.evaluate(() => moves.splice(0)), hits: () => a.p.evaluate(() => hits), began: () => a.p.evaluate(() => began),
    stroke: async ([x, y], ...by) => { await send("touchStart", x, y); for (const [dx, dy] of by) await send("touchMove", x + dx, y + dy); await send("touchEnd"); } };
}
const unplaced = async (a, words = "Order seeds") => { await a.p.tap("#micbar"); await a.p.fill("#cap-input", words); await a.p.tap("#cap-park"); await a.p.waitForSelector("#toast select"); await a.calm(); await a.p.waitForTimeout(300); };
/** Settings with the sentence of a full phone, which stays in the sheet. */
const refusedInSettings = async (a) => { await a.settings(); await a.full(true); await a.p.fill("#baseline-list [data-el=name] >> nth=0", "tea"); await a.p.keyboard.press("Enter"); await a.p.waitForSelector("#settings #toast[data-kind=unsaved] .toast-text"); await a.full(false); await a.calm(); await a.p.waitForTimeout(100); };
const lost = async (a, g, where, target, n, ...by) => { for (let i = 1; i <= n; i++) { await g.stroke(await g.at(where), ...by); await g.stroke(await g.at(target)); await a.p.waitForTimeout(60); } await a.p.waitForTimeout(100); const h = await g.hits(); assert.equal(h.ups, n, "the finger was on the button"); if (h.clicks === n) assert.equal(await g.began(), n, "each stroke began on the message"); return n - h.clicks; }; // after a lost tap the message lets the next stroke through, so the lost tap is said first
test("finger: a quick stroke on the toast does not take the next tap away", async () => {
  const a = await app(); await unplaced(a); const g = await glass(a, "#tab-plan"); assert.equal(await lost(a, g, "#toast .toast-text", "#tab-plan", 30, [40, -2], [76, -4]), 0, "taps with no click"); await a.close();
});
test("finger: nor one on the sentence of a full phone, in a sheet", async () => {
  const a = await app(); await refusedInSettings(a); const g = await glass(a, "#close-settings"); assert.equal(await lost(a, g, "#toast .toast-text", "#close-settings", 30, [40, -2], [76, -4]), 0, "taps with no click"); await a.close();
});
test("finger: nor one that sweeps the toast away", async () => {
  const a = await app(); await unplaced(a); const g = await glass(a, "#tab-plan"); let n = 0;
  for (let i = 0; i < 10; i++) { if (i) await unplaced(a, `Note ${i}`); await g.stroke(await g.at("#toast .toast-text"), [90, -5], [180, -10]); await g.stroke(await g.at("#tab-plan")); await a.p.waitForSelector("#toast", { state: "hidden" }); await a.p.waitForTimeout(60); n++; assert.deepEqual(await g.hits(), { ups: n, clicks: n }); }
  await a.close();
});
test("finger: to the side it is the toast's, from its Undo too; up and down it stays the browser's", async () => {
  const a = await app(); await refusedInSettings(a); const g = await glass(a), start = await g.at("#toast .toast-text");
  await g.stroke(start, [20, 1], [50, 2], [70, 3]); let m = await g.moves(); assert.ok(m.length && m.every(Boolean), `to the side: ${m}`); assert.ok(await a.p.locator("#toast").isVisible(), "70 px do not put it away");
  await g.stroke(start, [1, -20], [2, -60], [3, -120], [3, -160]); await a.p.waitForTimeout(100); m = await g.moves(); assert.ok(m.length && !m.some(Boolean), `up: ${m}`);
  assert.equal(await a.p.evaluate(() => document.getElementById("toast").style.transform), "", "and the toast is in its place");
  const b = await app(); await a.close(); await unplaced(b); await b.p.selectOption("#toast select", "work"); await b.calm(); const h = await glass(b); await h.stroke(await h.at("#toast .toast-undo", 60), [-20, 1], [-45, 2]); m = await h.moves(); assert.ok(m.length && m.every(Boolean), `from Undo: ${m}`); await b.close();
});
test("finger: nor one that comes back to where it began", async () => {
  const a = await app(); await unplaced(a); const g = await glass(a, "#tab-plan"); assert.equal(await lost(a, g, "#toast .toast-text", "#tab-plan", 20, [20, 0], [40, 1], [62, 1], [40, 1], [20, 0], [2, 0]), 0, "taps with no click"); await a.close();
});
for (const [how, ...by] of [["a little up", [5, -6], [40, -8], [76, -8]], ["a little down", [5, 6], [40, 8], [76, 8]], ["with a tremble", [3, 1], [40, 2], [76, 4]]]) test(`finger: nor one that begins ${how}`, async () => {
  const a = await app(); await unplaced(a); const g = await glass(a, "#tab-plan"); assert.equal(await lost(a, g, "#toast .toast-text", "#tab-plan", 20, ...by), 0, "taps with no click"); await a.close();
});
for (const [how, ...by] of [["still"], ["that moves", [30, 1]]]) test(`finger: ${how} on a message that goes away, and the next Undo still brings the note back`, async () => {
  const a = await app(); await a.p.clock.install(); await unplaced(a); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.waitForSelector("#toast .toast-undo"); const g = await glass(a), [x, y] = await g.at("#toast .toast-text");
  await g.send("touchStart", x, y); for (const [dx, dy] of by) await g.send("touchMove", x + dx, y + dy); await a.p.clock.runFor(6500); assert.ok(await a.p.locator("#toast").isHidden(), "it timed out under the finger"); await g.send("touchEnd");
  if (!by.length) { await a.p.waitForSelector("#capture:modal"); await a.p.tap("#cap-cancel"); await a.p.waitForSelector("#capture", { state: "hidden" }); } // a still finger is a tap, on the button that is there now
  await a.p.tap("#tab-parked"); await a.calm(); await a.p.tap(".prow-head"); await a.calm(); await a.p.tap("[data-act=delete]"); await a.calm(); assert.equal((await a.rows("tasks")).length, 0); assert.equal(await a.p.evaluate(() => document.getElementById("toast").style.transform), "", "the next message is in its place");
  await a.p.tap("#toast .toast-undo"); await a.calm(); assert.equal((await a.rows("tasks")).length, 1, "the note is back"); await a.close();
});
// RAM-11, backlog 41: two fingers on the message, side by side, for it is one line high. `beside` is how far the second one is from the first; it comes with the first or into its stroke
const pair = async (g, [x, y], by, { beside = 90, joins = 0 } = {}) => {
  const at = (n, dx = 0, dy = 0) => [{ id: 0, x: x + dx, y: y + dy }, { id: 1, x: x + beside + dx, y: y + dy }].slice(0, n), last = [0, 0];
  await g.touch("touchStart", at(1)); if (!joins) await g.touch("touchStart", at(2));
  for (const [i, d] of by.entries()) { if (joins && i === joins) await g.touch("touchStart", at(2, ...last)); last.splice(0, 2, ...d); await g.touch("touchMove", at(joins > i ? 1 : 2, ...d)); }
  await g.touch("touchEnd", []);
};
const SIDE = [[1, 0], [4, 0], [12, -1], [28, -2], [48, -3], [70, -4]];
for (const [how, by, more] of [["two fingers to the side", SIDE], ["two fingers to the other side", SIDE.map(([x, y]) => [-x, y]), { from: 100 }], ["a second finger that joins a stroke", SIDE, { joins: 3 }], ["two fingers that begin a little tilted", [[3, -1], ...SIDE.slice(2)]], ["two fingers that come back", [...SIDE, [40, -2], [10, 0], [1, 0]]],
  ...[[1, -1], [0, -1], [3, -4], [1, 1]].map((d) => [`two fingers that go (${d}) first and then to the side`, [d, ...SIDE.slice(1)]])]) /* the last four: backlog 46 */ test(`finger: ${how} on the toast: the next tap counts`, async () => {
  const a = await app(); await unplaced(a); const g = await glass(a, "#tab-plan"), n = 20;
  for (let i = 0; i < n; i++) { await pair(g, await g.at("#toast .toast-title", more?.from), by, more); await g.stroke(await g.at("#tab-plan")); await a.p.waitForTimeout(60); }
  await a.p.waitForTimeout(100); assert.deepEqual(await g.hits(), { ups: n, clicks: n }, "each tap has its click"); assert.equal(await g.began(), 2 * n, "both fingers were on the message"); assert.deepEqual(a.errors, []); await a.close();
});
// RAM-11, backlog 45: a message follows the finger that came first, and is not measured from the place of the second one
test("finger: two that rest on a message, or go less than 80 px, do not put it away, and its Undo works; two that go further do", async () => {
  const a = await app(); await unplaced(a); const g = await glass(a), left = (by) => by.map(([x, y]) => [-x, y]), far = [...SIDE, [95, -4], [120, -5]], gone = [], there = async (how) => { await a.p.waitForTimeout(80); if (await a.p.locator("#toast").isHidden()) { gone.push(how); await unplaced(a, how); } assert.equal(await a.p.evaluate(() => document.getElementById("toast").style.transform), "", `${how}: in its place`); };
  for (const beside of [60, 90, 150]) for (const joins of [0, 3]) for (const [how, by] of [["rest", []], ["right", SIDE], ["left", left(SIDE)]]) { if (joins && !by.length) continue; await pair(g, await g.at("#toast .toast-title", how === "left" ? 100 : 20), by, { beside, joins }); await there(`${how}, ${beside} px apart, joins at ${joins}`); }
  // `touchEnd` names the fingers that go up. The second finger goes up first; and one that touches at the end of a stroke of the first, which goes up first
  const [x, y] = await g.at("#toast .toast-title"), one = (dx = 0) => ({ id: 0, x: x + dx, y }), two = { id: 1, x: x + 150, y };
  await g.touch("touchStart", [one()]); await g.touch("touchStart", [one(), two]); await g.touch("touchEnd", [two]); await g.touch("touchEnd", []); await there("the second one goes up first");
  assert.deepEqual(gone, [], "put away with no stroke of 80 px");
  await g.touch("touchStart", [one()]); for (const dx of [30, 70, 110]) await g.touch("touchMove", [one(dx)]); await g.touch("touchStart", [one(110), two]); await g.touch("touchEnd", [one(110)]); await g.touch("touchEnd", []); await a.p.waitForSelector("#toast", { state: "hidden", timeout: 2000 }); await unplaced(a, "Order seeds");
  for (const by of [far, left(far)]) { await pair(g, await g.at("#toast .toast-title", by === far ? 20 : 160), by); await a.p.waitForSelector("#toast", { state: "hidden", timeout: 2000 }); await unplaced(a, "Fix the lamp"); }
  await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.waitForSelector("#toast .toast-undo"); await pair(g, await g.at("#toast .toast-text"), []); await a.p.waitForTimeout(80); await a.p.tap("#toast .toast-undo", { timeout: 2000 }); await a.calm();
  assert.deepEqual((await a.rows("tasks")).filter((t) => t.slot), [], "Undo took the place back"); assert.deepEqual(a.errors, []); await a.close();
});
test("finger: two fingers to the side on the sentence of a full phone, in a sheet: the next tap counts; up and down they stay the browser's", async () => {
  const a = await app(); await refusedInSettings(a); const g = await glass(a, "#close-settings"), n = 20, from = () => g.at("#toast .toast-text");
  for (let i = 0; i < n; i++) { await pair(g, await from(), SIDE); await g.stroke(await g.at("#close-settings")); await a.p.waitForTimeout(60); }
  await a.p.waitForTimeout(100); assert.deepEqual(await g.hits(), { ups: n, clicks: n }, "each tap has its click"); assert.equal(await g.began(), 2 * n, "both fingers were on the message"); assert.equal(await a.p.evaluate(() => document.getElementById("toast").style.transform), "", "and the message is in its place");
  await g.moves(); await pair(g, await from(), [[0, -4], [0, -20], [1, -60], [1, -120]]); await a.p.waitForTimeout(100); const m = await g.moves(); assert.ok(m.length >= 4 && m.length % 4 === 0 && !m.slice(m.length / 4).some(Boolean), `up: ${m}`); /* only the first of the four steps, the first px, may be held: until then nobody knows the way */ await a.close();
});
// the message goes under the finger, by its time or for the next message, and the finger goes on: the element that it is on is out of the page
for (const [how, before, next] of [["times out before the stroke", []], ["times out in the middle of a stroke", [[20, 0], [40, -1]]], ["gives its place to the next one in the middle of a stroke", [[20, 0], [40, -1]], true]]) test(`finger: a message that ${how} does not take the next tap away`, async () => {
  const a = await app(); await a.p.clock.install(); const g = await glass(a, "#tab-plan", { busy: false }); let gone = 0; // busy would hang: the clock stands while it is moved on
  for (let i = 1; i <= 10; i++) {
    await a.p.tap("#tab-today"); await a.calm(); await unplaced(a, `Note ${i}`); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.waitForSelector("#toast .toast-undo");
    if (next) { await a.p.tap("#tab-parked"); await a.calm(); await a.p.tap(".prow-head"); await a.calm(); await a.p.waitForSelector("[data-act=delete]"); }
    const [x, y] = await g.at("#toast .toast-text"); await a.p.evaluate(() => { window.under = document.querySelector("#toast .toast-text"); });
    await g.send("touchStart", x, y); for (const [dx, dy] of before) await g.send("touchMove", x + dx, y + dy);
    if (next) { await a.p.evaluate(() => document.querySelector("[data-act=delete]").click()); await a.p.waitForSelector("#toast[data-kind=deleted]"); } else { await a.p.clock.runFor(6500); assert.ok(await a.p.locator("#toast").isHidden()); }
    assert.ok(await a.p.evaluate(() => !under.isConnected), "it went under the finger");
    for (const [dx, dy] of [[60, -2], [100, -4], [140, -6]]) await g.send("touchMove", x + dx, y + dy); await g.send("touchEnd");
    await g.stroke(await g.at("#tab-plan")); await a.p.waitForFunction((n) => hits.ups === n, i);
    await a.p.waitForFunction((n) => hits.clicks === n, i - gone, { timeout: 2000 }).catch(() => { gone++; }); // the click comes, or it is lost
  }
  assert.equal(gone, 0, "taps with no click"); assert.deepEqual(a.errors, []); await a.close();
});
// RAM-9, backlog 42: the finger is down beside the message, and the message comes in there or goes; the button that it was on hears the tap
/** The button under the finger moves up when a message comes in, and down when it goes; `x`, `y` is where the finger is. */
const heard = (a, id) => a.p.evaluate((i) => { window.taps = []; addEventListener("click", (e) => taps.push(e.target.closest("button, select, #toast")?.id || e.target.localName), true); document.getElementById(i).addEventListener("click", (e) => e.stopImmediatePropagation(), true); }, id);
for (const by of ["finger", "mouse"]) test(`under: a message that comes in under a ${by} does not take the tap that has begun there`, async () => {
  const a = await app(); await heard(a, "micbar"); const g = await glass(a);
  for (let i = 1; i <= 6; i++) {
    const box = await a.p.locator("#micbar").boundingBox(), x = box.x + (i % 2 ? 40 : box.width / 2), y = box.y + box.height / 2;
    if (by === "finger") await g.send("touchStart", x, y); else { await a.p.mouse.move(x, y); await a.p.mouse.down(); }
    // a note that was on its way is filed now: the write is the store's, the message is the app's
    await a.p.evaluate((n) => { const input = document.getElementById("cap-input"); input.value = `Note ${n}`; document.getElementById("cap-park").dispatchEvent(new Event("click")); }, i); await a.p.waitForSelector("#toast select"); await a.calm(); await a.p.waitForTimeout(60);
    const t = await a.p.locator("#toast").boundingBox(); assert.ok(t.y < y && t.y + t.height > y, "the message is under it");
    if (by === "finger") await g.send("touchEnd"); else await a.p.mouse.up();
    await a.p.waitForTimeout(100); assert.deepEqual(await a.p.evaluate(() => taps.splice(0).filter((x) => x !== "cap-park")), ["micbar"], `tap ${i}`);
    await a.p.waitForTimeout(450); const bar = await a.p.locator("#micbar").boundingBox(), now = await a.p.locator("#toast").boundingBox(); assert.ok(bar.y + bar.height <= now.y + 1, "and the message covers nothing after it");
    await g.stroke(await g.at("#toast .toast-text"), [90, -5], [180, -10]); await a.p.waitForSelector("#toast", { state: "hidden" }); await a.p.waitForTimeout(80); await a.p.evaluate(() => { taps.length = 0; });
  }
  assert.deepEqual(a.errors, []); await a.close();
});
test("under: a message that times out while the finger is beside it does not take the tap", async () => {
  const a = await app(); await a.p.clock.install(); await unplaced(a); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.waitForSelector("#toast .toast-undo"); await heard(a, "micbar"); const g = await glass(a);
  const box = await a.p.locator("#micbar").boundingBox(), x = box.x + 40, y = box.y + 4; await g.send("touchStart", x, y); await a.p.clock.runFor(6500); assert.ok(await a.p.locator("#toast").isHidden()); await g.send("touchEnd"); await a.p.waitForTimeout(100);
  assert.deepEqual(await a.p.evaluate(() => taps), ["micbar"]); await a.p.clock.runFor(500); assert.ok((await a.p.locator("#micbar").boundingBox()).y > box.y + 20, "the bar is in its place again after it"); await a.close();
});
test("under: a tap on the message at once after a stroke, or two fingers, beside it is for the message", async () => {
  const a = await app(); await unplaced(a); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.waitForSelector("#toast .toast-undo"); await a.p.waitForTimeout(80); const g = await glass(a), id = (await a.rows("tasks"))[0].id;
  const undo = async (slot, how) => { await g.stroke(await g.at("#toast .toast-undo")); await a.p.waitForSelector("#toast", { state: "hidden" }); await a.calm(); assert.deepEqual((await a.rows("tasks")).map((t) => [t.id, t.slot]), [[id, slot]], how); };
  await g.stroke(await g.at("#today-date"), [2, 30], [4, 80], [4, 120]); await undo(null, "after a stroke");
  await unplaced(a, "Call the bank"); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.waitForSelector("#toast .toast-undo"); await a.p.waitForTimeout(80); const [x, y] = await g.at("#today-date"), cdp = await a.p.context().newCDPSession(a.p);
  await a.p.evaluate(() => { window.ends = []; for (const k of ["pointerup", "pointercancel", "click"]) addEventListener(k, () => ends.push(k), true); }); for (const touchPoints of [[{ x, y, id: 1 }, { x: x + 90, y, id: 2 }], []]) await cdp.send("Input.dispatchTouchEvent", { type: touchPoints.length ? "touchStart" : "touchEnd", touchPoints });
  assert.deepEqual(await a.p.evaluate(() => ends), ["pointerup", "pointerup"], "two fingers have no click"); await g.stroke(await g.at("#toast .toast-undo"));
  await a.p.waitForSelector("#toast", { state: "hidden", timeout: 2000 }); await a.calm(); assert.deepEqual((await a.rows("tasks")).map((t) => t.slot), [null, null], "after two fingers"); await a.close();
});
test("finger: one that only trembles still taps", async () => {
  const a = await app(); await refusedInSettings(a); const g = await glass(a); await g.stroke(await g.at("#toast .toast-text"), [3, 1], [6, 2], [4, 1]); await a.p.waitForSelector("#toast", { state: "hidden" }); await a.close();
});
test("mouse: a message that is let go outside of itself stands in its place again, and the first click on Undo brings the note back", async () => {
  const a = await app(); await unplaced(a); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.tap("#tab-parked"); await a.calm(); await a.p.tap(".prow-head"); await a.calm(); await a.p.tap("[data-act=delete]"); await a.calm(); assert.equal((await a.rows("tasks")).length, 0);
  const r = await a.p.locator("#toast .toast-text").boundingBox(), u = await a.p.locator("#toast .toast-undo").boundingBox(), m = a.p.mouse, place = () => a.p.evaluate(() => document.getElementById("toast").style.transform);
  await m.move(r.x + 20, r.y + 10); await m.down(); await m.move(r.x + 60, r.y + 10); assert.match(await place(), /translateX/); await m.move(r.x + 130, r.y - 200); await m.up(); assert.equal(await place(), "", "let go"); await m.move(r.x + 40, r.y + 10); assert.equal(await place(), "", "and it does not follow");
  await m.click(u.x + u.width / 2, u.y + u.height / 2); await a.calm(); assert.equal((await a.rows("tasks")).length, 1, "the first click"); assert.deepEqual(a.errors, []); await a.close();
});
test("old files: a core.js from a cache, from before sheet.js asked it for isSeen, does not stop the app", async () => {
  const text = read("www/lib/core.js"), from = "export const isSeen"; assert.equal(text.split(from).length, 2); const a = await app({ cache: { "lib/core.js": text.replace(from, "const isSeen") } });
  assert.deepEqual(await a.p.evaluate(() => performance.getEntriesByType("resource").map((e) => new URL(e.name)).filter((u) => u.pathname === "/lib/core.js").map((u) => u.search)), ["?v=2"], "one core.js, at its new address, for the app and for each part");
  await unplaced(a); const g = await glass(a); await g.stroke(await g.at("#toast .toast-text"), [90, -5], [180, -10]); await a.p.waitForSelector("#toast", { state: "hidden" }); assert.deepEqual(a.errors, []); await a.close();
});

for (const [file, from, to] of [["js/rules.js", "export function mergeLabels", "function mergeLabels"], ["js/store.js", "    this.draftKey = DRAFT", "    this.none = DRAFT"]]) test(`old files: a ${file.slice(3)} from a cache, from before RAM-9, does not stop the app`, async () => {
  const text = read(`www/${file}`); assert.equal(text.split(from).length, 2); const body = file === "js/store.js" ? text.replace(from, to).replace("  keepDraft(", "  _none1(").replace("  drafts()", "  _none2()") : text.replace(from, to), a = await app({ cache: { [file]: body } });
  await a.p.tap("#micbar"); await a.p.fill("#cap-input", "Order seeds"); await a.p.waitForTimeout(500); await a.p.tap("#cap-park"); await a.p.waitForSelector("#toast select"); assert.ok(await a.stored("Order seeds")); await a.settings(); await label(a, 0).fill("tea"); await a.p.keyboard.press("Enter"); assert.equal((await labels(a))[0], "tea"); assert.deepEqual(a.errors, []); await a.close();
});

fullDisk({ app, test, source: read("www/js/store.js") });

let bad = 0; const t0 = Date.now(); let i = 0;
if (plant) { // the case must hold without the fault (the plain run shows that) and fail with it
  const tries = PLANTS.filter((f) => !only || f.name.includes(only)).map((f) => ({ ...f, of: cases.filter((c) => c.name === f.see).concat(cases.filter((c) => c.name.startsWith(`${f.see} `) || c.name.startsWith(`${f.see}:`))).slice(0, 1) }));
  cases.splice(0, Infinity, ...tries.map((f) => ({ name: `found: ${f.name}`, run: async () => {
    assert.equal(f.of.length, 1, f.see); f.make(read(`www/${f.file}`));
    const why = await planted.run(f, f.of[0].run).then(() => null, (e) => e); assert.ok(why, "NOT FOUND"); if (process.env.WHY) console.log(`     ${f.name}: ${why.message.split("\n")[0]}`);
  } })));
}
await Promise.all(Array.from({ length: 6 }, async () => { while (i < cases.length) { const c = cases[i++]; try { await c.run(); console.log(`ok   ${c.name}`); } catch (e) { bad++; console.log(`BAD  ${c.name}\n${e.stack.split("\n").slice(0, 14).join("\n")}`); } } }));
console.log(`${bad ? `${bad} of ${cases.length} FAILED` : `all ${cases.length} passed`}; ${Math.round((Date.now() - t0) / 1000)} s`);
await b.close(); site.close(); process.exit(bad || !cases.length ? 1 : 0);
