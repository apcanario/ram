// The parts of the data proof that run beside the store: in a page (data.mjs) and in Node (../data.test.js). No import: it is served as it is.
// Everything here talks to IndexedDB itself, never through www/js/store.js, so it says what is truly in the database.

const wait = (req) => new Promise((ok, no) => { req.onsuccess = () => ok(req.result); req.onerror = () => no(req.error); });
const over = (tx) => new Promise((ok, no) => { tx.oncomplete = () => ok(); tx.onabort = () => no(tx.error); });

/** The clock and the ids stand still, so two runs write the same bytes. */
export function hold(first = 0, start = "2026-12-09T09:00:00.000Z") {
  let n = first;
  const id = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
  Object.defineProperty(globalThis.crypto, "randomUUID", { value: id, configurable: true, writable: true });
  const Real = Date, at = Real.parse(start);
  globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [at])); } static now() { return at; } };
  return () => { delete globalThis.crypto.randomUUID; globalThis.Date = Real; };
}

/** Puts a fixture (the shape that `dump` gives) into an empty database, with its own version, stores and indexes. */
export async function load(idb, name, fixture) {
  const req = idb.open(name, fixture.version);
  req.onupgradeneeded = () => {
    for (const s of fixture.stores) {
      const os = req.result.createObjectStore(s.name, { keyPath: s.keyPath, autoIncrement: s.auto });
      for (const i of s.indexes) os.createIndex(i.name, i.keyPath, { unique: i.unique, multiEntry: i.multi });
      for (const [key, value] of s.rows) if (s.keyPath === null) os.put(value, key); else os.put(value);
    }
  };
  (await wait(req)).close();
}

/** The whole database as it is: the version, each store, its key path, its indexes, each row. */
export async function dump(idb, name) {
  const db = await wait(idb.open(name));
  const out = { version: db.version, stores: [] };
  const names = [...db.objectStoreNames];
  if (names.length) {
    const tx = db.transaction(names), end = over(tx);
    for (const s of names) {
      const os = tx.objectStore(s);
      const keys = await wait(os.getAllKeys()), rows = await wait(os.getAll());
      const indexes = [];
      for (const i of [...os.indexNames].map((x) => os.index(x))) indexes.push({ name: i.name, keyPath: i.keyPath, unique: i.unique, multi: i.multiEntry, found: (await wait(i.getAllKeys())) });
      out.stores.push({ name: s, keyPath: os.keyPath, auto: os.autoIncrement, indexes, rows: keys.map((k, i) => [k, rows[i]]) });
    }
    await end; // else the connection is still closing when the next open comes, and that one is blocked
  }
  db.close();
  return out;
}

const plain = (v) => JSON.stringify(v, (_, x) => (x === undefined ? { "is undefined": true } : x));

/** A dump as text, one row on a line. */
export const tell = (d) => [`version ${d.version}`, ...d.stores.flatMap((s) => [
  `store ${s.name}, key ${s.keyPath ?? "given"}${s.auto ? ", counts" : ""}, ${s.rows.length} rows`,
  ...s.indexes.map((i) => `  index ${i.name} on ${i.keyPath}${i.unique ? ", unique" : ""}${i.multi ? ", many" : ""}: ${plain(i.found)}`),
  ...s.rows.map(([k, v]) => `  ${plain(k)} ${plain(v)}`),
])].join("\n");

/** What a promise came to, in words. */
export async function said(p) {
  try { const v = await p; return `gives ${v === undefined ? "nothing" : plain(v)}`; } catch (e) { return `fails: ${e?.name}: ${e?.message}`; }
}

/** A few days of invented use, `shift` days after the 7th of December 2026. Each step is a public method of the store; `out` takes a line for each. Steps that a version of the store does not have are left out. */
export async function life(s, rules, shift = 0) {
  const out = [], on = (d) => `2026-12-${String(d + shift).padStart(2, "0")}`;
  const at = (d, h = 9) => new Date(`${on(d)}T${String(h).padStart(2, "0")}:00:00.000Z`);
  const has = (m) => typeof s[m] === "function";
  const step = async (m, ...a) => { if (!has(m)) return undefined; let v; const line = await said((async () => (v = await s[m](...a)))()); out.push(`${m}(${a.map((x) => (typeof x === "function" ? "f" : plain(x))).join(", ")}) ${line}`); return v; };
  const placed = (slot, title, more = {}) => ({ outcome: "placed", fields: { title, slot, who: null, why: null, due: null, ...more } });

  await step("setApiKey", "  invented-key  ");
  await step("setBaseline", [{ id: "b1", label: "water" }, { id: "b2", label: "stretch, and a label that is far too long" }, { id: "b3", label: "  " }, { id: "b4", label: "lê ñ 日本 🌱" }]);
  await step(has("setFixedItems") ? "setFixedItems" : "setBakedIn", "personal", [{ id: "p1", label: "plants" }, { id: "p2", label: "post" }, { id: "p3", label: "piano" }, { id: "p4", label: "pool" }]);
  await step("setBakedIn", "nowhere", []);
  await step("addCategory", { name: "Garden", hue: "#3FD0AC", description: "plants and tools" });
  await step("addCategory", { name: "  ", hue: "#3FD0AC", description: "" });
  await step("addCategory", { name: "Attic", hue: "#F2503F", description: "" }, () => "attic");
  await step("editCategory", "attic", { name: "Attic 2", description: "boxes" });
  await step("moveCategory", "attic", -1);
  await step("moveCategory", "work", -1);

  // eight notes, in every state that a note can be in
  const notes = [];
  for (const [i, words] of ["buy seeds for the balcony", "ask Marta about the invoice", "call the venue \"Azul\"\nbefore noon", "book the train", "sort the drawer", "mend the lamp", "paint the fence", "x".repeat(200)].entries()) {
    if (has("capture")) notes.push(await step("capture", words, at(6, 8 + i)));
    else { const t = { id: rules.newId?.() ?? crypto.randomUUID(), slot: null, title: words.slice(0, 80), who: null, why: null, due: null, transcript: words, createdAt: at(6, 8 + i).toISOString(), status: "pending", day: null, attempts: 0 }; await step("putTask", t); notes.push(t); }
  }
  await step("capture", "   ");
  const id = notes.map((n) => n?.id);
  await step("file", id[0], placed("personal", "Buy seeds", { why: "spring", due: "2027-03-01" }));
  await step("file", id[1], placed("work", "Ask Marta about the invoice", { who: "Marta" }));
  await step("file", id[2], placed("work", "Call the venue"));
  await step("file", id[3], placed("garden-that-is-not", "Book the train"));
  await step("file", id[4], { outcome: "unplaced", fields: { title: "Sort the drawer", slot: null, who: null, why: null, due: null }, error: { kind: "http", status: 400, type: "invalid_request_error", message: "no" } });
  await step("file", id[5], { outcome: "retry", error: "HTTP 529" });
  await step("file", id[6], placed("family", "Paint the fence"));
  await step("file", id[0], placed("work", "a second answer comes too late"));
  if (!has("file")) for (const [i, slot, title] of [[0, "personal", "Buy seeds"], [1, "work", "Ask Marta about the invoice"], [2, "work", "Call the venue"], [6, "family", "Paint the fence"]]) await step("putTask", { ...notes[i], slot, title, status: "parked" });
  await step("pending");
  await step("moveTo", id[4], "sports");
  await step("moveTo", id[4], null);

  // three days
  const day = async (date, preset, types) => { if (has("planDay")) { await step("planDay", date); await step("setPreset", date, preset); } else await step("putDay", rules.makeDay(date, preset, types)); };
  await day(on(7), "weekday", ["work", "personal"]);
  await day(on(8), "weekend", ["personal", "family"]);
  await day(on(9), "weekday", ["work", "personal"]);
  await step("addSlot", on(7), "sports");
  await step("addSlot", on(7), "family");
  await step("addSlot", on(7), "apps");
  const a = await step("addItem", on(7), "work", { kind: "text", text: "Write the brief" });
  await step("addItem", on(7), "work", { kind: "task", taskId: id[1] });
  await step("addItem", on(7), "work", { kind: "text", text: "  " });
  await step("addItem", on(7), "work", { kind: "text", text: "Third" });
  await step("addItem", on(7), "work", { kind: "text", text: "Fourth" });
  await step("addItem", on(7), "personal", { kind: "chip", chipId: "p1", text: "plants" });
  await step("addItem", on(7), "personal", { kind: "chip", chipId: "none", text: "none" });
  await step("addItem", on(7), "personal", { kind: "task", taskId: id[0] });
  await step("addPerson", on(7), "Leo");
  await step("addPerson", on(7), "leo");
  await step("addPerson", on(7), "Ines");
  await step("saveDay", on(7), at(6, 20));
  await step("swapSlot", on(7), "sports", "apps");
  await step("removeSlot", on(8), "personal");
  await step("setItemText", on(7), "work", a?.item?.id, "Write the short brief");
  await step("addItem", on(9), "work", { kind: "task", taskId: id[2] });
  await step("addItem", on(9), "personal", { kind: "text", text: "Swim" });
  await step("putDay", { date: on(10), preset: "weekday", savedAt: null, slots: [{ type: "work", items: [1, 2, 3, 4].map((i) => ({ id: `i${i}`, text: `${i}`, done: false, kind: "text" })) }], stash: {}, baseline: [] });
  await step("putDay", rules.makeDay(on(11), "trip", []));

  // Monday the 7th, then the 9th
  await step("showToday", on(7));
  const week = await step("day", on(7));
  if (has("tickItem")) {
    for (const t of week.slots) for (const it of t.items.slice(0, 2)) await step("tickItem", on(7), t.type, it.id, on(7));
    if (week.baseline[0]) await step("tickBaseline", on(7), week.baseline[0].id, on(7));
    await step("tickBaseline", on(9), "b1", on(7));
    const pulled = week.slots.find((t) => t.type === "personal")?.items.find((i) => i.kind === "task");
    if (pulled) await step("tickItem", on(7), "personal", pulled.id, on(7));
  }
  await step("setBaseline", [{ id: "b1", label: "water" }, { id: "b9", label: "read" }]);
  await step("rollover", on(9));
  await step("showToday", on(9));
  await step("previousDay", on(9));
  await step("editItem", on(7), "work", a?.item?.id, "Write it");
  await step("editItem", on(7), "work", a?.item?.id, "   ");
  await step("editTask", id[2], "Call the venue again");
  await step("editTask", "none", "x");
  const gone = await step("deleteTask", id[6]);
  if (gone?.undo) await step("undo", gone.undo, Date.now());
  const cut = await step("deleteItem", on(9), "work", (await s.day(on(9)))?.slots.find((t) => t.type === "work")?.items[0]?.id);
  if (cut?.undo) await step("undo", cut.undo, Date.now() - 60000);
  const cat = await step("deleteCategory", "personal", on(9));
  if (cat?.undo) await step("undo", cat.undo, Date.now());
  await step("deleteCategory", "personal", on(9));
  await step("undoLabels", { kind: "baseline", before: [{ id: "b1", label: "water" }], after: [{ id: "b1", label: "water" }, { id: "b9", label: "read" }] }, Date.now());
  await step("undoCapture", id[7], Date.now());
  await step("slotTypes");
  await step("categories");
  await step("baseline");
  await step("apiKey");
  await step("meta");
  await step("days");
  await step("tasks");
  await step("task", id[1]);
  return out;
}
