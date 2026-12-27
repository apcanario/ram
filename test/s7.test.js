// npm run check, row S7 (docs/SPEC.md as changed by S7: sections 1, 3 to 11): the capture request pinned to the shape
// the docs give, the recorded replies, the error kept on a note that was not filed, the seeded prompt, the v1 → v2
// migration, categories, fixed items for any category, edit and delete with Undo, and the Play screens' fixture.
// Never a live call, never a key: "KEY" and the key below are placeholders, and test/repo.test.js scans for real ones.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { IDBFactory } from "fake-indexeddb";
import { openStore, Store, UPGRADE_STEPS } from "../www/js/store.js";
import {
  parseRequest, parseHeaders, parseSchema, systemPrompt, readOutcome, readParse, applyOutcome, makePending, replyError, errorLine,
  seed, makeDay, plannedDay, defaultTypes, isPlanned, previousDay, liveIds, liveCategories, sheetHeader, fullLine, pickerTiles,
  parkedGroups, exportText, readBackup, SLOT_TYPES, HUES, API_URL, BASELINE, MAX_ATTEMPTS, UNDO_MS, categoryLine, mergeLabels,
} from "../www/js/rules.js";
import { parseNote } from "../www/js/haiku.js";
import { makeFiler } from "../www/js/filing.js";

const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), "utf8"));
const REPLIES = read("./fixtures/s7-replies.json");
const PINNED = read("./fixtures/s7-request.json");
const SPEC = readFileSync(new URL("../docs/SPEC.md", import.meta.url), "utf8");
const KEY = "test-key-not-real";
const TODAY = "2026-12-06"; // a Sunday
const fresh = () => openStore({ idb: new IDBFactory() });
const task = (over = {}) => ({
  id: crypto.randomUUID(), slot: "work", title: "Send the draft", who: null, why: null, due: null, transcript: "send the draft",
  createdAt: "2026-12-06T10:00:00.000Z", status: "parked", day: null, attempts: 0, error: null, ...over,
});

/** A fetch answering from one recorded reply (or a throw for "network"). */
function replying(name, seen = []) {
  return (url, init) => {
    seen.push({ url, init });
    if (name === "network") return Promise.reject(new TypeError("Failed to fetch"));
    const f = REPLIES[name];
    return Promise.resolve({ status: f.status, ok: f.status < 300, json: async () => structuredClone(f.body) });
  };
}

// ---- A1: the request ----

test("S7 A1: the request is pinned to the documented shape, body and headers, nothing more", async () => {
  const types = seed(() => "x").slotTypes;
  assert.deepEqual(parseRequest("buying cat food", TODAY, types), PINNED.body);
  assert.deepEqual(parseHeaders("KEY"), PINNED.headers);
  assert.equal(API_URL, PINNED.url);
  // Every keyword, by hand, as read on platform.claude.com on 6 Dec 2026 (docs/archive/2026-12-06-S7-build.md).
  const b = PINNED.body;
  assert.deepEqual(Object.keys(b).sort(), ["max_tokens", "messages", "model", "output_config", "system", "thinking"]);
  assert.equal(b.model, "claude-haiku-5-5");
  assert.equal(b.max_tokens, 300);
  assert.deepEqual(b.thinking, { type: "disabled" }); // Haiku 5.5 accepts it at its default effort; thinking counts toward max_tokens
  assert.equal(typeof b.system, "string");
  assert.deepEqual(b.messages, [{ role: "user", content: "buying cat food" }]);
  assert.deepEqual(Object.keys(b.output_config), ["format"]);
  assert.deepEqual(Object.keys(b.output_config.format), ["type", "schema"]);
  assert.equal(b.output_config.format.type, "json_schema");
  const s = b.output_config.format.schema;
  assert.deepEqual(s, {
    type: "object",
    properties: {
      title: { type: "string" },
      slot: { enum: ["work", "personal", "family", "sports", "shomen", "coaching", "apps", null] },
      who: { type: ["string", "null"] },
      why: { type: ["string", "null"] },
      due: { type: ["string", "null"] },
    },
    required: ["title", "slot", "who", "why", "due"],
    additionalProperties: false,
  });
  // The structured-outputs limits: no constraint keywords it refuses, at most 16 union-type parameters, no oneOf or not.
  const json = JSON.stringify(s);
  for (const k of ["minLength", "maxLength", "minimum", "maximum", "oneOf", "\"not\"", "pattern", "format"]) assert.equal(json.includes(k), false, k);
  assert.equal("type" in s.properties.slot, false, "the slot enum carries no type array beside it");
  // No sampling parameters (a 400 on version 2026-10-21), no beta header, no workspace header, nothing logged.
  for (const k of ["temperature", "top_p", "top_k", "output_format"]) assert.equal(k in b, false, k);
  assert.deepEqual(Object.keys(PINNED.headers).sort(), ["anthropic-dangerous-direct-browser-access", "anthropic-version", "authorization", "content-type"]);
  // parseNote sends exactly that.
  const seen = [];
  await parseNote({ key: KEY, transcript: "buying cat food", today: TODAY, slotTypes: types, fetchFn: replying("200-placed", seen) });
  assert.equal(seen[0].url, API_URL);
  assert.equal(seen[0].init.method, "POST");
  assert.deepEqual(JSON.parse(seen[0].init.body), PINNED.body);
  assert.deepEqual(seen[0].init.headers, parseHeaders(KEY));
});

test("S7 A1: each recorded reply gives its outcome (200 placed, 200 slot null, 400 and 404 silent with their error)", () => {
  const ids = liveIds(SLOT_TYPES);
  const said = "buying cat food";
  const r200 = readOutcome(200, REPLIES["200-placed"].body, said, ids);
  assert.deepEqual(r200, { outcome: "placed", fields: { title: "Buy cat food", slot: "personal", who: null, why: null, due: null } });
  const rNull = readOutcome(200, REPLIES["200-slot-null"].body, said, ids);
  assert.equal(rNull.outcome, "unplaced");
  assert.equal(rNull.silent, undefined, "a 200 that fits no slot gets the \"Couldn't place this\" toast, not the silent path");
  assert.equal(rNull.error, undefined, "and keeps no error: it was filed, to Unfiltered");
  const r400 = readOutcome(400, REPLIES["400-invalid-request"].body, said, ids);
  assert.equal(r400.outcome, "unplaced");
  assert.equal(r400.silent, true);
  assert.equal(r400.fields.title, said);
  assert.deepEqual(r400.error, { kind: "http", status: 400, type: "invalid_request_error", message: REPLIES["400-invalid-request"].body.error.message.slice(0, 200) });
  const r404 = readOutcome(404, REPLIES["404-not-found"].body, said, ids);
  assert.deepEqual([r404.outcome, r404.silent, r404.error.status, r404.error.type], ["unplaced", true, 404, "not_found_error"]);
  assert.equal(errorLine(r400.error).startsWith("Not filed: 400 · invalid_request_error · This API key is not scoped"), true);
  assert.equal(errorLine(r404.error), "Not filed: 404 · not_found_error · Workspace `00000000-0000-0000-0000-000000000000` not found.");
  assert.equal(errorLine({ kind: "tries" }), "Not filed: 3 tries, no reply");
  assert.equal(errorLine({ kind: "http", status: 418, type: null, message: null }), "Not filed: 418");
  assert.equal(errorLine(null), "");
});

// ---- A2: nothing fails unseen ----

async function filerWith(reply, { online = true } = {}) {
  const store = await fresh();
  await store.setApiKey(KEY);
  const toasts = [];
  const env = { reply, online };
  const filer = makeFiler({ store, native: () => true, online: () => env.online, fetchFn: (u, i) => replying(env.reply)(u, i), toast: (t) => toasts.push(t), now: () => new Date(2026, 11, 6, 10) });
  return { store, filer, toasts, env };
}

test("S7 A2: a note sent to Unfiltered by the silent path keeps its error, never a header or the key; no toast", async () => {
  for (const [reply, status, type] of [["400-invalid-request", 400, "invalid_request_error"], ["404-not-found", 404, "not_found_error"]]) {
    const { store, filer, toasts } = await filerWith(reply);
    const t = await filer.capture("buying cat food");
    const kept = await store.task(t.id);
    assert.equal(kept.status, "unplaced", reply);
    assert.deepEqual([kept.error.kind, kept.error.status, kept.error.type], ["http", status, type]);
    assert.equal(toasts.length, 0, `${reply}: still no toast`);
    const all = JSON.stringify(kept);
    assert.equal(all.includes(KEY), false);
    assert.equal(/authorization|bearer|anthropic-version|x-api-key/i.test(all), false, "no header");
    // Copy backup and Copy export carry it.
    assert.match(await store.exportJSON(), /"invalid_request_error"|"not_found_error"/);
    assert.match(await store.exportText(), new RegExp(`not filed: ${status} · ${type}`));
    store.close();
  }
  // A message holding a key-shaped string or the key itself: cut out.
  const shaped = ["sk", "ant", "fixture0"].join("-"); // built here, so no key-shaped string is written in the repo
  const e = replyError(400, { type: "error", error: { type: "invalid_request_error", message: `bad key ${KEY} and ${shaped}` } }, KEY);
  assert.equal(e.message, "bad key [key] and [key]");
  assert.equal(replyError(400, { error: { type: "x", message: "y".repeat(500) } }).message.length, 200);
  assert.deepEqual(replyError(502, null), { kind: "http", status: 502, type: null, message: null });
});

test("S7 A2: three failed attempts: Unfiltered with \"Not filed: 3 tries, no reply\"; a filed note keeps no error", async () => {
  const { store, filer, env } = await filerWith("network");
  const t = await filer.capture("buying cat food");
  assert.equal((await store.task(t.id)).status, "pending");
  for (let i = 0; i < MAX_ATTEMPTS; i++) await filer.retry();
  const kept = await store.task(t.id);
  assert.equal(kept.status, "unplaced");
  assert.deepEqual(kept.error, { kind: "tries" });
  assert.equal(errorLine(kept.error), "Not filed: 3 tries, no reply");
  assert.equal(JSON.stringify(kept).includes(KEY), false);
  env.reply = "200-placed";
  const ok = await filer.capture("buying cat food");
  assert.equal((await store.task(ok.id)).error, null);
  store.close();
  // rules: applyOutcome writes it, readOutcome never puts one on a retry.
  let p = makePending("x", new Date(), () => "t");
  for (let i = 0; i < MAX_ATTEMPTS; i++) p = applyOutcome(p, readOutcome("network", null, "x"));
  assert.deepEqual([p.status, p.error], ["unplaced", { kind: "tries" }]);
});

// ---- A3: the prompt, seeded ----

test("S7 A3: the seeded prompt: personal's description and the imperative title rule, as SPEC 8.3 writes them", () => {
  const types = seed().slotTypes;
  const p = systemPrompt(TODAY, types);
  assert.match(p, /^- personal, Personal: partner, home, pets, shopping, errands, meals, chores, admin, inbox\. Fixed items: partner, house, meals, chores, inbox$/m);
  assert.match(p, /^- title: the task in at most 60 characters as an instruction starting with a verb in the imperative \(Buy, Call, Book\), otherwise in the speaker's words\.$/m);
  assert.ok(SPEC.includes("partner, home, pets, shopping, errands, meals, chores, admin, inbox"));
  assert.equal(SLOT_TYPES.find((t) => t.id === "personal").description, "partner, home, pets, shopping, errands, meals, chores, admin, inbox");
  for (const t of SLOT_TYPES) assert.ok(t.description.length <= 80 && SPEC.includes(`| ${t.id} | ${t.name} |`), t.id);
  assert.equal(categoryLine({ id: "x1", name: "Garden", description: "", bakedIn: [] }), "- x1, Garden.");
  assert.equal(categoryLine({ id: "x1", name: "Garden", description: "the garden.", bakedIn: [{ id: "a", label: "water" }] }), "- x1, Garden: the garden. Fixed items: water");
});

// ---- B4: v1 → v2 ----

test("S7 B4: a v1 database opens under schemaVersion 2 with nothing lost; tasks gain error, slot types description, order, deleted", async () => {
  const idb = new IDBFactory();
  const v1 = await openStore({ idb, name: "phone", version: 1, steps: { 1: UPGRADE_STEPS[1] } });
  assert.deepEqual(await v1.meta(), { schemaVersion: 1 });
  const v1types = await v1.slotTypes();
  assert.deepEqual(Object.keys(v1types[0]).sort(), ["bakedIn", "hue", "id", "name"], "S1's rows");
  const fam = v1types.find((t) => t.id === "family");
  await v1._write(["slotTypes", "tasks", "days"], async (tx) => {
    tx.objectStore("slotTypes").put({ ...fam, bakedIn: [...fam.bakedIn, { id: "c9", label: "Tomás" }] });
    const { error, ...old } = task({ slot: "family", title: "Call Leo" }); // a v1 task: no error field
    tx.objectStore("tasks").put({ ...old, id: "t1" });
    tx.objectStore("days").put({ ...makeDay("2026-12-05", "weekend", ["family"]), savedAt: "2026-12-04T20:00:00.000Z" });
  });
  const before = await v1.exportBackup(new Date(0));
  v1.close();
  const v2 = await openStore({ idb, name: "phone" });
  assert.deepEqual(await v2.meta(), { schemaVersion: 2 });
  const types = await v2.categories();
  assert.deepEqual(types.map((t) => t.id), ["work", "personal", "family", "sports", "shomen", "coaching", "apps"]);
  assert.deepEqual(types.map((t) => t.order), [0, 1, 2, 3, 4, 5, 6]);
  assert.ok(types.every((t) => t.deleted === false && t.description === SLOT_TYPES.find((x) => x.id === t.id).description));
  assert.deepEqual(types.find((t) => t.id === "family").bakedIn.map((c) => c.label), ["parents", "best friends", "Tomás"]);
  assert.deepEqual(await v2.task("t1"), { ...before.tasks[0], error: null });
  assert.deepEqual(await v2.days(), before.days);
  assert.deepEqual(await v2.baseline(), before.settings.baseline);
  v2.close();
});

test("S7 B4: a v1 backup (tools/seed-demo.json) opens unchanged under v2, and a v1 backup without the seven is refused", async () => {
  const v1 = read("../tools/seed-demo.json");
  assert.equal(v1.schemaVersion, 1);
  const r = readBackup(v1);
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.data.tasks.length, v1.tasks.length);
  for (const t of v1.tasks) assert.deepEqual(r.data.tasks.find((x) => x.id === t.id), { ...t, error: null });
  for (const t of v1.slotTypes) {
    const c = r.data.slotTypes.find((x) => x.id === t.id);
    assert.deepEqual([c.name, c.hue, c.bakedIn], [t.name, t.hue, t.bakedIn]);
    assert.equal(c.deleted, false);
  }
  assert.deepEqual(r.data.baseline, v1.settings.baseline);
  const s = await fresh();
  assert.deepEqual(await s.importBackup(v1), { ok: true });
  assert.equal(JSON.parse(await s.exportJSON()).schemaVersion, 2);
  assert.equal((await s.tasks()).length, v1.tasks.length);
  assert.equal(readBackup({ ...v1, slotTypes: v1.slotTypes.slice(1) }).ok, false);
  s.close();
});

// ---- B1: categories ----

test("S7 B1: add, rename, recolour, describe and reorder a category; ids generated, never reused", async () => {
  const s = await fresh();
  const a = await s.addCategory({ name: "  Garden  ", hue: HUES[6], description: "the garden: plants, watering" });
  assert.equal(a.ok, true);
  assert.equal(a.category.name, "Garden");
  assert.match(a.category.id, /^[0-9a-f-]{36}$/);
  assert.equal(a.category.order, 7);
  assert.deepEqual((await s.categories()).at(-1).id, a.category.id);
  assert.equal((await s.addCategory({ name: "", hue: HUES[0] })).reason, "name");
  assert.equal((await s.addCategory({ name: "x".repeat(25), hue: HUES[0] })).reason, "name over 24");
  assert.equal((await s.addCategory({ name: "Pets", hue: "#123456" })).reason, "hue");
  assert.equal((await s.addCategory({ name: "Pets", hue: HUES[0], description: "y".repeat(81) })).reason, "description over 80");
  assert.equal((await s.editCategory(a.category.id, { name: "Allotment" })).ok, true);
  assert.equal((await s.editCategory(a.category.id, { hue: HUES[0] })).category.hue, HUES[0], "a hue already used by Work: repeats allowed");
  assert.equal((await s.editCategory(a.category.id, { description: "the allotment" })).category.description, "the allotment");
  assert.equal((await s.editCategory("work", { name: "Job" })).category.name, "Job", "a seeded category renames like a new one");
  assert.equal((await s.moveCategory(a.category.id, -1)).ok, true);
  assert.deepEqual((await s.categories()).map((t) => t.name).slice(-2), ["Allotment", "Apps"]);
  assert.equal((await s.moveCategory("work", -1)).ok, false, "the first cannot go up");
  await s.moveCategory("work", 1);
  assert.deepEqual((await s.categories()).map((t) => t.id).slice(0, 2), ["personal", "work"]);
  // A deleted id is never reused: ids stay in the store.
  const del = await s.deleteCategory(a.category.id, TODAY);
  assert.equal(del.ok, true);
  const again = await s.addCategory({ name: "Allotment", hue: HUES[0] }, () => a.category.id);
  assert.notEqual(again.category.id, a.category.id);
  assert.equal((await s.slotTypes()).filter((t) => t.id === a.category.id).length, 1);
  s.close();
});

test("S7 B1: delete a category: parked to Unfiltered, today and later days drop it, past days keep a snapshot, Undo puts it all back", async () => {
  const s = await fresh();
  const past = "2026-12-04";
  const ahead = "2026-12-07";
  const parked = task({ slot: "sports", title: "Book the pool" });
  const pulled = task({ slot: "sports", title: "Swim 2 km" });
  const old = task({ slot: "sports", title: "Old run", status: "done", day: past });
  const other = task({ slot: "work", title: "Stays in work" });
  for (const t of [parked, pulled, old, other]) await s.putTask(t);
  await s.putDay({ ...makeDay(past, "weekday", ["work", "sports"]), savedAt: "2026-12-03T20:00:00.000Z" });
  await s._write(["days"], async (tx) => {
    const d = await new Promise((r) => { tx.objectStore("days").get(past).onsuccess = (e) => r(e.target.result); });
    d.slots[1].items.push({ id: "i-old", text: "Old run", done: true, kind: "task", taskId: old.id });
    tx.objectStore("days").put(d);
  });
  await s.putDay({ ...makeDay(ahead, "weekday", ["sports"]), savedAt: "2026-12-06T20:00:00.000Z" });
  await s.addItem(ahead, "sports", { kind: "task", taskId: pulled.id });
  await s.addItem(ahead, "sports", { kind: "text", text: "Stretch" });
  const beforeDays = await s.days();
  const beforeTasks = await s.tasks();

  const r = await s.deleteCategory("sports", TODAY);
  assert.equal(r.ok, true);
  const t = async (x) => s.task(x.id);
  assert.deepEqual([(await t(parked)).status, (await t(parked)).slot], ["unplaced", null], "parked → Unfiltered");
  assert.deepEqual([(await t(pulled)).status, (await t(pulled)).day], ["unplaced", null], "pulled on a later day → back, then Unfiltered");
  assert.deepEqual([(await t(old)).status, (await t(old)).slot], ["done", "sports"], "a done task keeps its slot, as history");
  assert.equal((await t(other)).status, "parked");
  const aheadDay = await s.day(ahead);
  assert.deepEqual(aheadDay.slots, [], "a saved day's only slot goes too (S7 default)");
  assert.deepEqual(aheadDay.stash.sports.map((i) => i.text), ["Stretch"]);
  assert.equal(isPlanned(aheadDay, await liveIds(await s.slotTypes())), false);
  const pastDay = await s.day(past);
  assert.deepEqual(pastDay.slots[1], { type: "sports", name: "Sports", hue: "#5AA7F2", items: pastDay.slots[1].items });
  assert.equal(pastDay.slots[1].items[0].text, "Old run", "the past day keeps its items");
  const types = await s.slotTypes();
  assert.equal(types.find((x) => x.id === "sports").deleted, true);
  assert.equal(liveIds(types).includes("sports"), false);
  assert.equal(await s.previousDay(TODAY), past, "history still stops on it");
  assert.equal(parkedGroups(await s.tasks(), types).groups.some((g) => g.type === "sports"), false);
  assert.equal(pickerTiles(makeDay(ahead, "trip", []), types).some((x) => x.id === "sports"), false);
  assert.equal((await s.addSlot(ahead, "sports")).ok, false, "a deleted category cannot be put on a day");
  // Undo within 6 s: everything as it was.
  const shownAt = Date.now();
  assert.deepEqual(await s.undo(r.undo, shownAt, shownAt + 1000), { ok: true, restored: r.undo.changes.length });
  assert.deepEqual(await s.days(), beforeDays);
  assert.deepEqual(await s.tasks(), beforeTasks);
  assert.equal(liveIds(await s.slotTypes()).includes("sports"), true);
  // Too late: nothing moves.
  const r2 = await s.deleteCategory("sports", TODAY);
  assert.deepEqual(await s.undo(r2.undo, shownAt, shownAt + UNDO_MS + 1000), { ok: false, reason: "late" });
  assert.equal(liveIds(await s.slotTypes()).includes("sports"), false);
  s.close();
});

test("S7 B1: the last category cannot be deleted; section 4's defaults skip a deleted one", async () => {
  const s = await fresh();
  for (const id of ["work", "family", "sports", "shomen", "coaching", "apps"]) assert.equal((await s.deleteCategory(id, TODAY)).ok, true, id);
  assert.deepEqual(await s.deleteCategory("personal", TODAY), { ok: false, reason: "last-category" });
  assert.deepEqual(liveIds(await s.slotTypes()), ["personal"]);
  const d = await s.planDay("2026-12-08"); // a Tuesday: work + personal, work deleted
  assert.deepEqual(d.slots.map((x) => x.type), ["personal"]);
  assert.equal(isPlanned(d, ["personal"]), false, "still an untouched default");
  assert.deepEqual(defaultTypes("weekday", ["personal"]), ["personal"]);
  assert.deepEqual(plannedDay("2026-12-08", [], ["apps"]).slots, []);
  // A past untouched default that still holds a deleted default slot stays untouched (history does not stop on it).
  const pastDefault = makeDay("2026-12-01", "weekday", ["work", "personal"]);
  pastDefault.slots[0] = { ...pastDefault.slots[0], name: "Work", hue: HUES[0] };
  assert.equal(isPlanned(pastDefault, ["personal"]), false);
  assert.equal(previousDay([pastDefault], "2026-12-06", ["personal"]), null);
  s.close();
});

test("S7 B1: Haiku's prompt and schema follow the live categories; a deleted id is refused", async () => {
  const s = await fresh();
  const g = (await s.addCategory({ name: "Garden", hue: HUES[6], description: "the garden: plants, watering, the tomatoes" })).category;
  await s.setFixedItems(g.id, [{ id: "f1", label: "water" }, { id: "f2", label: "weed" }]);
  await s.deleteCategory("shomen", TODAY);
  const types = await s.slotTypes();
  const p = systemPrompt(TODAY, types);
  assert.match(p, new RegExp(`^- ${g.id}, Garden: the garden: plants, watering, the tomatoes\\. Fixed items: water, weed$`, "m"));
  assert.equal(p.includes("shomen"), false, "a deleted category is not in the prompt");
  assert.deepEqual(parseSchema(types).properties.slot.enum, ["work", "personal", "family", "sports", "coaching", "apps", g.id, null]);
  const body = (slot) => ({ content: [{ type: "text", text: JSON.stringify({ title: "Water the tomatoes", slot, who: null, why: null, due: null }) }], stop_reason: "end_turn" });
  assert.equal(readParse(body(g.id), "water the tomatoes", liveIds(types)).placed, true);
  assert.equal(readParse(body("shomen"), "water the tomatoes", liveIds(types)).placed, false, "a deleted id fails validation");
  // Through the store: a reply naming a category deleted while the note was in flight files to Unfiltered.
  const pending = await s.capture("order samples", new Date());
  const filed = await s.file(pending.id, { outcome: "placed", fields: { title: "Order samples", slot: "shomen", who: null, why: null, due: null } });
  assert.equal(filed.status, "unplaced");
  await s.putTask(task({ id: "m1", status: "unplaced", slot: null }));
  await assert.rejects(s.moveTo("m1", "shomen"), /not a slot/);
  assert.equal((await s.moveTo("m1", g.id)).status, "parked");
  s.close();
});

// ---- B2: fixed items for every category ----

test("S7 B2: fixed items on a new category: added, renamed, reordered; its sheet has the chip row; a chip counts toward the cap", async () => {
  const s = await fresh();
  const g = (await s.addCategory({ name: "Garden", hue: HUES[6] })).category;
  assert.equal(sheetHeader(g.id, "2026-12-07", TODAY, 0, g), "Tomorrow · 0 of 3", "no fixed items: free text");
  const items = await s.setFixedItems(g.id, [{ id: "f1", label: "water" }, { id: "f2", label: " weed " }, { id: "f3", label: "" }]);
  assert.deepEqual(items, [{ id: "f1", label: "water" }, { id: "f2", label: "weed" }]);
  await s.setFixedItems(g.id, [{ id: "f2", label: "weed the beds" }, { id: "f1", label: "water" }]);
  const cat = (await s.categories()).find((t) => t.id === g.id);
  assert.deepEqual(cat.bakedIn.map((c) => c.label), ["weed the beds", "water"]);
  assert.equal(sheetHeader(g.id, "2026-12-07", TODAY, 1, cat), "Fixed items · 1 of 3");
  assert.equal(fullLine(g.id, cat), "Slot full: untick a chip to add");
  await s.putDay(makeDay("2026-12-07", "weekday", [g.id]));
  assert.equal((await s.addItem("2026-12-07", g.id, { kind: "chip", chipId: "f1", text: "water" })).ok, true);
  assert.equal((await s.addItem("2026-12-07", g.id, { kind: "chip", chipId: "nope", text: "x" })).reason, "no-such-chip");
  assert.equal((await s.addItem("2026-12-07", g.id, { kind: "chip", chipId: "f2", text: "weed the beds" })).ok, true);
  assert.equal((await s.addItem("2026-12-07", g.id, { kind: "text", text: "Dig" })).ok, true);
  assert.equal((await s.addItem("2026-12-07", g.id, { kind: "text", text: "Fourth" })).reason, "full");
  // Work, given fixed items, gets the chip row too; family keeps its row with none (for "+ person").
  await s.setFixedItems("work", [{ id: "w1", label: "standup" }]);
  assert.equal(sheetHeader("work", "2026-12-07", TODAY, 0, (await s.categories()).find((t) => t.id === "work")), "Fixed items · 0 of 3");
  await s.setFixedItems("family", []);
  assert.equal(sheetHeader("family", "2026-12-07", TODAY, 0, (await s.categories()).find((t) => t.id === "family")), "Fixed items · 0 of 3");
  s.close();
});

// ---- B3: edit and delete any item, with Undo ----

test("S7 B3: edit and delete a parked and an unfiltered task, each delete with Undo", async () => {
  const s = await fresh();
  const p = task({ slot: "personal", title: "Fix the tap" });
  const u = task({ slot: null, status: "unplaced", title: "buying cat food", error: { kind: "http", status: 400, type: "invalid_request_error", message: "m" } });
  await s.putTask(p);
  await s.putTask(u);
  assert.equal((await s.editTask(p.id, "  Fix the kitchen tap ")).task.title, "Fix the kitchen tap");
  assert.equal((await s.editTask(p.id, "   ")).reason, "empty");
  assert.equal((await s.editTask(u.id, "x".repeat(120))).task.title.length, 80);
  for (const x of [p, u]) {
    const kept = await s.task(x.id);
    const r = await s.deleteTask(x.id);
    assert.equal(r.ok, true);
    assert.equal(await s.task(x.id), undefined, "gone");
    const at = Date.now();
    await s.undo(r.undo, at, at + 100);
    assert.deepEqual(await s.task(x.id), kept, "Undo puts it back as it was, its error too");
  }
  s.close();
});

test("S7 B3: edit and delete a pulled task and a day item (today, ahead, past), each delete with Undo", async () => {
  const s = await fresh();
  const date = "2026-12-07";
  const t = task({ slot: "personal", title: "Fix the tap" });
  await s.putTask(t);
  await s.putDay(makeDay(date, "weekday", ["personal"]));
  const pulled = await s.addItem(date, "personal", { kind: "task", taskId: t.id });
  const typed = await s.addItem(date, "personal", { kind: "text", text: "Groceries" });
  const chips = (await s.categories()).find((x) => x.id === "personal").bakedIn;
  const chip = await s.addItem(date, "personal", { kind: "chip", chipId: chips[0].id, text: chips[0].label });
  // Edit: a task item's words and its task's title together; a typed item; a chip item on this day only.
  assert.equal((await s.editItem(date, "personal", pulled.item.id, "Fix the kitchen tap")).ok, true);
  assert.equal((await s.task(t.id)).title, "Fix the kitchen tap");
  assert.equal((await s.editTask(t.id, "Fix the tap today")).ok, true);
  assert.equal((await s.day(date)).slots[0].items[0].text, "Fix the tap today", "editing the task edits its item");
  assert.equal((await s.editItem(date, "personal", typed.item.id, "Groceries and milk")).item.text, "Groceries and milk");
  assert.equal((await s.editItem(date, "personal", chip.item.id, "partner: dinner")).item.text, "partner: dinner");
  assert.equal((await s.categories()).find((x) => x.id === "personal").bakedIn[0].label, chips[0].label, "the fixed item is unchanged");
  assert.equal((await s.editItem(date, "personal", typed.item.id, "")).reason, "empty");
  // Delete the pulled task's item: gone from its day and from Parked; Undo brings both back.
  const before = { day: await s.day(date), task: await s.task(t.id) };
  const d1 = await s.deleteItem(date, "personal", pulled.item.id);
  assert.equal(d1.ok, true);
  assert.equal((await s.day(date)).slots[0].items.length, 2);
  assert.equal(await s.task(t.id), undefined);
  let at = Date.now();
  await s.undo(d1.undo, at, at + 10);
  assert.deepEqual({ day: await s.day(date), task: await s.task(t.id) }, before);
  // Delete it from Parked's side (deleteTask): the same.
  const d2 = await s.deleteTask(t.id);
  assert.equal((await s.day(date)).slots[0].items.some((i) => i.taskId === t.id), false);
  at = Date.now();
  await s.undo(d2.undo, at, at + 10);
  assert.deepEqual({ day: await s.day(date), task: await s.task(t.id) }, before);
  // A typed item on a past day: deleted, then back.
  const past = "2026-12-01";
  await s.putDay(makeDay(past, "weekday", ["work"]));
  const old = await s.addItem(past, "work", { kind: "text", text: "Old" });
  const d3 = await s.deleteItem(past, "work", old.item.id);
  assert.equal((await s.day(past)).slots[0].items.length, 0);
  at = Date.now();
  await s.undo(d3.undo, at, at + 10);
  assert.equal((await s.day(past)).slots[0].items[0].text, "Old");
  // Undo leaves alone a day that is full again since the delete; the words go to Unfiltered (Pedro, 24 Dec 2026).
  const d4 = await s.deleteItem(date, "personal", typed.item.id);
  await s.addItem(date, "personal", { kind: "text", text: "Written after" });
  at = Date.now();
  const full = await s.day(date);
  assert.deepEqual(await s.undo(d4.undo, at, at + 10), { ok: true, restored: 1, why: "full" });
  assert.deepEqual(await s.day(date), full);
  assert.deepEqual((await s.tasks()).filter((x) => x.status === "unplaced").map((x) => [x.title, x.transcript, x.slot, x.day]), [["Groceries and milk", "Groceries and milk", null, null]]);
  assert.equal((await s.day(date)).slots[0].items.some((i) => i.text === "Written after"), true);
  s.close();
});

test("RAM-4: Undo brings a deleted item back to a day that has changed since, and keeps the change", async () => {
  const s = await fresh(), date = "2026-12-07", t = task({ slot: "personal", title: "Fix the tap" });
  await s.putTask(t);
  await s.putDay(makeDay(date, "weekday", ["personal", "work"]));
  const a = (await s.addItem(date, "personal", { kind: "text", text: "Groceries" })).item, b = (await s.addItem(date, "personal", { kind: "task", taskId: t.id })).item, at = Date.now();
  const texts = async (type = "personal") => (await s.day(date)).slots.find((x) => x.type === type)?.items.map((i) => `${i.text}${i.done ? " x" : ""}`);
  // a typed item, after a tick of its neighbour
  let r = await s.deleteItem(date, "personal", a.id);
  await s.tickItem(date, "personal", b.id, date);
  assert.deepEqual(await s.undo(r.undo, at, at + 10), { ok: true, restored: 1 });
  assert.deepEqual(await texts(), ["Groceries", "Fix the tap x"], "in its place, and the tick stays");
  await s.tickItem(date, "personal", b.id, date);
  // a note, after a word in another slot: the note and its item, together
  r = await s.deleteTask(t.id);
  await s.addItem(date, "work", { kind: "text", text: "Mail" });
  assert.deepEqual(await s.undo(r.undo, at, at + 10), { ok: true, restored: 2 });
  assert.deepEqual([await texts(), await texts("work"), (await s.task(t.id)).status], [["Groceries", "Fix the tap"], ["Mail"], "pulled"]);
  // twice the same undo: nothing comes two times
  assert.deepEqual(await s.undo(r.undo, at, at + 10), { ok: true, restored: 0 });
  assert.deepEqual(await texts(), ["Groceries", "Fix the tap"]);
  // its slot has left the day: the note goes to parked and is seen; the day stays as it is
  r = await s.deleteItem(date, "personal", b.id);
  await s.removeSlot(date, "personal");
  const was = await s.day(date);
  assert.deepEqual(await s.undo(r.undo, at, at + 10), { ok: true, restored: 1, why: "gone" });
  assert.deepEqual([await s.day(date), (await s.task(t.id)).status, (await s.task(t.id)).day], [was, "parked", null]);
  // a deleted category on a day that has changed since: the day is left as it is (section 10), and the note is not hidden on it
  await s.addSlot(date, "personal");
  await s.addItem(date, "personal", { kind: "task", taskId: t.id });
  r = await s.deleteCategory("personal", date);
  await s.addItem(date, "work", { kind: "text", text: "Call" });
  const left = await s.day(date);
  await s.undo(r.undo, at, at + 10);
  assert.deepEqual([await s.day(date), (await s.task(t.id)).status, (await s.task(t.id)).slot], [left, "parked", "personal"]);
  s.close();
});

test("RAM-4: an Undo with no place loses nothing: typed words, a chip, a ticked note; the same chip is not doubled", async () => {
  const s = await fresh(), date = "2026-12-07", at = Date.now(), t = task({ slot: "personal", title: "Fix the tap" });
  await s.putTask(t);
  await s.putDay(makeDay(date, "weekday", ["personal"]));
  const chips = (await s.categories()).find((x) => x.id === "personal").bakedIn, add = async (item) => (await s.addItem(date, "personal", item)).item, chip = (n) => ({ kind: "chip", chipId: chips[n].id, text: chips[n].label });
  const loose = async () => (await s.tasks()).filter((x) => x.status === "unplaced").map((x) => x.title), empty = async () => { for (const i of (await s.day(date)).slots[0].items) await s.deleteItem(date, "personal", i.id); };
  // the same chip is there again: nothing is lost, and nothing comes two times. With other words, the words go to Unfiltered
  let i = await add(chip(0)), r = await s.deleteItem(date, "personal", i.id);
  i = await add(chip(0));
  assert.deepEqual(await s.undo(r.undo, at, at + 10), { ok: true, restored: 0 });
  await s.editItem(date, "personal", i.id, "partner: dinner");
  r = await s.deleteItem(date, "personal", i.id);
  await add(chip(0));
  assert.deepEqual(await s.undo(r.undo, at, at + 10), { ok: true, restored: 1, why: "there" });
  assert.deepEqual([await loose(), (await s.day(date)).slots[0].items.length], [["partner: dinner"], 1]);
  // a ticked note whose slot is full by now: it is in Parked, to do again
  await empty();
  const note = await add({ kind: "task", taskId: t.id });
  await s.tickItem(date, "personal", note.id, date);
  r = await s.deleteItem(date, "personal", note.id);
  for (const n of [0, 1, 2]) await add(chip(n));
  assert.deepEqual(await s.undo(r.undo, at, at + 10), { ok: true, restored: 1, why: "full" });
  assert.deepEqual([(await s.task(t.id)).status, (await s.task(t.id)).day, (await s.task(t.id)).slot], ["parked", null, "personal"]);
  // the backup of all this goes in again
  assert.deepEqual(await s.importBackup(await s.exportJSON()), { ok: true });
  s.close();
});

test("RAM-4: a backup that has the same task twice is refused, and nothing changes", async () => {
  const s = await fresh();
  await s.putTask(task({ slot: "work", title: "One" }));
  const b = JSON.parse(await s.exportJSON()), was = await s.tasks();
  assert.deepEqual(await s.importBackup({ ...b, tasks: [b.tasks[0], { ...b.tasks[0], title: "Two" }] }), { ok: false, reason: "a task twice" });
  assert.deepEqual(await s.tasks(), was);
  assert.deepEqual(await s.importBackup(b), { ok: true });
  s.close();
});

// ---- No key anywhere ----

test("S7: no apiKey in a backup or an export with errors, categories and fixed items", async () => {
  const s = await fresh();
  await s.setApiKey(KEY);
  await s.addCategory({ name: "Garden", hue: HUES[6], description: "plants" });
  await s.putTask(task({ status: "unplaced", slot: null, error: replyError(400, { error: { type: "invalid_request_error", message: `key ${KEY}` } }, KEY) }));
  await s.deleteCategory("apps", TODAY);
  const backup = await s.exportJSON();
  const text = await s.exportText();
  for (const out of [backup, text]) {
    assert.equal(out.includes(KEY), false);
    assert.equal(out.includes("apiKey"), false);
  }
  assert.match(text, /## Categories/);
  assert.match(text, /- \*\*Garden\*\*: plants/);
  assert.match(text, /- \*\*Personal\*\*: partner, home, pets/);
  assert.match(text, /  fixed items: partner, house, meals, chores, inbox/);
  assert.match(text, /- Apps \(deleted\)/);
  assert.match(text, /not filed: 400 · invalid_request_error · key \[key\]/);
  assert.equal(Store.check(backup).ok, true);
  s.close();
});

// ---- C2: the Play screens' fixture ----

test("S7 C2: the Play screens' fixture has no Shōmen task, an invented baseline and invented names only", () => {
  const f = read("../tools/play-fixture.json");
  assert.equal(readBackup(f).ok, true, readBackup(f).reason);
  assert.equal(f.tasks.some((t) => t.slot === "shomen"), false, "no task in the shomen category (a real brand)");
  // Review should-fix 2: no real brand anywhere in the fixture, the categories included (Shōmen became an invented "Studio").
  const all = JSON.stringify(f).toLowerCase();
  assert.equal(all.includes("shomen") || all.includes("shōmen"), false, "no Shōmen anywhere in the fixture");
  assert.deepEqual(f.settings.baseline.map((b) => b.label), ["plants", "tidy up", "read", "post"]);
  // PL-12: no word about health in the store pictures. RA-13: the app's own default is the same four neutral words since then, so the words that
  // must not come back are those of the first default list, out of the database that the first version of ram wrote; also not in the default or the demo seed.
  const first = read("./data/fixtures/v1-new.json").stores.find((s) => s.name === "settings").rows[0][1].baseline.map((b) => b.label);
  assert.equal(first.length, 4);
  const lists = { store: f.settings.baseline.map((b) => b.label), default: BASELINE, demo: read("../tools/seed-demo.json").settings.baseline.map((b) => b.label) };
  for (const [name, list] of Object.entries(lists)) for (const label of first) assert.equal(list.includes(label), false, `an old word in the list "${name}"`);
  assert.deepEqual(BASELINE, ["plants", "tidy up", "read", "post"], "the app's own default baseline");
  // The media kit's harness seeds the Play screens: its "play" scene reads the invented fixture, never the demo seed.
  const src = readFileSync(new URL("../tools/media/harness.js", import.meta.url), "utf8");
  const play = src.slice(src.indexOf("async play(s)"), src.indexOf('async "case-today"'));
  assert.match(play, /load\(s, "play-fixture\.json"\)/);
  assert.equal(play.includes("seed-demo.json"), false);
  assert.ok(liveCategories(f.slotTypes).length === 7);
});

// ---- Review fixes ----

test("S7 review should-fix 3: a pulled task on a past day whose category is deleted lands in Unfiltered at the rollover", async () => {
  const s = await fresh();
  const t = task({ slot: "sports", title: "Swim 2 km" });
  await s.putTask(t);
  await s.putDay(makeDay("2026-12-05", "weekend", ["sports"]));
  await s.addItem("2026-12-05", "sports", { kind: "task", taskId: t.id }); // pulled on the 5th, not yet rolled over
  assert.equal((await s.deleteCategory("sports", "2026-12-06")).ok, true);
  assert.equal((await s.task(t.id)).status, "pulled", "a past day keeps its slot, so the task is still pulled there");
  await s.showToday("2026-12-06"); // the rollover
  const after = await s.task(t.id);
  assert.deepEqual([after.status, after.slot, after.day], ["unplaced", null, null]);
  const g = parkedGroups(await s.tasks(), await s.slotTypes());
  assert.deepEqual(g.unfiltered.map((x) => x.id), [t.id], "it shows in Parked, under Unfiltered");
  // Unticked on a past day after its category went: Unfiltered too.
  const u = task({ slot: "apps", title: "Ship the icon" });
  await s.putTask(u);
  await s.putDay(makeDay("2026-12-04", "weekday", ["apps"]));
  await s._write(["days", "tasks"], async (tx) => {
    const d = await new Promise((r) => { tx.objectStore("days").get("2026-12-04").onsuccess = (e) => r(e.target.result); });
    d.slots[0].items.push({ id: "iu", text: u.title, done: true, kind: "task", taskId: u.id });
    tx.objectStore("days").put(d);
    tx.objectStore("tasks").put({ ...u, status: "done", day: "2026-12-04" });
  });
  await s.deleteCategory("apps", "2026-12-06");
  await s.tickItem("2026-12-04", "apps", "iu", "2026-12-06");
  assert.deepEqual([(await s.task(u.id)).status, (await s.task(u.id)).slot], ["unplaced", null]);
  // A pasted backup with a parked task under a deleted category: unplaced. And parkedGroups' last guard.
  const b = JSON.parse(await s.exportJSON());
  b.tasks.push({ ...task({ id: "orph", slot: "apps" }) });
  assert.equal(readBackup(b).data.tasks.find((x) => x.id === "orph").status, "unplaced");
  assert.deepEqual(parkedGroups([task({ id: "o2", slot: "apps" })], await s.slotTypes()).unfiltered.map((x) => x.id), ["o2"]);
  s.close();
});

test("S7 review should-fix 1: a baseline label or a fixed item removed in Settings has Undo for 6 s", async () => {
  const s = await fresh();
  const before = await s.baseline();
  const after = await s.setBaseline(before.slice(1));
  let at = Date.now();
  assert.deepEqual(await s.undoLabels({ kind: "baseline", before, after }, at, at + 100), { ok: true });
  assert.deepEqual(await s.baseline(), before);
  const fam = (await s.categories()).find((t) => t.id === "family").bakedIn;
  const left = await s.setFixedItems("family", fam.slice(0, 1));
  at = Date.now();
  assert.deepEqual(await s.undoLabels({ kind: "fixed", id: "family", before: fam, after: left }, at, at + UNDO_MS + 1000), { ok: false, reason: "late" });
  assert.deepEqual(await s.undoLabels({ kind: "fixed", id: "family", before: fam, after: left }, at, at + 100), { ok: true });
  assert.deepEqual((await s.categories()).find((t) => t.id === "family").bakedIn, fam);
  // Changed since: the labels come back among what is there now (RAM-4).
  const short = await s.setFixedItems("family", []);
  await s.setFixedItems("family", [{ id: "n", label: "new" }]);
  at = Date.now();
  assert.deepEqual(await s.undoLabels({ kind: "fixed", id: "family", before: fam, after: short }, at, at + 100), { ok: true });
  assert.deepEqual((await s.categories()).find((t) => t.id === "family").bakedIn, [...fam, { id: "n", label: "new" }]);
  // the other change stays: a new name, a new label, a move. The same label is not there two times, and a deleted category stays as it is
  const [a, b, c] = ["sweep", "read", "walk"].map((label) => ({ id: label, label })), list = async (to, undo) => { await s.setBaseline(to); assert.deepEqual(await s.undoLabels({ kind: "baseline", ...undo }, at, at + 100), { ok: true }); return (await s.baseline()).map((x) => x.label); };
  const cut = { before: [a, b, c], after: [a, c] };
  assert.deepEqual(await list([{ ...a, label: "tea" }, c], cut), ["tea", "read", "walk"]);
  assert.deepEqual(await list([c, a, { id: "d", label: "sew" }], cut), ["walk", "read", "sweep", "sew"]);
  assert.deepEqual(await list([a, c, { id: "x", label: "Read" }], cut), ["sweep", "walk", "Read"]);
  await s.deleteCategory("family", TODAY);
  assert.deepEqual(await s.undoLabels({ kind: "fixed", id: "family", before: fam, after: short }, at, at + 100), { ok: false, reason: "changed" });
  s.close();
});

// ---- RAM-9, backlog 31: two tabs of the web preview, each with a screen from before the other one wrote ----
const L = (...words) => words.map((w) => { const [id, label = id] = w.split(":"); return { id, label }; }), said = (list) => list.map((c) => c.label).join(" ");
test("two tabs: a list in Settings takes what each of them changed", async () => {
  const s = await fresh(), was = L("a", "b", "c", "d");
  const both = async (one, two) => { await s.setBaseline(was); await s.setBaseline(one, null, was); return said(await s.setBaseline(two, null, was)); };
  assert.equal(await both(L("a:tea", "b", "c", "d"), L("a", "b", "c", "d", "e:walk")), "tea b c d walk", "a name and a new one");
  assert.equal(await both(L("a", "b", "c", "d", "x:swim"), L("a", "b", "c", "d", "e:walk")), "a b c d swim walk", "two new ones");
  assert.equal(await both(L("a", "c", "d"), L("a:tea", "b", "c", "d")), "tea c d", "one goes, another has a new name");
  assert.equal(await both(L("a", "b", "c", "d", "x:swim"), L("b", "a", "c", "d")), "b a c d swim", "a new one and a move");
  assert.equal(await both(L("d", "a", "b", "c"), L("a", "b:tea", "d")), "d a tea", "a move, a name and one that goes");
  assert.equal(await both(L("a", "b:tea", "c", "d"), L("a", "c", "d")), "a tea c d", "a new name is not removed by a page that did not see it");
  assert.equal(await both(L("a", "c", "d"), L("a", "b:tea", "c", "d")), "a tea c d", "nor lost when the row has gone");
  assert.equal(await both(L("a:one", "b", "c", "d"), L("a:two", "b", "c", "d")), "two b c d", "one name can have the words of one page only");
  await s.setFixedItems("work", was); await s.setFixedItems("work", L("a:tea", "b", "c", "d"), null, was); assert.equal(said(await s.setFixedItems("work", L("a", "b", "d"), null, was)), "tea b d");
  s.close();
});
test("two tabs: with one page the list is what the screen has, for any change", () => {
  let seed = 7; const chance = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let i = 0; i < 500; i++) {
    const was = Array.from({ length: chance(6) }, (_, k) => ({ id: `r${k}`, label: `l${k}` })), next = was.filter(() => chance(4)).map((c) => (chance(3) ? c : { ...c, label: `new ${c.label}` }));
    for (let k = chance(3); k > 0; k--) next.splice(chance(next.length + 1), 0, { id: `n${k}`, label: `n${k}` });
    if (chance(2) && next.length > 1) next.push(next.shift());
    assert.deepEqual(mergeLabels(was, was, next), next);
  }
});
test("two tabs: a tick is what the person saw, and not the other way round", async () => {
  const s = await fresh(); await s.setPreset((await s.planDay(TODAY)).date, "weekday");
  const { item } = await s.addItem(TODAY, "work", { kind: "text", text: "Prune the fig" }), [chip] = (await s.day(TODAY)).baseline, now = async () => { const d = await s.day(TODAY); return [d.slots.find((x) => x.type === "work").items[0].done, d.baseline[0].done]; };
  for (const on of [true, true, false, false]) { assert.equal((await s.tickItem(TODAY, "work", item.id, TODAY, on)).item.done, on); assert.equal((await s.tickBaseline(TODAY, chip.id, TODAY, on)).chip.done, on); assert.deepEqual(await now(), [on, on]); }
  const note = await s.capture("Order seeds"); await s.file(note.id, { outcome: "unplaced", fields: { title: "Order seeds" } }); await s.moveTo(note.id, "work"); const pulled = (await s.addItem(TODAY, "work", { kind: "task", taskId: note.id })).item;
  for (const on of [true, true, false, false]) { assert.equal((await s.tickItem(TODAY, "work", pulled.id, TODAY, on)).ok, true); assert.equal((await s.task(note.id)).status, on ? "done" : "pulled"); }
  s.close();
});
