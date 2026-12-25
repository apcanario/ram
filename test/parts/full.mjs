// A full disk: each method of the store that writes, reached as a person reaches it. The phone refuses the write; the app says so and the database is as it
// was. PLANTS has a fault for each one: `npm run parts -- plant` puts it into the app that the test serves (never on the disk), and the case must find it.
import assert from "node:assert/strict";

const WAITS = "Saved · files when onlineUndo", NOTE = "Your phone is full. This note isn't saved.", CHANGE = "Your phone is full. This change isn't saved.";
const toast = (a) => a.p.evaluate(() => { const t = document.getElementById("toast"), r = t.getBoundingClientRect(), top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  return t.hidden ? null : { words: t.textContent, role: t.getAttribute("role"), live: t.getAttribute("aria-live"), seen: t.contains(top) }; });
const says = async (a, words = CHANGE) => { await a.p.waitForFunction((w) => { const t = document.getElementById("toast"); return t.textContent === w && !t.closest("dialog")?.getAnimations().length; }, words, { timeout: 4000 }); await a.calm(); assert.deepEqual(await toast(a), { words, ...(words === WAITS ? { role: "status", live: "polite" } : { role: "alert", live: "assertive" }), seen: true }); };
const db = async (a) => JSON.stringify(await Promise.all(["days", "tasks", "settings", "slotTypes"].map(a.rows)));
const tap = async (a, where, n = 0) => { await a.p.locator(where).nth(n).tap(); await a.calm(); };

// ---- the way to each place ----
/** Today with a plan: one typed item in Work. */
const day = async (a) => { await tap(a, "#tab-plan"); await tap(a, "#plan-prev"); await tap(a, "[data-preset=weekday]"); await tap(a, "[data-type=work] .tile-main"); await a.p.fill("#slot-body [data-new]", "Draft the plan"); await a.p.keyboard.press("Enter"); await a.calm(); await tap(a, "#slot-done"); await tap(a, "#tab-today"); };
const work = async (a) => { await day(a); await tap(a, "#tab-plan"); await tap(a, "#plan-prev"); await tap(a, "[data-type=work] .tile-main"); await a.p.waitForTimeout(250); };
const park = async (a, words = "Order seeds") => { await tap(a, "#micbar"); await a.p.fill("#cap-input", words); await tap(a, "#cap-park"); };
/** A note under Work, and its row open in Parked. */
const row = async (a) => { await park(a); await a.p.selectOption("#toast select", "work"); await a.calm(); await tap(a, "#tab-parked"); await tap(a, ".prow-head"); };
const pulled = async (a) => { await row(a); await work(a); await tap(a, "#slot-body .look-row"); await tap(a, "#slot-body .look-add"); };
const board = async (a) => { await day(a); await tap(a, "#tab-plan"); await tap(a, "#plan-prev"); };
const settings = async (a) => { await a.settings(); };
const held = async (a, where) => { await a.p.locator(where).first().focus(); await a.p.keyboard.press("Shift+F10"); await a.p.waitForSelector("#act:not([hidden])"); };
const tomorrow = async (a) => { await a.p.clock.setFixedTime(new Date(await a.p.evaluate(() => Date.now()) + 864e5)); await a.front(false); await a.p.evaluate(() => { window.__full = true; }); await a.front(true); };
const value = (a, where) => a.p.locator(where).first().inputValue();
const key = "invented-key-for-the-proof";

/** method of the store: [the way there, what a person does on the full disk, what must hold on the screen after it, more: how the app opens]. skip: writes that still pass. */
export const PLACES = {
  setBaseline: [settings, async (a) => { await a.p.fill("#baseline-list [data-el=name] >> nth=0", "tea"); await a.p.keyboard.press("Enter"); }, async (a) => assert.equal(await value(a, "#baseline-list [data-el=name]"), "tea")],
  setFixedItems: [settings, async (a) => { await a.p.fill("#chips-work [data-el=field]", "mail"); await a.p.keyboard.press("Enter"); }, async (a) => assert.equal(await value(a, "#chips-work [data-el=field]"), "mail")],
  undoLabels: [async (a) => { await settings(a); await tap(a, "#baseline-list [data-el=remove]"); }, (a) => tap(a, ".toast-undo")],
  setApiKey: [async (a) => { await settings(a); await a.p.fill("#api-key", key); await a.p.keyboard.press("Enter"); await a.calm(); }, (a) => tap(a, "#key-body .btn:has-text('Clear')"), async (a) => { assert.equal(await value(a, "#api-key"), key); assert.doesNotMatch(await a.p.textContent("#key-body .note"), /Cleared/); }, { native: true }],
  addCategory: [settings, async (a) => { await a.p.fill("#cat-new .cat-name", "Music"); await tap(a, "#cat-add"); }, async (a) => assert.equal(await value(a, "#cat-new .cat-name"), "Music")],
  editCategory: [settings, async (a) => { await a.p.fill("[data-cat=work] .cat-desc", "the big desk"); await a.p.keyboard.press("Enter"); }, async (a) => assert.equal(await value(a, "[data-cat=work] .cat-desc"), "the big desk")],
  moveCategory: [settings, (a) => tap(a, "[data-cat=work] .cat-head .btn", 1), async (a) => assert.equal(await a.p.locator("[data-cat]").first().getAttribute("data-cat"), "work")],
  deleteCategory: [async (a) => { await settings(a); await tap(a, "[data-delete=work]"); }, (a) => tap(a, "#confirm-yes"), async (a) => assert.equal(await a.p.locator("[data-cat=work]").count(), 1)],
  importChecked: [async (a) => { await settings(a); await a.p.evaluate(() => { let kept = ""; Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (t) => { kept = t; }, readText: async () => kept } }); window.confirm = () => true; }); await tap(a, "#copy-backup"); }, (a) => tap(a, "#paste-backup"), async (a) => assert.doesNotMatch(await a.p.textContent("#backup-status"), /restored/)],
  addItem: [async (a) => { await board(a); await tap(a, "[data-type=personal] .tile-main"); }, (a) => tap(a, "#slot-body .chip"), async (a) => assert.equal(await a.p.locator("#slot-body .chip").first().getAttribute("aria-pressed"), "false")],
  setItemText: [work, async (a) => { await a.p.fill("#slot-body [data-item]", "Draft it"); await a.p.keyboard.press("Enter"); }, async (a) => assert.equal(await value(a, "#slot-body [data-item]"), "Draft it")],
  removeItem: [pulled, (a) => tap(a, "#slot-body .task-item .btn"), async (a) => assert.equal(await a.p.locator("#slot-body .task-item").count(), 1)],
  addPerson: [async (a) => { await board(a); await tap(a, "#plan-board .open"); await tap(a, "#picker-grid [data-type=family]"); await tap(a, "[data-type=family] .tile-main"); await tap(a, ".person-add"); await a.p.waitForSelector(".person"); }, async (a) => { await a.p.fill(".person", "Ines"); await a.p.keyboard.press("Enter"); }, async (a) => assert.equal(await value(a, ".person"), "Ines")],
  planDay: [async (a) => { await board(a); await tap(a, "#plan-next"); }, (a) => tap(a, "#plan-next"), async (a) => { assert.equal(await a.p.textContent("#plan-sub"), "tomorrow"); const shown = await a.p.textContent("#plan-date"); await a.full(false); await tap(a, "#plan-board .tile-main"); assert.equal(await a.p.textContent("#slot-back"), `‹ ${shown}`, "the board and its sheets are of one day"); }],
  setPreset: [board, (a) => tap(a, "[data-preset=weekend]"), async (a) => assert.equal(await a.p.locator("[data-preset=weekday]").getAttribute("aria-pressed"), "true")],
  saveDay: [board, (a) => tap(a, "#save-day"), async (a) => assert.ok(await a.p.locator("#view-plan").isVisible())],
  addSlot: [async (a) => { await board(a); await tap(a, "#plan-board .open"); }, (a) => tap(a, "#picker-grid [data-type=sports]"), async (a) => assert.ok(await a.p.locator("#picker").isVisible())],
  swapSlot: [async (a) => { await board(a); await tap(a, "[data-type=work] .tag"); }, (a) => tap(a, "#picker-grid [data-type=sports]"), async (a) => assert.ok(await a.p.locator("#picker").isVisible())],
  removeSlot: [async (a) => { await board(a); await tap(a, "[data-type=work] .tag"); }, (a) => tap(a, "#remove-slot"), async (a) => assert.ok(await a.p.locator("#picker").isVisible())],
  tickItem: [day, (a) => tap(a, "#today-board .item"), async (a) => assert.equal(await a.p.locator("#today-board .item").getAttribute("aria-pressed"), "false")],
  tickBaseline: [day, (a) => tap(a, "#today-baseline .chip"), async (a) => assert.equal(await a.p.locator("#today-baseline .chip").first().getAttribute("aria-pressed"), "false")],
  editItem: [async (a) => { await day(a); await held(a, "#today-board .item"); await tap(a, "#act-edit-btn"); }, async (a) => { await a.p.fill("#act-input", "Draft it"); await tap(a, "#act-save"); }, async (a) => { assert.ok(await a.p.locator("#act-save").isVisible()); assert.equal(await value(a, "#act-input"), "Draft it"); await a.p.locator("#act-save").tap({ trial: true }); }],
  deleteItem: [async (a) => { await day(a); await held(a, "#today-board .item"); }, (a) => tap(a, "#act-delete"), async (a) => assert.equal(await a.p.locator("#today-board .item").count(), 1)],
  undo: [async (a) => { await day(a); await held(a, "#today-board .item"); await tap(a, "#act-delete"); }, (a) => tap(a, ".toast-undo")],
  moveTo: [row, async (a) => { await a.p.selectOption(".prow select", "personal"); await a.calm(); }, async (a) => assert.equal(await value(a, ".prow select"), "work", "the control goes back")],
  editTask: [async (a) => { await row(a); await tap(a, "[data-act=edit]"); }, async (a) => { await a.p.fill("#act-input", "Order pots"); await a.p.keyboard.press("Enter"); }, async (a) => assert.equal(await value(a, "#act-input"), "Order pots")],
  deleteTask: [row, (a) => tap(a, "[data-act=delete]"), async (a) => assert.equal(await a.p.locator(".prow").count(), 1)],
  capture: [async (a) => { await tap(a, "#micbar"); await a.p.fill("#cap-input", "Order seeds"); }, (a) => tap(a, "#cap-park"), async (a) => { assert.equal(await value(a, "#cap-input"), "Order seeds"); await a.p.locator("#cap-input").tap({ trial: true }); await a.p.locator("#cap-cancel").tap({ trial: true }); }, { words: NOTE }],
  file: [async () => {}, (a) => park(a), async (a) => { assert.ok(await a.p.locator("#capture").isHidden()); assert.equal((await a.rows("tasks"))[0].status, "pending", "it waits, as one with no network"); await a.full(false); await a.p.evaluate(() => dispatchEvent(new Event("online"))); await a.p.waitForTimeout(200); await a.calm(); assert.equal((await a.rows("tasks"))[0].status, "unplaced", "and is filed when there is room"); }, { native: true, skip: 1, words: WAITS }],
  undoCapture: [async (a) => { await settings(a); await a.p.fill("#api-key", key); await a.p.keyboard.press("Enter"); await a.calm(); await tap(a, "#close-settings"); await a.p.evaluate(() => Object.defineProperty(navigator, "onLine", { value: false, configurable: true })); await tap(a, "#tab-today"); await park(a); }, (a) => tap(a, ".toast-undo"), undefined, { native: true }],
  rollover: [async (a) => { await pulled(a); await tap(a, "#slot-done"); await tap(a, "#tab-today"); }, tomorrow],
  showToday: [day, tomorrow],
};

/** app and type are those of parts.mjs. */
export function cases({ app, test, source }) {
  test("full disk: each method of the store that writes has a case here", () => {
    const found = new Set(); let name = "";
    for (const line of source.slice(source.indexOf("export class Store")).split("\n")) { name = /^ {2}(?:async )?(\w+)\(.*\{$/.exec(line)?.[1] ?? name; if (/this\.(_write|_undoable|_dayMove)\(/.test(line)) found.add(name); }
    for (const inner of ["_undoable", "_dayMove", "putDay", "putTask"]) assert.ok(found.delete(inner), inner); // the first two are used by the others, the last two by tests only
    for (const draft of ["keepDraft", "takeDraft"]) assert.ok(found.delete(draft), draft); // nothing is said for them: "full disk: a draft"
    assert.deepEqual([...found].sort(), Object.keys(PLACES).sort());
  });
  for (const [method, [go, act, holds, { words, skip = 0, ...how } = {}]] of Object.entries(PLACES)) test(`full disk: ${method}`, async () => {
    const a = await app(how); await go(a); await a.calm(); const was = await db(a);
    await a.p.evaluate((n) => { window.__skip = n; window.__full = true; }, skip); await act(a); await says(a, words);
    if (!skip) assert.equal(await db(a), was, "the database is as it was"); else assert.ok(await a.stored("Order seeds"));
    if (holds) await holds(a); await a.close();
  });
  test("full disk: the sentence stays until it is put away: by a tap, a swipe, Escape", async () => {
    const a = await app(); await day(a); await a.full(true); const again = async () => { await tap(a, "#today-board .item"); await says(a); };
    await again(); await a.p.waitForTimeout(6600); await says(a);
    await tap(a, "#tab-plan"); await tap(a, "#plan-board .tile-main"); await says(a); await tap(a, "#slot-done"); await tap(a, "#tab-today"); await says(a); // it goes with the sheet on top
    await a.p.tap("#toast .toast-text"); assert.equal(await toast(a), null); assert.equal(await a.p.evaluate(() => document.getElementById("views").style.paddingBottom), "");
    await again(); const box = await a.p.locator("#toast").boundingBox(), y = box.y + box.height / 2; await a.p.mouse.move(40, y); await a.p.mouse.down(); await a.p.mouse.move(100, y); await a.p.mouse.move(180, y); await a.p.mouse.up(); assert.equal(await toast(a), null);
    await again(); await a.p.keyboard.press("Escape"); assert.equal(await toast(a), null); await a.close();
  });
  test("full disk: Escape puts the sentence away before the sheet with the words", async () => {
    const a = await app(); await work(a); await a.full(true); await a.p.fill("#slot-body [data-item]", "Draft it"); await a.p.keyboard.press("Enter"); await says(a);
    await a.p.keyboard.press("Escape"); assert.equal(await toast(a), null); assert.ok(await a.p.locator("#slot").isVisible()); assert.equal(await value(a, "#slot-body [data-item]"), "Draft it"); await a.close();
  });
  test("full disk: another toast does not take the sentence away for good", async () => {
    const a = await app(); await settings(a); await a.full(true); await tap(a, "[data-cat=work] .hue", 2); await says(a);
    await a.full(false); await tap(a, "#baseline-list [data-el=remove]"); assert.match((await toast(a)).words, /^Deleted/); assert.equal((await toast(a)).role, "status"); await a.p.waitForTimeout(6300); await says(a);
    await a.p.tap("#toast"); assert.equal(await toast(a), null); await a.close();
  });
  test("full disk: the note is parked again when there is room, and nothing says that it isn't saved", async () => {
    const a = await app(); await a.full(true); await park(a); await says(a, NOTE); await a.full(false); await tap(a, "#cap-park"); await a.p.waitForSelector("#capture", { state: "hidden" }); assert.ok(await a.stored("Order seeds"));
    await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.waitForTimeout(6300); assert.equal(await toast(a), null); await a.close();
  });
  test("full disk: the browser closes the database with the write, and there is room again", async () => {
    const a = await app(); await a.p.evaluate(() => { window.__cut = true; }); await park(a); await says(a, NOTE); await tap(a, "#cap-park"); await a.p.waitForSelector("#capture", { state: "hidden" }); assert.ok(await a.stored("Order seeds")); assert.equal((await a.rows("tasks")).length, 1); await a.close();
  });
  test("full disk: refused while the app is put away, and spoken when it is back", async () => {
    const a = await app(); await work(a); await a.full(true); await a.p.fill("#slot-body [data-item]", "Draft it"); await a.front(false); await says(a); await a.p.evaluate(() => { window.__was = document.querySelector("#toast .toast-text"); });
    await a.full(false); await a.front(true); await says(a); assert.ok(await a.p.evaluate(() => document.querySelector("#toast .toast-text") !== window.__was), "new words for the screen reader"); await a.close();
  });
  test("full disk: the last control of a sheet is not under the sentence", async () => {
    const a = await app(); await settings(a); await a.full(true); await tap(a, "[data-cat=work] .hue", 2); await says(a);
    assert.ok(await a.p.evaluate(() => { const s = document.getElementById("settings"); s.scrollTop = s.scrollHeight; return document.getElementById("version").getBoundingClientRect().bottom <= document.getElementById("toast").getBoundingClientRect().top; })); await a.close();
  });
  test("full disk: a new day does not call the refused note a change, and another note that is stored does not take its sentence away", async () => {
    const a = await app(); await day(a); await tomorrow(a); await says(a); await park(a); await says(a, NOTE); await a.p.waitForTimeout(200); await says(a, NOTE); await a.close();
    const c = await app(); await day(c); await c.full(true); await park(c); await says(c, NOTE); await tomorrow(c); await c.p.waitForTimeout(200); await says(c, NOTE); await c.close();
    const b = await app({ native: true }); await settings(b); await b.p.fill("#api-key", key); await b.p.keyboard.press("Enter"); await b.calm(); await tap(b, "#close-settings"); await tap(b, "#tab-today");
    await b.p.evaluate(() => { window.__answers = []; window.fetch = () => new Promise((ok) => { window.__answers.push(() => ok(new Response("{}", { status: 529 }))); }); }); for (const [i, w] of ["Buy bread", "Buy milk"].entries()) { await tap(b, "#micbar"); await b.p.fill("#cap-input", w); await b.p.tap("#cap-park"); await b.p.waitForFunction((n) => window.__answers.length > n, i); }
    await b.full(true); await park(b); await says(b, NOTE); await b.p.evaluate(() => window.__answers.shift()()); await says(b, WAITS); await b.p.waitForTimeout(6300); await says(b, NOTE); await b.full(false); await b.p.evaluate(() => window.__answers.shift()()); await b.p.waitForFunction(() => /^Saved/.test(document.getElementById("toast").textContent)); await b.p.waitForTimeout(6300); await says(b, NOTE); assert.equal(await value(b, "#cap-input"), "Order seeds"); await b.close();
  });
  test("full disk: a tap on Undo does not put a waiting sentence away", async () => {
    const a = await app(); await settings(a); await a.full(true); await tap(a, "[data-cat=work] .hue", 2); await says(a); await a.full(false); await tap(a, "#baseline-list [data-el=remove]"); await tap(a, ".toast-undo"); await says(a); await a.close();
  });
  test("full disk: an Undo that is refused is offered again", async () => {
    const a = await app(); await row(a); const was = await db(a); await tap(a, "[data-act=delete]"); await a.full(true); await tap(a, ".toast-undo"); await says(a); await a.full(false); assert.equal((await a.rows("tasks")).length, 0);
    await a.p.tap("#toast .toast-text"); await tap(a, ".toast-undo"); assert.equal(await db(a), was); assert.equal(await toast(a), null); await a.close();
  });
  test("full disk: the app starts on a new day, with the plan that is stored, and says it one time", async () => {
    const a = await app(); await a.p.waitForTimeout(50); await tap(a, "#tab-plan"); if (await a.p.locator("[data-preset=weekday]").getAttribute("aria-pressed") !== "true") await tap(a, "[data-preset=weekday]"); await tap(a, "[data-type=work] .tile-main"); await a.p.fill("#slot-body [data-new]", "For the new day"); await a.p.keyboard.press("Enter"); await a.calm(); await tap(a, "#slot-done");
    await a.p.clock.setFixedTime(new Date(Date.now() + 864e5)); await a.p.addInitScript(() => { window.__full = true; }); await a.p.reload(); await a.p.waitForSelector("body[data-ready='1']"); await says(a); assert.equal(await a.p.locator("body > .status").count(), 0);
    assert.equal(await a.p.locator("#today-board .item").textContent(), "For the new day"); await a.p.tap("#toast .toast-text"); await tap(a, "#tab-parked"); await tap(a, "#tab-today"); assert.equal(await toast(a), null); await tap(a, "#today-board .item"); await says(a); await a.close();
  });
  test("full disk: a refused step after midnight does not lead Plan to the day before", async () => {
    const a = await app(); await board(a); const was = (await a.rows("days")).find((d) => d.slots.some((s) => s.items.length)); await a.full(true); await a.p.clock.setFixedTime(new Date(Date.now() + 864e5 * 3)); await tap(a, "#plan-next"); await says(a); await a.full(false); await tap(a, "#save-day"); await a.calm();
    assert.deepEqual((await a.rows("days")).find((d) => d.date === was.date), was); await a.close();
  });
  // ---- RAM-4: the sentence goes when the change is saved after all, and only then ----
  const quiet = async (a) => { await a.calm(); await a.p.waitForTimeout(80); await a.calm(); assert.equal(await toast(a), null); };
  test("saved later: a tick that is tapped again; another tick does not count", async () => {
    const a = await app(); await day(a); await a.full(true); await tap(a, "#today-board .item"); await says(a); await a.full(false);
    await tap(a, "#today-baseline .chip"); await says(a); await tap(a, "#today-board .item"); await quiet(a); assert.equal((await a.rows("days")).flatMap((d) => d.slots).flatMap((s) => s.items)[0].done, true); await a.close();
  });
  test("saved later: words in a field, also when more are typed", async () => {
    const a = await app(); await work(a); await a.full(true); await a.p.fill("#slot-body [data-item]", "Draft it"); await a.p.keyboard.press("Enter"); await says(a); await a.full(false);
    await a.p.fill("#slot-body [data-item]", "Draft it today"); await a.p.keyboard.press("Enter"); await quiet(a); assert.ok(await a.stored("Draft it today")); await a.full(true);
    await a.p.fill("#slot-body [data-new] >> nth=0", "Second"); await a.p.keyboard.press("Enter"); await says(a); await a.full(false); await a.p.fill("#slot-body [data-new] >> nth=0", "Second thing"); await tap(a, "#slot-done"); await quiet(a); assert.ok(await a.stored("Second thing")); await a.close();
  });
  test("saved later: two changes are refused, and the sentence waits for both", async () => {
    const a = await app(); await work(a); await a.full(true); await a.p.fill("#slot-body [data-item]", "Draft it"); await a.p.fill("#slot-body [data-new] >> nth=0", "Second"); await a.p.keyboard.press("Enter"); await says(a); await a.p.waitForTimeout(500); await a.calm(); await a.full(false);
    await a.p.locator("#slot-body [data-item]").first().focus(); await a.p.keyboard.type("!"); await a.p.keyboard.press("Enter"); await a.calm(); if (!await a.stored("Second")) await says(a); await tap(a, "#slot-done"); await quiet(a); assert.ok(await a.stored("Second")); await a.close();
  });
  test("saved later: a label, a new one and one that goes; another label does not count", async () => {
    const a = await app(); await settings(a); await a.full(true); await tap(a, "#baseline-list [data-el=remove]"); await says(a); await a.full(false);
    await tap(a, "#baseline-list [data-el=remove]", 1); await a.p.waitForTimeout(6300); await says(a); await tap(a, "#baseline-list [data-el=remove]"); assert.match((await toast(a)).words, /^Deleted/); await a.p.waitForTimeout(6300); await quiet(a);
    await a.full(true); await a.p.fill("#baseline-list [data-el=field]", "mail"); await a.p.keyboard.press("Enter"); await says(a); await a.full(false); await tap(a, "#baseline-list [data-el=add]"); await quiet(a); assert.ok(await a.stored('"mail"')); await a.close();
  });
  test("saved later: Edit, and a category", async () => {
    const a = await app(); await day(a); await held(a, "#today-board .item"); await tap(a, "#act-edit-btn"); await a.full(true); await a.p.fill("#act-input", "Draft it"); await tap(a, "#act-save"); await says(a); await a.full(false); await tap(a, "#act-save"); await quiet(a); assert.ok(await a.stored("Draft it"));
    await settings(a); await a.full(true); await tap(a, "[data-cat=work] .hue", 2); await says(a); await a.full(false); await tap(a, "[data-cat=work] .hue", 3); await quiet(a); await a.close();
  });
  test("saved later: a new day", async () => {
    const a = await app(); await day(a); await tomorrow(a); await says(a); await a.full(false); await tap(a, "#tab-parked"); await tap(a, "#tab-today"); await quiet(a); await a.close();
  });
  test("saved later: the note is stored, and the change before it is still not", async () => {
    const a = await app(); await day(a); await a.full(true); await tap(a, "#today-board .item"); await says(a); await park(a); await says(a, NOTE); await a.full(false); await tap(a, "#cap-park"); await a.p.waitForSelector("#capture", { state: "hidden" });
    await a.p.selectOption("#toast select", "work"); await a.calm(); await a.p.waitForTimeout(6300); await says(a); await a.close();
  });
  test("full disk: in the web preview a note is stored and filed in one write", async () => {
    const a = await app(); await a.p.evaluate(() => { window.__skip = 1; window.__full = true; }); await park(a); assert.equal(await a.p.textContent("#toast .toast-title"), "Order seeds"); assert.deepEqual((await a.rows("tasks")).map((t) => t.status), ["unplaced"]); await a.close();
  });
  test("full disk: a note that waits is not filed at the start, and nothing is said of it", async () => {
    const a = await app({ native: true }); await a.p.evaluate(() => { window.__skip = 1; window.__full = true; }); await park(a); await says(a, WAITS); await a.p.waitForTimeout(6300); await a.p.evaluate(() => dispatchEvent(new Event("online"))); await a.p.waitForTimeout(200); await quiet(a); assert.equal((await a.rows("tasks"))[0].status, "pending"); assert.deepEqual(a.errors, []); await a.close();
  });
  test("undo: a note whose place is taken by now goes to Parked, where it is seen", async () => {
    const a = await app(); await pulled(a); await tap(a, "#slot-done"); await tap(a, "#tab-plan"); await tap(a, "#plan-prev"); await tap(a, "[data-type=work] .tile-main"); await held(a, "#slot-body .task-item .btn"); await tap(a, "#act-delete"); assert.equal((await a.rows("tasks")).length, 0);
    for (const w of ["Second", "Third"]) { await a.p.fill("#slot-body [data-new] >> nth=0", w); await a.p.keyboard.press("Enter"); await a.calm(); } await tap(a, ".toast-undo"); const [t] = await a.rows("tasks"); assert.deepEqual([t.title, t.status, t.day], ["Order seeds", "parked", null]); assert.equal((await toast(a)).words, "The slot is full. It's in Parked."); await a.close();
  });
  // ---- the data cannot be opened: one sentence for each reason, with what to do (the words of Pedro) ----
  const cannot = (name, words, make, why) => test(`not opened: ${name}`, async () => {
    const a = await app(), at = a.p.url(), blank = `${at}privacy.html`; await a.p.goto(blank); const p = await make(a.p, a.p.context()); await p.goto(at); await p.waitForSelector("body[data-ready=error]", { timeout: 9000 });
    const said = p.locator("body > .status"); assert.equal(await said.textContent(), words); assert.equal(await said.getAttribute("role"), "alert"); assert.match(await said.getAttribute("data-why"), why); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await a.close();
  });
  cannot("another tab has it", "ram is open in another tab. Close that tab, then open ram again.", async (p, c) => {
    const other = await c.newPage(); await other.goto(p.url()); await other.evaluate(() => new Promise((ok, no) => { const d = indexedDB.deleteDatabase("ram"); d.onerror = no; d.onsuccess = () => { const q = indexedDB.open("ram", 1); q.onupgradeneeded = () => q.result.createObjectStore("meta"); q.onsuccess = () => { window.held = q.result; ok(); }; }; })); return p;
  }, /blocked by another tab/);
  cannot("a later version was here", "This is an old page of ram. Load it again.", async (p) => { await p.evaluate(() => new Promise((ok, no) => { const q = indexedDB.open("ram", 3); q.onerror = no; q.onsuccess = () => { q.result.close(); ok(); }; })); return p; }, /version/);
  cannot("any other reason", "ram could not open its data. Close ram and open it again.", async (p) => { await p.addInitScript(() => { IDBFactory.prototype.open = () => { throw new DOMException("The operation is insecure.", "SecurityError"); }; }); return p; }, /insecure/);
  test("undo: a label comes back to a list that has changed since", async () => {
    const a = await app(); await settings(a); const names = () => a.p.locator("#baseline-list [data-el=name]").evaluateAll((l) => l.map((e) => e.value)), was = await names(); await tap(a, "#baseline-list [data-el=remove]", 1); await a.p.fill("#baseline-list [data-el=name] >> nth=0", "tea"); await a.p.keyboard.press("Enter"); await a.calm();
    await tap(a, ".toast-undo"); await a.p.waitForTimeout(80); await a.calm(); assert.deepEqual(await names(), ["tea", ...was.slice(1)]); assert.deepEqual((await a.rows("settings"))[0].baseline.map((c) => c.label), ["tea", ...was.slice(1)]); await a.close();
  });
  // ---- what the fresh reader of RAM-4 found ----
  test("saved later: a tick on a new day", async () => {
    const a = await app(); await day(a); await tomorrow(a); await says(a); await a.p.waitForTimeout(100);
    await tap(a, "#today-baseline .chip"); await says(a); await a.full(false); await tap(a, "#today-baseline .chip"); await quiet(a); await a.close();
  });
  test("saved later: another person or another new label does not count", async () => {
    const a = await app(); await PLACES.addPerson[0](a); await a.full(true); await PLACES.addPerson[1](a); await says(a); await a.p.waitForTimeout(1100); await tap(a, "#slot-done"); if (await a.p.locator("#slot").isVisible()) { await a.p.waitForTimeout(1100); await tap(a, "#slot-done"); } await a.full(false);
    await tap(a, "[data-type=family] .tile-main"); await tap(a, ".person-add"); await a.p.waitForSelector(".person"); await a.p.fill(".person", "Leo"); await a.p.keyboard.press("Enter"); await a.calm(); await a.p.waitForTimeout(80); assert.ok(await a.stored('"Leo"')); assert.ok(!await a.stored("Ines")); await says(a); await a.close();
    const b = await app(); await settings(b); await b.full(true); await b.p.fill("#baseline-list [data-el=field]", "stretch"); await tap(b, "#baseline-list [data-el=add]"); await says(b); await b.full(false); await b.p.fill("#baseline-list [data-el=field]", "tea"); await tap(b, "#baseline-list [data-el=add]"); await b.p.waitForTimeout(80); assert.ok(await b.stored('"tea"')); await says(b); await b.close();
  });
  test("saved later: a note that is filed in silence", async () => {
    const a = await app({ native: true }); await settings(a); await a.p.fill("#api-key", key); await a.p.keyboard.press("Enter"); await a.calm(); await tap(a, "#close-settings"); await day(a); await a.p.evaluate(() => { window.fetch = async () => new Response("{}", { status: 400 }); });
    await a.full(true); await tap(a, "#today-board .item"); await says(a); await park(a); await says(a, NOTE); await a.full(false); await tap(a, "#cap-park"); await a.p.waitForSelector("#capture", { state: "hidden" }); await says(a); await a.close();
  });
  test("full disk: two refused Undos are offered one after the other", async () => {
    const a = await app(); for (const w of ["Order seeds", "Fix the lamp"]) { await park(a, w); await a.p.waitForSelector("#toast select"); await a.p.selectOption("#toast select", "work"); await a.calm(); } await tap(a, "#tab-parked");
    for (let i = 0; i < 2; i++) { await a.full(false); await tap(a, ".prow-head"); await tap(a, "[data-act=delete]"); await a.full(true); await tap(a, ".toast-undo"); await says(a); }
    await a.full(false); assert.equal((await a.rows("tasks")).length, 0); await a.p.tap("#toast .toast-text"); await tap(a, ".toast-undo"); await tap(a, ".toast-undo"); assert.equal((await a.rows("tasks")).length, 2); assert.equal(await toast(a), null); await a.close();
  });
  test("full disk: an Undo of a place is not offered when the note has moved since", async () => {
    const a = await app(); await park(a); await a.p.selectOption("#toast select", "work"); await a.calm(); await a.full(true); await tap(a, ".toast-undo"); await says(a); await a.full(false);
    await tap(a, "#tab-parked"); await tap(a, ".prow-head"); await a.p.selectOption(".prow select", "personal"); await a.p.waitForFunction(() => document.getElementById("toast").hidden, null, { timeout: 4000 }); await a.calm(); assert.equal(await toast(a), null, "the change is stored, so the sentence went by itself"); assert.equal((await a.rows("tasks"))[0].slot, "personal");
    await a.full(true); await tap(a, "[data-act=delete]"); await says(a); await a.p.tap("#toast .toast-text"); assert.equal(await toast(a), null, "nor after the next sentence"); await a.close();
  });
  test("undo: typed words with no place go to Unfiltered, and the toast says so", async () => {
    const a = await app(), b = await app(); await work(a); await held(a, "#slot-body [data-item]"); await tap(a, "#act-delete"); for (const w of ["One", "Two", "Three"]) { await a.p.fill("#slot-body [data-new] >> nth=0", w); await a.p.keyboard.press("Enter"); await a.calm(); }
    await tap(a, ".toast-undo"); assert.deepEqual(await toast(a), { words: "The slot is full. It's in Parked.", role: "status", live: "polite", seen: true }); await tap(a, "#slot-done"); await tap(a, "#tab-parked"); assert.match(await a.p.textContent("[data-group=unfiltered]"), /Draft the plan/); await a.p.waitForTimeout(6300); assert.equal(await toast(a), null); await a.close();
    await work(b); await held(b, "#slot-body [data-item]"); await tap(b, "#act-delete"); await tap(b, "#slot-done"); await tap(b, "[data-type=work] .tag"); await tap(b, "#picker-grid [data-type=sports]"); await tap(b, ".toast-undo"); assert.equal((await toast(b)).words, "The slot is gone. It's in Parked."); assert.deepEqual((await b.rows("tasks")).map((t) => [t.title, t.status]), [["Draft the plan", "unplaced"]]); await b.close();
  });
  test("undo: a refused Undo with no place writes nothing, and is offered again", async () => {
    const a = await app(); await work(a); await held(a, "#slot-body [data-item]"); await tap(a, "#act-delete"); for (const w of ["One", "Two", "Three"]) { await a.p.fill("#slot-body [data-new] >> nth=0", w); await a.p.keyboard.press("Enter"); await a.calm(); }
    await a.full(true); await tap(a, ".toast-undo"); await says(a); assert.equal((await a.rows("tasks")).length, 0); await a.full(false); await a.p.tap("#toast .toast-text"); await tap(a, ".toast-undo"); assert.equal((await a.rows("tasks")).length, 1); assert.equal((await toast(a)).words, "The slot is full. It's in Parked."); await a.close();
  });
  test("undo: a chip that is there again does not come two times", async () => {
    const a = await app(); await board(a); await tap(a, "[data-type=personal] .tile-main"); await tap(a, "#slot-body .chip"); await held(a, "#slot-body .chip"); await tap(a, "#act-delete"); await tap(a, "#slot-body .chip"); await tap(a, ".toast-undo");
    assert.equal((await a.rows("days")).flatMap((d) => d.slots).filter((s) => s.type === "personal").flatMap((s) => s.items).length, 1); await a.close();
  });
  test("undo: the toast does not lie on Edit and Delete", async () => {
    const a = await app(); await day(a); await park(a); await a.p.waitForSelector("#toast select"); await held(a, "#today-board .item"); for (const b of ["#act-edit-btn", "#act-delete", "#act-cancel"]) await a.p.locator(b).tap({ trial: true, timeout: 1500 }); await a.p.locator("#toast select").tap({ trial: true, timeout: 1500 }); await a.close();
  });
  test("words with no place: a slot that is full by now", async () => {
    const a = await app(); await board(a); await tap(a, "[data-type=personal] .tile-main"); await tap(a, "#slot-body .add"); await a.full(true); await a.p.fill("#slot-body [data-new]", "Buy cat food"); await a.p.keyboard.press("Enter"); await says(a); await a.p.tap("#toast .toast-text"); await a.full(false);
    for (const n of [0, 1, 2]) await tap(a, "#slot-body .chip", n); await a.p.waitForTimeout(100); await a.calm(); assert.equal(await value(a, "#slot-body [data-new]"), "Buy cat food"); assert.equal((await a.rows("days")).flatMap((d) => d.slots).filter((s) => s.type === "personal").flatMap((s) => s.items).length, 3, "the cap holds");
    await tap(a, "#slot-done"); assert.ok(await a.p.locator("#slot").isVisible(), "the sheet stays with the words"); await tap(a, "#slot-body .chip"); await a.p.waitForTimeout(100); await a.calm(); await tap(a, "#slot-done"); await a.p.waitForSelector("#slot", { state: "hidden" }); assert.ok(await a.stored("Buy cat food")); assert.deepEqual(a.errors.filter((e) => !/aborted/.test(e)), []); await a.close();
  });
  test("words: Edit is open at midnight, and the note is in Parked again", async () => {
    const a = await app(); await pulled(a); await tap(a, "#slot-done"); await tap(a, "#tab-today"); await held(a, "#today-board .item:has-text('Order')"); await tap(a, "#act-edit-btn"); await a.p.fill("#act-input", "Order seeds and pots"); await tomorrow(a); await a.full(false); await a.front(false); await a.front(true); await a.calm(); await a.p.waitForTimeout(100);
    await tap(a, "#act-save"); const [t] = await a.rows("tasks"); assert.deepEqual([t.title, t.status], ["Order seeds and pots", "parked"]); await a.close();
  });
  test("words: a field that is empty when the app is put away keeps its item", async () => {
    const a = await app(); await work(a); await a.p.fill("#slot-body [data-item]", ""); await a.front(false); assert.ok(await a.stored("Draft the plan")); await a.front(true); await a.p.locator("#slot-body [data-item]").first().focus(); await a.p.keyboard.type("Draft it"); await tap(a, "#slot-done"); assert.ok(await a.stored("Draft it")); await a.close();
  });
  test("a later version of ram has the database: that is said, and not a full phone", async () => {
    const a = await app(); await day(a); await a.p.evaluate(() => new Promise((ok, no) => { const q = indexedDB.open("ram", 3); q.onblocked = no; q.onsuccess = () => { q.result.close(); ok(); }; })); const open = "ram could not open its data. ";
    await tap(a, "#today-board .item"); await says(a, `${open}This change isn't saved.`); await park(a); await says(a, `${open}This note isn't saved.`); assert.equal(await value(a, "#cap-input"), "Order seeds"); await a.close();
  });
  test("full disk: a draft: nothing is said, the one from before stays whole, and there is room again", async () => {
    const a = await app(), kept = () => a.p.evaluate(() => new Promise((ok, no) => { const o = indexedDB.open("ram"); o.onerror = no; o.onsuccess = () => { const q = o.result.transaction("meta").objectStore("meta").getAll(); q.onsuccess = () => { o.result.close(); ok(q.result.map((r) => r.capture).filter(Boolean)); }; }; }));
    await tap(a, "#micbar"); await a.p.fill("#cap-input", "Order"); await a.p.waitForTimeout(500); assert.deepEqual(await kept(), ["Order"]);
    await a.full(true); await a.p.fill("#cap-input", "Order seeds"); await a.p.waitForTimeout(500); assert.deepEqual(await kept(), ["Order"]); assert.equal(await toast(a), null); assert.equal(await value(a, "#cap-input"), "Order seeds");
    await a.full(false); await a.front(false); await a.p.waitForTimeout(100); assert.deepEqual(await kept(), ["Order seeds"]); await a.front(true);
    await a.p.reload(); await a.p.waitForSelector("body[data-ready='1']"); assert.equal(await value(a, "#cap-input"), "Order seeds");
    await a.p.addInitScript(() => { window.__full = sessionStorage.full === "1"; }); const load = async (full) => { await a.p.evaluate((v) => { sessionStorage.full = v; }, full ? "1" : "0"); await a.p.reload(); await a.p.waitForSelector("body[data-ready='1']"); };
    await load(true); assert.ok(await a.p.locator("#capture").isHidden(), "full at the open: the words wait"); await load(false); assert.equal(await value(a, "#cap-input"), "Order seeds", "for the next time"); assert.deepEqual(a.errors, []); await a.close();
  });
  test("full disk: a code fault is not called a full phone", async () => {
    const a = await app(); await settings(a); await a.p.evaluate(() => new Promise((ok) => { const o = indexedDB.open("ram"); o.onsuccess = () => { const s = o.result.transaction("slotTypes", "readwrite").objectStore("slotTypes"), q = s.get("work"); q.onsuccess = () => { s.put({ ...q.result, deleted: true }).onsuccess = () => { o.result.close(); ok(); }; }; }; }));
    await a.p.fill("#chips-work [data-el=field]", "mail"); await a.p.keyboard.press("Enter"); await a.calm(); await a.p.waitForTimeout(100); assert.equal(await toast(a), null); await a.close();
  });
}

// ---- planted faults ----
const swap = (file, from, to) => ({ file, make: (text) => { assert.equal(text.split(from).length, 2, `the plant is not one place: ${from}`); return text.replace(from, () => to); } });
/** This method alone tells nobody that its write is refused. */
const silent = (method) => ({ file: "js/store.js", make: (text) => {
  const at = text.search(new RegExp(`\\n {2}${method}\\(.*\\{\\n`)); assert.ok(at > 0, method);
  return text.slice(0, at) + text.slice(at).replace(/this\.(_write|_undoable|_dayMove)\(/, "Object.assign(Object.create(this), { refused: null }).$1(");
} });
const app = (from, to) => swap("js/app.js", from, to), sentence = (n) => `full disk: ${n}`;
export const PLANTS = [
  ...Object.keys(PLACES).filter((m) => !["capture", "rollover", "file"].includes(m)).map((m) => ({ name: `${m} says nothing`, see: sentence(m), ...silent(m) })),
  { name: "a new day says nothing", see: sentence("rollover"), file: "js/store.js", make: (text) => silent("rollover").make(silent("showToday").make(text)) }, // showToday does the rollover too, and says it as well
  { name: "a refused note says nothing", see: sentence("capture"), ...app('  sayUnsaved("note");\n', "") },
  { name: "a refused note is not in its sheet again", see: sentence("capture"), ...app("if (err?.unsaved) wordsBack(text);", 'if (err?.unsaved) sayUnsaved("note");') },
  { name: "the sentence lies over the end of a sheet", see: sentence("the last control"), ...app("`${box.offsetHeight + bar}px`", '""') },
  { name: "it goes away by itself", see: sentence("the sentence stays"), ...app('if (t.kind !== "couldnt" && !stays) toastTimer = setTimeout(endToast, UNDO_MS);', 'if (t.kind !== "couldnt") toastTimer = setTimeout(stays ? putAway : endToast, UNDO_MS);') },
  { name: "a tap does not put it away", see: sentence("the sentence stays"), ...app('box.addEventListener("click", (e) => {', 'box.addEventListener("none", (e) => {') },
  { name: "Escape closes the sheet first", see: sentence("Escape"), ...app("if (tellsUnsaved()) putAway(); // first", "if (false) putAway(); // first") },
  { name: "another toast ends it", see: sentence("another toast"), ...app("if (unsaved) showToast({", "if (false) showToast({") },
  { name: "the note is stored and still said to be unsaved", see: sentence("the note is parked again"), ...app("if (unsaved === UNSAVED.note && !noteWaits())", "if (false)") },
  { name: "the database stays closed", see: sentence("the browser closes"), ...swap("js/store.js", "if (begun || this.closed ||", "if (true ||") },
  { name: "a change speaks over a refused note", see: sentence("a new day"), ...app('if (what === "note" || !noteWaits()) unsaved', "unsaved") },
  { name: "another note takes the sentence away", see: sentence("a new day"), ...app("if (unsaved === UNSAVED.note && !noteWaits())", "if (unsaved === UNSAVED.note)") },
  { name: "Undo puts the sentence away", see: sentence("a tap on Undo"), ...app('tellsUnsaved() && !e.target.closest("button")', "tellsUnsaved()") },
  { name: "a refused Undo is gone", see: sentence("an Undo"), ...app("if (err?.refused) undoAgain.push(t);", "") },
  { name: "the app does not start on a full disk", see: sentence("the app starts"), ...app(".catch((err) => ifRefused(err, () => store.day(today)))", "") },
  { name: "it is said at each draw", see: sentence("the app starts"), ...app("if (ownSaid) return false; ", "") },
  { name: "Plan goes to a day that has passed", see: sentence("a refused step"), ...app("if (plan.drawn >= today &&", "if (plan.drawn &&") },
  { name: "it is not said again when the app is back", see: sentence("refused while"), ...app("if (tellsUnsaved()) endToast(); dateCheck();", "dateCheck();") },
  { name: "it is not spoken", see: sentence("tickItem"), ...app('stays ? "alert" : "status"', '"status"') },
  { name: "it lies over Edit", see: sentence("editItem"), ...app("small || bar", "bar") },
  { name: "a refused move stays on the screen", see: sentence("moveTo"), ...app("} finally { await render(); }", "await render(); } finally { /* nothing */ }") },
  { name: "a key that is not cleared is gone from its field", see: sentence("setApiKey"), ...app('$("api-key").value = was; ', "") },
  { name: "the board shows one day and writes another", see: sentence("planDay"), ...app("plan.date = plan.drawn;", ";") },
  // RAM-4
  { name: "nothing says that the note waits", see: sentence("file"), ...swap("js/filing.js", "if (waits(err)) toast(savedToast(task));", "waits(err);") },
  { name: "the sentence stays when the change is saved", see: "saved later: a tick", ...app("  store.saved = allSaved;\n", "") },
  { name: "the newer words of a field do not count", see: "saved later: words in a field, also when more are typed", ...app("  later.stored = (about) => store.stored(about);\n", "") },
  { name: "any change that is saved takes the sentence away", see: "saved later: a tick", ...swap("js/store.js", "if (about && this.missing.delete(JSON.stringify(about)) && !this.waits)", "if (about)") },
  { name: "one of two refused changes is enough", see: "saved later: two changes are refused, and the sentence waits for both", ...swap("js/store.js", " && !this.waits)", ")") },
  { name: "any label counts for the one that is refused", see: "saved later: a label, a new one and one that goes; another label does not count", ...app("const about = [what, value ?? text,", "const about = [what,") },
  { name: "a note that is stored takes the sentence of a change away", see: "saved later: the note", ...app("unsaved = store.waits ? UNSAVED.change : null;", "unsaved = null;") },
  { name: "the web preview files a note in a second write", see: sentence("in the web preview"), ...swap("js/filing.js", "store.capture(transcript, now(), result, id)", "store.capture(transcript, now())") },
  { name: "a note that is stored is said to be a change that isn't saved", see: sentence("a note that waits"), ...app('what !== "note" && what !== "filing" && what !== "draft" && sayUnsaved(what);', 'what !== "note" && sayUnsaved(what);') },
  // what the fresh reader of RAM-4 found
  { name: "a write of the app keeps the sentence", see: "saved later: a tick on a new day", ...swap("js/store.js", '[...this.missing.values()].includes("change")', "this.missing.size > 0") },
  { name: "another person counts for the one that is refused", see: "saved later: another person or another new label does not count", ...swap("js/store.js", '["addPerson", date, name]', '["addPerson", date]') },
  { name: "another new label counts for the one that is refused", see: "saved later: another person or another new label does not count", ...app("value ?? text,", "value,") },
  { name: "a chip comes back two times", see: "undo: a chip", ...swap("js/rules.js", " || (item.chipId && i.chipId === item.chipId)", "") },
  { name: "words with no place are nowhere", see: "undo: typed words with no place", ...swap("js/store.js", 'if (r.item && r.item.kind !== "task")', "if (false)") },
  { name: "nothing says where the words are", see: "undo: typed words with no place", ...app("if (r.why) showToast(", "if (false) showToast(") },
  { name: "a slot that has gone is called a full one", see: "undo: typed words with no place", ...swap("js/rules.js", 'slot ? "full" : "gone"', '"full"') },
  { name: "a label does not come back to a changed list", see: "undo: a label", ...swap("js/store.js", "labelsBack(now, token.before, token.after)", "now") },
  { name: "another tab is not named", see: "not opened: another tab has it", ...app("/blocked by another tab/.test(err?.message)", "false") },
  { name: "an old page is not named", see: "not opened: a later version was here", ...app('err?.name === "VersionError" ? "This', 'false ? "This') },
  { name: "the words of the browser are shown", see: "not opened: any other reason", ...app("text: notOpen(err)", "text: `ram could not open its data: ${err?.message ?? err}`") },
  { name: "the Undo lies on Delete", see: "undo: the toast", ...app("small || bar", "stays && small ? small : bar") },
  { name: "words with no place left are gone", see: "words with no place: a slot that is full by now", ...app("if (f) box.append(leftField(f));", "") },
  { name: "no place counts as stored", see: "words with no place: a slot that is full by now", ...swap("js/dom.js", "f._saved === words) f._saved = was; // there is no place", "false) f._saved = was; // there is no place") },
  { name: "a note with no toast hides the sentence", see: "saved later: a note that is filed in silence", ...app('if ($("toast").hidden) endToast(); }', "}") },
  { name: "only the last refused Undo is kept", see: sentence("two refused Undos"), ...app("undoAgain.push(t)", "undoAgain = [t]") },
  { name: "an old Undo of a place comes back", see: sentence("an Undo of a place"), ...app('undoAgain = undoAgain.filter((t) => t.kind !== "picked" || t.task.id !== task.id);', "") },
  { name: "an edit is lost at midnight", see: "words: Edit is open at midnight, and the note is in Parked again", ...app('if (r?.reason === "no-item" && a.taskId)', "if (false)") },
  { name: "a field that is empty for a moment takes the item away", see: "words: a field that is empty", ...swap("js/dom.js", "!(away && !f.value.trim())", "true") },
  { name: "a later version is called a full phone", see: "a later version of ram", ...app('if (err?.name === "VersionError")', "if (false)") },
  { name: "an undone note with no place is nowhere", see: "undo: a note", ...swap("js/store.js", "back = releaseTask({ ...back, status: \"pulled\" }, back.day, (await this._cats(tx)).live);", "") },
  { name: "each error is a full phone", see: sentence("a code fault"), ...swap("js/store.js", 'if (err instanceof DOMException || err?.message === "transaction aborted") ', "") },
  { name: "a quick stroke on the toast takes the next tap away", see: "finger: a quick stroke", ...app('noThrow(box, ".toast", true);', "") },
  { name: "the toast takes a stroke up or down from the browser", see: "finger: to the side", ...app('".toast", true)', '".toast")') },
  { name: "a stroke that begins on Undo takes the next tap away", see: "finger: to the side", ...app('".toast", true)', '".toast-text", true)') },
  { name: "a stroke that comes back takes the next tap away", see: "finger: nor one that comes back", ...swap("lib/strokes.js", "? 0 : 5)) continue;", "? 0 : 5)) { at.side = false; continue; }") },
  // one fault, seen by two cases
  { name: "two fingers to the side take the next tap away", see: "finger: two fingers to the side on the toast", ...swap("lib/strokes.js", "side ? two ? at.pair : at.side : at.far", "side ? !two && at.side : at.far") },
  { name: "a second finger that joins a stroke takes the next tap away", see: "finger: a second finger that joins", ...swap("lib/strokes.js", "side ? two ? at.pair : at.side : at.far", "side ? !two && at.side : at.far") },
  { name: "a second finger puts a message away with no stroke", see: "finger: two that rest", ...app("if (x0 !== null && !e.isPrimary) return;", "") },
  { name: "the message is measured from the wrong finger", see: "finger: two that rest", ...app("if (x0 === null || e.pointerId !== finger) return;\n    const dx", "if (x0 === null) return;\n    const dx") },
  { name: "a message that times out under the finger takes the next tap away", see: "finger: a message that times out in the middle", ...swap("lib/strokes.js", "if (target !== part) hears(target);", "") },
  { name: "a message that gives its place to the next one takes the next tap away", see: "finger: a message that gives its place", ...swap("lib/strokes.js", "if (target !== part) hears(target);", "") },
  { name: "a finger on a message that has gone still holds it: the next Undo does nothing", see: "finger: still on", file: "js/app.js", make: (text) => app("  letGo();\n", "").make(app("? null : e.clientX", "? x0 : e.clientX").make(text)) },
  { name: "the next message stands beside its place", see: "finger: that moves on", ...app("  letGo();\n", "") },
  { name: "the toast follows a mouse that let go outside", see: "mouse: a message", ...app('if (e.pointerType === "mouse") letGo();', "") },
  { name: "a tap that began on Add removes the new label under the finger", see: "lists: Add, and the list is drawn under the finger", ...swap("lib/edit-list.js", " || began !== null && began !== controlOf(button)", "") },
  // RAM-9
  { name: "a message that comes in takes the tap under it", see: "under: a message that comes in under a finger does", ...app('  if (beside) box.style.pointerEvents = "none";\n', "") },
  { name: "the bar goes away from under the finger", see: "under: a message that comes in under a finger does", ...app("  if (beside) return; //", "  //") },
  { name: "the message covers the bar after the tap", see: "under: a message that comes in under a finger does", ...app('box.style.pointerEvents = ""; makeRoom(); };', 'box.style.pointerEvents = ""; };') },
  { name: "a stroke beside the message takes the next tap on it away", see: "under: a tap on the message at once after", ...app("{ if (beside) end(); return; }", "return;") },
  { name: "a note is not kept while it is typed", see: "ended: a note in the capture sheet is in it again", ...app('  document.addEventListener("input", () => keepSoon(), true);\n', "") },
  { name: "the last letters are not kept when the app goes to the back", see: "ended: a note in the capture sheet is in it again, when the app was put to the back right after the last letter", ...app("flushFields(true); keepWords(); };", "flushFields(true); };") },
  { name: "a note that is stored comes again", see: "ended: a note that a full disk refused, and one that waits for the network is there one time", ...app("if (!(await store.task(id).catch(() => null)))", "if (true)") },
  { name: "Cancel does not let a note go", see: "ended: a note in the capture sheet is in it again", ...app('  $("cap-text").textContent = "";\n  keepSoon(0);\n', '  $("cap-text").textContent = "";\n') },
  { name: "what was heard is not kept", see: "ended: a note that was heard, before Stop", ...app('.textContent = text; keepSoon(); }', ".textContent = text; }") },
  { name: "an edit does not come back", see: "ended: Edit of an item", ...app("if (shown && !acting) {", "if (false) {") },
  { name: "a parked note is shown on Today", see: "ended: Edit of a parked note", ...app('waitingEdits.filter((w) => w.kind === "item")', "waitingEdits") },
  { name: "a label that waits is lost at the second end", see: "ended: labels that are not added, and a category that is not added, are in their fields", ...app("if (settingsDrawn) labelWords", "labelWords") },
  { name: "another tab takes the words", see: "ended: a page that is open keeps its words", ...app("{ ifAvailable: true }, (lock) => !!lock)", "{ ifAvailable: true }, () => true)") },
  { name: "a page that ends late keeps its words", see: "ended: the old page ends late, when the new one is open already: the words come, beside what was typed since", ...app("if (!taken) for (const key of keys)", "if (false) for (const key of keys)") },
  { name: "a page that lives loses its words to a new one when it is loaded again", see: "ended: a page that is open keeps its words for itself, and one that is loaded again has them", ...app("pages.postMessage({ lives: data.ask });", "") },
  { name: "late words do not reach Settings", see: "ended: the old page ends late, when the new one is open already: the words come, beside what was typed since", ...app("if (f && !f.value.trim()) f.value = words;", "") },
  { name: "a refused draft is not tried again", see: "full disk: a draft", ...app('if (kept === now) kept = "";', "") },
  { name: "a refused draft speaks", see: "full disk: a draft", ...app(' && what !== "draft" && sayUnsaved', " && sayUnsaved") },
  { name: "a list is written whole over the other tab's", see: "two tabs: a list in Settings", ...swap("js/store.js", "was && rules.mergeLabels ?", "false ?") },
  { name: "a second change begins from a screen of before the first", see: "two tabs: a list in Settings", ...app("    const was = box._screen;", "    const was = box._my.list;") },
  { name: "a tick turns over what the other tab wrote", see: "two tabs: a tick on Today", ...app("store.tickBaseline(day.date, c.id, undefined, done)", "store.tickBaseline(day.date, c.id)") },
  { name: "a tick of an item turns over what the other tab wrote", see: "two tabs: a tick of an item", ...app("store.tickItem(date, type, item.id, undefined, done)", "store.tickItem(date, type, item.id)") },
  { name: "the last words of a note are kept after the write that stores it", see: "ended: a note that a full disk refused, and one that waits for the network is there one time", ...app("  keepWords(); // before", "  // before") },
  { name: "the words of a parked note are not in its Edit on a day", see: "ended: words of an Edit of a parked note are in its Edit when the note is on a day by then", ...app("noteOf(a) ? noteOf(a) === noteOf(b) :", "") },
  { name: "an old rules.js stops the app", see: "old files: a rules.js from a cache, from before RAM-9, does", ...swap("js/store.js", 'import * as rules from "./rules.js";', 'import { mergeLabels } from "./rules.js"; const rules = { mergeLabels };') },
  { name: "an old core.js stops the app", see: "old files: a core.js", ...swap("index.html", '"./lib/core.js?v=2" }', '"./lib/core.js" }') },
  { name: "two fingers that begin a little up take the next tap away", see: "finger: two fingers that go (1,-1)", ...swap("lib/strokes.js", "|| at.pair !== false && lead", "|| at.pair && lead") },
  { name: "a key whose way up never comes stops the next click", see: "lists: a key that is held", ...swap("lib/edit-list.js", "globalThis.addEventListener?.('blur', () => { key = null; });", "") },
];
