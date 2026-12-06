// npm run check: Plan (docs/SPEC.md sections 4 and 6). Every rule of section 6 in rules.js, then the same moves
// through the store over a fake IndexedDB, where the pulled tasks they let go come back to parked.
import { test } from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { openStore } from "../www/js/store.js";
import {
  makeDay, addItem, dayError, defaultTypes, plannedDay, planFloor, stepPlan, canStepBack, planLabel, sheetHeader, isFull,
  fullLine, pickerTiles, canRemoveSlot, parkedFor, addSlot, swapSlot, removeSlot, applyPreset, removeItem, setItemText,
  saveDay, releaseTask, addDays, MAX_ITEMS, canApplyPreset,
} from "../www/js/rules.js";

const fresh = () => openStore({ idb: new IDBFactory() });
const task = (over = {}) => ({
  id: crypto.randomUUID(), slot: "work", title: "Send the draft", who: null, why: null, due: null,
  transcript: "send the draft", createdAt: "2026-12-06T10:00:00.000Z", status: "parked", day: null, attempts: 0, error: null, ...over,
});
const text = (s) => ({ kind: "text", text: s });
const types = (d) => d.slots.map((s) => s.type);
const texts = (d, type) => d.slots.find((s) => s.type === type).items.map((i) => i.text);
const fill = (day, type, words) => words.reduce((d, w) => addItem(d, type, text(w)).day, day);

// 2026-12-07 is a Monday, 2026-12-12 a Saturday, 2026-12-13 a Sunday.

test("section 4 defaults: weekday work + personal, weekend personal, trip 4 open, by the date's weekday", () => {
  assert.deepEqual(defaultTypes("weekday"), ["work", "personal"]);
  assert.deepEqual(defaultTypes("weekend"), ["personal"]);
  assert.deepEqual(defaultTypes("trip"), []);
  assert.throws(() => defaultTypes("holiday"));
  for (const [date, preset, want] of [["2026-12-07", "weekday", ["work", "personal"]], ["2026-12-11", "weekday", ["work", "personal"]],
    ["2026-12-12", "weekend", ["personal"]], ["2026-12-13", "weekend", ["personal"]]]) {
    const d = plannedDay(date);
    assert.equal(d.preset, preset, date);
    assert.deepEqual(types(d), want, date);
    assert.ok(d.slots.every((s) => s.items.length === 0));
    assert.equal(d.savedAt, null);
    assert.deepEqual(d.stash, {});
    assert.equal(dayError(d), null);
  }
});

test("section 4 chip re-apply: types in both sets keep their items; a slot that leaves is a swap; one that returns gets its items", () => {
  const t = task({ slot: "work" });
  let d = plannedDay("2026-12-07");
  d = fill(d, "work", ["Ship the roadmap"]);
  d = addItem(d, "work", { kind: "task", taskId: t.id, text: t.title }).day;
  d = fill(d, "personal", ["Groceries"]);
  d = addSlot(d, "sports").day;
  d = fill(d, "sports", ["Run 5k"]);

  // Weekend: personal stays with its item; work and sports leave as swaps (work's pulled task released, the rest stashed).
  let r = applyPreset(d, "weekend");
  assert.equal(r.ok, true);
  assert.equal(r.day.preset, "weekend");
  assert.deepEqual(types(r.day), ["personal"]);
  assert.deepEqual(texts(r.day, "personal"), ["Groceries"]);
  assert.deepEqual(r.release, [t.id]);
  assert.deepEqual(r.day.stash.work.map((i) => i.text), ["Ship the roadmap"]);
  assert.deepEqual(r.day.stash.sports.map((i) => i.text), ["Run 5k"]);
  assert.equal(dayError(r.day), null);

  // Weekday again: work comes back with its stashed items, personal keeps its place and items; sports stays stashed.
  const back = applyPreset(r.day, "weekday");
  assert.deepEqual(types(back.day), ["personal", "work"]);
  assert.deepEqual(texts(back.day, "work"), ["Ship the roadmap"]);
  assert.deepEqual(texts(back.day, "personal"), ["Groceries"]);
  assert.equal(back.day.stash.work, undefined);
  assert.deepEqual(back.day.stash.sports.map((i) => i.text), ["Run 5k"]);
  assert.deepEqual(back.release, []);

  // Trip: 4 open, every slot leaves to the stash.
  r = applyPreset(back.day, "trip");
  assert.deepEqual(types(r.day), []);
  assert.equal(r.day.preset, "trip");
  assert.deepEqual(Object.keys(r.day.stash).sort(), ["personal", "sports", "work"]);
  assert.equal(applyPreset(d, "nope").ok, false);
});

test("6.1 the date floor: never before today; one day at a time; the label", () => {
  const today = "2026-12-06";
  assert.equal(planFloor("2026-12-05", today), today);
  assert.equal(planFloor("2026-12-08", today), "2026-12-08");
  assert.equal(planFloor("garbage", today), today);
  assert.equal(stepPlan(today, -1, today), today);
  assert.equal(stepPlan("2026-12-07", -1, today), today);
  assert.equal(stepPlan("2026-12-07", 1, today), "2026-12-08");
  assert.equal(stepPlan("2026-12-01", 1, today), "2026-12-07"); // a date left behind by the rollover is floored first
  assert.equal(canStepBack(today, today), false);
  assert.equal(canStepBack("2026-12-07", today), true);
  assert.equal(planLabel(today, today), "today");
  assert.equal(planLabel("2026-12-07", today), "tomorrow");
  assert.equal(planLabel("2026-12-09", today), "");
  // Across a month and a DST change, one calendar day per step.
  let d = "2026-10-24";
  for (let i = 0; i < 10; i++) d = stepPlan(d, 1, "2026-10-24");
  assert.equal(d, addDays("2026-10-24", 10));
});

test("6.3 the sheet's words: section header with N of 3, the full line, full at 3", () => {
  const today = "2026-12-06";
  assert.equal(sheetHeader("sports", "2026-12-07", today, 2), "Tomorrow · 2 of 3");
  assert.equal(sheetHeader("apps", today, today, 0), "Today · 0 of 3");
  assert.equal(sheetHeader("shomen", "2026-12-09", today, 1), "Wed 9 Dec · 1 of 3");
  assert.equal(sheetHeader("work", "2026-12-07", today, 3), "Big 3 · 3 of 3");
  assert.equal(sheetHeader("personal", "2026-12-07", today, 1), "Fixed items · 1 of 3"); // S7: it read "Baked in"
  assert.equal(sheetHeader("family", "2026-12-07", today, 0), "Fixed items · 0 of 3");
  assert.equal(fullLine("personal"), "Slot full: untick a chip to add");
  assert.equal(fullLine("family"), "Slot full: untick a chip to add");
  assert.equal(fullLine("coaching"), "Slot full");
  const d = fill(makeDay("2026-12-07", "weekday", ["coaching"]), "coaching", ["a", "b"]);
  assert.equal(isFull(d.slots[0]), false);
  assert.equal(isFull(fill(d, "coaching", ["c"]).slots[0]), true);
});

test("6.3 Look in parked: this slot type's parked tasks only, newest first; never unplaced, pulled or another type's", () => {
  const ts = [
    task({ slot: "sports", title: "old", createdAt: "2026-11-01T10:00:00.000Z" }),
    task({ slot: "sports", title: "new", createdAt: "2026-12-05T10:00:00.000Z" }),
    task({ slot: "work", title: "work one" }),
    task({ slot: null, status: "unplaced", title: "unfiltered" }),
    task({ slot: "sports", status: "pulled", day: "2026-12-07", title: "pulled" }),
    task({ slot: "sports", status: "pending", title: "pending" }),
    task({ slot: "sports", status: "done", title: "done" }),
  ];
  assert.deepEqual(parkedFor(ts, "sports").map((t) => t.title), ["new", "old"]);
  assert.deepEqual(parkedFor(ts, "apps"), []);
});

test("6.4 the picker: seven tiles in section 3's order, the day's types taken", () => {
  const d = makeDay("2026-12-07", "weekday", ["work", "sports"]);
  const tiles = pickerTiles(d);
  assert.deepEqual(tiles.map((t) => t.id), ["work", "personal", "family", "sports", "shomen", "coaching", "apps"]);
  assert.deepEqual(tiles.filter((t) => t.taken).map((t) => t.id), ["work", "sports"]);
  assert.ok(tiles.every((t) => Object.keys(t).sort().join() === "hue,id,name,taken")); // names only, no counts
});

test("6.4 + Slot: the picked type takes an open position, empty; never a fifth, never a type twice", () => {
  let d = makeDay("2026-12-07", "trip", []);
  for (const type of ["work", "sports", "apps", "family"]) {
    const r = addSlot(d, type);
    assert.equal(r.ok, true, type);
    d = r.day;
  }
  assert.deepEqual(types(d), ["work", "sports", "apps", "family"]);
  assert.ok(d.slots.every((s) => s.items.length === 0));
  assert.equal(addSlot(d, "coaching").reason, "four-slots");
  assert.equal(addSlot(makeDay("2026-12-07", "trip", ["work"]), "work").reason, "taken");
  assert.equal(addSlot(makeDay("2026-12-07", "trip", []), "nope").reason, "bad-type");
});

test("6.4 swap: pulled tasks released, other items stashed, the incoming type in the same position; swap back returns them", () => {
  const t = task({ slot: "personal" });
  const chip = { kind: "chip", chipId: "c1", text: "partner" };
  let d = plannedDay("2026-12-07"); // work, personal
  d = addItem(d, "personal", chip).day;
  d = addItem(d, "personal", { kind: "task", taskId: t.id, text: t.title }).day;
  d = fill(d, "personal", ["Groceries"]);
  assert.equal(addItem(d, "personal", text("fourth")).reason, "full");

  const r = swapSlot(d, "personal", "coaching");
  assert.equal(r.ok, true);
  assert.deepEqual(types(r.day), ["work", "coaching"]);
  assert.deepEqual(r.day.slots[1].items, []);
  assert.deepEqual(r.release, [t.id]);
  assert.deepEqual(r.day.stash.personal.map((i) => i.text), ["partner", "Groceries"]);
  assert.equal(dayError(r.day), null);

  const back = swapSlot(r.day, "coaching", "personal");
  assert.deepEqual(types(back.day), ["work", "personal"]);
  assert.deepEqual(back.day.slots[1].items, r.day.stash.personal); // same ids, same kinds, same order
  assert.equal(back.day.stash.personal, undefined);
  assert.deepEqual(back.day.stash.coaching, undefined); // an empty slot leaves nothing to stash
  assert.equal(swapSlot(d, "personal", "work").reason, "taken");
  assert.equal(swapSlot(d, "apps", "sports").reason, "no-slot");
});

test("6.4 stash and return: the stash is per type and only for that day; the cap holds when items come back", () => {
  let d = fill(makeDay("2026-12-07", "trip", ["sports"]), "sports", ["a", "b", "c"]);
  d = swapSlot(d, "sports", "apps").day;
  d = fill(d, "apps", ["x"]);
  d = swapSlot(d, "apps", "sports").day; // sports back with its three, apps stashed
  assert.deepEqual(texts(d, "sports"), ["a", "b", "c"]);
  assert.deepEqual(d.stash.apps.map((i) => i.text), ["x"]);
  assert.equal(addItem(d, "sports", text("d")).reason, "full");
  // A stash that somehow holds more than 3 never puts more than 3 back.
  const odd = structuredClone(d);
  odd.stash.work = ["1", "2", "3", "4"].map((w) => ({ id: w, text: w, done: false, kind: "text" }));
  const r = addSlot(odd, "work");
  assert.equal(texts(r.day, "work").length, MAX_ITEMS);
  assert.equal(dayError(r.day), null);
  // Another date's day has its own (empty) stash.
  assert.deepEqual(plannedDay("2026-12-08").stash, {});
});

test("6.4 remove: handled as a swap; not on the only slot of a saved day", () => {
  const t = task({ slot: "work" });
  let d = plannedDay("2026-12-07");
  d = addItem(d, "work", { kind: "task", taskId: t.id, text: t.title }).day;
  d = fill(d, "work", ["Ship it"]);
  const r = removeSlot(d, "work");
  assert.equal(r.ok, true);
  assert.deepEqual(types(r.day), ["personal"]);
  assert.deepEqual(r.release, [t.id]);
  assert.deepEqual(r.day.stash.work.map((i) => i.text), ["Ship it"]);
  assert.equal(canRemoveSlot(r.day), true); // only slot, not saved
  const saved = saveDay(r.day, new Date("2026-12-06T21:00:00Z")).day;
  assert.equal(canRemoveSlot(saved), false);
  assert.equal(removeSlot(saved, "personal").reason, "only-slot");
  assert.equal(canRemoveSlot(saveDay(d).day), true); // two slots, saved
  // The work slot comes back the same day with what it had, but the task stays parked (it was let go).
  const again = addSlot(r.day, "work").day;
  assert.deepEqual(texts(again, "work"), ["Ship it"]);
});

test("6.3 items: an emptied field removes the item; a removed task item is released; a crossed-out one stays done", () => {
  const t = task({ slot: "apps" });
  let d = fill(makeDay("2026-12-07", "trip", ["apps"]), "apps", ["one"]);
  d = addItem(d, "apps", { kind: "task", taskId: t.id, text: t.title }).day;
  const [one, tk] = d.slots[0].items;
  let r = setItemText(d, "apps", one.id, "  one, edited ");
  assert.deepEqual(texts(r.day, "apps"), ["one, edited", t.title]);
  r = setItemText(d, "apps", one.id, "   ");
  assert.deepEqual(texts(r.day, "apps"), [t.title]);
  assert.deepEqual(r.release, []);
  assert.equal(setItemText(d, "apps", tk.id, "x").reason, "not-text");
  r = removeItem(d, "apps", tk.id);
  assert.deepEqual(r.release, [t.id]);
  const ticked = structuredClone(d);
  ticked.slots[0].items[1].done = true;
  assert.deepEqual(removeItem(ticked, "apps", tk.id).release, []);
  assert.equal(removeItem(d, "apps", "nope").reason, "no-item");
});

test("6.2 Save day stamps savedAt; it needs one slot", () => {
  const d = plannedDay("2026-12-07");
  const r = saveDay(d, new Date("2026-12-06T21:30:00.000Z"));
  assert.equal(r.day.savedAt, "2026-12-06T21:30:00.000Z");
  assert.equal(saveDay(makeDay("2026-12-07", "trip", [])).reason, "no-slot");
});

test("section 5 pulled → parked: only a task pulled into that day; createdAt kept", () => {
  const t = task({ status: "pulled", day: "2026-12-07" });
  assert.deepEqual(releaseTask(t, "2026-12-07"), { ...t, status: "parked", day: null });
  assert.equal(releaseTask(t, "2026-12-08"), null);
  assert.equal(releaseTask({ ...t, status: "done" }, "2026-12-07"), null);
  assert.equal(releaseTask(undefined, "2026-12-07"), null);
});

// ---- Through the store ----

test("store: the first open of a date applies its default and writes it; a later open finds it as left", async () => {
  const s = await fresh();
  const d = await s.planDay("2026-12-12");
  assert.deepEqual(types(d), ["personal"]);
  assert.deepEqual(types(await s.day("2026-12-12")), ["personal"]);
  await s.setPreset("2026-12-12", "trip");
  assert.deepEqual(types(await s.planDay("2026-12-12")), []);
  assert.equal((await s.planDay("2026-12-12")).preset, "trip");
  s.close();
});

test("store: pull, remove, swap, swap back, chip re-apply and remove slot move tasks between pulled and parked", async () => {
  const s = await fresh();
  const date = "2026-12-07";
  const a = task({ slot: "personal", title: "Fix the tap" });
  const b = task({ slot: "personal", title: "Book the plumber" });
  await s.putTask(a);
  await s.putTask(b);
  await s.planDay(date);
  // Pull a: it leaves Parked; remove its item: it is back.
  const pulled = await s.addItem(date, "personal", { kind: "task", taskId: a.id });
  assert.equal((await s.task(a.id)).status, "pulled");
  await s.removeItem(date, "personal", pulled.item.id);
  assert.deepEqual(await s.task(a.id), a);
  // Pull a again, type one, swap personal away: a back to parked, the typed item stashed; swap back: it returns.
  await s.addItem(date, "personal", { kind: "task", taskId: a.id });
  await s.addItem(date, "personal", text("Groceries"));
  let r = await s.swapSlot(date, "personal", "sports");
  assert.equal(r.ok, true);
  assert.equal((await s.task(a.id)).status, "parked");
  assert.equal((await s.task(a.id)).day, null);
  r = await s.swapSlot(date, "sports", "personal");
  assert.deepEqual(texts(r.day, "personal"), ["Groceries"]);
  // Chip re-apply (weekend drops work, keeps personal) and remove slot release their pulled tasks too.
  await s.addItem(date, "personal", { kind: "task", taskId: b.id });
  r = await s.setPreset(date, "trip");
  assert.equal((await s.task(b.id)).status, "parked");
  assert.deepEqual(types(r.day), []);
  r = await s.setPreset(date, "weekday");
  assert.deepEqual(texts(r.day, "personal"), ["Groceries"]);
  await s.addItem(date, "personal", { kind: "task", taskId: b.id });
  await s.removeSlot(date, "personal");
  assert.equal((await s.task(b.id)).status, "parked");
  assert.deepEqual(types(await s.day(date)), ["work"]);
  s.close();
});

test("store: the cap holds through every whole-day write (swap back, stash return, chip re-apply)", async () => {
  const s = await fresh();
  const date = "2026-12-07";
  await s.planDay(date);
  for (const w of ["a", "b", "c"]) await s.addItem(date, "work", text(w));
  assert.equal((await s.addItem(date, "work", text("d"))).reason, "full");
  await s.swapSlot(date, "work", "apps");
  await s.setPreset(date, "weekend"); // apps leaves to the stash
  await s.setPreset(date, "weekday"); // work comes back from the stash with its three
  assert.deepEqual(texts(await s.day(date), "work"), ["a", "b", "c"]);
  assert.equal((await s.addItem(date, "work", text("d"))).reason, "full");
  // A stored day whose stash was tampered with past 3 still cannot write a fourth item into a slot.
  const d = await s.day(date);
  d.stash.sports = ["1", "2", "3", "4"].map((w) => ({ id: w, text: w, done: false, kind: "text" }));
  await s._write(["days"], (tx) => new Promise((res) => { tx.objectStore("days").put(d).onsuccess = res; }));
  const r = await s.addSlot(date, "sports");
  assert.equal(texts(r.day, "sports").length, 3);
  for (const slot of (await s.day(date)).slots) assert.ok(slot.items.length <= MAX_ITEMS);
  s.close();
});

test("store: every change is written at once; Save day stamps savedAt", async () => {
  const s = await fresh();
  const date = "2026-12-07";
  await s.planDay(date);
  await s.addItem(date, "work", text("Ship it"));
  await s.setItemText(date, "work", (await s.day(date)).slots[0].items[0].id, "Ship it today");
  assert.deepEqual(texts(await s.day(date), "work"), ["Ship it today"]);
  assert.equal((await s.day(date)).savedAt, null);
  await s.saveDay(date, new Date("2026-12-06T21:00:00.000Z"));
  assert.equal((await s.day(date)).savedAt, "2026-12-06T21:00:00.000Z");
  assert.equal((await s.removeSlot(date, "nope")).reason, "no-slot");
  assert.equal((await s.addSlot("2026-12-30", "work")).reason, "no-day");
  s.close();
});

test("store: + person adds a family chip from now on and includes it today; refused at 3 of 3", async () => {
  const s = await fresh();
  const date = "2026-12-12";
  await s.planDay(date);
  await s.addSlot(date, "family");
  const r = await s.addPerson(date, "  Sofia ");
  assert.equal(r.ok, true);
  const fam = (await s.slotTypes()).find((t) => t.id === "family");
  assert.deepEqual(fam.bakedIn.map((c) => c.label), ["parents", "best friends", "Sofia"]);
  assert.deepEqual((await s.day(date)).slots.find((x) => x.type === "family").items.map((i) => [i.kind, i.text, i.chipId]), [["chip", "Sofia", r.chip.id]]);
  // Again the same name: the chip is reused, and the day refuses it twice.
  assert.equal((await s.addPerson(date, "sofia")).reason, "duplicate");
  await s.addItem(date, "family", { kind: "chip", chipId: fam.bakedIn[0].id, text: "parents" });
  await s.addItem(date, "family", text("Dinner"));
  const full = await s.addPerson(date, "Leo");
  assert.equal(full.reason, "full");
  assert.equal((await s.slotTypes()).find((t) => t.id === "family").bakedIn.length, 3); // nothing written
  assert.equal((await s.addPerson(date, "   ")).reason, "empty");
  s.close();
});

test("section 4 (review): the chip the day carries does nothing; Trip is refused on a saved day, which keeps a slot", () => {
  let d = plannedDay("2026-12-07"); // weekday
  d = addSlot(d, "sports").day;
  assert.equal(canApplyPreset(d, "weekday"), false);
  assert.equal(applyPreset(d, "weekday").reason, "same-preset");
  assert.equal(canApplyPreset(d, "trip"), true); // not saved: Trip is 4 open
  const saved = saveDay(d, new Date("2026-12-06T21:00:00.000Z")).day;
  assert.equal(canApplyPreset(saved, "trip"), false);
  assert.equal(applyPreset(saved, "trip").reason, "only-slot");
  assert.equal(canApplyPreset(saved, "weekend"), true); // leaves personal
  const w = applyPreset(saved, "weekend");
  assert.deepEqual(types(w.day), ["personal"]);
  assert.equal(w.day.savedAt, saved.savedAt);
  assert.equal(canApplyPreset(null, "trip"), false);
  assert.equal(canApplyPreset(d, "nope"), false);
});

test("store (review): a saved day never loses its last slot to a chip; re-tapping its own chip changes nothing", async () => {
  const s = await fresh();
  const date = "2026-12-07";
  await s.planDay(date);
  await s.addSlot(date, "sports");
  await s.addItem(date, "sports", text("Run"));
  assert.equal((await s.setPreset(date, "weekday")).reason, "same-preset");
  assert.deepEqual(types(await s.day(date)), ["work", "personal", "sports"]);
  await s.saveDay(date);
  assert.equal((await s.setPreset(date, "trip")).reason, "only-slot");
  const d = await s.day(date);
  assert.equal(d.slots.length, 3);
  assert.equal(typeof d.savedAt, "string");
  s.close();
});
