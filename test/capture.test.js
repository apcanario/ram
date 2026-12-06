// npm run check: capture (docs/SPEC.md 8.2 to 8.6, 9, the task states of 5) against recorded fixture replies.
// Never a live call, never a key: the "key" below is a placeholder and test/repo.test.js scans for real ones.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { IDBFactory } from "fake-indexeddb";
import { openStore } from "../www/js/store.js";
import {
  systemPrompt, parseRequest, parseHeaders, readParse, readOutcome, applyOutcome, makePending, moveTask, canUndo,
  parkedGroups, ageLabel, fallbackTitle, seed, SLOT_IDS, API_URL, MODEL, MAX_TOKENS, TIMEOUT_MS, UNDO_MS, MAX_ATTEMPTS,
} from "../www/js/rules.js";
import { parseNote } from "../www/js/haiku.js";
import { makeFiler } from "../www/js/filing.js";
import { Joiner, createSpeech, speechBackend } from "../www/js/speech.js";

const FIX = JSON.parse(readFileSync(new URL("./fixtures/haiku-replies.json", import.meta.url), "utf8"));
const SPEC = readFileSync(new URL("../docs/SPEC.md", import.meta.url), "utf8");
const KEY = "test-key-not-real";
const TODAY = "2026-12-06"; // a Sunday
const types = seed().slotTypes;
const SAID = "Tomás needs the Venice roster by Thursday for the federation";

/** A fetch that answers from one fixture: a Response-like object, a throw, or no answer until aborted. */
function fakeFetch(name, seen = []) {
  return (url, init) => {
    seen.push({ url, init });
    const f = FIX[name];
    if (f.status === "network") return Promise.reject(new TypeError("Failed to fetch"));
    if (f.status === "timeout") {
      return new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(new DOMException("aborted", "AbortError"))));
    }
    return Promise.resolve({
      status: f.status,
      ok: f.status >= 200 && f.status < 300,
      json: async () => {
        if (f.body === null) throw new SyntaxError("not JSON");
        return structuredClone(f.body);
      },
    });
  };
}

// ---- 8.3: the request ----

test("8.3 system prompt: word for word as SPEC.md for the seeded categories, the braces filled (S7)", () => {
  const block = SPEC.match(/\*\*System prompt\*\*[^`]*```\n([\s\S]*?)\n```/)[1];
  const people = (id) => types.find((t) => t.id === id).bakedIn.map((c) => c.label).join(", ");
  const expected = block
    .replace("{weekday}", "Sunday")
    .replace("{YYYY-MM-DD}", TODAY)
    .replace("{personal fixed items}", people("personal"))
    .replace("{family fixed items}", people("family"));
  assert.equal(systemPrompt(TODAY, types), expected);
  assert.match(systemPrompt(TODAY, types), /^Today is Sunday, 2026-12-06\.$/m);
  assert.match(systemPrompt("2026-12-10", types), /^Today is Thursday, 2026-12-10\.$/m);
  assert.match(systemPrompt(TODAY, types), /Fixed items: partner, house, meals, chores, inbox$/m);
  assert.match(systemPrompt(TODAY, types), /Fixed items: parents, best friends$/m);
});

test("8.3 request: model, max_tokens, the transcript alone as the user message, the schema, the headers", () => {
  const r = parseRequest(SAID, TODAY, types);
  assert.equal(API_URL, "https://api.anthropic.com/v1/messages");
  assert.equal(r.model, "claude-haiku-5-5");
  assert.equal(MODEL, "claude-haiku-5-5");
  assert.equal(r.max_tokens, 300);
  assert.equal(MAX_TOKENS, 300);
  assert.equal(TIMEOUT_MS, 15000);
  assert.deepEqual(r.messages, [{ role: "user", content: SAID }]);
  assert.equal(r.system, systemPrompt(TODAY, types));
  assert.deepEqual(Object.keys(r).sort(), ["max_tokens", "messages", "model", "output_config", "system", "thinking"]);
  assert.deepEqual(r.thinking, { type: "disabled" }, "S7: thinking off, so it cannot eat the 300 tokens");
  assert.equal(r.output_config.format.type, "json_schema");
  const s = r.output_config.format.schema;
  assert.equal(s.type, "object");
  assert.deepEqual(Object.keys(s.properties), ["title", "slot", "who", "why", "due"]);
  assert.deepEqual(s.required, ["title", "slot", "who", "why", "due"]);
  assert.equal(s.additionalProperties, false);
  assert.deepEqual(s.properties.title, { type: "string" });
  // S7: a plain enum holding the ids and null (the structured-outputs page lists enum with nulls; no type array with it).
  assert.deepEqual(s.properties.slot, { enum: ["work", "personal", "family", "sports", "shomen", "coaching", "apps", null] });
  for (const f of ["who", "why", "due"]) assert.deepEqual(s.properties[f], { type: ["string", "null"] });
  assert.equal(JSON.stringify(s).includes("transcript"), false, "the model does not return the transcript");
  assert.deepEqual(parseHeaders(KEY), {
    "content-type": "application/json",
    authorization: `Bearer ${KEY}`,
    "anthropic-version": "2026-10-21",
    "anthropic-dangerous-direct-browser-access": "true",
  });
});

test("8.3 parseNote sends exactly that request, POST, with an abort signal", async () => {
  const seen = [];
  await parseNote({ key: KEY, transcript: SAID, today: TODAY, slotTypes: types, fetchFn: fakeFetch("placed-coaching", seen) });
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, API_URL);
  assert.equal(seen[0].init.method, "POST");
  assert.deepEqual(seen[0].init.headers, parseHeaders(KEY));
  assert.deepEqual(JSON.parse(seen[0].init.body), parseRequest(SAID, TODAY, types));
  assert.ok(seen[0].init.signal instanceof AbortSignal);
});

// ---- 8.3: validation, against every recorded 200 ----

test("8.3 validation: each recorded reply read as the spec says", () => {
  const read = (n) => readParse(FIX[n].body, SAID);
  assert.deepEqual(read("placed-coaching"), { placed: true, fields: { title: "Send Tomás the Venice roster", slot: "coaching", who: "Tomás", why: "for the federation", due: "2026-12-10" } });
  assert.equal(read("placed-upper-case-slot").fields.slot, "shomen", "slot lower-cased");
  assert.equal(read("placed-upper-case-slot").placed, true);
  assert.equal(read("placed-bad-due").fields.due, null, "a due that is not YYYY-MM-DD becomes null");
  assert.equal(read("placed-bad-due").placed, true);
  assert.equal(read("placed-long-title").fields.title.length, 80, "title cut to 80");
  assert.equal(read("placed-long-title").fields.why.length, 80);
  const null_ = read("unplaced-null-slot");
  assert.deepEqual(null_, { placed: false, fields: { title: "Look into the thing Leo said", slot: null, who: "Leo", why: null, due: null } });
  const bare = { placed: false, fields: { title: SAID, slot: null, who: null, why: null, due: null } };
  // A slot that is not one of the seven fails validation: the transcript's first 80 characters, nothing else (8.3).
  for (const n of ["unplaced-unknown-slot", "unplaced-empty-title", "unplaced-not-json", "unplaced-refusal", "unplaced-max-tokens", "unplaced-no-text-block"]) {
    assert.deepEqual(read(n), bare, n);
  }
  assert.equal(readParse(FIX["unplaced-refusal"].body, "x".repeat(200)).fields.title.length, 80, "the transcript's first 80 characters");
  const withSlot = (slot) => readParse({ ...FIX["placed-coaching"].body, content: [{ type: "text", text: JSON.stringify({ title: "T", slot, who: "W", why: null, due: null }) }] }, SAID);
  assert.deepEqual(withSlot(7), bare, "a slot that is not a string or null");
  assert.deepEqual(withSlot(" Apps "), { placed: true, fields: { title: "T", slot: "apps", who: "W", why: null, due: null } });
  assert.equal(readParse({ ...FIX["placed-coaching"].body, content: [{ type: "text", text: '{"title":"T","slot":"work","who":null,"why":null,"due":"2026-02-30"}' }] }, SAID).fields.due, null, "an impossible date is null");
  assert.equal(fallbackTitle("  a   b  "), "a b");
});

// ---- 8.5: every row of the error table ----

const TABLE = {
  "placed-coaching": "placed",
  "placed-upper-case-slot": "placed",
  "placed-bad-due": "placed",
  "placed-long-title": "placed",
  "unplaced-null-slot": "unplaced",
  "unplaced-unknown-slot": "unplaced",
  "unplaced-empty-title": "unplaced",
  "unplaced-not-json": "unplaced",
  "unplaced-refusal": "unplaced",
  "unplaced-max-tokens": "unplaced",
  "unplaced-no-text-block": "unplaced",
  "http-400": "unplaced", // any other 4xx
  "http-404": "unplaced",
  "http-413": "unplaced",
  "http-401": "rejected",
  "http-401-cors": "rejected",
  "http-403": "rejected",
  "http-429": "retry",
  "http-500": "retry",
  "http-529": "retry",
  "http-502-not-json": "retry",
  network: "retry",
  timeout: "retry",
};

test("8.5 the error table: every recorded reply gives its outcome, through readOutcome and through the call", async () => {
  assert.deepEqual(Object.keys(TABLE).sort(), Object.keys(FIX).filter((k) => !k.startsWith("_")).sort(), "every fixture has a row");
  for (const [name, outcome] of Object.entries(TABLE)) {
    const f = FIX[name];
    assert.equal(readOutcome(f.status, f.body ?? null, SAID).outcome, outcome, `readOutcome ${name}`);
    const r = await parseNote({ key: KEY, transcript: SAID, today: TODAY, slotTypes: types, fetchFn: fakeFetch(name), timeoutMs: 30 });
    assert.equal(r.outcome, outcome, `parseNote ${name}`);
    if (outcome === "unplaced" && name.startsWith("http-")) assert.equal(r.fields.title, SAID, `${name}: the transcript as title`);
  }
});

test("section 5: pending → parked, unplaced, or pending with one attempt spent; the third goes to Unfiltered", () => {
  const p = makePending(SAID, new Date("2026-12-06T10:00:00Z"), () => "t1");
  assert.deepEqual(p, { id: "t1", slot: null, title: SAID, who: null, why: null, due: null, transcript: SAID,
    createdAt: "2026-12-06T10:00:00.000Z", status: "pending", day: null, attempts: 0, error: null });
  const placed = applyOutcome(p, readOutcome(200, FIX["placed-coaching"].body, SAID));
  assert.equal(placed.status, "parked");
  assert.equal(placed.slot, "coaching");
  assert.equal(placed.transcript, SAID, "the app keeps its own transcript");
  assert.equal(applyOutcome(p, readOutcome(200, FIX["unplaced-null-slot"].body, SAID)).status, "unplaced");
  assert.deepEqual(applyOutcome(p, { outcome: "rejected" }), p, "401/403: stays pending, no attempt spent");
  let t = p;
  for (let i = 1; i < MAX_ATTEMPTS; i++) {
    t = applyOutcome(t, { outcome: "retry" });
    assert.equal(t.status, "pending");
    assert.equal(t.attempts, i);
  }
  t = applyOutcome(t, { outcome: "retry" });
  assert.equal(t.status, "unplaced");
  assert.equal(t.attempts, 3);
  assert.equal(t.title, SAID);
  assert.throws(() => applyOutcome(placed, { outcome: "retry" }));
  assert.deepEqual(moveTask({ ...p, status: "unplaced" }, "family").status, "parked");
  assert.equal(moveTask(placed, "work").slot, "work");
  assert.equal(moveTask(placed, null).status, "unplaced");
  assert.throws(() => moveTask({ ...placed, status: "pulled" }, "work"));
  assert.throws(() => moveTask(placed, "garden"));
});

// ---- Filing (8.4, 8.5, 8.6) through the store ----

async function setup({ native = true, online = true, key = KEY, reply = "placed-coaching" } = {}) {
  const store = await openStore({ idb: new IDBFactory() });
  if (key) await store.setApiKey(key);
  const toasts = [];
  const calls = [];
  const env = { reply, online };
  let clock = new Date("2026-12-06T10:00:00Z");
  const filer = makeFiler({
    store,
    native: () => native,
    online: () => env.online,
    fetchFn: (url, init) => fakeFetch(env.reply, calls)(url, init),
    toast: (t) => toasts.push(t),
    now: () => { clock = new Date(clock.getTime() + 1000); return clock; },
  });
  return { store, filer, toasts, calls, env };
}

test("8.4 placed: parked under its slot, toast \"Parked in {slot} · Undo\"", async () => {
  const { store, filer, toasts } = await setup();
  const t = await filer.capture(SAID);
  assert.equal(t.status, "parked");
  assert.equal(t.slot, "coaching");
  assert.deepEqual((await store.task(t.id)).status, "parked");
  assert.deepEqual(toasts.map((x) => [x.kind, x.text]), [["parked", "Parked in Coaching · Undo"]]);
  store.close();
});

test("8.4 could not place: unplaced at once (Unfiltered), toast \"Couldn't place this\"", async () => {
  for (const reply of ["unplaced-null-slot", "unplaced-unknown-slot", "unplaced-not-json", "unplaced-refusal", "unplaced-max-tokens"]) {
    const { store, filer, toasts } = await setup({ reply });
    const t = await filer.capture(SAID);
    assert.equal((await store.task(t.id)).status, "unplaced", reply);
    assert.deepEqual(toasts.map((x) => [x.kind, x.text]), [["couldnt", "Couldn't place this"]], reply);
    assert.equal(toasts[0].task.title.length > 0, true);
    store.close();
  }
});

test("8.5 any other 4xx: unplaced, to Unfiltered silently (no toast), the transcript as title", async () => {
  for (const reply of ["http-400", "http-404", "http-413"]) {
    const { store, filer, toasts } = await setup({ reply });
    const t = await filer.capture(SAID);
    const stored = await store.task(t.id);
    assert.equal(stored.status, "unplaced", reply);
    assert.equal(stored.title, SAID, reply);
    assert.deepEqual(toasts, [], reply);
    store.close();
  }
});

test("8.5 network, timeout, 429, 5xx: pending, one attempt spent, toast \"Saved · files when online\"", async () => {
  for (const reply of ["network", "http-429", "http-500", "http-529", "http-502-not-json"]) {
    const { store, filer, toasts } = await setup({ reply });
    const t = await filer.capture(SAID);
    const stored = await store.task(t.id);
    assert.equal(stored.status, "pending", reply);
    assert.equal(stored.attempts, 1, reply);
    assert.deepEqual(toasts.map((x) => [x.kind, x.text]), [["saved", "Saved · files when online"]], reply);
    store.close();
  }
});

test("8.5 timeout: 15 s and the note is pending", async () => {
  const store = await openStore({ idb: new IDBFactory() });
  await store.setApiKey(KEY);
  const r = await parseNote({ key: KEY, transcript: SAID, today: TODAY, slotTypes: types, fetchFn: fakeFetch("timeout"), timeoutMs: 20 });
  assert.equal(r.outcome, "retry");
  const t = await store.capture(SAID);
  assert.equal((await store.file(t.id, r)).status, "pending");
  store.close();
});

test("8.5 401 or 403: toast \"API key rejected · check Settings\", the task stays pending", async () => {
  for (const reply of ["http-401", "http-401-cors", "http-403"]) {
    const { store, filer, toasts } = await setup({ reply });
    const t = await filer.capture(SAID);
    const stored = await store.task(t.id);
    assert.equal(stored.status, "pending", reply);
    assert.equal(stored.attempts, 0, reply);
    assert.deepEqual(toasts.map((x) => [x.kind, x.text]), [["key", "API key rejected · check Settings"]], reply);
    store.close();
  }
});

test("8.5 retry: oldest first, once per trigger, silent; three failed attempts go to Unfiltered", async () => {
  const { store, filer, toasts, calls, env } = await setup({ reply: "network" });
  const a = await filer.capture("first note about the swim session");
  const b = await filer.capture("second note for Marta");
  toasts.length = 0;
  calls.length = 0;
  await filer.retry();
  assert.deepEqual(calls.map((c) => JSON.parse(c.init.body).messages[0].content), [a.transcript, b.transcript], "oldest first, once each");
  assert.deepEqual((await store.pending()).map((t) => t.attempts), [2, 2]);
  await filer.retry();
  assert.deepEqual(await store.pending(), [], "the third failed attempt");
  assert.equal((await store.task(a.id)).status, "unplaced");
  assert.equal((await store.task(a.id)).title, "first note about the swim session");
  assert.deepEqual(toasts, [], "retries are silent");

  // Success on retry files silently; one that cannot be placed goes to Unfiltered, also silently.
  const c = await filer.capture("third note");
  const d = await filer.capture("fourth note");
  toasts.length = 0;
  env.reply = "placed-coaching";
  await filer.retry();
  assert.equal((await store.task(c.id)).status, "parked");
  assert.equal((await store.task(d.id)).status, "parked");
  assert.deepEqual(toasts, []);
  env.reply = "network";
  const e = await filer.capture("fifth note");
  env.reply = "unplaced-null-slot";
  toasts.length = 0;
  await filer.retry();
  assert.equal((await store.task(e.id)).status, "unplaced");
  assert.deepEqual(toasts, []);
  store.close();
});

test("8.5 retry with a rejected key: one toast, the rest wait, nothing spent", async () => {
  const { store, filer, toasts, calls, env } = await setup({ reply: "network" });
  await filer.capture("one");
  await filer.capture("two");
  env.reply = "http-401";
  toasts.length = 0;
  calls.length = 0;
  await filer.retry();
  assert.equal(calls.length, 1);
  assert.deepEqual(toasts.map((t) => t.kind), ["key"]);
  assert.deepEqual((await store.pending()).map((t) => [t.status, t.attempts]), [["pending", 1], ["pending", 1]]);
  store.close();
});

test("8.5 offline: pending without a call or a spent attempt; retry waits for the network", async () => {
  const { store, filer, toasts, calls, env } = await setup({ online: false });
  const t = await filer.capture(SAID);
  assert.equal(calls.length, 0);
  assert.deepEqual([(await store.task(t.id)).status, (await store.task(t.id)).attempts], ["pending", 0]);
  assert.deepEqual(toasts.map((x) => x.text), ["Saved · files when online"]);
  await filer.retry();
  assert.equal(calls.length, 0, "no retry while offline");
  env.online = true;
  await filer.retry();
  assert.equal(calls.length, 1);
  assert.equal((await store.task(t.id)).status, "parked");
  store.close();
});

test("8.4 no API key: could not place, no call", async () => {
  const { store, filer, toasts, calls } = await setup({ key: null });
  const t = await filer.capture(SAID);
  assert.equal(calls.length, 0);
  assert.equal((await store.task(t.id)).status, "unplaced");
  assert.deepEqual(toasts.map((x) => x.kind), ["couldnt"]);
  store.close();
});

test("8.6 web preview: no call ever, the capture saved as unplaced with the toast", async () => {
  const { store, filer, toasts, calls } = await setup({ native: false });
  const t = await filer.capture(SAID);
  assert.equal(calls.length, 0);
  const stored = await store.task(t.id);
  assert.equal(stored.status, "unplaced");
  assert.equal(stored.title, SAID);
  assert.deepEqual(toasts.map((x) => x.kind), ["couldnt"]);
  await filer.retry();
  assert.equal(calls.length, 0);
  store.close();
});

test("rule 5: Undo deletes only while its toast is up, and never a pulled task", async () => {
  const { store, filer } = await setup();
  const t = await filer.capture(SAID);
  const shown = Date.now();
  assert.equal(await store.undoCapture(t.id, shown - UNDO_MS - 2000, shown), false, "too late");
  assert.ok(await store.task(t.id));
  assert.equal(await store.undoCapture(t.id, shown, shown + 3000), true);
  assert.equal(await store.task(t.id), undefined);
  assert.equal(canUndo({ status: "pulled" }, 0, 10), false);
  assert.equal(canUndo({ status: "done" }, 0, 10), false);
  store.close();
});

test("Move to: an unplaced task gets its slot; a parked one changes slot; Undo of a pick sends it back", async () => {
  const { store, filer } = await setup({ reply: "unplaced-null-slot" });
  const t = await filer.capture(SAID);
  assert.equal((await store.moveTo(t.id, "family")).status, "parked");
  assert.equal((await store.moveTo(t.id, "work")).slot, "work");
  assert.equal((await store.moveTo(t.id, null)).status, "unplaced");
  store.close();
});

test("an undone note being parsed is not brought back", async () => {
  const { store } = await setup();
  const t = await store.capture(SAID);
  await store.undoCapture(t.id, Date.now(), Date.now());
  assert.equal(await store.file(t.id, { outcome: "placed", fields: { title: "x", slot: "work", who: null, why: null, due: null } }), null);
  assert.equal(await store.task(t.id), undefined);
  store.close();
});

// ---- Section 9 ----

test("9 parked groups: section 3's order, newest first, empty groups out, Unfiltered apart; pending, pulled, done nowhere", () => {
  const mk = (slot, status, createdAt, title) => ({ id: title, slot, status, createdAt, title });
  const tasks = [
    mk("apps", "parked", "2026-12-01T10:00:00Z", "a1"),
    mk("work", "parked", "2026-12-01T10:00:00Z", "w-old"),
    mk("work", "parked", "2026-12-05T10:00:00Z", "w-new"),
    mk(null, "unplaced", "2026-12-02T10:00:00Z", "u-old"),
    mk(null, "unplaced", "2026-12-06T10:00:00Z", "u-new"),
    mk(null, "pending", "2026-12-06T10:00:00Z", "pending"),
    mk("work", "pulled", "2026-12-06T10:00:00Z", "pulled"),
    mk("family", "done", "2026-12-06T10:00:00Z", "done"),
  ];
  const { groups, unfiltered } = parkedGroups(tasks, types);
  assert.deepEqual(groups.map((g) => [g.type, g.name, g.hue, g.tasks.map((t) => t.title)]), [
    ["work", "Work", "#B6DB3F", ["w-new", "w-old"]],
    ["apps", "Apps", "#3FD0AC", ["a1"]],
  ]);
  assert.deepEqual(unfiltered.map((t) => t.title), ["u-new", "u-old"]);
  assert.deepEqual(parkedGroups([], types), { groups: [], unfiltered: [] });
  assert.deepEqual(SLOT_IDS, ["work", "personal", "family", "sports", "shomen", "coaching", "apps"]);
});

test("9 age: today, yesterday, N days ago, by local calendar day", () => {
  const at = (y, m, d, h) => new Date(y, m - 1, d, h).toISOString();
  assert.equal(ageLabel(at(2026, 12, 6, 0), "2026-12-06"), "today");
  assert.equal(ageLabel(at(2026, 12, 5, 23), "2026-12-06"), "yesterday");
  assert.equal(ageLabel(at(2026, 12, 1, 12), "2026-12-06"), "5 days ago");
  assert.equal(ageLabel(at(2026, 3, 28, 12), "2026-03-30"), "2 days ago", "across a DST change");
});

// ---- 8.2: speech ----

test("8.2 speech: the pieces of one session are joined", () => {
  const j = new Joiner();
  j.set("call Leo");
  j.set("call Leo about the dinner");
  j.commit();
  j.set("  on Friday ");
  assert.equal(j.text(), "call Leo about the dinner on Friday");
  j.commit();
  j.commit();
  assert.equal(j.text(), "call Leo about the dinner on Friday");
});

test("8.2 speech: which back end", () => {
  assert.equal(speechBackend({ Capacitor: { isNativePlatform: () => true, Plugins: { SpeechRecognition: {} } } }), "native");
  assert.equal(speechBackend({ Capacitor: { isNativePlatform: () => true, Plugins: {} } }), null);
  assert.equal(speechBackend({ webkitSpeechRecognition: function R() {} }), "web");
  assert.equal(speechBackend({}), null);
});

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** A fake of the community plugin's JS surface, as Capacitor injects it (window.Capacitor.Plugins.SpeechRecognition). */
function fakePlugin({ perm = "granted", available = true } = {}) {
  const ls = {};
  const p = {
    starts: [],
    listening: false,
    available: async () => ({ available }),
    checkPermissions: async () => ({ speechRecognition: perm }),
    requestPermissions: async () => ({ speechRecognition: perm }),
    start: async (o) => { p.starts.push(o); p.listening = true; },
    stop: async () => { p.listening = false; },
    isListening: async () => ({ listening: p.listening }),
    addListener: (ev, cb) => { (ls[ev] ??= []).push(cb); return { remove: async () => { ls[ev] = ls[ev].filter((x) => x !== cb); } }; },
    emit: (ev, d) => (ls[ev] ?? []).forEach((cb) => cb(d)),
  };
  return p;
}

test("8.2 APK speech: en-GB, partial results, restarted after each silence, one final from start to stop", async () => {
  const P = fakePlugin();
  const scope = { Capacitor: { isNativePlatform: () => true, Plugins: { SpeechRecognition: P } }, navigator: { onLine: true } };
  const s = createSpeech({ scope });
  const partials = [];
  let final = null;
  s.onPartial((t) => partials.push(t));
  s.onFinal((t) => { final = t; });
  s.onError((k) => assert.fail(`error ${k}`));
  await s.start();
  assert.deepEqual(P.starts[0], { language: "en-GB", maxResults: 1, partialResults: true, popup: false });
  P.emit("partialResults", { matches: ["send Marta"] });
  P.emit("partialResults", { matches: ["send Marta the roadmap"] });
  // A pause: Android ends the segment by itself.
  P.listening = false;
  P.emit("listeningState", { status: "stopped" });
  await wait(500);
  assert.equal(P.starts.length, 2, "listening again after the silence");
  P.emit("partialResults", { matches: ["before Thursday"] });
  assert.equal(partials.at(-1), "send Marta the roadmap before Thursday");
  s.stop();
  P.emit("partialResults", { matches: ["before Thursday's review"] }); // the last words, after stop
  await wait(1000);
  assert.equal(final, "send Marta the roadmap before Thursday's review");
});

test("8.2 APK speech: denied, no recogniser, offline, and failing segments each say which", async () => {
  const run = async (P, onLine = true) => {
    const s = createSpeech({ scope: { Capacitor: { isNativePlatform: () => true, Plugins: { SpeechRecognition: P } }, navigator: { onLine } } });
    let err = null;
    s.onError((k) => { err = k; });
    await s.start();
    return { s, err: () => err };
  };
  assert.equal((await run(fakePlugin({ perm: "denied" }))).err(), "denied");
  assert.equal((await run(fakePlugin({ available: false }))).err(), "unavailable");
  assert.equal((await run(fakePlugin(), false)).err(), "offline");
  // Three segments that end at once with nothing heard: recognition has failed (no endless restarts).
  const P = fakePlugin();
  P.start = async (o) => { P.starts.push(o); P.listening = false; };
  const { err } = await run(P);
  await wait(3800);
  assert.equal(err(), "failed");
  assert.ok(P.starts.length <= 4);
});

test("8.2 web speech: webkitSpeechRecognition en-GB, continuous, restarted on end, joined", async () => {
  const made = [];
  function R() { made.push(this); this.start = () => {}; this.stop = () => { setTimeout(() => this.onend(), 5); }; this.abort = () => {}; }
  const s = createSpeech({ scope: { webkitSpeechRecognition: R, navigator: { onLine: true } } });
  let final = null;
  s.onFinal((t) => { final = t; });
  await s.start();
  assert.equal(made[0].lang, "en-GB");
  assert.equal(made[0].continuous, true);
  assert.equal(made[0].interimResults, true);
  const res = (...parts) => ({ results: parts.map((p) => [{ transcript: p }]) });
  made[0].onresult(res("book the swim", " session"));
  made[0].onerror({ error: "no-speech" }); // a pause is not an error
  made[0].onend();
  await wait(10);
  assert.equal(made.length, 2, "started again");
  made[1].onresult(res("for Tuesday"));
  s.stop();
  await wait(50);
  assert.equal(final, "book the swim session for Tuesday");

  const d = createSpeech({ scope: { webkitSpeechRecognition: R, navigator: { onLine: true } } });
  let err = null;
  d.onError((k) => { err = k; });
  await d.start();
  made.at(-1).onerror({ error: "not-allowed" });
  assert.equal(err, "denied");
});
