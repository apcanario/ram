// npm run check: the full export of row S5 (docs/SPEC.md section 10, "Copy export", on the data of section 5).
// rules.exportText on a fixture database, then through the store: every planned day (newest first), item, chip, stash
// item, parked task, capture and baseline entry with done or not done; only planned days (rules.isPlanned); a CSV of
// every item; never the API key; and nothing in the database changes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { openStore } from "../www/js/store.js";
import { exportText, csvField, makeDay, plannedDay, SLOT_TYPES, isPlanned } from "../www/js/rules.js";

const fresh = () => openStore({ idb: new IDBFactory() });
const KEY = "test-key-not-real"; // never key-shaped: test/repo.test.js scans for that
const NOW = new Date(2026, 11, 8, 21, 5);
const task = (over = {}) => ({
  id: crypto.randomUUID(), slot: "work", title: "Send the draft", who: null, why: null, due: null,
  transcript: "send the draft", createdAt: "2026-12-06T10:00:00.000Z", status: "parked", day: null, attempts: 0, error: null, ...over,
});
const item = (text, done = false, over = {}) => ({ id: crypto.randomUUID(), text, done, kind: "text", ...over });
const BASE = [{ id: "b1", label: "tidy up" }, { id: "b2", label: "post" }];
const types = () => structuredClone(SLOT_TYPES).map((t) => ({ ...t, bakedIn: [] }));

/** A fixture database: two planned days, an untouched default, a ticks-only default, tasks in every state. */
function fixture() {
  const pulled = task({ title: "Fix the tap", slot: "personal", status: "pulled", day: "2026-12-08", createdAt: "2026-12-05T09:00:00.000Z" });
  const done = task({ title: "Book the room", slot: "work", status: "done", day: "2026-12-07", who: "Marta", createdAt: "2026-12-04T09:00:00.000Z" });
  const parked = task({ title: "Call Leo, about \"dinner\"", slot: "family", why: "his birthday", due: "2026-12-12", who: "Leo" });
  const unplaced = task({ title: "Look into the thing Tomás mentioned", slot: null, status: "unplaced", transcript: "look into the thing Tomás mentioned" });
  const pending = task({ title: "", slot: null, status: "pending", transcript: "buy new wraps for the gi" });
  const mon = { ...makeDay("2026-12-07", "weekday", ["work", "personal"]), savedAt: "2026-12-06T21:00:00.000Z",
    baseline: [{ id: "b1", label: "tidy up", done: true }, { id: "b2", label: "post", done: false }] };
  mon.slots[0].items = [item("Send the roadmap", true), { ...item("Book the room", true), kind: "task", taskId: done.id }, item("Write the review")];
  mon.slots[1].items = [item("partner", false, { kind: "chip", chipId: "c1" })];
  mon.stash = { sports: [item("Swim 2 km", false)] };
  const tue = { ...makeDay("2026-12-08", "trip", ["coaching", "personal"]), baseline: [{ id: "b1", label: "tidy up", done: false }] };
  tue.slots[0].items = [item("Pack the team kit, gloves", false)];
  tue.slots[1].items = [{ ...item("Fix the tap"), kind: "task", taskId: pulled.id }];
  const untouched = { ...plannedDay("2026-12-09", BASE) }; // Plan looked at it; nobody changed it
  const ticksOnly = plannedDay("2026-12-10", BASE);
  ticksOnly.baseline[0].done = true; // baseline ticks alone are not a plan (S4)
  const emptyPlan = { ...makeDay("2026-12-05", "weekend", ["sports"]), savedAt: "2026-12-04T20:00:00.000Z", baseline: [] };
  return {
    baseline: BASE, slotTypes: types(), days: [mon, untouched, tue, ticksOnly, emptyPlan],
    tasks: [pulled, done, parked, unplaced, pending], ids: { pulled, done, parked, unplaced, pending },
  };
}

test("S5 export: every planned day, newest first, with its items marked done or not done, chips, baseline and stash", () => {
  const f = fixture();
  const out = exportText(f, NOW);
  const heads = [...out.matchAll(/^### .* · (\d{4}-\d{2}-\d{2})$/gm)].map((m) => m[1]);
  assert.deepEqual(heads, ["2026-12-08", "2026-12-07", "2026-12-05"], "only planned days, newest first");
  assert.ok(!out.includes("2026-12-09") && !out.includes("2026-12-10"), "an untouched default (even with baseline ticks) is not listed");
  for (const d of f.days) assert.equal(heads.includes(d.date), isPlanned(d), d.date);
  for (const line of [
    "### Mon 7 Dec 2026 · 2026-12-07", "- [x] Send the roadmap", "- [x] Book the room · parked task", "- [ ] Write the review",
    "- [ ] partner · chip", "Baseline: [x] tidy up · [ ] post", "Stash (swapped out of the day):", "- Sports: [ ] Swim 2 km",
    "- [ ] Pack the team kit, gloves", "- [ ] Fix the tap · parked task", "Trip · not saved", "**Coaching**", "**Sports**\n- nothing",
  ]) assert.ok(out.includes(line), line);
  assert.match(out, /Weekday · saved 2026-12-06 \d\d:\d\d/);
  assert.match(out, /^Exported 2026-12-08 21:05\./m);
});

test("S5 export: every task with its state and dates, the unplaced and pending captures, the baseline list", () => {
  const f = fixture();
  const out = exportText(f, NOW);
  const parked = out.slice(out.indexOf("## Parked"), out.indexOf("## Unplaced captures"));
  const loose = out.slice(out.indexOf("## Unplaced captures"), out.indexOf("## Baseline list"));
  const base = out.slice(out.indexOf("## Baseline list"), out.indexOf("## Categories")); // S7: categories follow the list
  assert.match(parked, /- \[ \] Fix the tap \(pulled · created 2026-12-05 \d\d:\d\d · on 2026-12-08\)/);
  assert.match(parked, /- \[x\] Book the room \(done · created 2026-12-04 \d\d:\d\d · on 2026-12-07 · who: Marta\)/);
  assert.match(parked, /- \[ \] Call Leo, about "dinner" \(parked · created 2026-12-06 \d\d:\d\d · due 2026-12-12 · who: Leo · why: his birthday\)/);
  assert.ok(parked.includes("**Personal**") && parked.includes("**Work**") && parked.includes("**Family**"));
  assert.ok(loose.includes("Look into the thing Tomás mentioned (unplaced") && loose.includes('said: "buy new wraps for the gi"'));
  assert.ok(loose.includes("(pending · created"));
  for (const t of f.tasks) assert.ok(out.includes(`said: "${t.transcript}"`), `task ${t.status} listed`);
  assert.deepEqual(base.trim().split("\n").slice(2), ["- tidy up", "- post"]);
});

test("S5 export: a CSV of every item (date, slot, text, kind, done), quoted where it must be", () => {
  const f = fixture();
  const out = exportText(f, NOW);
  const csv = out.slice(out.indexOf("```csv\n") + 7, out.lastIndexOf("\n```"));
  const rows = csv.split("\n");
  assert.equal(rows[0], "date,slot,text,kind,done");
  assert.deepEqual(rows.slice(1), [
    '2026-12-08,Coaching,"Pack the team kit, gloves",text,no',
    "2026-12-08,Personal,Fix the tap,task,no",
    "2026-12-07,Work,Send the roadmap,text,yes",
    "2026-12-07,Work,Book the room,task,yes",
    "2026-12-07,Work,Write the review,text,no",
    "2026-12-07,Personal,partner,chip,no",
    "2026-12-07,Sports (stash),Swim 2 km,text,no",
  ]);
  const items = f.days.filter(isPlanned).flatMap((d) => [...d.slots.flatMap((s) => s.items), ...Object.values(d.stash).flat()]);
  assert.equal(rows.length - 1, items.length, "one row per item, stash included");
  assert.equal(csvField('say "hi", now'), '"say ""hi"", now"');
  assert.equal(csvField("two\nlines"), '"two\nlines"');
  assert.equal(csvField("plain"), "plain");
});

test("S5 export: no apiKey, ever, even when one is handed in; the input is not changed", () => {
  const f = fixture();
  const before = structuredClone(f);
  const out = exportText({ ...f, apiKey: KEY, settings: { apiKey: KEY, baseline: BASE } }, NOW);
  assert.ok(!out.includes(KEY) && !/apiKey/i.test(out) && !/sk-ant-/.test(out));
  assert.deepEqual(f, before, "a pure read");
  const empty = exportText({}, NOW);
  assert.ok(empty.includes("No planned days.") && empty.includes("Nothing parked.") && empty.includes("None.") && empty.includes("date,slot,text,kind,done"));
});

test("S5 export through the store: the key is set, never in the text; nothing in the database changes", async () => {
  const s = await fresh();
  await s.setApiKey(KEY);
  const f = fixture();
  await s.setBaseline(BASE);
  for (const d of f.days) assert.deepEqual(await s.putDay(d), { ok: true });
  for (const t of f.tasks) await s.putTask(t);
  const snap = async () => ({ backup: { ...(await s.exportBackup(NOW)) }, key: await s.apiKey(), meta: await s.meta(),
    shown: await s._read(["meta"], (tx) => new Promise((r) => { tx.objectStore("meta").get("shown").onsuccess = (e) => r(e.target.result ?? null); })) });
  const before = await snap();
  const out = await s.exportText(NOW);
  assert.deepEqual(await snap(), before, "no state move: days, tasks, settings and meta as they were");
  assert.ok(!out.includes(KEY) && !/apiKey/i.test(out));
  assert.ok(out.includes("- [x] Send the roadmap") && out.includes("- [ ] Write the review") && out.includes("Call Leo, about"));
  assert.ok(!out.includes("2026-12-09"), "the untouched default is left out");
  s.close();
});

test("S5 export (review minors 1 and 2): a transcript with line breaks stays on one line; backticks in an item cannot close the CSV fence", () => {
  const t = task({ title: "Buy wraps", transcript: "buy wraps,\n\n for the gi" });
  const d = { ...makeDay("2026-12-07", "weekday", ["work"]), savedAt: "2026-12-06T21:00:00.000Z" };
  d.slots[0].items = [item("=SUM(A1) ```"), item("plain")];
  const out = exportText({ baseline: BASE, slotTypes: types(), days: [d], tasks: [t] }, NOW);
  assert.ok(out.includes('  said: "buy wraps, for the gi"'));
  const open = out.indexOf("````csv\n");
  assert.ok(open > 0, "a four-backtick fence");
  const close = out.indexOf("\n````\n", open);
  assert.ok(close > open && out.slice(open, close).includes("=SUM(A1) ```"), "the item sits inside the fence");
  assert.ok(exportText({}, NOW).includes("```csv\n"), "three backticks when nothing needs more");
});
