// The desktop layout (DT-3), part of `npm run smoke`: at 1024, 1440 and 1920 px each screen fits and no words are under 14 px, a sheet stands
// beside the page, and what a finger does by a hold or a sweep a mouse and the keys do too. Under 900 px it is the phone's page: `npm run front` holds that.
//   node test/desk/desk.mjs [--only a,b]      the cases whose name begins with a or b
import assert from "node:assert/strict";
import { browser, open, pool, serve } from "../front/app.mjs";
import { STATES } from "../front/states.mjs";

const WIDE = ["d1024", "d1440", "d1920"], RAIL = 240;
const at = process.argv.indexOf("--only"), only = at < 0 ? null : process.argv[at + 1].split(",");
const box = (a, s) => a.page.evaluate((q) => { const e = [...document.querySelectorAll(q)].find((x) => x.checkVisibility()); if (!e) return null; const { left, right, top, bottom, width, height } = e.getBoundingClientRect(); return { left, right, top, bottom, width, height }; }, s);
const shown = (a, s) => a.page.evaluate((q) => !!document.querySelector(q)?.checkVisibility(), s);
const focus = (a) => a.page.evaluate(() => document.activeElement?.id || document.activeElement?.dataset.item || document.activeElement?.className || "");
const press = async (a, x, y, button = "left") => { await a.page.mouse.move(x, y); await a.page.mouse.down({ button }); await a.page.mouse.up({ button }); await a.arrived(); await a.run(400); };
const right = async (a, s) => { const b = await box(a, s); await press(a, b.left + 30, b.top + b.height / 2, "right"); };
const middle = (b) => [b.left + b.width / 2, b.top + b.height / 2];
const settled = (a) => a.run(400);
const plan = (a) => a.tap("#tab-plan"), work = async (a) => { await plan(a); await a.tap("#plan-board [data-type=work] .tile-main"); await settled(a); };
const titles = async (a) => JSON.stringify(await a.stored());

/** What is wrong with what is on the screen now. */
const faults = (a) => a.page.evaluate(() => {
  const out = [], W = innerWidth, name = (e) => `${e.localName}${e.id ? `#${e.id}` : ""}.${String(e.className).replaceAll(" ", ".")}`;
  if (document.documentElement.scrollWidth > W || document.documentElement.scrollHeight > innerHeight) out.push("the page is larger than the window");
  for (const box of document.querySelectorAll(".view, .sheet, .board, .tile, #views, .frows")) if (box.checkVisibility() && box.scrollWidth > box.clientWidth + 1) out.push(`${name(box)} goes on to the side`);
  // lower than that a full tile scrolls, as it does on a phone of 360 x 640: three rows of 44 px and a name have no place in it
  if (innerHeight >= 768) for (const tile of document.querySelectorAll(".day-tile")) if (tile.checkVisibility() && tile.scrollHeight > tile.clientHeight + 1) out.push(`the tile ${tile.dataset.type} cuts its items: ${tile.scrollHeight} in ${tile.clientHeight}`);
  for (const e of document.querySelectorAll("body *")) {
    if (!e.checkVisibility()) continue;
    const r = e.getBoundingClientRect(), words = [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || /^(input|textarea|select)$/.test(e.localName);
    if (words && parseFloat(getComputedStyle(e).fontSize) < 14) out.push(`${name(e)} has words of ${getComputedStyle(e).fontSize}`);
    if (e.matches("button, input, textarea, select") && (r.left < 0 || r.right > W + 1)) out.push(`${name(e)} is out of the window`);
    if (e.matches("button") && (r.width < 43.5 || r.height < 43.5)) out.push(`${name(e)} is ${r.width} x ${r.height}`);
  }
  return [...new Set(out)];
});

const CASES = [];
const add = (name, go, how = {}, screens = WIDE) => { for (const screen of screens) CASES.push({ name: `${name} (${screen})`, screen, go, how }); };

for (const [name, state] of Object.entries(STATES.dark)) { // each state that the proof of the front knows
  const { go, ...how } = typeof state === "function" ? { go: state } : state;
  add(`fits: ${name}`, async (a) => { await go(a); await settled(a); assert.deepEqual(await faults(a), []); }, how, ["d900", ...WIDE]);
}

add("layout: the rail, the page and one margin", async (a) => {
  const W = a.page.viewportSize().width, H = a.page.viewportSize().height;
  const bar = await box(a, ".tabs"), board = await box(a, "#today-board");
  assert.deepEqual([bar.left, bar.width, bar.height], [0, RAIL, H]);
  assert.deepEqual([board.left, board.right], [RAIL, W]);
  for (const s of ["#today-date", "#today-baseline .chip"]) assert.equal((await box(a, s)).left, RAIL + 24, s);
  assert.equal((await box(a, "#today-board .item .t")).left, RAIL + 24);
});
add("layout: the plan stands beside its slot and the parked notes", async (a) => {
  await work(a); await a.tap("#slot-body .look-row"); await settled(a);
  const W = a.page.viewportSize().width, sheet = await box(a, "#slot"), board = await box(a, "#plan-board"), note = await box(a, "#slot-body .look-task");
  assert.deepEqual([sheet.left, sheet.right], [RAIL + (W - RAIL) / 2, W]);
  assert.ok(board.right <= sheet.left && note.left > sheet.left, "nothing of the plan is under the sheet");
  assert.equal(await a.page.evaluate(() => [...document.querySelectorAll("#plan-board .tile")].filter((t) => t.checkVisibility()).length), 4);
});
add("layout: nothing of Parked is seen before a person looks (rule 2)", async (a) => {
  const seen = () => a.page.evaluate(() => document.body.innerText);
  for (const go of [async () => {}, plan, (x) => x.tap("#plan-board [data-type=work] .tile-main")]) { await go(a); await settled(a); assert.doesNotMatch(await seen(), /answer the survey|\+2 older/i); }
});
add("layout: the parked groups stand in columns", async (a) => {
  await a.tap("#tab-parked"); await settled(a);
  const lefts = await a.page.evaluate(() => new Set([...document.querySelectorAll(".pgroup")].map((g) => g.getBoundingClientRect().left)).size);
  assert.equal(lefts, { 1024: 2, 1440: 3, 1920: 4 }[a.page.viewportSize().width]);
});
add("layout: a message is at the foot of the rail and moves nothing", async (a) => {
  const was = await box(a, "#today-board"); await right(a, "#today-board .item"); await a.tap("#act-delete"); await settled(a);
  const t = await box(a, "#toast"), bar = await box(a, ".tabs button:last-child");
  assert.deepEqual([t.left, t.right, t.bottom], [0, RAIL, a.page.viewportSize().height]); assert.ok(t.top > bar.bottom);
  assert.deepEqual(await box(a, "#today-board"), was);
});
add("layout: three full slots fit at each height", async (a) => {
  for (const height of [768, 820, 850, 851, 890, 899, 900, 950]) { await a.page.setViewportSize({ width: 1440, height }); await a.arrived(); await settled(a); assert.deepEqual(await faults(a), [], `${height}`); }
}, STATES.p390["slots-3"], ["d1440"]);
add("layout: the window gets narrow and wide again", async (a) => {
  await a.page.setViewportSize({ width: 899, height: 800 }); await a.arrived(); await settled(a);
  const bar = await box(a, ".tabs"); assert.deepEqual([bar.left, bar.width, bar.bottom], [0, 899, 800]);
  assert.equal(await a.page.getAttribute(".tabs", "aria-orientation"), null);
  await a.page.setViewportSize({ width: 900, height: 800 }); await a.arrived(); await settled(a);
  assert.equal((await box(a, ".tabs")).width, RAIL); assert.equal(await a.page.getAttribute(".tabs", "aria-orientation"), "vertical");
}, {}, ["d1024"]);

// ---- the mouse ----
add("mouse: the right button opens Edit and Delete", async (a) => {
  await right(a, "#today-board [data-item=i10]"); assert.ok(await shown(a, "#act")); assert.equal(await a.page.textContent("#act-text"), "Draft the plan");
  assert.equal(await a.page.getAttribute("#today-board [data-item=i10]", "aria-pressed"), "false"); // and ticks nothing
  await a.tap("#act-edit-btn"); await a.type("#act-input", "Draft it"); await a.tap("#act-save"); await settled(a);
  assert.match(await a.page.textContent("#today-board"), /Draft it/);
  await right(a, "#today-baseline .chip"); assert.ok(!await shown(a, "#act")); // it is not held on a phone either
  await a.tap("#tab-parked"); await right(a, "[data-task=t7] .prow-head"); assert.ok(await shown(a, "#act")); await a.tap("#act-cancel");
  await work(a); await right(a, "#slot-body [data-item=i20]"); assert.ok(await shown(a, "#act"));
});
add("mouse: a hold with the left button", async (a) => {
  await a.hold("#today-board [data-item=i10]"); assert.ok(await shown(a, "#act"));
  await a.hold("#today-board [data-item=i11]"); assert.ok(await shown(a, "#act")); assert.equal(await a.page.textContent("#act-text"), "Ask Marta about the invoice"); // from one to the next
});
add("mouse: a message is dragged away", async (a) => {
  await right(a, "#today-board [data-item=i10]"); await a.tap("#act-delete"); assert.ok(await shown(a, "#toast"));
  await a.down("#toast .toast-text"); for (let i = 0; i < 4; i++) await a.by(25, 0); await a.up(); await settled(a);
  assert.ok(!await shown(a, "#toast"));
});
add("mouse: a click beside a sheet closes it and does its own work", async (a) => {
  await work(a); await a.type("#slot-body [data-new]", "Third thing");
  await press(a, ...middle(await box(a, "#plan-board [data-type=personal] .tile-main")));
  assert.ok(await shown(a, "#slot")); assert.equal(await a.page.textContent("#slot-name"), "Personal"); assert.match(await titles(a), /Third thing/);
  await press(a, ...middle(await box(a, "#plan-board [data-type=personal] .tile-main"))); assert.ok(!await shown(a, "#slot")); // its own tile
  await a.tap("#plan-board .open"); await settled(a); await press(a, ...middle(await box(a, "#tab-parked"))); assert.ok(await shown(a, "#view-parked"));
});
add("mouse: words that are chosen past the edge of a sheet do not close it", async (a) => {
  await work(a); const f = await box(a, "#slot-body [data-item=i20]"), y = f.top + f.height / 2;
  await a.page.mouse.move(f.left + 60, y); await a.page.mouse.down(); await a.page.mouse.move(f.left - 200, y, { steps: 5 }); await a.page.mouse.up(); await a.arrived(); await settled(a);
  assert.ok(await shown(a, "#slot"));
});
add("mouse: a click beside the note keeps the words of the note", async (a) => {
  await a.tap("#micbar"); await a.type("#cap-input", "half a note"); await settled(a);
  await press(a, ...middle(await box(a, "#tab-plan"))); assert.ok(await shown(a, "#capture") && await shown(a, "#view-today")); assert.equal(await a.page.inputValue("#cap-input"), "half a note");
});
add("mouse: with Edit open in a sheet, a click beside closes Edit alone", async (a) => {
  await work(a); await right(a, "#slot-body [data-item=i20]"); await press(a, ...middle(await box(a, "#tab-today")));
  assert.ok(!await shown(a, "#act") && await shown(a, "#slot"));
});

add("mouse: a click beside Edit and Delete closes them, and does nothing else", async (a) => {
  await right(a, "#today-board [data-item=i10]"); await press(a, ...middle(await box(a, "#today-board [data-item=i10]")));
  assert.ok(!await shown(a, "#act")); assert.equal(await a.page.getAttribute("#today-board [data-item=i10]", "aria-pressed"), "false");
  await a.tap("#tab-parked"); await right(a, "[data-task=t7] .prow-head"); await press(a, ...middle(await box(a, "#tab-plan")));
  assert.ok(!await shown(a, "#act") && await shown(a, "#view-parked"));
  await right(a, "[data-task=t7] .prow-head"); await a.tap("#act-edit-btn"); await a.type("#act-input", "Other words"); await press(a, ...middle(await box(a, "#tab-plan")));
  assert.equal(await a.page.inputValue("#act-input"), "Other words"); assert.ok(await shown(a, "#act") && await shown(a, "#view-parked"));
});
add("mouse: a message stays at its place while a sheet comes", async (a) => {
  await right(a, "#today-board [data-item=i10]"); await a.tap("#act-delete"); const was = await box(a, "#toast");
  await a.down("#micbar"); await a.up(); for (const ms of [40, 60, 60]) { await a.run(ms); assert.deepEqual(await box(a, "#toast"), was); }
});

// ---- the keys ----
add("keys: a note is typed with no mouse", async (a) => {
  await a.key("Shift+Tab"); assert.equal(await focus(a), "micbar");
  await a.key("Enter"); await settled(a); assert.equal(await focus(a), "cap-input");
  await a.page.keyboard.type("Return the"); await a.key("Shift+Enter"); await a.page.keyboard.type("ladder"); await a.key("Enter"); await settled(a);
  assert.ok(!await shown(a, "#capture")); assert.match(await titles(a), /Return the\\nladder/);
  assert.ok(await shown(a, "#toast")); await a.key("Escape"); assert.ok(!await shown(a, "#toast"));
});
add("keys: a letter ends the listening and is the first of the note", async (a) => {
  await a.tap("#micbar"); await settled(a); assert.equal(await a.page.getAttribute("#capture", "data-mode"), "listening");
  await a.page.keyboard.press("O"); await a.page.keyboard.type("rder paper"); await a.arrived();
  assert.equal(await a.page.inputValue("#cap-input"), "Order paper");
  await a.tap("#cap-cancel"); await a.tap("#micbar"); await a.ear("hears", "buy milk"); await a.page.keyboard.type("and eggs"); await a.arrived();
  assert.equal(await a.page.inputValue("#cap-input"), "buy milk and eggs");
}, { speech: true });
add("keys: the rail comes first, and its arrows go up and down", async (a) => {
  await a.key("Tab"); assert.equal(await focus(a), "tab-today");
  await a.key("ArrowDown"); assert.equal(await focus(a), "tab-plan"); assert.ok(await shown(a, "#view-plan"));
  await a.key("ArrowUp"); await a.key("ArrowUp"); assert.equal(await focus(a), "tab-parked"); assert.ok(await shown(a, "#view-parked"));
  await a.key("Tab"); assert.match(await focus(a), /prow-head/);
});
add("keys: the ring of an empty position is not its own dashed line", async (a) => {
  await plan(a); await a.key("Shift"); await a.page.focus("#plan-board .open"); await a.arrived();
  assert.deepEqual(await a.page.evaluate(() => [...document.querySelectorAll("#plan-board .open")].map((e) => getComputedStyle(e).outlineStyle)), ["solid", "dashed"]);
});
add("keys: Edit and Delete, and the focus goes back", async (a) => {
  await a.page.focus("#today-board [data-item=i10]"); await a.key("ContextMenu"); assert.ok(await shown(a, "#act"));
  await a.key("Escape"); assert.equal(await focus(a), "i10");
  await a.key("Shift+F10"); await a.key("Tab"); assert.equal(await focus(a), "act-delete"); await a.key("Enter"); await settled(a);
  assert.doesNotMatch(await a.page.textContent("#today-board"), /Draft the plan/); assert.ok(await shown(a, "#toast"));
});
add("keys: a slot is filled, and a parked note taken", async (a) => {
  await plan(a); await a.page.focus("#plan-board [data-type=work] .tile-main"); await a.key("Enter"); await settled(a);
  await a.page.focus("#slot-body .look-row"); await a.key("Enter"); await a.key("Tab"); await a.key("Enter"); await settled(a);
  assert.match(await a.page.textContent("#slot-head"), /3 of 3/); await a.key("Escape"); await settled(a); assert.ok(!await shown(a, "#slot"));
});

const s = await serve(), b = await browser(), list = CASES.filter((c) => !only || only.some((n) => c.name.startsWith(n))), t0 = Date.now();
let bad = 0;
await pool(list, 8, async ({ name, screen, go, how }) => {
  const a = await open(b, s.url, screen, how);
  try { await go(a); } catch (e) { bad++; console.log(`NOT RIGHT ${name}\n  ${e.message.split("\n").slice(0, 12).join("\n  ")}`); } finally { await a.close(); }
});
await b.close(); s.close();
console.log(`desktop: ${list.length - bad} of ${list.length} cases right; ${Math.round((Date.now() - t0) / 1000)} s`);
if (!list.length || bad) process.exitCode = 1;
