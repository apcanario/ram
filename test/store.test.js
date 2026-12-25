// npm run check: the store over a fake IndexedDB (docs/SPEC.md section 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { IDBFactory } from "fake-indexeddb";
import { openStore, Store, UPGRADE_STEPS } from "../www/js/store.js";
import { makeDay, SCHEMA_VERSION, TASK_FIELDS } from "../www/js/rules.js";

const fresh = () => openStore({ idb: new IDBFactory() });
const KEY = "test-key-not-real"; // never key-shaped: test/repo.test.js scans for that
const task = (over = {}) => ({
  id: crypto.randomUUID(), slot: "work", title: "Send the draft", who: null, why: null, due: null,
  transcript: "send the draft", createdAt: "2026-12-06T10:00:00.000Z", status: "parked", day: null, attempts: 0, error: null, ...over,
});

test("a new database has the five stores of section 5, seeded, at schemaVersion 2 (S7; 1 until S6)", async () => {
  const s = await fresh();
  assert.deepEqual([...s.db.objectStoreNames].sort(), ["days", "meta", "settings", "slotTypes", "tasks"]);
  assert.deepEqual(await s.meta(), { schemaVersion: 2 });
  assert.equal(SCHEMA_VERSION, 2);
  assert.equal((await s.slotTypes()).length, 7);
  for (const [i, t] of (await s.categories()).entries()) {
    assert.deepEqual(Object.keys(t).sort(), ["bakedIn", "deleted", "description", "hue", "id", "name", "order"]);
    assert.equal(t.order, i);
    assert.equal(t.deleted, false);
  }
  assert.deepEqual((await s.baseline()).map((b) => b.label), ["no takeout", "meds", "ataraxia", "water"]);
  assert.equal(await s.apiKey(), null);
  const settings = await s._read(["settings"], (tx) => new Promise((r) => { tx.objectStore("settings").get("settings").onsuccess = (e) => r(e.target.result); }));
  assert.deepEqual(Object.keys(settings).sort(), ["apiKey", "baseline"]);
  s.close();
});

test("the cap through the store: typing, a chip and a parked task each refused at 3", async () => {
  const s = await fresh();
  const chips = (await s.slotTypes()).find((t) => t.id === "personal").bakedIn;
  const parked = [0, 1, 2, 3].map(() => task({ slot: "personal" }));
  for (const t of parked) await s.putTask(t);
  const entries = [
    (i) => ({ kind: "text", text: `typed ${i}` }),
    (i) => ({ kind: "chip", chipId: chips[i].id, text: chips[i].label }),
    (i) => ({ kind: "task", taskId: parked[i].id }),
  ];
  for (const [n, make] of entries.entries()) {
    const date = `2026-12-1${n}`;
    assert.deepEqual(await s.putDay(makeDay(date, "weekday", ["personal"])), { ok: true });
    // Fill to three with another kind, then try a fourth of this kind.
    for (let i = 0; i < 3; i++) {
      const r = await s.addItem(date, "personal", n === 0 ? { kind: "chip", chipId: chips[i].id, text: chips[i].label } : { kind: "text", text: `f${i}` });
      assert.equal(r.ok, true);
    }
    const r = await s.addItem(date, "personal", make(3));
    assert.deepEqual(r, { ok: false, reason: "full" }, `kind ${n}`);
    assert.equal((await s.day(date)).slots[0].items.length, 3);
  }
  assert.equal((await s.task(parked[3].id)).status, "parked", "a refused pull leaves the task parked");
  s.close();
});

test("the cap through putDay: a whole day over the cap or the shape of section 5 is refused", async () => {
  const s = await fresh();
  const item = (i) => ({ id: `i${i}`, text: `item ${i}`, done: false, kind: "text" });
  const over = makeDay("2026-12-07", "weekday", ["work"]);
  over.slots[0].items = [1, 2, 3, 4].map(item);
  assert.deepEqual(await s.putDay(over), { ok: false, reason: "day 2026-12-07 work over the cap" });
  assert.equal(await s.day("2026-12-07"), undefined, "nothing written");
  const twice = makeDay("2026-12-07", "weekday", ["work"]);
  twice.slots.push({ type: "work", items: [] });
  assert.equal((await s.putDay(twice)).ok, false);
  const five = makeDay("2026-12-07", "trip", []);
  five.slots = ["work", "personal", "family", "sports", "apps"].map((type) => ({ type, items: [] }));
  assert.equal((await s.putDay(five)).ok, false);
  const full = makeDay("2026-12-07", "weekday", ["work"]);
  full.slots[0].items = [1, 2, 3].map(item);
  assert.deepEqual(await s.putDay(full), { ok: true });
  s.close();
});

test("chip items only from personal and family's own baked-in list", async () => {
  const s = await fresh();
  await s.putDay(makeDay("2026-12-07", "weekday", ["work", "personal"]));
  assert.equal((await s.addItem("2026-12-07", "work", { kind: "chip", chipId: "x", text: "z" })).reason, "no-chips");
  assert.equal((await s.addItem("2026-12-07", "personal", { kind: "chip", chipId: "nope", text: "z" })).reason, "no-such-chip");
  s.close();
});

test("pulling a parked task makes it a task item and the task pulled, at once", async () => {
  const s = await fresh();
  const t = task({ title: "Call the venue" });
  await s.putTask(t);
  await s.putDay(makeDay("2026-12-07", "weekday", ["work"]));
  const r = await s.addItem("2026-12-07", "work", { kind: "task", taskId: t.id });
  assert.equal(r.ok, true);
  assert.deepEqual(r.item, { id: r.item.id, text: "Call the venue", done: false, kind: "task", taskId: t.id });
  const after = await s.task(t.id);
  assert.equal(after.status, "pulled");
  assert.equal(after.day, "2026-12-07");
  assert.equal((await s.addItem("2026-12-07", "work", { kind: "task", taskId: t.id })).reason, "not-parked");
  assert.equal((await s.addItem("2026-12-08", "work", { kind: "text", text: "x" })).reason, "no-day");
  s.close();
});

test("export never contains the API key", async () => {
  const s = await fresh();
  await s.setApiKey(KEY);
  assert.equal(await s.apiKey(), KEY);
  const json = await s.exportJSON();
  assert.equal(json.includes(KEY), false);
  assert.equal(json.includes("apiKey"), false);
  const b = JSON.parse(json);
  assert.deepEqual(Object.keys(b).sort(), ["app", "days", "exportedAt", "schemaVersion", "settings", "slotTypes", "tasks"]);
  assert.deepEqual(Object.keys(b.settings), ["baseline"]);
  s.close();
});

test("import round trip: everything replaced, the key kept", async () => {
  const a = await fresh();
  await a.setBaseline([{ id: "b1", label: "stretch" }, { id: "b2", label: "water" }]);
  const types = await a.slotTypes();
  await a.setBakedIn("family", [...types.find((t) => t.id === "family").bakedIn, { id: "c9", label: "Tomás" }]);
  await a.putTask(task({ slot: "shomen", title: "Order SHŌMEN samples" }));
  await a.putTask(task({ slot: null, status: "unplaced", title: "Something unplaced" }));
  await a.putDay(makeDay("2026-12-07", "weekday", ["work", "personal"]));
  await a.addItem("2026-12-07", "work", { kind: "text", text: "Ship it" });
  const backup = await a.exportJSON(new Date("2026-12-06T12:00:00Z"));

  const b = await fresh();
  await b.setApiKey(KEY);
  await b.putTask(task({ title: "Only on phone B" }));
  const r = await b.importBackup(backup);
  assert.deepEqual(r, { ok: true });
  assert.equal(await b.apiKey(), KEY, "import never overwrites the key");
  assert.equal(await b.exportJSON(new Date("2026-12-06T12:00:00Z")), backup, "same data out as in");
  assert.equal((await b.tasks()).some((t) => t.title === "Only on phone B"), false);
  for (const t of await b.tasks()) assert.deepEqual(Object.keys(t), TASK_FIELDS);

  // A key inside a pasted backup is ignored.
  const withKey = JSON.parse(backup);
  withKey.settings.apiKey = "test-key-from-backup";
  await b.importBackup(withKey);
  assert.equal(await b.apiKey(), KEY);

  // S7: categories can be renamed and recoloured, so a v2 paste keeps a new name and one of the seven hues; a hue that
  // is not one of the seven is refused (until S7 section 3 fixed both, and a paste took them from section 3).
  const recoloured = JSON.parse(backup);
  const w = recoloured.slotTypes.find((t) => t.id === "work");
  w.name = "Job";
  w.hue = "#888888";
  assert.equal((await b.importBackup(recoloured)).ok, false, "a hue outside the seven");
  w.hue = "#3FD0AC";
  await b.importBackup(recoloured);
  const work = (await b.slotTypes()).find((t) => t.id === "work");
  assert.deepEqual([work.name, work.hue], ["Job", "#3FD0AC"]);
  await b.importBackup(backup);

  // A bad paste changes nothing.
  assert.equal((await b.importBackup("not json")).ok, false);
  assert.equal((await b.importBackup({ ...JSON.parse(backup), schemaVersion: 3 })).ok, false);
  assert.equal(await b.exportJSON(new Date("2026-12-06T12:00:00Z")), backup);
  a.close(); b.close();
});

test("the demo seed is a valid backup with invented names and parked tasks in every slot type", async () => {
  const seed = JSON.parse(readFileSync(new URL("../tools/seed-demo.json", import.meta.url), "utf8"));
  const r = Store.check(seed);
  assert.equal(r.ok, true, r.reason);
  const slots = new Set(seed.tasks.filter((t) => t.status === "parked").map((t) => t.slot));
  assert.deepEqual([...slots].sort(), ["apps", "coaching", "family", "personal", "shomen", "sports", "work"]);
  assert.ok(seed.tasks.some((t) => t.status === "unplaced"));
});

test("migration mechanism: onupgradeneeded runs one step per version and keeps the data", async () => {
  const idb = new IDBFactory();
  const v1 = await openStore({ idb, name: "m", version: 1 });
  await v1.setBaseline([{ id: "b1", label: "meds" }]);
  v1.close();
  const ran = [];
  const steps = {
    ...UPGRADE_STEPS,
    2(db) { ran.push(2); db.createObjectStore("extra2"); },
    3(db, tx) { ran.push(3); tx.objectStore("extra2").put("three", "k"); },
  };
  const v3 = await openStore({ idb, name: "m", version: 3, steps });
  assert.deepEqual(ran, [2, 3]);
  assert.deepEqual(await v3.meta(), { schemaVersion: 3 });
  assert.deepEqual((await v3.baseline()).map((b) => b.label), ["meds"]);
  v3.close();
  await assert.rejects(openStore({ idb, name: "m", version: 4, steps }));
});

test("baseline and fixed items: limits; fixed items for any live category (S7: until then personal and family only)", async () => {
  const s = await fresh();
  const stored = await s.setBaseline([{ id: "a", label: "x".repeat(40) }, { id: "b", label: "   " }]);
  assert.deepEqual(stored, [{ id: "a", label: "x".repeat(24) }]);
  assert.deepEqual(await s.setBakedIn("work", [{ id: "w1", label: "standup" }]), [{ id: "w1", label: "standup" }]);
  await assert.rejects(s.setBakedIn("garden", []), "not a category");
  s.close();
});

test("the browser closed the connection (a full disk does that): the next calls open it again, once; a closed store stays closed", async () => {
  const s = await fresh();
  s.db.close();
  const [a, b] = await Promise.all([s.capture("one"), s.capture("two")]);
  assert.deepEqual((await s.tasks()).map((t) => t.id).sort(), [a.id, b.id].sort());
  s.db.close();
  assert.equal((await s.tasks()).length, 2);
  s.open = () => Promise.reject(new Error("no room"));
  let said = 0;
  s.refused = () => { said++; };
  s.db.close();
  await assert.rejects(s.setBaseline([]), { name: "InvalidStateError" });
  assert.equal(said, 1);
  const t = await fresh();
  t.close();
  await assert.rejects(t.tasks(), { name: "InvalidStateError" });
});

// ---- RAM-9, backlog 32: the draft ----
const metaRows = (s) => s._read(["meta"], async (tx) => { const os = tx.objectStore("meta"), all = (q) => new Promise((ok) => { q.onsuccess = () => ok(q.result); }); const k = await all(os.getAllKeys()), v = await all(os.getAll()); return Object.fromEntries(k.map((x, i) => [x, v[i]])); });

test("the draft: a row of meta of its own, that the next page takes; in no backup and no export", async () => {
  const idb = new IDBFactory(), a = await openStore({ idb }), b = await openStore({ idb });
  await a.keepDraft({ at: 1, capture: "Order seeds" });
  assert.deepEqual(await a.meta(), { schemaVersion: 2 }, "the version stays");
  assert.ok(!(await a.exportJSON()).includes("Order seeds") && !(await a.exportText()).includes("Order seeds"));
  assert.deepEqual(await a.drafts(), [], "its own one is not one that is left");
  const [key] = await b.drafts();
  const took = await Promise.all([b.takeDraft(key), (await openStore({ idb })).takeDraft(key)]);
  assert.deepEqual(took, [{ at: 1, capture: "Order seeds" }, null], "one page takes it");
  assert.deepEqual(Object.keys(await metaRows(b)).sort(), [b.draftKey, "meta"].sort());
  await b.keepDraft(null);
  assert.deepEqual(Object.keys(await metaRows(b)), ["meta"]);
  await a.keepDraft({ at: 5, capture: "older" }); await b.keepDraft({ at: 9, capture: "newer" });
  const c = await openStore({ idb });
  assert.deepEqual(await c.drafts(), [b.draftKey, a.draftKey], "the newest first");
});

test("the draft: a write that is cut off leaves it and the notes as they were, and a note has the id that the draft has", async () => {
  const s = await fresh(), draft = { at: 1, leaving: [{ id: "n1", text: "Order seeds" }], labels: { "baseline-list": "walk" } };
  await s.keepDraft(draft);
  const before = await metaRows(s), run = s.base.run;
  s.base.run = (names, mode, fn) => run(names, mode, async (tx) => { await fn(tx); throw new DOMException("no room", "QuotaExceededError"); });
  await assert.rejects(s.capture("Order seeds", new Date(), null, "n1"), { name: "QuotaExceededError" });
  await assert.rejects(s.keepDraft({ at: 2, capture: "Order" }), { name: "QuotaExceededError" });
  await assert.rejects(s.takeDraft(s.draftKey), { name: "QuotaExceededError" });
  s.base.run = run;
  assert.deepEqual([await metaRows(s), await s.tasks()], [before, []]);
  await s.capture("Order seeds", new Date(), null, "n1");
  assert.equal((await s.task("n1")).transcript, "Order seeds");
});
