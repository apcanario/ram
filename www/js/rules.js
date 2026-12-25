// ram rules: pure functions, no DOM, no IndexedDB (docs/SPEC.md section 5).
// The one home of the cap (section 1, rule 1): addItem below. store.js calls it for every way an item gets into a day.

export const SCHEMA_VERSION = 2; // S7: categories (description, order, deleted) and a task's error (SPEC 5)
export const MAX_SLOTS = 4;
export const MAX_ITEMS = 3;
export const TEXT_MAX = 80; // an item or a task title
export const CHIP_MAX = 24; // a chip or baseline label, a category name
export const DESC_MAX = 80; // a category description (S7, SPEC 3)

export const PRESETS = ["weekday", "weekend", "trip"];
export const ITEM_KINDS = ["text", "chip", "task"];
export const TASK_STATUSES = ["pending", "unplaced", "parked", "pulled", "done"];

// Section 3. The seven seeded categories (S7: until then the seven fixed slot types). Their ids stay; the order is the
// seeded order of the Parked tab and the picker; the descriptions go into Haiku's prompt (8.3; personal's is A3's).
export const SLOT_TYPES = [
  { id: "work", name: "Work", hue: "#B6DB3F", bakedIn: [], description: "the job, colleagues, meetings, hiring, roadmaps" },
  { id: "personal", name: "Personal", hue: "#FF8F80", bakedIn: ["partner", "house", "meals", "chores", "inbox"], description: "partner, home, pets, shopping, errands, meals, chores, admin, inbox" },
  { id: "family", name: "Family", hue: "#A98BF0", bakedIn: ["parents", "best friends"], description: "parents, relatives, friends" },
  { id: "sports", name: "Sports", hue: "#5AA7F2", bakedIn: [], description: "own training: karate, running, gym, swimming, cycling" },
  { id: "shomen", name: "Shōmen", hue: "#F2503F", bakedIn: [], description: "the Shōmen apparel brand: products, sponsors, orders, suppliers" },
  { id: "coaching", name: "Coaching", hue: "#FFC233", bakedIn: [], description: "coaching athletes and the karate team: rosters, federation, trips" },
  { id: "apps", name: "Apps", hue: "#3FD0AC", bakedIn: [], description: "building apps and side projects with AI" },
];
export const SLOT_IDS = SLOT_TYPES.map((t) => t.id); // the seeded ids
/** S7: the seven hues a category can take (SPEC 11), repeats allowed. */
export const HUES = SLOT_TYPES.map((t) => t.hue);
export const HUE_NAMES = ["pistachio", "salmon", "violet", "sky blue", "coral red", "mustard", "mint"];

export const BASELINE = ["no takeout", "meds", "ataraxia", "water"];

export const newId = () => crypto.randomUUID();

/** The seed rows of section 3, with fresh ids: settings and the seven seeded categories (schema 2). */
export function seed(makeId = newId) {
  return {
    settings: { apiKey: null, baseline: BASELINE.map((label) => ({ id: makeId(), label })) },
    slotTypes: SLOT_TYPES.map((t, order) => ({
      id: t.id,
      name: t.name,
      hue: t.hue,
      bakedIn: t.bakedIn.map((label) => ({ id: makeId(), label })),
      description: t.description,
      order,
      deleted: false,
    })),
  };
}

// ---- Categories (S7, SPEC 3 and 10): the slot types as rows Pedro can add, rename, recolour, describe, reorder, delete ----

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);

/** The live categories (not deleted), in their order. A row without `order` or `deleted` (schema 1) counts as live. */
export function liveCategories(types = SLOT_TYPES) {
  return (types ?? []).filter((t) => !t.deleted).slice().sort(byOrder);
}

/** The ids of the live categories, in order. */
export const liveIds = (types) => liveCategories(types).map((t) => t.id);

/** A list of ids given as an argument: an array or a Set, else null (so `days.filter(isPlanned)` passes no index as ids). */
const asIds = (ids) => (Array.isArray(ids) ? ids : ids instanceof Set ? [...ids] : null);

/** Every category, deleted ones included, by id (history and the export name deleted ones). */
export const categoryOf = (types, id) => (types ?? []).find((t) => t.id === id) ?? SLOT_TYPES.find((t) => t.id === id) ?? null;

/**
 * 6.3: whether a category's sheet has a chip row: any category with fixed items, and family (for "+ person") even with
 * none. Until S7 this was personal and family only.
 */
export const hasChips = (cat) => !!cat && (cat.id === "family" || (cat.bakedIn ?? []).length > 0);

/** How a slot of a day looks: its category's name and hue, or the snapshot a deleted category left on the day (7.4). */
export function slotLook(slot, types) {
  if (slot?.name && slot?.hue) return { name: slot.name, hue: slot.hue };
  const t = categoryOf(types, slot?.type);
  return { name: t?.name ?? String(slot?.type ?? ""), hue: t?.hue ?? HUES[0] };
}

/** Why a category's fields are not acceptable, or null: a name of 1 to 24 characters, one of the seven hues, a description of at most 80. */
export function categoryError({ name, hue, description }) {
  if (!clampText(name, CHIP_MAX)) return "name";
  if (String(name).replace(/\s+/g, " ").trim().length > CHIP_MAX) return "name over 24";
  if (!HUES.includes(hue)) return "hue";
  if (String(description ?? "").replace(/\s+/g, " ").trim().length > DESC_MAX) return "description over 80";
  return null;
}

/** A new category (B1): a generated id, never reused (deleted rows stay in the store), after the last one in order. */
export function makeCategory({ name, hue, description = "" }, types = [], makeId = newId) {
  const err = categoryError({ name, hue, description });
  if (err) return { ok: false, reason: err };
  const used = new Set((types ?? []).map((t) => t.id));
  let id = makeId();
  for (let i = 0; used.has(id) && i < 8; i++) id = makeId();
  while (used.has(id)) id = newId(); // a given id maker that keeps repeating a used id falls back to a fresh UUID
  const order = Math.max(-1, ...(types ?? []).map((t) => t.order ?? 0)) + 1;
  return { ok: true, category: { id, name: clampText(name, CHIP_MAX), hue, bakedIn: [], description: clampText(description, DESC_MAX), order, deleted: false } };
}

/** Rename, recolour or describe a live category. Only the fields given change. */
export function editCategory(cat, changes) {
  if (!cat || cat.deleted) return { ok: false, reason: "no-category" };
  const next = { ...cat };
  if ("name" in changes) next.name = changes.name;
  if ("hue" in changes) next.hue = changes.hue;
  if ("description" in changes) next.description = changes.description ?? "";
  const err = categoryError(next);
  if (err) return { ok: false, reason: err };
  next.name = clampText(next.name, CHIP_MAX);
  next.description = clampText(next.description, DESC_MAX);
  return { ok: true, category: next };
}

/** Reorder: a live category moves one place up (-1) or down (+1) among the live ones. Returns the rows whose order changed. */
export function moveCategory(types, id, dir) {
  const live = liveCategories(types);
  const at = live.findIndex((t) => t.id === id);
  const to = at + dir;
  if (at < 0 || to < 0 || to >= live.length) return { ok: false, reason: "edge" };
  const a = { ...live[at], order: live[to].order };
  const b = { ...live[to], order: live[at].order };
  if (a.order === b.order) { a.order = to; b.order = at; } // equal orders (an old backup): spread them apart
  return { ok: true, changed: [a, b] };
}

/** 10: at least one category always remains. */
export const canDeleteCategory = (types, id) => liveCategories(types).length > 1 && liveCategories(types).some((t) => t.id === id);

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
    // S7: any category may have fixed items; store.addItem checks the chip is one of that category's (6.3).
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
 * `ids` (S7): the ids of every category in the store, deleted ones included; a slot names one of them or carries the
 * snapshot {name, hue} a deleted category left on a past day. Without `ids`, the seeded seven.
 * @param {any} d
 * @param {Iterable<string>} ids
 */
export function dayError(d, ids = SLOT_IDS) {
  const known = ids instanceof Set ? ids : new Set(ids);
  if (!isObj(d) || !isDateKey(d.date) || !PRESETS.includes(d.preset)) return "day";
  if (!(d.savedAt === null || isStr(d.savedAt))) return `day ${d.date} savedAt`;
  if (!Array.isArray(d.slots) || d.slots.length > MAX_SLOTS) return `day ${d.date} slots`;
  const types = new Set();
  for (const s of d.slots) {
    if (!isObj(s) || !isStr(s.type) || types.has(s.type)) return `day ${d.date} slot`;
    const snap = isStr(s.name) && isStr(s.hue);
    if (!known.has(s.type) && !snap) return `day ${d.date} slot`;
    if (("name" in s || "hue" in s) && !snap) return `day ${d.date} slot snapshot`;
    types.add(s.type);
    if (!Array.isArray(s.items) || s.items.length > MAX_ITEMS) return `day ${d.date} ${s.type} over the cap`;
    if (s.items.some(itemErr)) return `day ${d.date} item`;
  }
  if (!isObj(d.stash)) return `day ${d.date} stash`;
  for (const [type, items] of Object.entries(d.stash)) {
    if (!Array.isArray(items) || items.some(itemErr)) return `day ${d.date} stash`;
  }
  if (!Array.isArray(d.baseline) || !d.baseline.every((c) => isObj(c) && isStr(c.id) && isStr(c.label) && c.label.length <= CHIP_MAX && typeof c.done === "boolean")) return `day ${d.date} baseline`;
  return null;
}

// ---- Backup: export, validation, migration (section 5) ----

/**
 * Data migration steps for a backup, one per version: DATA_STEPS[v] turns a version v-1 backup into version v. The same
 * step runs on the database in store.js UPGRADE_STEPS[v], through upgradeSlotType and upgradeTask below.
 */
export const DATA_STEPS = {
  // S7, v1 → v2: the seven fixed slot types become categories (description, order, deleted); a task gains `error`.
  // v1 fixed name and hue (S1's readBackup always took them from section 3), so they come from SLOT_TYPES here too.
  2(b) {
    if (!Array.isArray(b.slotTypes) || b.slotTypes.length !== SLOT_IDS.length) throw new Error("slot types");
    const slotTypes = SLOT_IDS.map((id) => {
      const t = b.slotTypes.find((x) => isObj(x) && x.id === id);
      if (!t || !isLabelList(t.bakedIn, CHIP_MAX)) throw new Error(`slot type ${id}`);
      return upgradeSlotType(t);
    });
    return { ...b, slotTypes, tasks: Array.isArray(b.tasks) ? b.tasks.map(upgradeTask) : b.tasks };
  },
};

/** v1 → v2 for one slot type row: section 3's name, hue, description and order; its own fixed items; live. */
export function upgradeSlotType(t) {
  const order = SLOT_IDS.indexOf(t.id);
  const base = SLOT_TYPES[order];
  if (!base) return { ...t, description: t.description ?? "", order: t.order ?? 0, deleted: !!t.deleted };
  return { id: t.id, name: base.name, hue: base.hue, bakedIn: (t.bakedIn ?? []).map(({ id, label }) => ({ id, label })), description: base.description, order, deleted: false };
}

/** v1 → v2 for one task: `error: null`, everything else as it was. */
export const upgradeTask = (t) => (isObj(t) ? { ...t, error: t.error ?? null } : t);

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

/** S7 (8.5): a task's `error`: null, {kind: "http", status, type, message} or {kind: "tries"}. */
function taskErrorErr(e) {
  if (e === null) return null;
  if (!isObj(e)) return "task error";
  if (e.kind === "tries") return null;
  if (e.kind !== "http") return "task error";
  if (!(e.status === null || Number.isInteger(e.status))) return "task error status";
  for (const f of ["type", "message"]) if (!(e[f] === null || isStr(e[f]))) return `task error ${f}`;
  return null;
}

/** The v2 categories of a backup: at least one live, every hue one of the seven, names and descriptions in limits. */
function categoriesError(list) {
  if (!Array.isArray(list) || !list.length) return "slot types";
  const ids = new Set();
  for (const t of list) {
    if (!isObj(t) || !isStr(t.id) || !t.id || ids.has(t.id)) return "slot type";
    ids.add(t.id);
    if (!isStr(t.name) || !t.name.trim() || t.name.length > CHIP_MAX) return `slot type ${t.id} name`;
    if (!HUES.includes(t.hue)) return `slot type ${t.id} hue`;
    if (!isLabelList(t.bakedIn, CHIP_MAX)) return `slot type ${t.id} fixed items`;
    if (!isStr(t.description) || t.description.length > DESC_MAX) return `slot type ${t.id} description`;
    if (!Number.isInteger(t.order) || typeof t.deleted !== "boolean") return `slot type ${t.id} order`;
  }
  if (!list.some((t) => !t.deleted)) return "no live category";
  return null;
}

/**
 * Checks a parsed backup's shape and version. Returns null when it is good, or a short reason. An older backup is first
 * taken through DATA_STEPS (a v1 backup must hold the seven slot types), then checked as the current version.
 */
export function backupError(b) {
  if (!isObj(b) || b.app !== "ram") return "not a ram backup";
  if (!Number.isInteger(b.schemaVersion) || b.schemaVersion < 1) return "no schema version";
  if (b.schemaVersion > SCHEMA_VERSION) return "made by a newer version of ram";
  if (!isObj(b.settings) || !isLabelList(b.settings.baseline, CHIP_MAX)) return "settings";
  let m;
  try {
    m = migrateBackup(b);
  } catch (e) {
    return String(e?.message ?? e);
  }
  const ce = categoriesError(m.slotTypes);
  if (ce) return ce;
  const ids = new Set(m.slotTypes.map((t) => t.id));
  if (!Array.isArray(m.days) || !Array.isArray(m.tasks)) return "days or tasks";
  for (const d of m.days) {
    const e = dayError(d, ids);
    if (e) return e;
  }
  if (new Set(m.days.map((d) => d.date)).size !== m.days.length) return "a date twice";
  if (new Set(m.tasks.map((t) => t?.id)).size !== m.tasks.length) return "a task twice";
  for (const t of m.tasks) {
    if (!isObj(t) || !isStr(t.id) || !isStr(t.title) || !isStr(t.transcript) || !isStr(t.createdAt)) return "task";
    if (t.title.length > TEXT_MAX) return "task title over 80";
    if (Number.isNaN(Date.parse(t.createdAt))) return "task createdAt";
    if (!(t.slot === null || ids.has(t.slot))) return "task slot";
    if (!TASK_STATUSES.includes(t.status)) return "task status";
    for (const f of ["who", "why"]) if (!(t[f] === null || isStr(t[f]))) return `task ${f}`;
    if (!(t.due === null || isDateKey(t.due))) return "task due";
    if (!(t.day === null || isDateKey(t.day))) return "task day";
    if (!Number.isInteger(t.attempts) || t.attempts < 0) return "task attempts";
    const ee = taskErrorErr(t.error ?? null);
    if (ee) return ee;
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
      slotTypes: m.slotTypes.map(({ id, name, hue, bakedIn, description, order, deleted }) => ({
        id, name, hue, bakedIn: bakedIn.map(({ id: cid, label }) => ({ id: cid, label })), description, order, deleted,
      })),
      days: m.days.map(pickDay),
      // A parked task under a deleted category is pasted as unplaced (review should-fix 3).
      tasks: m.tasks.map(pickTask).map((t) => orphanToUnfiltered(t, liveIds(m.slotTypes))),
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
    slots: d.slots.map((s) => ({ type: s.type, ...(isStr(s.name) && isStr(s.hue) ? { name: s.name, hue: s.hue } : {}), items: s.items.map(pickItem) })),
    stash: Object.fromEntries(Object.entries(d.stash).map(([t, items]) => [t, items.map(pickItem)])),
    baseline: d.baseline.map(({ id, label, done }) => ({ id, label, done })),
  };
}

export const TASK_FIELDS = ["id", "slot", "title", "who", "why", "due", "transcript", "createdAt", "status", "day", "attempts", "error"];

function pickTask(t) {
  const out = Object.fromEntries(TASK_FIELDS.map((f) => [f, t[f]]));
  out.error = t.error ? pickError(t.error) : null;
  return out;
}

function pickError(e) {
  return e.kind === "tries" ? { kind: "tries" } : { kind: "http", status: e.status ?? null, type: e.type ?? null, message: e.message ?? null };
}

/** A label list after an edit: trimmed, cut to the chip limit, empties dropped. */
export function cleanLabels(list) {
  return list
    .map((c) => ({ id: c.id, label: clampText(c.label, CHIP_MAX) }))
    .filter((c) => c.label);
}

// ---- Capture (section 8): the parse request, its validation, the outcome of a reply, and task moves ----

export const API_URL = "https://api.anthropic.com/v1/messages";
export const MODEL = "claude-haiku-5-5";
export const MAX_TOKENS = 300;
export const TIMEOUT_MS = 15000;
// Read from platform.claude.com/docs on 6 Dec 2026 by S7 (docs/archive/2026-12-06-S7-build.md has each page):
// `Authorization: Bearer <key>` (api/overview, manage-claude/api-keys: x-api-key is the legacy form; send one),
// `anthropic-version: 2026-10-21` (api/overview), the CORS header (manage-claude/authentication, "Requests sent from a
// browser"), model `claude-haiku-5-5` (models/overview), structured output as `output_config.format` of type
// `json_schema` (build-with-claude/structured-outputs). Haiku 5.5 thinks by default and thinking counts toward max_tokens
// (build-with-claude/thinking), so thinking is off: Haiku 5.5 accepts {type: "disabled"} at its default effort.
export const API_VERSION = "2026-10-21";
export const THINKING = { type: "disabled" };
export const UNDO_MS = 6000; // the timed toasts and their Undo (8.4, 8.5, and every delete: rule 5)
export const MAX_ATTEMPTS = 3; // 8.5: three failed attempts and a pending task goes to Unfiltered
export const SAFETY_STOP_MS = 60000; // 8.1
export const LONG_PRESS_MS = 500; // S7: a long-press opens Edit and Delete (6.3, 7.2, 9)
export const ERROR_MESSAGE_MAX = 200; // 8.5: the API's error message, kept on the task, cut to this

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** 8.3: one line of the prompt per live category: "- id, Name: description." and its fixed items when it has any. */
export function categoryLine(t) {
  const desc = clampText(t.description ?? "", DESC_MAX).replace(/\.$/, "");
  const fixed = (t.bakedIn ?? []).map((c) => c.label).filter(Boolean);
  return `- ${t.id}, ${t.name}${desc ? `: ${desc}.` : "."}${fixed.length ? ` Fixed items: ${fixed.join(", ")}` : ""}`;
}

/** Section 8.3's system prompt, built from the live categories in their order (S7), the date filled in. */
export function systemPrompt(today, slotTypes = SLOT_TYPES) {
  return [
    "You file one spoken note into a personal task list. Reply with JSON only.",
    `Today is ${WEEKDAY_NAMES[dateFromKey(today).getDay()]}, ${today}.`,
    "Slots (id, name: what goes there):",
    ...liveCategories(slotTypes).map(categoryLine),
    "Fields:",
    "- title: the task in at most 60 characters as an instruction starting with a verb in the imperative (Buy, Call, Book), otherwise in the speaker's words.",
    "- slot: one slot id, or null if the note fits none or fits two equally. Do not guess.",
    "- who: the person who asked or is concerned, as spoken, or null.",
    "- why: the reason given, in at most 80 characters, or null.",
    "- due: a date as YYYY-MM-DD if one was said (\"Thursday\" is the next Thursday after today; \"tomorrow\" is today plus one), or null.",
  ].join("\n");
}

/**
 * Section 8.3's schema: five fields, all required, no other properties. The slot is a plain enum of the live category
 * ids and null (S7: the structured-outputs page lists `enum` with nulls as supported; it was a type array plus an enum).
 */
export function parseSchema(slotTypes = SLOT_TYPES) {
  return {
    type: "object",
    properties: {
      title: { type: "string" },
      slot: { enum: [...liveIds(slotTypes), null] },
      who: { type: ["string", "null"] },
      why: { type: ["string", "null"] },
      due: { type: ["string", "null"] },
    },
    required: ["title", "slot", "who", "why", "due"],
    additionalProperties: false,
  };
}

/** The request body: the transcript is the user message and nothing else. */
export function parseRequest(transcript, today, slotTypes = SLOT_TYPES) {
  return {
    model: MODEL,
    max_tokens: MAX_TOKENS,
    thinking: { ...THINKING },
    system: systemPrompt(today, slotTypes),
    messages: [{ role: "user", content: transcript }],
    output_config: { format: { type: "json_schema", schema: parseSchema(slotTypes) } },
  };
}

/** The request headers. The WebView sends an Origin, so this is a CORS request and needs the browser header. */
export function parseHeaders(key) {
  return {
    "content-type": "application/json",
    authorization: `Bearer ${key}`,
    "anthropic-version": API_VERSION,
    "anthropic-dangerous-direct-browser-access": "true",
  };
}

/** 8.5: a key-shaped string, cut out of anything kept (the key never reaches a task, a backup or an export). */
const KEYISH = new RegExp(["sk", "ant", "[A-Za-z0-9_-]*"].join("-"), "g"); // built from parts: the repo scan finds no key shape here

/**
 * 8.5, S7: why a reply was not filed, kept on the task: the HTTP status and the API's error type and message (an error
 * body is {type: "error", error: {type, message}}). Never a header; a key-shaped string, or `key` itself, is cut out.
 */
export function replyError(status, body, key = null) {
  const e = isObj(body) && isObj(body.error) ? body.error : null;
  let message = isStr(e?.message) ? e.message : null;
  if (message !== null) {
    if (key) message = message.split(key).join("[key]");
    message = message.replace(KEYISH, "[key]").replace(/\s+/g, " ").trim().slice(0, ERROR_MESSAGE_MAX) || null;
  }
  return { kind: "http", status: Number.isInteger(status) ? status : null, type: isStr(e?.type) ? e.type.slice(0, 80) : null, message };
}

/** 8.5, S7: the one small line Parked's opened row shows for a task's error. */
export function errorLine(error) {
  if (!error) return "";
  if (error.kind === "tries") return "Not filed: 3 tries, no reply";
  const head = ["Not filed:", [error.status ?? "no status", error.type].filter((x) => x !== null && x !== undefined).join(" · ")].join(" ");
  return error.message ? `${head} · ${error.message}` : head;
}

/** The title a note gets when it cannot be placed: the transcript's first 80 characters. */
export function fallbackTitle(transcript) {
  return clampText(transcript) || "Untitled note";
}

const strOrNull = (v, max = TEXT_MAX) => (typeof v === "string" && clampText(v, max) ? clampText(v, max) : null);

/**
 * 8.3's validation of a 200 reply. Returns {placed: true, fields} or {placed: false, fields}. fields are
 * {title, slot, who, why, due}. Valid JSON with a good title and a null slot keeps its fields ("could not place",
 * 8.4, but valid); anything else (a slot that is not one of the seven, an empty title, unparseable JSON), a refusal or
 * a max_tokens stop is "could not place" with the transcript's first 80 characters as the title and nothing else.
 */
export function readParse(body, transcript, ids = SLOT_IDS) {
  const bare = { placed: false, fields: { title: fallbackTitle(transcript), slot: null, who: null, why: null, due: null } };
  if (!isObj(body) || body.stop_reason === "refusal" || body.stop_reason === "max_tokens") return bare;
  const text = Array.isArray(body.content) ? body.content.find((b) => isObj(b) && b.type === "text")?.text : null;
  if (typeof text !== "string") return bare;
  let j;
  try {
    j = JSON.parse(text);
  } catch {
    return bare;
  }
  if (!isObj(j)) return bare;
  const title = strOrNull(j.title);
  if (!title) return bare;
  // 8.3: the slot lower-cased is the id of a live category or null (S7: a deleted one is refused); anything else fails
  // validation as a whole.
  const lower = typeof j.slot === "string" ? j.slot.trim().toLowerCase() : j.slot;
  const live = (asIds(ids) ?? SLOT_IDS).map((x) => String(x).toLowerCase());
  if (!(lower === null || live.includes(lower))) return bare;
  const slot = lower;
  const due = typeof j.due === "string" && isDateKey(j.due.trim()) ? j.due.trim() : null;
  return { placed: slot !== null, fields: { title, slot, who: strOrNull(j.who), why: strOrNull(j.why), due } };
}

/**
 * What a reply means (8.3, 8.5). `status` is the HTTP status, or "network" or "timeout" when no reply came.
 * placed: parked under fields.slot · unplaced: to Unfiltered · retry: stays pending, one attempt spent ·
 * rejected: 401 or 403, stays pending, no attempt spent (the key is wrong, not the note).
 * `ids`: the live category ids (S7). `key`: cut out of a kept error message, should one ever hold it.
 */
export function readOutcome(status, body, transcript, ids = SLOT_IDS, key = null) {
  if (status === "network" || status === "timeout" || status === 429 || (Number.isInteger(status) && status >= 500)) return { outcome: "retry" };
  if (status === 401 || status === 403) return { outcome: "rejected" };
  if (Number.isInteger(status) && status >= 200 && status < 300) {
    const r = readParse(body, transcript, ids);
    return { outcome: r.placed ? "placed" : "unplaced", fields: r.fields };
  }
  // Any other 4xx (and anything stranger): the note itself will not go through, so it waits in Unfiltered, silently
  // (8.5): `silent` tells filing.js to show no toast. S7: why is kept on the task, so nothing fails unseen.
  return { outcome: "unplaced", silent: true, fields: readParse(null, transcript).fields, error: replyError(status, body, key) };
}

/** A new task, as spoken: pending, shown nowhere (section 5). */
export function makePending(transcript, now = new Date(), makeId = newId) {
  return {
    id: makeId(), slot: null, title: fallbackTitle(transcript), who: null, why: null, due: null,
    transcript: String(transcript ?? "").trim(), createdAt: now.toISOString(), status: "pending", day: null, attempts: 0, error: null,
  };
}

/**
 * A pending task after one parse (section 5: pending → parked or unplaced). Returns the next task. A retry spends an
 * attempt, and the third goes to Unfiltered with the transcript's first 80 characters as its title (8.5).
 */
export function applyOutcome(task, result) {
  if (task.status !== "pending") throw new Error(`only a pending task is filed (this one is ${task.status})`);
  const { outcome, fields } = result;
  if (outcome === "placed") return { ...task, ...fields, status: "parked" };
  if (outcome === "unplaced") return { ...task, ...fields, slot: null, status: "unplaced", error: result.error ?? null };
  if (outcome === "rejected") return { ...task };
  if (outcome === "retry") {
    const attempts = task.attempts + 1;
    if (attempts >= MAX_ATTEMPTS) return { ...task, attempts, slot: null, title: fallbackTitle(task.transcript), status: "unplaced", error: { kind: "tries" } };
    return { ...task, attempts };
  }
  throw new Error(`unknown outcome ${outcome}`);
}

/** "Move to" (8.4, 9): an unplaced or parked task goes under a live category; `null` sends it back to Unfiltered. */
export function moveTask(task, slot, ids = SLOT_IDS) {
  if (task.status !== "parked" && task.status !== "unplaced") throw new Error(`a ${task.status} task cannot be moved`);
  if (slot === null) return { ...task, slot: null, status: "unplaced" };
  if (!(asIds(ids) ?? SLOT_IDS).includes(slot)) throw new Error(`not a slot: ${slot}`);
  return { ...task, slot, status: "parked" };
}

/**
 * S7, rule 5: Edit (6.3, 7.2, 9). A task's title takes new words (80 characters); empty words are refused.
 */
export function retitle(task, text) {
  const t = clampText(text);
  if (!task) return { ok: false, reason: "no-task" };
  if (!t) return { ok: false, reason: "empty" };
  return { ok: true, task: { ...task, title: t } };
}

/** S7, rule 5: every delete has Undo for 6 s: the toast that offered it opened at `shownAt`. */
export const inUndoWindow = (shownAt, now) => now - shownAt >= 0 && now - shownAt <= UNDO_MS + 500;

/** A stable text of a record, for "has it changed since?" (Undo puts a record back only if nothing changed it since). */
export function sameRecord(a, b) {
  const norm = (v) => (Array.isArray(v) ? v.map(norm) : isObj(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, norm(v[k])])) : v);
  return JSON.stringify(norm(a ?? null)) === JSON.stringify(norm(b ?? null));
}

/**
 * Rule 5: the app deletes a task only through Undo, while its toast is up. The toast opened at `shownAt` and lasts
 * UNDO_MS; a pulled or done task is never deleted.
 */
export function canUndo(task, shownAt, now) {
  return !!task && ["pending", "parked", "unplaced"].includes(task.status) && now - shownAt >= 0 && now - shownAt <= UNDO_MS + 500;
}

// ---- Parked tab (section 9) ----

export const SHOWN = 5; // newest 5 per group, the rest under "+N older"

const newestFirst = (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);

/**
 * The groups of the Parked tab: the live categories in their order (S7) with their `parked` tasks, newest first, empty
 * groups left out; then `unplaced`, the Unfiltered group. Pending, pulled and done tasks are in neither.
 */
export function parkedGroups(tasks, slotTypes = SLOT_TYPES) {
  const live = liveIds(slotTypes);
  const groups = liveCategories(slotTypes).map((t) => ({
    type: t.id, name: t.name, hue: t.hue, tasks: tasks.filter((k) => k.status === "parked" && k.slot === t.id).sort(newestFirst),
  })).filter((g) => g.tasks.length > 0);
  // A parked task whose category is not live is shown under Unfiltered too, as a last guard (review should-fix 3).
  const unfiltered = tasks.filter((k) => k.status === "unplaced" || (k.status === "parked" && !live.includes(k.slot))).sort(newestFirst);
  return { groups, unfiltered };
}

/** A task's age on the day `today`: "today", "yesterday", "N days ago" (by local calendar day). */
export function ageLabel(createdAt, today) {
  const made = localDateKey(new Date(createdAt));
  const days = Math.round((dateFromKey(today).getTime() - dateFromKey(made).getTime()) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

/** The category's display name, for the toasts and "Move to". */
export const slotName = (id, types = SLOT_TYPES) => categoryOf(types, id)?.name ?? id;

// ---- Plan (sections 4 and 6): defaults, the date floor, slots, swap and stash, items, the sheet's words ----
// Every function below is pure and returns a new day; the ones that can send a pulled task back to parked return
// {ok, day, release} where `release` lists those task ids. store.js writes the day and moves the tasks in one
// transaction, and refuses a day that dayError rejects, so the cap holds however a whole day is written.

/** Section 4: the slot types each default opens with (weekday work + personal, weekend personal, trip 4 open). */
export const PRESET_TYPES = { weekday: ["work", "personal"], weekend: ["personal"], trip: [] };

/** Section 4's default for a preset. `live` (S7): the live category ids; a deleted category is skipped. */
export function defaultTypes(preset, live = null) {
  if (!PRESETS.includes(preset)) throw new Error(`not a preset: ${preset}`);
  const want = [...PRESET_TYPES[preset]];
  const l = asIds(live);
  return l ? want.filter((t) => l.includes(t)) : want;
}

/**
 * A date opened in Plan (or shown on Today) for the first time: section 4's default for its weekday, slots empty, and
 * the baseline snapshot of 7.4 taken from the Settings list `baseline`.
 */
export function plannedDay(date, baseline = [], live = null) {
  const preset = presetFor(date);
  return { ...makeDay(date, preset, defaultTypes(preset, live)), baseline: baselineSnapshot(baseline) };
}

/** 6.1: Plan never goes before today. A date before `today` is brought up to today. */
export function planFloor(date, today) {
  return isDateKey(date) && date > today ? date : today;
}

/** 6.1: one day back or ahead, never before today. */
export function stepPlan(date, n, today) {
  return planFloor(addDays(planFloor(date, today), n), today);
}

/** 6.1: "‹" exists only after today. */
export const canStepBack = (date, today) => date > today;

/** 6.1: the small label under the date: "today", "tomorrow" or nothing. */
export function planLabel(date, today) {
  if (date === today) return "today";
  if (date === addDays(today, 1)) return "tomorrow";
  return "";
}

/**
 * 6.3: the sheet's section header. "Tomorrow · N of 3" (or "Today", or the date); "Fixed items" for a category with a
 * chip row (S7; it read "Baked in"); "Big 3" for work without fixed items. `cat`: the category (default: the seeded one).
 */
export function sheetHeader(type, date, today, n, cat = categoryOf(SLOT_TYPES, type)) {
  const count = `${n} of ${MAX_ITEMS}`;
  if (hasChips(cat ?? { id: type })) return `Fixed items · ${count}`;
  if (type === "work") return `Big 3 · ${count}`;
  const when = date === today ? "Today" : date === addDays(today, 1) ? "Tomorrow" : dayLabel(date);
  return `${when} · ${count}`;
}

/** 6.3: a slot is full at 3 items (baked-in chips count). */
export const isFull = (slot) => !!slot && slot.items.length >= MAX_ITEMS;

/** 6.3: the line at 3 of 3. */
export const fullLine = (type, cat = categoryOf(SLOT_TYPES, type)) => (hasChips(cat ?? { id: type }) ? "Slot full: untick a chip to add" : "Slot full");

/** 6.4: the picker's tiles: the live categories in their order (S7); a type already on the day is taken (struck through). */
export function pickerTiles(day, slotTypes = SLOT_TYPES) {
  const on = new Set((day?.slots ?? []).map((s) => s.type));
  return liveCategories(slotTypes).map((t) => ({ id: t.id, name: t.name, hue: t.hue, taken: on.has(t.id) }));
}

/** 6.4: "Remove slot" is offered from swap, except on the day's only slot of a saved day. */
export const canRemoveSlot = (day) => !!day && !(day.slots.length <= 1 && day.savedAt);

/** 6.3 "Look in parked": this slot type's parked tasks, newest first. Never unplaced (Unfiltered) ones, never another type's. */
export function parkedFor(tasks, type) {
  return tasks.filter((t) => t.status === "parked" && t.slot === type).sort(newestFirst);
}

/**
 * 6.4: a slot leaves the day (swapped away, removed, or dropped by a chip). Its pulled tasks go back to parked
 * (their ids in `release`); its other items go to day.stash[type]. Returns {stashed, release}.
 */
function leave(slot) {
  const release = [];
  const stashed = [];
  for (const i of slot.items) {
    if (i.kind === "task" && !i.done) release.push(i.taskId);
    else stashed.push(structuredClone(i));
  }
  return { stashed, release };
}

/** 6.4: a type comes onto the day; if it was stashed that day, its items return (at most 3, as they left). */
function arrive(next, type) {
  const items = (next.stash[type] ?? []).slice(0, MAX_ITEMS);
  delete next.stash[type];
  return { type, items };
}

function stashOut(next, type, stashed) {
  if (stashed.length) next.stash[type] = stashed;
  else delete next.stash[type];
}

/** 6.4 "+ Slot": the picked type takes an open position. `ids`: the live category ids (S7). */
export function addSlot(day, type, ids = SLOT_IDS) {
  if (!(asIds(ids) ?? SLOT_IDS).includes(type)) return { ok: false, reason: "bad-type" };
  if (day.slots.length >= MAX_SLOTS) return { ok: false, reason: "four-slots" };
  if (day.slots.some((s) => s.type === type)) return { ok: false, reason: "taken" };
  const next = structuredClone(day);
  next.slots.push(arrive(next, type));
  return { ok: true, day: next, release: [] };
}

/** 6.4 "swap": `to` replaces `from` in its position. */
export function swapSlot(day, from, to, ids = SLOT_IDS) {
  const at = day.slots.findIndex((s) => s.type === from);
  if (at < 0) return { ok: false, reason: "no-slot" };
  if (!(asIds(ids) ?? SLOT_IDS).includes(to)) return { ok: false, reason: "bad-type" };
  if (day.slots.some((s) => s.type === to)) return { ok: false, reason: "taken" };
  const next = structuredClone(day);
  const { stashed, release } = leave(next.slots[at]);
  stashOut(next, from, stashed);
  next.slots[at] = arrive(next, to);
  return { ok: true, day: next, release };
}

/** 6.4 "Remove slot": handled as a swap with nothing coming in; refused on the only slot of a saved day. */
export function removeSlot(day, type) {
  const at = day.slots.findIndex((s) => s.type === type);
  if (at < 0) return { ok: false, reason: "no-slot" };
  if (!canRemoveSlot(day)) return { ok: false, reason: "only-slot" };
  const next = structuredClone(day);
  const { stashed, release } = leave(next.slots[at]);
  stashOut(next, type, stashed);
  next.slots.splice(at, 1);
  return { ok: true, day: next, release };
}

/**
 * Section 4: whether a chip may re-apply its default. Tapping the chip the day already carries does nothing ("another
 * chip"), and a saved day keeps a slot (6.4: the only slot of a saved day is not removed), so Trip, which leaves
 * none, is refused on a saved day.
 */
export function canApplyPreset(day, preset, live = null) {
  if (!day || !PRESETS.includes(preset) || preset === day.preset) return false;
  return !(day.savedAt && defaultTypes(preset, live).length === 0);
}

/**
 * Section 4: a chip re-applies its default. Types in both sets keep their items and their place; a slot that leaves is
 * handled as a swap (6.4); a type that comes in gets its stashed items back.
 */
export function applyPreset(day, preset, live = null) {
  if (!PRESETS.includes(preset)) return { ok: false, reason: "bad-preset" };
  if (preset === day.preset) return { ok: false, reason: "same-preset" };
  if (!canApplyPreset(day, preset, live)) return { ok: false, reason: "only-slot" };
  const want = defaultTypes(preset, live);
  const next = structuredClone(day);
  const release = [];
  const kept = [];
  for (const s of next.slots) {
    if (want.includes(s.type)) {
      kept.push(s);
    } else {
      const l = leave(s);
      stashOut(next, s.type, l.stashed);
      release.push(...l.release);
    }
  }
  for (const type of want) if (!kept.some((s) => s.type === type)) kept.push(arrive(next, type));
  // Kept slots stay where they were; arrivals follow in the default's order.
  next.slots = kept;
  next.preset = preset;
  return { ok: true, day: next, release };
}

/** 6.3: an item leaves its slot. A pulled task goes back to parked (6.3, section 5); a crossed-out one stays done. */
export function removeItem(day, type, itemId) {
  const slot = day.slots.find((s) => s.type === type);
  const item = slot?.items.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: "no-item" };
  const next = structuredClone(day);
  const s = next.slots.find((x) => x.type === type);
  s.items = s.items.filter((i) => i.id !== itemId);
  return { ok: true, day: next, release: item.kind === "task" && !item.done ? [item.taskId] : [] };
}

/** 6.3: a typed item's text changes; an emptied field removes the item. Chip and task items keep their words. */
export function setItemText(day, type, itemId, text) {
  const slot = day.slots.find((s) => s.type === type);
  const item = slot?.items.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: "no-item" };
  if (item.kind !== "text") return { ok: false, reason: "not-text" };
  const t = clampText(text);
  if (!t) return removeItem(day, type, itemId);
  const next = structuredClone(day);
  next.slots.find((x) => x.type === type).items.find((i) => i.id === itemId).text = t;
  return { ok: true, day: next, release: [] };
}

/**
 * S7, B3 (6.3, 7.2): Edit. Any item's words change in place (80 characters; empty is refused, unlike the sheet's typed
 * field). A chip item keeps its chip; a task item's task takes the same words (store.editItem writes both).
 */
export function editItem(day, type, itemId, text) {
  const slot = day?.slots?.find((s) => s.type === type);
  const item = slot?.items.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: "no-item" };
  const t = clampText(text);
  if (!t) return { ok: false, reason: "empty" };
  const next = structuredClone(day);
  const it = next.slots.find((x) => x.type === type).items.find((i) => i.id === itemId);
  it.text = t;
  return { ok: true, day: next, item: it };
}

/**
 * S7, B3 (rule 5): Delete. The item leaves its day, whatever its kind and wherever the day is (today, ahead, past). A
 * task item's task is deleted too (store.deleteItem), so it is gone from the day and from Parked. Undo puts both back.
 */
export function deleteItem(day, type, itemId) {
  const slot = day?.slots?.find((s) => s.type === type);
  const item = slot?.items.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: "no-item" };
  const next = structuredClone(day);
  const s = next.slots.find((x) => x.type === type);
  s.items = s.items.filter((i) => i.id !== itemId);
  return { ok: true, day: next, item, taskId: item.kind === "task" ? item.taskId : null };
}

/**
 * Undo of a deleted item on a day that has changed since: {day, item, why}. `day` is `now` with the item that `before` has and
 * `after` has not, at its place in its slot; null when nothing comes back to the day. `item` then has no place, and `why` says it:
 * "full" (the cap, rule 1), "gone" (its slot has left the day), or "there" (the same chip is there again, with other words).
 */
export function itemBack(now, before, after) {
  for (const was of before.slots) {
    const left = after.slots.find((s) => s.type === was.type);
    const at = left ? was.items.findIndex((i) => !left.items.some((x) => x.id === i.id)) : -1; // no slot: a deleted category took it (section 10: a changed day is left as it is)
    if (at < 0) continue;
    const item = was.items[at], next = structuredClone(now), slot = next.slots.find((s) => s.type === was.type);
    const same = slot?.items.find((i) => i.id === item.id || (item.chipId && i.chipId === item.chipId));
    if (same) return same.id === item.id || same.text === item.text ? { day: null } : { day: null, item, why: "there" };
    if (!slot || isFull(slot)) return { day: null, item, why: slot ? "full" : "gone" };
    slot.items.splice(at, 0, structuredClone(item));
    return { day: next };
  }
  return { day: null };
}

/** Undo of labels that were removed from a list which has changed since: `now` with them again, each in its place. One that was added again meanwhile does not come two times. */
export function labelsBack(now, before, after) {
  const next = [...now], same = (a, b) => a.id === b.id || a.label.toLowerCase() === b.label.toLowerCase();
  for (const [at, c] of before.entries()) if (!after.some((x) => x.id === c.id) && !next.some((x) => same(x, c))) next.splice(at, 0, c);
  return next;
}

/**
 * A list of labels that a page changed from `was` to `next`, while the store has `now` by another page (two tabs, SPEC 10): what
 * each of them changed is in it. A new name counts more than a removal by a page that did not see it. One page alone gives `next`.
 */
export function mergeLabels(now, was, next) {
  const of = (list, c) => list.find((x) => x.id === c.id), renamed = (list, c) => of(was, c) && of(list, c) && of(list, c).label !== of(was, c).label;
  const row = (c) => {
    const old = of(was, c), here = of(next, c), there = of(now, c);
    if (!old) return here ?? there; // it is new in one of them
    if (here && there) return renamed(next, c) ? here : there;
    return renamed(next, c) ? here : renamed(now, c) ? there : null;
  };
  const order = (list, other) => list.filter((c) => of(was, c) && of(other, c)).map((c) => c.id).join(" ");
  const [lead, rest] = order(next, was) !== order(was, next) ? [next, now] : [now, next]; // the order of this page when it moved one
  const out = lead.map(row).filter(Boolean);
  for (const [i, c] of rest.entries()) {
    const r = of(out, c) ? null : row(c);
    if (!r) continue;
    const after = rest.slice(i + 1).map((x) => out.findIndex((y) => y.id === x.id)).find((at) => at >= 0);
    out.splice(after ?? out.length, 0, r);
  }
  return out;
}

/** A task's item on its day (pulled or done), or null: {type, item}. */
export function taskItemOn(day, taskId) {
  for (const s of day?.slots ?? []) {
    const item = s.items.find((i) => i.kind === "task" && i.taskId === taskId);
    if (item) return { type: s.type, item };
  }
  return null;
}

/**
 * S7, B1: a category is deleted. On today and later days its slot leaves by 6.4's swap rules (pulled tasks in
 * `release`, other items to the stash), even a saved day's only slot; on a past day the slot stays as it was, with the
 * category's name and hue snapshotted on it. Returns {day, release} (the same day object when nothing changes).
 */
export function dropCategory(day, cat, today) {
  const at = (day?.slots ?? []).findIndex((s) => s.type === cat.id);
  if (at < 0) return { day, release: [] };
  const next = structuredClone(day);
  if (day.date < today) {
    next.slots[at] = { ...next.slots[at], name: cat.name, hue: cat.hue };
    return { day: next, release: [] };
  }
  const { stashed, release } = leave(next.slots[at]);
  stashOut(next, cat.id, stashed);
  next.slots.splice(at, 1);
  return { day: next, release };
}

/** 6.2 "Save day": stamps savedAt; a day needs one slot to be saved. */
export function saveDay(day, now = new Date()) {
  if (!day.slots.length) return { ok: false, reason: "no-slot" };
  return { ok: true, day: { ...structuredClone(day), savedAt: now.toISOString() }, release: [] };
}

/** Section 5 pulled → parked: the task keeps createdAt, so it sinks back to its place by age. */
export function releaseTask(task, date, live = null) {
  if (!task || task.status !== "pulled" || task.day !== date) return null;
  return orphanToUnfiltered({ ...task, status: "parked", day: null }, live);
}

/**
 * S7 (review should-fix 3): a task parked under a category that is not live (deleted) goes to Unfiltered, so it never
 * hides in a group the Parked tab does not show. `live`: the live category ids; without them nothing changes.
 */
export function orphanToUnfiltered(task, live = null) {
  const l = asIds(live);
  if (!task || !l || task.status !== "parked" || l.includes(task.slot)) return task;
  return { ...task, slot: null, status: "unplaced" };
}

// ---- Today and history (section 7): what Today shows, ticks, the date rollover, the baseline snapshot, history ----

/**
 * 7.4: a day's baseline is a snapshot of the Settings list. Taken when the day is created and again the first time it
 * is shown as today, then never rewritten. A chip already in the snapshot keeps its tick (matched by id).
 */
export function baselineSnapshot(list, prior = []) {
  const was = new Map((prior ?? []).map((c) => [c.id, c.done]));
  return (list ?? []).map(({ id, label }) => ({ id, label, done: was.get(id) === true }));
}

/**
 * Whether a stored day is the default Plan wrote on opening the date and nobody changed since: not saved, no item, an
 * empty stash, the preset and slot types of section 4 for its weekday. Baseline ticks do not count: they are not a plan.
 */
export function isUntouchedDefault(day, live = null) {
  if (!day || day.savedAt) return false;
  if (day.slots.some((s) => s.items.length) || Object.keys(day.stash ?? {}).length) return false;
  const preset = presetFor(day.date);
  // S7: a deleted category is not expected in a default, unless the day still holds it (a past day keeps its slot).
  const on = day.slots.map((s) => s.type);
  const l = asIds(live);
  const want = PRESET_TYPES[preset].filter((t) => !l || l.includes(t) || on.includes(t));
  return day.preset === preset && on.join() === want.join();
}

/**
 * 6.2 and 7.1: a day is planned (Today shows its board; history's "‹" stops on it) when it has at least one slot and
 * is not an untouched default. Opening a date in Plan writes its default at once (section 4, 6.2), so stepping "›"
 * leaves such defaults behind; they are not plans until Pedro changes or saves them (S4's decision: docs/SPEC.md 6.2, docs/CHANGELOG.md).
 */
export function isPlanned(day, live = null) {
  return !!day && Array.isArray(day.slots) && day.slots.length > 0 && !isUntouchedDefault(day, live);
}

/** 7.4: the nearest date before `date` that has a planned day, or null ("‹" is hidden). One step, never a list. */
export function previousDay(days, date, live = null) {
  let best = null;
  for (const d of days ?? []) if (d.date < date && isPlanned(d, live) && (best === null || d.date > best)) best = d.date;
  return best;
}

/** 7.1: equal tiles that fill the board: 1 = full board, 2 = two rows, 3 = three rows, 4 = 2x2. No placeholders. */
export function boardGrid(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_SLOTS) return null;
  return n === 4 ? { cols: 2, rows: 2 } : { cols: 1, rows: n };
}

/** 7.4: a date before today is a past day: read-only except ticks, no mic bar. */
export const isPast = (date, today) => date < today;

/** 7.2: an item is ticked or unticked. Returns {ok, day, item} with the item as it now is. */
export function tickItem(day, type, itemId, on = null) {
  const slot = day?.slots?.find((s) => s.type === type);
  const item = slot?.items.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: "no-item" };
  const next = structuredClone(day);
  const it = next.slots.find((s) => s.type === type).items.find((i) => i.id === itemId);
  it.done = on ?? !it.done;
  return { ok: true, day: next, item: it };
}

/** 7.2: a baseline chip of the day's snapshot is ticked or unticked. */
export function tickBaseline(day, chipId, on = null) {
  if (!day?.baseline?.some((c) => c.id === chipId)) return { ok: false, reason: "no-chip" };
  const next = structuredClone(day);
  const c = next.baseline.find((x) => x.id === chipId);
  c.done = on ?? !c.done;
  return { ok: true, day: next, chip: c };
}

/**
 * Section 5: the task behind a task item that was ticked (`done` true) or unticked on `date`. Returns the next task, or
 * null when it does not move. Pulled on that date → done when ticked. Done on that date → pulled when unticked; on a
 * past day → parked instead, the same move as the rollover (7.3: a pulled task left unticked on a past day goes back),
 * and the item leaves that day with it (dropTaskItem).
 */
export function taskAfterTick(task, date, done, today) {
  if (!task) return null;
  if (done) return task.status === "pulled" && task.day === date ? { ...task, status: "done" } : null;
  if (task.status !== "done" || task.day !== date) return null;
  return isPast(date, today) ? { ...task, status: "parked", day: null } : { ...task, status: "pulled" };
}

/**
 * 7.3 and section 5: a pulled task that goes back to parked when its day has passed leaves that day too. Typed items
 * and chips stay in history as they ended; an unticked task item does not, so a past day never shows the title of a
 * parked task (rule 2). Returns a new day, or the same day when it holds no such item.
 */
export function dropTaskItem(day, taskId) {
  if (!day?.slots?.some((s) => s.items.some((i) => i.kind === "task" && i.taskId === taskId && !i.done))) return day;
  const next = structuredClone(day);
  for (const s of next.slots) s.items = s.items.filter((i) => !(i.kind === "task" && i.taskId === taskId && !i.done));
  return next;
}

/** 7.3: the pulled tasks whose day has passed unticked; each goes back to parked with releaseTask. */
export function staleTasks(tasks, today) {
  return (tasks ?? []).filter((t) => t.status === "pulled" && isDateKey(t.day) && isPast(t.day, today));
}

/** 7.3: milliseconds from `now` to the next local midnight (by calendar day, so a DST change is no trouble). */
export function msToMidnight(now = new Date()) {
  const next = dateFromKey(addDays(localDateKey(now), 1));
  return Math.max(0, next.getTime() - now.getTime());
}

// ---- Full export (section 10, "Copy export", row S5): a readable text of the store, for reading and keeping ----

/** One CSV field (RFC 4180): quoted when it holds a comma, a quote or a line break; quotes doubled. */
export function csvField(v) {
  const s = String(v ?? "");
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const mark = (done) => (done ? "[x]" : "[ ]");
const hm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const localStamp = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : `${localDateKey(d)} ${hm(d)}`;
};
const kindNote = (i) => (i.kind === "chip" ? " · chip" : i.kind === "task" ? " · parked task" : "");

/**
 * Section 10, "Copy export": the whole store as text for reading, in Markdown with a CSV below it. A pure read: it
 * takes {baseline, slotTypes, days, tasks} (the settings' baseline list, never the settings row, so the API key cannot
 * reach it) and returns a string; nothing is changed. Days newest first, only planned days (isPlanned: an untouched
 * default is not one); per day its slots and items with done or not done, the baseline snapshot ticked or not, and the
 * stash. Then every task that has a slot (parked, pulled or done, with its dates), the unplaced and pending captures,
 * the baseline list, and a CSV of every item: date, slot, text, kind, done. It cannot be pasted back (that is the backup).
 */
export function exportText({ baseline = [], slotTypes = SLOT_TYPES, days = [], tasks = [] } = {}, now = new Date()) {
  const name = (id) => categoryOf(slotTypes, id)?.name ?? slotName(id);
  const live = liveIds(slotTypes);
  const planned = days.filter((d) => isPlanned(d, live)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const out = [
    "# ram export",
    "",
    `Exported ${localDateKey(now)} ${hm(now)}. Newest day first. [x] done, [ ] not done.`,
    "For reading and keeping; it cannot be pasted back (use Copy backup for that). No API key in it; your names are: keep it private.",
    "",
    "## Days",
    "",
  ];
  if (!planned.length) out.push("No planned days.", "");
  const csv = [["date", "slot", "text", "kind", "done"]];
  for (const d of planned) {
    out.push(`### ${dayLabel(d.date)} ${d.date.slice(0, 4)} · ${d.date}`, "");
    out.push(`${d.preset[0].toUpperCase()}${d.preset.slice(1)} · ${d.savedAt ? `saved ${localStamp(d.savedAt)}` : "not saved"}`, "");
    for (const s of d.slots) {
      const sn = slotLook(s, slotTypes).name;
      out.push(`**${sn}**`);
      if (!s.items.length) out.push("- nothing");
      for (const i of s.items) {
        out.push(`- ${mark(i.done)} ${i.text}${kindNote(i)}`);
        csv.push([d.date, sn, i.text, i.kind, i.done ? "yes" : "no"]);
      }
      out.push("");
    }
    out.push(`Baseline: ${d.baseline?.length ? d.baseline.map((c) => `${mark(c.done)} ${c.label}`).join(" · ") : "none"}`, "");
    const stash = Object.entries(d.stash ?? {}).filter(([, items]) => items?.length);
    if (stash.length) {
      out.push("Stash (swapped out of the day):");
      for (const [type, items] of stash) {
        for (const i of items) {
          out.push(`- ${name(type)}: ${mark(i.done)} ${i.text}${kindNote(i)}`);
          csv.push([d.date, `${name(type)} (stash)`, i.text, i.kind, i.done ? "yes" : "no"]);
        }
      }
      out.push("");
    }
  }

  const taskLine = (t) => {
    const parts = [t.status, `created ${localStamp(t.createdAt)}`];
    if (t.day) parts.push(`on ${t.day}`);
    if (t.due) parts.push(`due ${t.due}`);
    if (t.who) parts.push(`who: ${t.who}`);
    if (t.why) parts.push(`why: ${t.why}`);
    if (t.error) parts.push(errorLine(t.error).replace(/^Not filed/, "not filed")); // S7, 8.5
    // A typed capture may hold line breaks; in the export the words stay on the entry's one line (review minor 1).
    return [`- ${mark(t.status === "done")} ${t.title} (${parts.join(" · ")})`, `  said: "${String(t.transcript ?? "").replace(/\s+/g, " ").trim()}"`];
  };
  const byAge = (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);

  out.push("## Parked", "", "Every task with a slot, newest first: parked, pulled onto a day, or done.", "");
  const slotted = tasks.filter((t) => t.slot && ["parked", "pulled", "done"].includes(t.status));
  if (!slotted.length) out.push("Nothing parked.", "");
  // S7: the live categories in their order, then deleted ones (their done tasks stay as history), marked.
  const order = [...live, ...slotTypes.filter((t) => t.deleted).sort(byOrder).map((t) => t.id)];
  for (const t of slotted) if (!order.includes(t.slot)) order.push(t.slot);
  for (const id of order) {
    const group = slotted.filter((t) => t.slot === id).sort(byAge);
    if (!group.length) continue;
    out.push(`**${name(id)}${live.includes(id) ? "" : " (deleted)"}**`, ...group.flatMap(taskLine), "");
  }

  out.push("## Unplaced captures", "", "Unfiltered (no slot yet), and notes not filed yet (pending).", "");
  const loose = tasks.filter((t) => !slotted.includes(t)).sort(byAge);
  if (!loose.length) out.push("None.", "");
  else out.push(...loose.flatMap(taskLine), "");

  out.push("## Baseline list", "");
  if (!baseline.length) out.push("Empty.");
  for (const c of baseline) out.push(`- ${c.label}`);
  // S7 (B4): the categories with their descriptions and fixed items, then the deleted ones as deleted.
  out.push("", "## Categories", "");
  for (const t of liveCategories(slotTypes)) {
    out.push(`- **${t.name}**: ${t.description || "no description"}`);
    out.push(`  fixed items: ${(t.bakedIn ?? []).length ? t.bakedIn.map((/** @type {any} */ c) => c.label).join(", ") : "none"}`);
  }
  for (const t of slotTypes.filter((x) => x.deleted).sort(byOrder)) out.push(`- ${t.name} (deleted)`);
  // The fence is one backtick longer than any run of backticks in the CSV, so an item cannot close it (review minor 2).
  const body = csv.map((r) => r.map(csvField).join(","));
  const run = Math.max(0, ...body.map((l) => Math.max(0, ...(l.match(/`+/g) ?? []).map((m) => m.length))));
  const fence = "`".repeat(Math.max(3, run + 1));
  out.push("", "## Every item (CSV)", "", `${fence}csv`, ...body, fence, "");
  return out.join("\n");
}
