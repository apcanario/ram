// RA-13: only a new user gets the list of today's app. A phone that has ram already keeps its own list, ticks and history: after an update,
// after a backup is restored, and after an import on another phone. All words of the "old" phone are invented; the database that the first
// version of ram truly wrote is in test/data/ (v1-new, and the scenes in which the code of the record writes and this code reads).
import { test } from "node:test";
import assert from "node:assert/strict";
import { IDBFactory } from "fake-indexeddb";
import { openStore } from "../www/js/store.js";
import { seed, SLOT_TYPES } from "../www/js/rules.js";
import { dump, load } from "./data/parts.js";

const NEW = ["plants", "tidy up", "read", "post"];
const words = (list) => list.map((c) => c.label);
const AT = new Date("2026-12-09T12:00:00Z");

/** The list as an earlier version wrote it at its first start (four words, never touched), and what a person made of it. */
const FIRST = ["sweep", "lamp oil", "feed the cat", "sketch"].map((label, i) => ({ id: `first-${i + 1}`, label }));
const LISTS = {
  "never touched": FIRST,
  "changed": [{ ...FIRST[2], label: "feed both cats" }, FIRST[0], { id: "own-1", label: "chess" }, { id: "own-2", label: "read" }, { id: "own-3", label: "bins" }],
  "empty": [],
};
const tickedDay = (date, list, done, more = {}) => ({
  date, preset: "weekday", savedAt: "2026-12-01T20:00:00.000Z",
  slots: [{ type: "work", items: [{ id: `${date}-a`, text: "Call the printer", done: true, kind: "text" }, { id: `${date}-b`, text: "Send notes", done: false, kind: "text" }] }],
  stash: {}, baseline: list.map((c, i) => ({ ...c, done: done.includes(i) })), ...more,
});

/** The rows of a phone that ram has been on since December, as the old code left them: written past the store, with no code of today. */
function phone(version, list) {
  const v2 = (o, more) => (version === 2 ? { ...o, ...more } : o);
  const days = [tickedDay("2026-12-05", FIRST, [0, 3]), tickedDay("2026-12-07", FIRST, [1]), tickedDay("2026-12-08", list, [0, 2]), tickedDay("2026-12-09", list, [1])];
  const types = SLOT_TYPES.map(({ id, name, hue, bakedIn, description }, order) => v2({ id, name, hue, bakedIn: bakedIn.map((label, i) => ({ id: `${id}-${i}`, label })) }, { description, order, deleted: false }));
  const tasks = [v2({ id: "t1", slot: "work", title: "Order paper", who: null, why: null, due: null, transcript: "order paper", createdAt: "2026-12-06T10:00:00.000Z", status: "parked", day: null, attempts: 0 }, { error: null })];
  const store = (name, keyPath, rows, indexes = []) => ({ name, keyPath, auto: false, indexes, rows });
  return { version, stores: [
    store("days", "date", days.map((d) => [d.date, d])),
    store("meta", null, [["meta", { schemaVersion: version }], ["shown", { date: "2026-12-09" }]]),
    store("settings", null, [["settings", { apiKey: "invented-key", baseline: list }]]),
    store("slotTypes", "id", types.map((t) => [t.id, t])),
    store("tasks", "id", tasks.map((t) => [t.id, t]), [{ name: "status", keyPath: "status", unique: false, multi: false }]),
  ] };
}
const rows = (d, name) => d.stores.find((s) => s.name === name).rows;
const old = async (version, list) => { const idb = new IDBFactory(); await load(idb, "ram", phone(version, list)); return idb; };

/** The next days on that phone: they show its own list, with the same ids, and the days before stay as they were. */
async function nextDays(s, list, before) {
  assert.deepEqual((await s.showToday("2026-12-09")).baseline, before.find((d) => d.date === "2026-12-09").baseline, "today's ticks");
  const next = await s.showToday("2026-12-10");
  assert.deepEqual(next.baseline, list.map((c) => ({ ...c, done: false })), "the next day has the phone's own list");
  assert.deepEqual((await s.planDay("2026-12-11")).baseline, list.map((c) => ({ ...c, done: false })), "a day that is planned too");
  assert.deepEqual((await s.days()).filter((d) => d.date <= "2026-12-09"), before, "history");
}

test("RA-13: a new user starts with the new list, on its first day too", async () => {
  assert.deepEqual(words(seed().settings.baseline), NEW);
  const s = await openStore({ idb: new IDBFactory() });
  assert.deepEqual(words(await s.baseline()), NEW);
  assert.deepEqual((await s.showToday("2026-12-09")).baseline.map((c) => [c.label, c.done]), NEW.map((w) => [w, false]));
  assert.equal(new Set((await s.baseline()).map((c) => c.id)).size, 4, "each its own id");
  s.close();
});

for (const version of [1, 2]) for (const [name, list] of Object.entries(LISTS)) {
  const who = `a phone of schema ${version}, its list ${name}`;

  test(`RA-13: ${who}: an update changes no label, id, tick or past day`, async () => {
    const idb = await old(version, list), before = await dump(idb, "ram");
    for (let start = 0; start < 2; start++) { // the first start after the update, and one more
      const s = await openStore({ idb });
      assert.deepEqual(await s.baseline(), list);
      s.close();
      const after = await dump(idb, "ram");
      assert.equal(after.version, 2);
      for (const store of ["settings", "days"]) assert.deepEqual(rows(after, store), rows(before, store), store); // letter for letter, the key too
    }
    const s = await openStore({ idb });
    await nextDays(s, list, rows(before, "days").map(([, d]) => d));
    s.close();
  });

  test(`RA-13: ${who}: its backup, restored on that phone and imported on a new one, brings the same list, ticks and days`, async () => {
    const p = phone(version, list), before = rows(p, "days").map(([, d]) => d);
    // the backup as the version of that time wrote it: from the rows, not through the code of today
    const backup = JSON.stringify({ app: "ram", schemaVersion: version, exportedAt: "2026-12-09T12:00:00.000Z", settings: { baseline: list },
      slotTypes: rows(p, "slotTypes").map(([, t]) => t), days: before, tasks: rows(p, "tasks").map(([, t]) => t) });

    const same = await openStore({ idb: await old(version, list) });
    await same.setBaseline([{ id: "later", label: "changed after the backup" }]);
    assert.deepEqual(await same.importBackup(backup), { ok: true });

    const fresh = await openStore({ idb: new IDBFactory() });
    await fresh.showToday("2026-12-09"); // the new phone has shown its first day, with the list of a new user
    assert.deepEqual(words(await fresh.baseline()), NEW);
    assert.deepEqual(await fresh.importBackup(backup), { ok: true });

    for (const s of [same, fresh]) {
      assert.deepEqual(await s.baseline(), list);
      assert.deepEqual(await s.days(), before);
      const out = JSON.parse(await s.exportJSON(AT));
      assert.deepEqual([out.settings.baseline, out.days], [list, before], "a new backup says the same");
      await nextDays(s, list, before);
      s.close();
    }
  });
}

test("RA-13: a phone whose row of settings is gone gets no list that it never had", async () => {
  const p = phone(2, FIRST);
  rows(p, "settings").length = 0;
  const idb = new IDBFactory();
  await load(idb, "ram", p);
  const s = await openStore({ idb });
  assert.deepEqual(await s.baseline(), []);
  assert.deepEqual((await s.day("2026-12-08")).baseline, FIRST.map((c, i) => ({ ...c, done: i === 0 || i === 2 })));
  s.close();
});
