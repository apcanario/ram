// ram rules: pure functions, no DOM, no IndexedDB (docs/SPEC.md section 5).
// The one home of the cap (section 1, rule 1): addItem below. store.js calls it for every way an item gets into a day.

export const SCHEMA_VERSION = 1;
export const MAX_SLOTS = 4;
export const MAX_ITEMS = 3;
export const TEXT_MAX = 80; // an item or a task title
export const CHIP_MAX = 24; // a chip or baseline label

export const PRESETS = ["weekday", "weekend", "trip"];
export const ITEM_KINDS = ["text", "chip", "task"];
export const TASK_STATUSES = ["pending", "unplaced", "parked", "pulled", "done"];

// Section 3. The seven slot types are fixed in v1; order is the order of the Parked tab and the picker.
export const SLOT_TYPES = [
  { id: "work", name: "Work", hue: "#B6DB3F", bakedIn: [] },
  { id: "personal", name: "Personal", hue: "#FF8F80", bakedIn: ["partner", "house", "meals", "chores", "inbox"] },
  { id: "family", name: "Family", hue: "#A98BF0", bakedIn: ["parents", "best friends"] },
  { id: "sports", name: "Sports", hue: "#5AA7F2", bakedIn: [] },
  { id: "shomen", name: "Shōmen", hue: "#F2503F", bakedIn: [] },
  { id: "coaching", name: "Coaching", hue: "#FFC233", bakedIn: [] },
  { id: "apps", name: "Apps", hue: "#3FD0AC", bakedIn: [] },
];
export const SLOT_IDS = SLOT_TYPES.map((t) => t.id);
export const CHIP_TYPES = ["personal", "family"]; // the types whose sheet has a baked-in chip row

export const BASELINE = ["no takeout", "meds", "ataraxia", "water"];

export const newId = () => crypto.randomUUID();

/** The seed rows of section 3, with fresh ids: settings and the seven slot types. */
export function seed(makeId = newId) {
  return {
    settings: { apiKey: null, baseline: BASELINE.map((label) => ({ id: makeId(), label })) },
    slotTypes: SLOT_TYPES.map((t) => ({
      id: t.id,
      name: t.name,
      hue: t.hue,
      bakedIn: t.bakedIn.map((label) => ({ id: makeId(), label })),
    })),
  };
}

// ---- Dates: local calendar days, YYYY-MM-DD, built from local year, month and day. Never toISOString(). ----

const pad = (n) => String(n).padStart(2, "0");

export function localDateKey(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function isDateKey(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = dateFromKey(s);
  return localDateKey(d) === s;
}

/** Local midnight of a date key. */
export function dateFromKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** The date key `n` calendar days from `key` (local; DST-safe because it moves by calendar day, not by 24 h). */
export function addDays(key, n) {
  const d = dateFromKey(key);
  d.setDate(d.getDate() + n);
  return localDateKey(d);
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Sun 6 Dec": the date as the boards show it (set in Anton uppercase by the CSS). */
export function dayLabel(key) {
  const d = dateFromKey(key);
  return `${WEEKDAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Section 4: the default a date carries by its weekday. */
export function presetFor(key) {
  const wd = dateFromKey(key).getDay();
  return wd === 0 || wd === 6 ? "weekend" : "weekday";
}

// ---- Text ----

export function clampText(s, max = TEXT_MAX) {
  return String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

// ---- Days and the cap ----

/**
 * A new day (section 5) with the given slot types, empty. Zero slots is allowed while a day is being planned: the
 * trip default is "4 open" (section 4), and a day exists for Today only once it has one slot (section 6.2).
 */
export function makeDay(date, preset, types = []) {
  if (!isDateKey(date)) throw new Error(`not a date key: ${date}`);
  if (types.length > MAX_SLOTS) throw new Error("at most 4 slots");
  return {
    date,
    preset: PRESETS.includes(preset) ? preset : presetFor(date),
    savedAt: null,
    slots: types.map((type) => ({ type, items: [] })),
    stash: {},
    baseline: [],
  };
}

/**
 * The cap (section 1, rule 1). Returns {ok: true, day, item} with a new day, or {ok: false, reason}.
 * Every entry point (typing, a chip, a pulled task) reaches a day through this function only.
 * item: {kind: "text", text} | {kind: "chip", chipId, text} | {kind: "task", taskId, text}
 */
export function addItem(day, type, item, makeId = newId) {
  const slot = day?.slots?.find((s) => s.type === type);
  if (!slot) return { ok: false, reason: "no-slot" };
  if (slot.items.length >= MAX_ITEMS) return { ok: false, reason: "full" };
  if (!item || !ITEM_KINDS.includes(item.kind)) return { ok: false, reason: "bad-item" };
  const text = clampText(item.text);
  if (!text) return { ok: false, reason: "empty" };
  const made = { id: makeId(), text, done: false, kind: item.kind };
  if (item.kind === "chip") {
    if (!CHIP_TYPES.includes(type)) return { ok: false, reason: "no-chips" }; // 6.3: personal and family only
    if (!item.chipId) return { ok: false, reason: "bad-item" };
    if (slot.items.some((i) => i.kind === "chip" && i.chipId === item.chipId)) return { ok: false, reason: "duplicate" };
    made.chipId = item.chipId;
  }
  if (item.kind === "task") {
    if (!item.taskId) return { ok: false, reason: "bad-item" };
    if (day.slots.some((s) => s.items.some((i) => i.taskId === item.taskId))) return { ok: false, reason: "duplicate" };
    made.taskId = item.taskId;
  }
  const next = structuredClone(day);
  next.slots.find((s) => s.type === type).items.push(made);
  return { ok: true, day: next, item: made };
}

/**
 * Why a whole day breaks section 5 and the cap, or null: at most 4 slots, no type twice, at most 3 items a slot.
 * store.putDay refuses a day this rejects, so no write of a whole day can pass the cap (section 1, rule 1).
 */
export function dayError(d) {
  if (!isObj(d) || !isDateKey(d.date) || !PRESETS.includes(d.preset)) return "day";
  if (!(d.savedAt === null || isStr(d.savedAt))) return `day ${d.date} savedAt`;
  if (!Array.isArray(d.slots) || d.slots.length > MAX_SLOTS) return `day ${d.date} slots`;
  const types = new Set();
  for (const s of d.slots) {
    if (!isObj(s) || !SLOT_IDS.includes(s.type) || types.has(s.type)) return `day ${d.date} slot`;
    types.add(s.type);
    if (!Array.isArray(s.items) || s.items.length > MAX_ITEMS) return `day ${d.date} ${s.type} over the cap`;
    if (s.items.some(itemErr)) return `day ${d.date} item`;
  }
  if (!isObj(d.stash)) return `day ${d.date} stash`;
  for (const [type, items] of Object.entries(d.stash)) {
    if (!SLOT_IDS.includes(type) || !Array.isArray(items) || items.some(itemErr)) return `day ${d.date} stash`;
  }
  if (!Array.isArray(d.baseline) || !d.baseline.every((c) => isObj(c) && isStr(c.id) && isStr(c.label) && c.label.length <= CHIP_MAX && typeof c.done === "boolean")) return `day ${d.date} baseline`;
  return null;
}

// ---- Backup: export, validation, migration (section 5) ----

/**
 * Data migration steps for a backup, one per version: DATA_STEPS[v] turns a version v-1 backup into version v.
 * v1 has no steps; the mechanism runs from S1 so a v2 only adds an entry here (and one in store.js UPGRADE_STEPS).
 */
export const DATA_STEPS = {};

export function migrateBackup(data, steps = DATA_STEPS, target = SCHEMA_VERSION) {
  let out = structuredClone(data);
  for (let v = out.schemaVersion + 1; v <= target; v++) {
    if (typeof steps[v] !== "function") throw new Error(`no migration step to version ${v}`);
    out = steps[v](out);
    out.schemaVersion = v;
  }
  return out;
}

/** The backup object of a database snapshot. Never carries the API key. */
export function makeBackup({ settings, slotTypes, days, tasks }, now = new Date()) {
  return {
    app: "ram",
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(), // a timestamp, not a date key
    settings: { baseline: structuredClone(settings?.baseline ?? []) },
    slotTypes: structuredClone(slotTypes ?? []),
    days: structuredClone(days ?? []),
    tasks: structuredClone(tasks ?? []),
  };
}

const isObj = (o) => o !== null && typeof o === "object" && !Array.isArray(o);
const isStr = (s) => typeof s === "string";
const isLabelList = (l, max) => Array.isArray(l) && l.every((c) => isObj(c) && isStr(c.id) && isStr(c.label) && c.label.length <= max);

function itemErr(i) {
  if (!isObj(i) || !isStr(i.id) || !isStr(i.text) || typeof i.done !== "boolean") return "item";
  if (i.text.length > TEXT_MAX) return "item over 80";
  if (!ITEM_KINDS.includes(i.kind)) return "item kind";
  if (i.kind === "chip" && !isStr(i.chipId)) return "chip item";
  if (i.kind === "task" && !isStr(i.taskId)) return "task item";
  return null;
}

/** Checks a parsed backup's shape and version. Returns null when it is good, or a short reason. */
export function backupError(b) {
  if (!isObj(b) || b.app !== "ram") return "not a ram backup";
  if (!Number.isInteger(b.schemaVersion) || b.schemaVersion < 1) return "no schema version";
  if (b.schemaVersion > SCHEMA_VERSION) return "made by a newer version of ram";
  if (!isObj(b.settings) || !isLabelList(b.settings.baseline, CHIP_MAX)) return "settings";
  if (!Array.isArray(b.slotTypes) || b.slotTypes.length !== SLOT_IDS.length) return "slot types";
  for (const id of SLOT_IDS) {
    const t = b.slotTypes.find((x) => isObj(x) && x.id === id);
    if (!t || !isStr(t.name) || !isStr(t.hue) || !isLabelList(t.bakedIn, CHIP_MAX)) return `slot type ${id}`;
  }
  if (!Array.isArray(b.days) || !Array.isArray(b.tasks)) return "days or tasks";
  for (const d of b.days) {
    const e = dayError(d);
    if (e) return e;
  }
  if (new Set(b.days.map((d) => d.date)).size !== b.days.length) return "a date twice";
  for (const t of b.tasks) {
    if (!isObj(t) || !isStr(t.id) || !isStr(t.title) || !isStr(t.transcript) || !isStr(t.createdAt)) return "task";
    if (t.title.length > TEXT_MAX) return "task title over 80";
    if (Number.isNaN(Date.parse(t.createdAt))) return "task createdAt";
    if (!(t.slot === null || SLOT_IDS.includes(t.slot))) return "task slot";
    if (!TASK_STATUSES.includes(t.status)) return "task status";
    for (const f of ["who", "why"]) if (!(t[f] === null || isStr(t[f]))) return `task ${f}`;
    if (!(t.due === null || isDateKey(t.due))) return "task due";
    if (!(t.day === null || isDateKey(t.day))) return "task day";
    if (!Number.isInteger(t.attempts) || t.attempts < 0) return "task attempts";
  }
  return null;
}

/**
 * Validates and migrates a backup, keeping only the fields of section 5 (an `apiKey` in it, from anywhere, is
 * dropped). Returns {ok: true, data} or {ok: false, reason}.
 */
export function readBackup(b) {
  const err = backupError(b);
  if (err) return { ok: false, reason: err };
  const m = migrateBackup(b);
  return {
    ok: true,
    data: {
      baseline: m.settings.baseline.map(({ id, label }) => ({ id, label })),
      // Section 3 fixes the seven types: name and hue always come from SLOT_TYPES, only the chips from the backup.
      slotTypes: SLOT_TYPES.map(({ id, name, hue }) => ({
        id, name, hue, bakedIn: m.slotTypes.find((t) => t.id === id).bakedIn.map(({ id: cid, label }) => ({ id: cid, label })),
      })),
      days: m.days.map(pickDay),
      tasks: m.tasks.map(pickTask),
    },
  };
}

function pickItem({ id, text, done, kind, chipId, taskId }) {
  const i = { id, text, done, kind };
  if (kind === "chip") i.chipId = chipId;
  if (kind === "task") i.taskId = taskId;
  return i;
}

function pickDay(d) {
  return {
    date: d.date,
    preset: d.preset,
    savedAt: d.savedAt,
    slots: d.slots.map((s) => ({ type: s.type, items: s.items.map(pickItem) })),
    stash: Object.fromEntries(Object.entries(d.stash).map(([t, items]) => [t, items.map(pickItem)])),
    baseline: d.baseline.map(({ id, label, done }) => ({ id, label, done })),
  };
}

export const TASK_FIELDS = ["id", "slot", "title", "who", "why", "due", "transcript", "createdAt", "status", "day", "attempts"];

function pickTask(t) {
  return Object.fromEntries(TASK_FIELDS.map((f) => [f, t[f]]));
}

/** A label list after an edit: trimmed, cut to the chip limit, empties dropped. */
export function cleanLabels(list) {
  return list
    .map((c) => ({ id: c.id, label: clampText(c.label, CHIP_MAX) }))
    .filter((c) => c.label);
}
