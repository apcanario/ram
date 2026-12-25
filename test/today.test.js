// npm run check: Today and history (docs/SPEC.md section 7, and section 5's pulled ⇄ done and pulled → parked at the
// date rollover). Every rule of section 7 in rules.js, then the same moves through the store over a fake IndexedDB,
// with a fake clock (node:test's mock timers for Date) where "today" is read from the clock.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { openStore } from "../www/js/store.js";
import {
  makeDay, addItem, addSlot, plannedDay, saveDay, swapSlot, dayError, baselineSnapshot, isUntouchedDefault, isPlanned,
  liveIds, previousDay, boardGrid, isPast, tickItem, tickBaseline, taskAfterTick, staleTasks, dropTaskItem, msToMidnight, localDateKey, addDays,
} from "../www/js/rules.js";

const fresh = () => openStore({ idb: new IDBFactory() });
const task = (over = {}) => ({
  id: crypto.randomUUID(), slot: "work", title: "Send the draft", who: null, why: null, due: null,
  transcript: "send the draft", createdAt: "2026-12-06T10:00:00.000Z", status: "parked", day: null, attempts: 0, error: null, ...over,
});
const text = (s) => ({ kind: "text", text: s });
const BASE = [{ id: "b1", label: "meds" }, { id: "b2", label: "water" }];

/** The fake clock: Date (and so localDateKey()) reads `at` until the returned reset is called. */
function clock(at) {
  mock.timers.enable({ apis: ["Date"], now: new Date(at) });
  return () => mock.timers.reset();
}

// 2026-12-07 is a Monday, 2026-12-12 a Saturday.

test("7.4 the baseline snapshot: labels from Settings, unticked; a chip already in it keeps its tick", () => {
  assert.deepEqual(baselineSnapshot(BASE), [{ id: "b1", label: "meds", done: false }, { id: "b2", label: "water", done: false }]);
  const prior = [{ id: "b1", label: "meds", done: true }, { id: "gone", label: "old", done: true }];
  assert.deepEqual(baselineSnapshot([{ id: "b1", label: "pills" }, { id: "b3", label: "walk" }], prior),
    [{ id: "b1", label: "pills", done: true }, { id: "b3", label: "walk", done: false }]);
  const d = plannedDay("2026-12-07", BASE);
  assert.deepEqual(d.baseline.map((c) => c.label), ["meds", "water"]);
  assert.equal(dayError(d), null);
});

test("S4's decision: an untouched default that Plan wrote is not a planned day; any change or a save makes it one", () => {
  const d = plannedDay("2026-12-07");
  assert.equal(isUntouchedDefault(d), true);
  assert.equal(isPlanned(d), false);
  assert.equal(isPlanned(saveDay(d).day), true, "saved");
  assert.equal(isPlanned(addItem(d, "work", text("Ship it")).day), true, "an item");
  assert.equal(isPlanned(addSlot(d, "sports").day), true, "a slot added");
  assert.equal(isPlanned(swapSlot(d, "work", "apps").day), true, "a slot swapped");
  assert.equal(isPlanned({ ...d, stash: { work: [{ id: "x", text: "a", done: false, kind: "text" }] } }), true, "something stashed");
  assert.equal(isPlanned({ ...d, baseline: [{ id: "b1", label: "meds", done: true }] }), false, "a baseline tick is not a plan");
  assert.equal(isPlanned(makeDay("2026-12-07", "trip", [])), false, "no slot: not a day (6.2)");
  assert.equal(isPlanned(saveDay(plannedDay("2026-12-12")).day), true, "a saved weekend");
  assert.equal(isPlanned(null), false);
});

test("7.4 history: the nearest earlier planned date, one step at a time; none → null", () => {
  const planned = (date) => saveDay(plannedDay(date)).day;
  const days = [planned("2026-12-01"), plannedDay("2026-12-03"), planned("2026-12-04"), planned("2026-12-08"), makeDay("2026-12-05", "trip", [])];
  assert.equal(previousDay(days, "2026-12-07"), "2026-12-04", "skips the untouched default of the 3rd... and the empty 5th");
  assert.equal(previousDay(days, "2026-12-04"), "2026-12-01", "one more step");
  assert.equal(previousDay(days, "2026-12-01"), null, "none earlier: ‹ is hidden");
  assert.equal(previousDay([], "2026-12-07"), null);
  assert.equal(previousDay(days, "2026-12-09"), "2026-12-08");
  assert.equal(isPast("2026-12-06", "2026-12-07"), true);
  assert.equal(isPast("2026-12-07", "2026-12-07"), false);
});

test("7.1 the board: equal tiles that fill it for 1 to 4 slots, no placeholders", () => {
  assert.deepEqual(boardGrid(1), { cols: 1, rows: 1 });
  assert.deepEqual(boardGrid(2), { cols: 1, rows: 2 });
  assert.deepEqual(boardGrid(3), { cols: 1, rows: 3 });
  assert.deepEqual(boardGrid(4), { cols: 2, rows: 2 });
  assert.equal(boardGrid(0), null);
  assert.equal(boardGrid(5), null);
});

test("7.2 tick and untick an item and a baseline chip", () => {
  let d = addItem(plannedDay("2026-12-07", BASE), "work", text("Ship it")).day;
  const id = d.slots[0].items[0].id;
  let r = tickItem(d, "work", id);
  assert.equal(r.ok, true);
  assert.equal(r.item.done, true);
  assert.equal(d.slots[0].items[0].done, false, "pure: the old day is not changed");
  r = tickItem(r.day, "work", id);
  assert.equal(r.item.done, false);
  assert.equal(tickItem(d, "work", "nope").ok, false);
  const b = tickBaseline(d, "b2");
  assert.equal(b.ok, true);
  assert.deepEqual(b.day.baseline.map((c) => c.done), [false, true]);
  assert.deepEqual(tickBaseline(b.day, "b2").day.baseline.map((c) => c.done), [false, false]);
  assert.equal(tickBaseline(d, "nope").ok, false);
});

test("section 5 for a task item: pulled → done on a tick, back to pulled on an untick; unticked on a past day, back to parked", () => {
  const today = "2026-12-07";
  const pulled = task({ status: "pulled", day: today });
  const done = taskAfterTick(pulled, today, true, today);
  assert.equal(done.status, "done");
  assert.equal(done.day, today);
  assert.equal(taskAfterTick(done, today, false, today).status, "pulled");
  // A done task unticked on a past day: the rollover's move (7.3), back to parked, keeping its age.
  const back = taskAfterTick(done, today, false, "2026-12-08");
  assert.equal(back.status, "parked");
  assert.equal(back.day, null);
  assert.equal(back.createdAt, pulled.createdAt, "it sinks back to its place by age");
  // Nothing moves that is not this item's: a task pulled on another day, a parked task.
  assert.equal(taskAfterTick(task({ status: "pulled", day: "2026-12-08" }), today, true, today), null);
  assert.equal(taskAfterTick(task(), today, true, today), null);
  assert.equal(taskAfterTick(null, today, true, today), null);
});

test("7.3 a released task's unticked item leaves its day; typed items, chips and ticked task items stay as they ended", () => {
  const a = task();
  const b = task();
  let d = plannedDay("2026-12-07");
  d = addItem(d, "work", text("Typed")).day;
  d = addItem(d, "work", { kind: "task", taskId: a.id, text: "A" }).day;
  d = addItem(d, "personal", { kind: "task", taskId: b.id, text: "B" }).day;
  d = tickItem(d, "personal", d.slots[1].items[0].id).day;
  const out = dropTaskItem(d, a.id);
  assert.deepEqual(out.slots[0].items.map((i) => i.text), ["Typed"]);
  assert.equal(dropTaskItem(out, a.id), out, "nothing to drop: the same day");
  assert.equal(dropTaskItem(d, b.id), d, "a ticked task item stays");
});

test("7.3 the rollover rule: unticked pulled tasks of a past day go back; today's and done ones stay", () => {
  const today = "2026-12-07";
  const tasks = [
    task({ id: "old", status: "pulled", day: "2026-12-06" }),
    task({ id: "older", status: "pulled", day: "2026-11-30" }),
    task({ id: "now", status: "pulled", day: today }),
    task({ id: "ahead", status: "pulled", day: "2026-12-08" }),
    task({ id: "ticked", status: "done", day: "2026-12-06" }),
    task({ id: "parked" }),
  ];
  assert.deepEqual(staleTasks(tasks, today).map((t) => t.id), ["old", "older"]);
});

test("7.3 local midnight, with a fake clock (also across the October DST change)", () => {
  let reset = clock(new Date(2026, 11, 6, 23, 59, 0));
  try {
    assert.equal(localDateKey(), "2026-12-06");
    assert.equal(msToMidnight(), 60000);
    mock.timers.tick(60000);
    assert.equal(localDateKey(), "2026-12-07", "past midnight the date key is tomorrow's");
  } finally { reset(); }
  reset = clock(new Date(2026, 9, 24, 12, 0, 0));
  try {
    const ms = msToMidnight();
    const at = new Date(Date.now() + ms);
    assert.equal(at.getHours(), 0);
    assert.equal(localDateKey(at), "2026-10-25");
  } finally { reset(); }
});

// ---- Through the store ----

test("store, fake clock: the rollover on the next day sends yesterday's unticked pulled task back to parked; a ticked one stays done", async () => {
  const s = await fresh();
  const reset = clock(new Date(2026, 11, 7, 20, 0));
  try {
    const today = localDateKey();
    const a = task({ title: "Unticked" });
    const b = task({ title: "Ticked" });
    await s.putTask(a);
    await s.putTask(b);
    await s.planDay(today);
    await s.addItem(today, "work", { kind: "task", taskId: a.id });
    const ib = await s.addItem(today, "work", { kind: "task", taskId: b.id });
    await s.tickItem(today, "work", ib.item.id);
    assert.deepEqual(await s.rollover(), [], "nothing passes on its own day");
    assert.equal((await s.task(a.id)).status, "pulled");
    mock.timers.setTime(new Date(2026, 11, 8, 7, 0).getTime());
    assert.equal(localDateKey(), addDays(today, 1));
    assert.deepEqual(await s.rollover(), [a.id]);
    const back = await s.task(a.id);
    assert.equal(back.status, "parked");
    assert.equal(back.day, null);
    assert.equal(back.createdAt, a.createdAt);
    assert.equal((await s.task(b.id)).status, "done");
    const past = await s.day(today);
    assert.equal(past.slots[0].items.some((i) => i.taskId === a.id), false, "the released task's item left the past day (rule 2)");
    assert.equal(past.slots[0].items.find((i) => i.taskId === b.id).done, true, "the ticked one stays as it ended");
    assert.deepEqual(await s.rollover(), [], "run again, nothing more");
  } finally { reset(); s.close(); }
});

test("store: showToday runs the rollover too, and creates today's default for the baseline chips", async () => {
  const s = await fresh();
  const t = task();
  await s.putTask(t);
  await s.planDay("2026-12-07");
  await s.addItem("2026-12-07", "work", { kind: "task", taskId: t.id });
  const day = await s.showToday("2026-12-08");
  assert.equal((await s.task(t.id)).status, "parked");
  assert.equal(day.date, "2026-12-08");
  assert.equal(isPlanned(day), false, "a default nobody touched: the empty state");
  assert.deepEqual(day.baseline.map((c) => c.label), ["no takeout", "meds", "ataraxia", "water"]);
  assert.equal((await s.tickBaseline("2026-12-08", day.baseline[1].id, "2026-12-08")).ok, true, "the chips still work");
  s.close();
});

test("store: tick and untick a task item: pulled → done → pulled; a past day takes ticks; a future day does not", async () => {
  const s = await fresh();
  const t = task();
  await s.putTask(t);
  await s.planDay("2026-12-07");
  const { item } = await s.addItem("2026-12-07", "work", { kind: "task", taskId: t.id });
  let r = await s.tickItem("2026-12-07", "work", item.id, "2026-12-07");
  assert.equal(r.ok, true);
  assert.equal(r.item.done, true);
  assert.equal((await s.task(t.id)).status, "done");
  r = await s.tickItem("2026-12-07", "work", item.id, "2026-12-07");
  assert.equal(r.item.done, false);
  assert.equal((await s.task(t.id)).status, "pulled");
  assert.equal((await s.day("2026-12-07")).slots[0].items[0].done, false);
  // Ticked again, then the next day: it stays done; a forgotten tick on the past day's typed item is taken.
  await s.tickItem("2026-12-07", "work", item.id, "2026-12-07");
  const typedPast = await s.addItem("2026-12-07", "work", text("Typed"));
  await s.rollover("2026-12-08");
  assert.equal((await s.task(t.id)).status, "done");
  assert.equal((await s.tickItem("2026-12-07", "work", typedPast.item.id, "2026-12-08")).item.done, true);
  // Unticked on the past day: back to parked, and the item leaves that day.
  r = await s.tickItem("2026-12-07", "work", item.id, "2026-12-08");
  assert.equal(r.dropped, true);
  assert.equal((await s.task(t.id)).status, "parked");
  assert.deepEqual((await s.day("2026-12-07")).slots[0].items.map((i) => i.text), ["Typed"]);
  // A typed item on a future day cannot be ticked.
  await s.planDay("2026-12-09");
  const typed = await s.addItem("2026-12-09", "work", text("Later"));
  assert.equal((await s.tickItem("2026-12-09", "work", typed.item.id, "2026-12-08")).ok, false);
  s.close();
});

test("store, fake clock: the baseline snapshot is taken on creation and on the first show as today, never by a later Settings edit", async () => {
  const s = await fresh();
  const reset = clock(new Date(2026, 11, 6, 21, 0));
  try {
    const today = localDateKey();
    const tomorrow = addDays(today, 1);
    // Plan creates tomorrow tonight: its snapshot is tonight's list.
    assert.deepEqual((await s.planDay(tomorrow)).baseline.map((c) => c.label), ["no takeout", "meds", "ataraxia", "water"]);
    const shown = await s.showToday();
    await s.tickBaseline(today, shown.baseline[0].id);
    // Settings changes tonight: today's day (already shown) and tomorrow's are not rewritten yet...
    const list = await s.baseline();
    await s.setBaseline([...list.slice(1), { id: "new", label: "walk" }]);
    await s.showToday();
    const todayDay = await s.day(today);
    assert.deepEqual(todayDay.baseline.map((c) => c.label), ["no takeout", "meds", "ataraxia", "water"], "today, already shown: unchanged");
    assert.equal(todayDay.baseline[0].done, true);
    // ...and the next morning tomorrow is first shown as today: its snapshot is retaken from Settings.
    mock.timers.setTime(new Date(2026, 11, 7, 7, 0).getTime());
    const next = await s.showToday();
    assert.equal(next.date, tomorrow);
    assert.deepEqual(next.baseline.map((c) => c.label), ["meds", "ataraxia", "water", "walk"]);
    // A later Settings edit never rewrites it, nor yesterday.
    await s.setBaseline([{ id: "x", label: "only this" }]);
    await s.showToday();
    assert.deepEqual((await s.day(tomorrow)).baseline.map((c) => c.label), ["meds", "ataraxia", "water", "walk"]);
    assert.deepEqual((await s.day(today)).baseline.map((c) => c.label), ["no takeout", "meds", "ataraxia", "water"]);
    assert.equal((await s.day(today)).baseline[0].done, true, "yesterday's tick is history");
  } finally { reset(); s.close(); }
});

test("store: history over Plan's untouched defaults: ‹ skips them and stops on planned days only", async () => {
  const s = await fresh();
  // Stepping › in Plan writes a default on every date passed.
  for (const d of ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]) await s.planDay(d);
  await s.saveDay("2026-12-01");
  await s.addItem("2026-12-03", "work", text("Ship it"));
  assert.equal(await s.previousDay("2026-12-05"), "2026-12-03");
  assert.equal(await s.previousDay("2026-12-03"), "2026-12-01");
  assert.equal(await s.previousDay("2026-12-01"), null);
  s.close();
});

test("store: history from any date, stored or not, is what the rule says over all the days, also behind a long time with no plan", async () => {
  const s = await fresh(), dates = Array.from({ length: 80 }, (_, i) => addDays("2026-10-01", i)), absent = ["2026-10-06", "2026-11-20"];
  for (const d of dates) if (!absent.includes(d)) await s.planDay(d);
  for (const d of ["2026-10-02", "2026-10-05", "2026-10-07", "2026-11-19", "2026-12-18"]) await s.saveDay(d); // 42 days with no plan between the 3rd and the 4th
  const asked = async () => {
    const all = await s.days(), live = liveIds(await s.slotTypes()), found = [];
    for (const d of ["2026-09-01", ...dates, "2027-01-01", "2027-03-01"]) {
      found.push(await s.previousDay(d));
      assert.equal(found.at(-1), previousDay(all, d, live), d);
    }
    return [...new Set(found)];
  };
  assert.deepEqual(await asked(), [null, "2026-10-02", "2026-10-05", "2026-10-07", "2026-11-19", "2026-12-18"]);
  // A default with no Personal, for it is deleted, is no plan either: near the date, and behind more than a month.
  await s.deleteCategory("personal", "2026-12-20");
  for (let i = 0; i < 40; i++) await s.planDay(addDays("2027-01-01", i));
  assert.equal((await s.day("2027-01-01")).slots.some((x) => x.type === "personal"), false);
  assert.deepEqual(await asked(), [null, "2026-10-02", "2026-10-05", "2026-10-07", "2026-11-19", "2026-12-18"]);
  assert.equal(await s.previousDay("2027-01-05"), "2026-12-18");
  s.close();
});

test("store (review): a clock moved backwards never retakes a snapshot already frozen", async () => {
  const s = await fresh();
  await s.planDay("2026-12-07");
  await s.showToday("2026-12-07");
  await s.showToday("2026-12-08");
  await s.setBaseline([{ id: "x", label: "only this" }]);
  const back = await s.showToday("2026-12-07"); // the phone's date moved back a day
  assert.deepEqual(back.baseline.map((c) => c.label), ["no takeout", "meds", "ataraxia", "water"]);
  s.close();
});
