// npm run check: the pure rules (docs/SPEC.md sections 1, 3, 5).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addItem, makeDay, localDateKey, isDateKey, addDays, dateFromKey, presetFor, dayLabel, clampText,
  migrateBackup, readBackup, backupError, makeBackup, seed, SLOT_TYPES, MAX_ITEMS, SCHEMA_VERSION,
} from "../www/js/rules.js";

const day3 = () => makeDay("2026-12-07", "weekday", ["work", "personal"]);

test("the cap: a fourth item is refused, whatever its kind", () => {
  for (const fourth of [
    { kind: "text", text: "four" },
    { kind: "chip", chipId: "c4", text: "inbox" },
    { kind: "task", taskId: "t4", text: "a parked task" },
  ]) {
    let d = day3();
    for (const item of [{ kind: "text", text: "one" }, { kind: "chip", chipId: "c1", text: "partner" }, { kind: "task", taskId: "t1", text: "pulled" }]) {
      const r = addItem(d, "personal", item);
      assert.equal(r.ok, true);
      d = r.day;
    }
    assert.equal(d.slots[1].items.length, MAX_ITEMS);
    const r = addItem(d, "personal", fourth);
    assert.deepEqual(r, { ok: false, reason: "full" });
    assert.equal(d.slots[1].items.length, 3, "the day is unchanged");
  }
});

test("addItem: pure, shaped as section 5, and refuses what is not a slot of the day", () => {
  const d = day3();
  const r = addItem(d, "work", { kind: "text", text: "  Ship   the   draft  " });
  assert.equal(d.slots[0].items.length, 0, "input not mutated");
  assert.deepEqual(Object.keys(r.item).sort(), ["done", "id", "kind", "text"]);
  assert.equal(r.item.text, "Ship the draft");
  assert.equal(addItem(d, "sports", { kind: "text", text: "x" }).reason, "no-slot");
  assert.equal(addItem(d, "work", { kind: "text", text: "   " }).reason, "empty");
  assert.equal(addItem(d, "work", { kind: "text", text: "x".repeat(200) }).item.text.length, 80);
  // S7: any category may have fixed items, so the pure rule takes a chip in any slot; store.addItem refuses a chip that
  // is not one of that category's fixed items ("no-chips" for work with none: test/store.test.js).
  assert.equal(addItem(d, "work", { kind: "chip", chipId: "p", text: "partner" }).ok, true);
  assert.equal(addItem(d, "work", { kind: "chip", text: "partner" }).reason, "bad-item", "a chip needs its id");
  const c = addItem(d, "personal", { kind: "chip", chipId: "p", text: "partner" });
  assert.equal(addItem(c.day, "personal", { kind: "chip", chipId: "p", text: "partner" }).reason, "duplicate");
});

test("makeDay: up to 4 slots; 0 while a trip day has 4 open positions", () => {
  assert.deepEqual(makeDay("2026-12-07", "trip", []).slots, []);
  assert.throws(() => makeDay("2026-12-07", "weekday", ["work", "personal", "family", "sports", "apps"]));
  assert.deepEqual(makeDay("2026-12-07", "weekday", ["work"]), {
    date: "2026-12-07", preset: "weekday", savedAt: null, slots: [{ type: "work", items: [] }], stash: {}, baseline: [],
  });
});

test("date keys are local calendar days, never toISOString", () => {
  const prev = process.env.TZ;
  try {
    for (const tz of ["Pacific/Kiritimati", "America/Los_Angeles", "Europe/Lisbon"]) {
      process.env.TZ = tz;
      const lateEvening = new Date(2026, 11, 6, 23, 30);
      const earlyMorning = new Date(2026, 11, 6, 0, 30);
      assert.equal(localDateKey(lateEvening), "2026-12-06", tz);
      assert.equal(localDateKey(earlyMorning), "2026-12-06", tz);
    }
    process.env.TZ = "Pacific/Kiritimati"; // UTC+14: toISOString would say the 5th
    const d = new Date(2026, 11, 6, 9, 0);
    assert.notEqual(d.toISOString().slice(0, 10), "2026-12-06");
    assert.equal(localDateKey(d), "2026-12-06");
    process.env.TZ = "Europe/Lisbon"; // DST end, 25 Oct 2026: a 25-hour day
    assert.equal(addDays("2026-10-25", 1), "2026-10-26");
    assert.equal(addDays("2026-03-29", 1), "2026-03-30");
    assert.equal(addDays("2026-12-31", 1), "2027-01-01");
    assert.equal(addDays("2026-03-01", -1), "2026-02-28");
  } finally {
    if (prev === undefined) delete process.env.TZ; else process.env.TZ = prev;
  }
});

test("date helpers", () => {
  assert.equal(isDateKey("2026-12-06"), true);
  assert.equal(isDateKey("2026-02-30"), false);
  assert.equal(isDateKey("2026-12-6"), false);
  assert.equal(dateFromKey("2026-12-06").getDate(), 6);
  assert.equal(presetFor("2026-12-06"), "weekend"); // a Sunday
  assert.equal(presetFor("2026-12-07"), "weekday");
  assert.equal(dayLabel("2026-12-06"), "Sun 6 Dec");
  assert.equal(clampText(" a  b ", 80), "a b");
});

test("seed follows section 3", () => {
  const s = seed();
  assert.deepEqual(s.settings.baseline.map((b) => b.label), ["no takeout", "meds", "ataraxia", "water"]);
  assert.equal(s.settings.apiKey, null);
  assert.deepEqual(s.slotTypes.map((t) => [t.id, t.name, t.hue]), [
    ["work", "Work", "#B6DB3F"], ["personal", "Personal", "#FF8F80"], ["family", "Family", "#A98BF0"],
    ["sports", "Sports", "#5AA7F2"], ["shomen", "Shōmen", "#F2503F"], ["coaching", "Coaching", "#FFC233"], ["apps", "Apps", "#3FD0AC"],
  ]);
  assert.deepEqual(s.slotTypes[1].bakedIn.map((c) => c.label), ["partner", "house", "meals", "chores", "inbox"]);
  assert.deepEqual(s.slotTypes[2].bakedIn.map((c) => c.label), ["parents", "best friends"]);
  assert.match(s.slotTypes[1].bakedIn[0].id, /^[0-9a-f-]{36}$/);
  assert.equal(SLOT_TYPES.length, 7);
});

test("backup: never the key, validated, migrated", () => {
  const s = seed();
  s.settings.apiKey = "test-key-not-real";
  const b = makeBackup({ ...s, days: [], tasks: [] });
  assert.equal(JSON.stringify(b).includes("test-key-not-real"), false);
  assert.equal("apiKey" in b.settings, false);
  assert.equal(backupError(b), null);
  assert.equal(backupError({ ...b, app: "other" }), "not a ram backup");
  assert.equal(backupError({ ...b, schemaVersion: SCHEMA_VERSION + 1 }), "made by a newer version of ram");
  assert.equal(backupError({ ...b, slotTypes: [] }), "slot types");
  // S7: a v2 backup may hold any categories (at least one live); a v1 backup still holds the seven slot types.
  assert.equal(backupError({ ...b, schemaVersion: 1, slotTypes: b.slotTypes.slice(1) }), "slot types");
  // An apiKey smuggled into a backup is dropped on read.
  const smuggled = structuredClone(b);
  smuggled.settings.apiKey = "test-key-smuggled";
  const r = readBackup(smuggled);
  assert.equal(r.ok, true);
  assert.equal(JSON.stringify(r.data).includes("test-key-smuggled"), false);
});

test("backup validation: section 5's shape and limits", () => {
  const good = () => {
    const b = makeBackup({ ...seed(), days: [makeDay("2026-12-07", "weekday", ["work", "personal"])], tasks: [] });
    b.tasks.push({ id: "t1", slot: "work", title: "Send it", who: null, why: null, due: null, transcript: "send it",
      createdAt: "2026-12-06T10:00:00.000Z", status: "parked", day: null, attempts: 0 });
    return b;
  };
  assert.equal(backupError(good()), null);
  const cases = [
    ["a type twice in a day", (b) => b.days[0].slots.push({ type: "work", items: [] })],
    ["a fourth item", (b) => { b.days[0].slots[0].items = [1, 2, 3, 4].map((i) => ({ id: `i${i}`, text: "x", done: false, kind: "text" })); }],
    ["five slots", (b) => { b.days[0].slots = ["work", "personal", "family", "sports", "apps"].map((type) => ({ type, items: [] })); }],
    ["an item over 80", (b) => { b.days[0].slots[0].items = [{ id: "i", text: "x".repeat(81), done: false, kind: "text" }]; }],
    ["a title over 80", (b) => { b.tasks[0].title = "x".repeat(81); }],
    ["a label over 24", (b) => { b.settings.baseline[0].label = "x".repeat(25); }],
    ["a chip over 24", (b) => { b.slotTypes[1].bakedIn[0].label = "x".repeat(25); }],
    ["a bad createdAt", (b) => { b.tasks[0].createdAt = "not a date"; }],
    ["a bad status", (b) => { b.tasks[0].status = "archived"; }],
    ["a bad due", (b) => { b.tasks[0].due = "Thursday"; }],
    ["an unknown slot", (b) => { b.tasks[0].slot = "garden"; }],
    ["a date twice", (b) => b.days.push(structuredClone(b.days[0]))],
    ["a bad date", (b) => { b.days[0].date = "2026-02-30"; }],
  ];
  for (const [what, spoil] of cases) {
    const b = good();
    spoil(b);
    assert.notEqual(backupError(b), null, what);
    assert.equal(readBackup(b).ok, false, what);
  }
});

test("migration mechanism: steps run in order from the backup's version to the target", () => {
  const ran = [];
  const steps = {
    2: (d) => { ran.push(2); return { ...d, two: true }; },
    3: (d) => { ran.push(3); return { ...d, three: d.two === true }; },
  };
  const out = migrateBackup({ schemaVersion: 1, x: 1 }, steps, 3);
  assert.deepEqual(ran, [2, 3]);
  assert.deepEqual(out, { schemaVersion: 3, x: 1, two: true, three: true });
  assert.deepEqual(migrateBackup({ schemaVersion: 1 }, {}, 1), { schemaVersion: 1 }, "v1 has no steps");
  assert.deepEqual(migrateBackup({ schemaVersion: 2, x: 1 }), { schemaVersion: 2, x: 1 }, "a backup at the current version is not touched");
  assert.throws(() => migrateBackup({ schemaVersion: 1 }, {}, 2), /no migration step to version 2/);
});
