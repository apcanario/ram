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

// ---- Capture (section 8): the parse request, its validation, the outcome of a reply, and task moves ----

export const API_URL = "https://api.anthropic.com/v1/messages";
export const MODEL = "claude-haiku-5-5";
export const MAX_TOKENS = 300;
export const TIMEOUT_MS = 15000;
// Read from platform.claude.com/docs on 6 Dec 2026 (API overview, Developer API keys, Structured outputs):
// `Authorization: Bearer <key>` (x-api-key is the legacy form; send one of the two), `anthropic-version: 2026-10-21`,
// structured output as `output_config.format` of type `json_schema`. Recorded in docs/CHANGELOG.md.
export const API_VERSION = "2026-10-21";
export const UNDO_MS = 6000; // the timed toasts and their Undo (8.4, 8.5)
export const MAX_ATTEMPTS = 3; // 8.5: three failed attempts and a pending task goes to Unfiltered
export const SAFETY_STOP_MS = 60000; // 8.1

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Section 8.3's system prompt, word for word, with the braces filled from the date and the chips. */
export function systemPrompt(today, slotTypes) {
  const people = (id) => (slotTypes.find((t) => t.id === id)?.bakedIn ?? []).map((c) => c.label).join(", ");
  return [
    "You file one spoken note into a personal task list. Reply with JSON only.",
    `Today is ${WEEKDAY_NAMES[dateFromKey(today).getDay()]}, ${today}.`,
    "Slots:",
    "- work: the job, colleagues, meetings, hiring, roadmaps.",
    `- personal: partner, home, meals, chores, admin, inbox. People: ${people("personal")}`,
    `- family: parents, relatives, friends. People: ${people("family")}`,
    "- sports: own training: karate, running, gym, swimming, cycling.",
    "- shomen: the Shōmen apparel brand: products, sponsors, orders, suppliers.",
    "- coaching: coaching athletes and the karate team: rosters, federation, trips.",
    "- apps: building apps and side projects with AI.",
    "Fields:",
    "- title: the task in at most 60 characters, starting with a verb, in the speaker's words.",
    "- slot: one slot id, or null if the note fits none or fits two equally. Do not guess.",
    "- who: the person who asked or is concerned, as spoken, or null.",
    "- why: the reason given, in at most 80 characters, or null.",
    "- due: a date as YYYY-MM-DD if one was said (\"Thursday\" is the next Thursday after today; \"tomorrow\" is today plus one), or null.",
  ].join("\n");
}

/** Section 8.3's schema: five fields, all required, no other properties. */
export const PARSE_SCHEMA = {
  type: "object",
  properties: {
    title: { type: "string" },
    slot: { type: ["string", "null"], enum: [...SLOT_IDS, null] },
    who: { type: ["string", "null"] },
    why: { type: ["string", "null"] },
    due: { type: ["string", "null"] },
  },
  required: ["title", "slot", "who", "why", "due"],
  additionalProperties: false,
};

/** The request body: the transcript is the user message and nothing else. */
export function parseRequest(transcript, today, slotTypes) {
  return {
    model: MODEL,
    max_tokens: MAX_TOKENS,
    system: systemPrompt(today, slotTypes),
    messages: [{ role: "user", content: transcript }],
    output_config: { format: { type: "json_schema", schema: PARSE_SCHEMA } },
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
export function readParse(body, transcript) {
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
  // 8.3: the slot lower-cased is one of the seven ids or null; anything else fails validation as a whole.
  const lower = typeof j.slot === "string" ? j.slot.trim().toLowerCase() : j.slot;
  if (!(lower === null || SLOT_IDS.includes(lower))) return bare;
  const slot = lower;
  const due = typeof j.due === "string" && isDateKey(j.due.trim()) ? j.due.trim() : null;
  return { placed: slot !== null, fields: { title, slot, who: strOrNull(j.who), why: strOrNull(j.why), due } };
}

/**
 * What a reply means (8.3, 8.5). `status` is the HTTP status, or "network" or "timeout" when no reply came.
 * placed: parked under fields.slot · unplaced: to Unfiltered · retry: stays pending, one attempt spent ·
 * rejected: 401 or 403, stays pending, no attempt spent (the key is wrong, not the note).
 */
export function readOutcome(status, body, transcript) {
  if (status === "network" || status === "timeout" || status === 429 || (Number.isInteger(status) && status >= 500)) return { outcome: "retry" };
  if (status === 401 || status === 403) return { outcome: "rejected" };
  if (Number.isInteger(status) && status >= 200 && status < 300) {
    const r = readParse(body, transcript);
    return { outcome: r.placed ? "placed" : "unplaced", fields: r.fields };
  }
  // Any other 4xx (and anything stranger): the note itself will not go through, so it waits in Unfiltered, silently
  // (8.5): `silent` tells filing.js to show no toast.
  return { outcome: "unplaced", silent: true, fields: readParse(null, transcript).fields };
}

/** A new task, as spoken: pending, shown nowhere (section 5). */
export function makePending(transcript, now = new Date(), makeId = newId) {
  return {
    id: makeId(), slot: null, title: fallbackTitle(transcript), who: null, why: null, due: null,
    transcript: String(transcript ?? "").trim(), createdAt: now.toISOString(), status: "pending", day: null, attempts: 0,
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
  if (outcome === "unplaced") return { ...task, ...fields, slot: null, status: "unplaced" };
  if (outcome === "rejected") return { ...task };
  if (outcome === "retry") {
    const attempts = task.attempts + 1;
    if (attempts >= MAX_ATTEMPTS) return { ...task, attempts, slot: null, title: fallbackTitle(task.transcript), status: "unplaced" };
    return { ...task, attempts };
  }
  throw new Error(`unknown outcome ${outcome}`);
}

/** "Move to" (8.4, 9): an unplaced or parked task goes under a slot; `null` sends it back to Unfiltered. */
export function moveTask(task, slot) {
  if (task.status !== "parked" && task.status !== "unplaced") throw new Error(`a ${task.status} task cannot be moved`);
  if (slot === null) return { ...task, slot: null, status: "unplaced" };
  if (!SLOT_IDS.includes(slot)) throw new Error(`not a slot: ${slot}`);
  return { ...task, slot, status: "parked" };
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
 * The groups of the Parked tab: the slot types in section 3's order with their `parked` tasks, newest first, empty
 * groups left out; then `unplaced`, the Unfiltered group. Pending, pulled and done tasks are in neither.
 */
export function parkedGroups(tasks, slotTypes = SLOT_TYPES) {
  const groups = SLOT_IDS.map((id) => {
    const t = slotTypes.find((x) => x.id === id) ?? SLOT_TYPES.find((x) => x.id === id);
    return { type: id, name: t.name, hue: t.hue, tasks: tasks.filter((k) => k.status === "parked" && k.slot === id).sort(newestFirst) };
  }).filter((g) => g.tasks.length > 0);
  const unfiltered = tasks.filter((k) => k.status === "unplaced").sort(newestFirst);
  return { groups, unfiltered };
}

/** A task's age on the day `today`: "today", "yesterday", "N days ago" (by local calendar day). */
export function ageLabel(createdAt, today) {
  const made = localDateKey(new Date(createdAt));
  const days = Math.round((dateFromKey(today) - dateFromKey(made)) / 86400000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

/** The slot's display name, for the toasts and "Move to". */
export const slotName = (id) => SLOT_TYPES.find((t) => t.id === id)?.name ?? id;

// ---- Plan (sections 4 and 6): defaults, the date floor, slots, swap and stash, items, the sheet's words ----
// Every function below is pure and returns a new day; the ones that can send a pulled task back to parked return
// {ok, day, release} where `release` lists those task ids. store.js writes the day and moves the tasks in one
// transaction, and refuses a day that dayError rejects, so the cap holds however a whole day is written.

/** Section 4: the slot types each default opens with (weekday work + personal, weekend personal, trip 4 open). */
export const PRESET_TYPES = { weekday: ["work", "personal"], weekend: ["personal"], trip: [] };

export function defaultTypes(preset) {
  if (!PRESETS.includes(preset)) throw new Error(`not a preset: ${preset}`);
  return [...PRESET_TYPES[preset]];
}

/**
 * A date opened in Plan (or shown on Today) for the first time: section 4's default for its weekday, slots empty, and
 * the baseline snapshot of 7.4 taken from the Settings list `baseline`.
 */
export function plannedDay(date, baseline = []) {
  const preset = presetFor(date);
  return { ...makeDay(date, preset, defaultTypes(preset)), baseline: baselineSnapshot(baseline) };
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

/** 6.3: the sheet's section header. "Tomorrow · N of 3" (or "Today", or the date); "Big 3" for work; "Baked in" for chips. */
export function sheetHeader(type, date, today, n) {
  const count = `${n} of ${MAX_ITEMS}`;
  if (type === "work") return `Big 3 · ${count}`;
  if (CHIP_TYPES.includes(type)) return `Baked in · ${count}`;
  const when = date === today ? "Today" : date === addDays(today, 1) ? "Tomorrow" : dayLabel(date);
  return `${when} · ${count}`;
}

/** 6.3: a slot is full at 3 items (baked-in chips count). */
export const isFull = (slot) => !!slot && slot.items.length >= MAX_ITEMS;

/** 6.3: the line at 3 of 3. */
export const fullLine = (type) => (CHIP_TYPES.includes(type) ? "Slot full: untick a chip to add" : "Slot full");

/** 6.4: the picker's seven tiles in section 3's order; a type already on the day is taken (struck through). */
export function pickerTiles(day, slotTypes = SLOT_TYPES) {
  const on = new Set((day?.slots ?? []).map((s) => s.type));
  return SLOT_IDS.map((id) => {
    const t = slotTypes.find((x) => x.id === id) ?? SLOT_TYPES.find((x) => x.id === id);
    return { id, name: t.name, hue: t.hue, taken: on.has(id) };
  });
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

/** 6.4 "+ Slot": the picked type takes an open position. */
export function addSlot(day, type) {
  if (!SLOT_IDS.includes(type)) return { ok: false, reason: "bad-type" };
  if (day.slots.length >= MAX_SLOTS) return { ok: false, reason: "four-slots" };
  if (day.slots.some((s) => s.type === type)) return { ok: false, reason: "taken" };
  const next = structuredClone(day);
  next.slots.push(arrive(next, type));
  return { ok: true, day: next, release: [] };
}

/** 6.4 "swap": `to` replaces `from` in its position. */
export function swapSlot(day, from, to) {
  const at = day.slots.findIndex((s) => s.type === from);
  if (at < 0) return { ok: false, reason: "no-slot" };
  if (!SLOT_IDS.includes(to)) return { ok: false, reason: "bad-type" };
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
export function canApplyPreset(day, preset) {
  if (!day || !PRESETS.includes(preset) || preset === day.preset) return false;
  return !(day.savedAt && defaultTypes(preset).length === 0);
}

/**
 * Section 4: a chip re-applies its default. Types in both sets keep their items and their place; a slot that leaves is
 * handled as a swap (6.4); a type that comes in gets its stashed items back.
 */
export function applyPreset(day, preset) {
  if (!PRESETS.includes(preset)) return { ok: false, reason: "bad-preset" };
  if (preset === day.preset) return { ok: false, reason: "same-preset" };
  if (!canApplyPreset(day, preset)) return { ok: false, reason: "only-slot" };
  const want = defaultTypes(preset);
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

/** 6.2 "Save day": stamps savedAt; a day needs one slot to be saved. */
export function saveDay(day, now = new Date()) {
  if (!day.slots.length) return { ok: false, reason: "no-slot" };
  return { ok: true, day: { ...structuredClone(day), savedAt: now.toISOString() }, release: [] };
}

/** Section 5 pulled → parked: the task keeps createdAt, so it sinks back to its place by age. */
export function releaseTask(task, date) {
  if (!task || task.status !== "pulled" || task.day !== date) return null;
  return { ...task, status: "parked", day: null };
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
export function isUntouchedDefault(day) {
  if (!day || day.savedAt) return false;
  if (day.slots.some((s) => s.items.length) || Object.keys(day.stash ?? {}).length) return false;
  const preset = presetFor(day.date);
  return day.preset === preset && day.slots.map((s) => s.type).join() === defaultTypes(preset).join();
}

/**
 * 6.2 and 7.1: a day is planned (Today shows its board; history's "‹" stops on it) when it has at least one slot and
 * is not an untouched default. Opening a date in Plan writes its default at once (section 4, 6.2), so stepping "›"
 * leaves such defaults behind; they are not plans until Pedro changes or saves them (S4's decision: docs/SPEC.md 6.2, docs/CHANGELOG.md).
 */
export function isPlanned(day) {
  return !!day && Array.isArray(day.slots) && day.slots.length > 0 && !isUntouchedDefault(day);
}

/** 7.4: the nearest date before `date` that has a planned day, or null ("‹" is hidden). One step, never a list. */
export function previousDay(days, date) {
  let best = null;
  for (const d of days ?? []) if (d.date < date && isPlanned(d) && (best === null || d.date > best)) best = d.date;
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
export function tickItem(day, type, itemId) {
  const slot = day?.slots?.find((s) => s.type === type);
  const item = slot?.items.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: "no-item" };
  const next = structuredClone(day);
  const it = next.slots.find((s) => s.type === type).items.find((i) => i.id === itemId);
  it.done = !it.done;
  return { ok: true, day: next, item: it };
}

/** 7.2: a baseline chip of the day's snapshot is ticked or unticked. */
export function tickBaseline(day, chipId) {
  if (!day?.baseline?.some((c) => c.id === chipId)) return { ok: false, reason: "no-chip" };
  const next = structuredClone(day);
  const c = next.baseline.find((x) => x.id === chipId);
  c.done = !c.done;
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
  return Math.max(0, next - now);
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
  const name = (id) => slotTypes.find((t) => t.id === id)?.name ?? slotName(id);
  const planned = days.filter(isPlanned).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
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
      out.push(`**${name(s.type)}**`);
      if (!s.items.length) out.push("- nothing");
      for (const i of s.items) {
        out.push(`- ${mark(i.done)} ${i.text}${kindNote(i)}`);
        csv.push([d.date, name(s.type), i.text, i.kind, i.done ? "yes" : "no"]);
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
    // A typed capture may hold line breaks; in the export the words stay on the entry's one line (review minor 1).
    return [`- ${mark(t.status === "done")} ${t.title} (${parts.join(" · ")})`, `  said: "${String(t.transcript ?? "").replace(/\s+/g, " ").trim()}"`];
  };
  const byAge = (a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0);

  out.push("## Parked", "", "Every task with a slot, newest first: parked, pulled onto a day, or done.", "");
  const slotted = tasks.filter((t) => t.slot && ["parked", "pulled", "done"].includes(t.status));
  if (!slotted.length) out.push("Nothing parked.", "");
  for (const id of SLOT_IDS) {
    const group = slotted.filter((t) => t.slot === id).sort(byAge);
    if (!group.length) continue;
    out.push(`**${name(id)}**`, ...group.flatMap(taskLine), "");
  }

  out.push("## Unplaced captures", "", "Unfiltered (no slot yet), and notes not filed yet (pending).", "");
  const loose = tasks.filter((t) => !slotted.includes(t)).sort(byAge);
  if (!loose.length) out.push("None.", "");
  else out.push(...loose.flatMap(taskLine), "");

  out.push("## Baseline list", "");
  if (!baseline.length) out.push("Empty.");
  for (const c of baseline) out.push(`- ${c.label}`);
  // The fence is one backtick longer than any run of backticks in the CSV, so an item cannot close it (review minor 2).
  const body = csv.map((r) => r.map(csvField).join(","));
  const run = Math.max(0, ...body.map((l) => Math.max(0, ...(l.match(/`+/g) ?? []).map((m) => m.length))));
  const fence = "`".repeat(Math.max(3, run + 1));
  out.push("", "## Every item (CSV)", "", `${fence}csv`, ...body, fence, "");
  return out.join("\n");
}
