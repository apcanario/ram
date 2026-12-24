// The invented database of the proof, as test/data/parts.js `load` takes it: the rows of version 2, with no code of the app in between.
// The clock stands at Wednesday 9 December 2026, 08:00. Each name, note and place is invented.
export const NOW = Date.UTC(2026, 11, 9, 8);

const HUES = { work: "#B6DB3F", personal: "#FF8F80", family: "#A98BF0", sports: "#5AA7F2", shomen: "#F2503F", coaching: "#FFC233", apps: "#3FD0AC" };
const cat = (id, name, order, bakedIn = [], more = {}) => ({ id, name, hue: HUES[id] ?? "#FFC233", bakedIn: bakedIn.map((label, i) => ({ id: `${id}-c${i + 1}`, label })), description: `what goes under ${name}`, order, deleted: false, ...more });
const text = (id, t, done = false) => ({ id, text: t, done, kind: "text" });
const chip = (id, chipId, t, done = false) => ({ id, text: t, done, kind: "chip", chipId });
const pulled = (id, taskId, t, done = false) => ({ id, text: t, done, kind: "task", taskId });
const base = (...done) => ["water", "stretch", "read", "no screens"].map((label, i) => ({ id: `b${i + 1}`, label, done: done.includes(i + 1) }));
const task = (id, day, slot, title, more = {}) => ({ id, slot, title, who: null, why: null, due: null, transcript: title.toLowerCase(), createdAt: `2026-${day}T10:00:00.000Z`, status: slot ? "parked" : "unplaced", day: null, attempts: 0, error: null, ...more });

export function full() {
  const slotTypes = [
    cat("work", "Work", 0), cat("personal", "Personal", 1, ["plants", "post", "meals", "house", "a very long label indeed"]), cat("family", "Family", 2, ["parents", "Leo"]),
    cat("sports", "Sports", 3), cat("shomen", "Shōmen", 4), cat("coaching", "Coaching", 5), cat("apps", "Apps", 6),
    cat("garden", "Garden and balcony", 7, ["water", "weed"], { hue: "#3FD0AC" }), cat("attic", "Attic", 8, [], { deleted: true }),
  ];
  const days = [
    { date: "2026-12-04", preset: "weekend", savedAt: null, slots: [{ type: "attic", name: "Attic", hue: "#FFC233", items: [text("i1", "Sort the boxes", true)] }], stash: {}, baseline: base() },
    { date: "2026-12-06", preset: "weekend", savedAt: "2026-12-05T20:00:00.000Z", slots: [{ type: "personal", items: [chip("i2", "personal-c1", "plants", true), text("i3", "Buy lamp oil")] }, { type: "sports", items: [text("i4", "Swim 2 km", true)] }], stash: {}, baseline: base(1, 2, 3, 4) },
    { date: "2026-12-07", preset: "weekday", savedAt: "2026-12-06T20:00:00.000Z", slots: [], stash: {}, baseline: base() },
    { date: "2026-12-08", preset: "weekday", savedAt: "2026-12-07T20:00:00.000Z", slots: [{ type: "work", items: [text("i5", "Write the brief", true), text("i6", "Call the printer"), pulled("i7", "t20", "Send the old invoices", true)] }, { type: "personal", items: [chip("i8", "personal-c2", "post")] }, { type: "apps", items: [] }], stash: {}, baseline: base(1) },
    { date: "2026-12-09", preset: "weekday", savedAt: "2026-12-08T20:00:00.000Z", slots: [
      { type: "work", items: [text("i10", "Draft the plan"), pulled("i11", "t21", "Ask Marta about the invoice"), text("i12", "Review the hiring loop, then write to the three who wait since last week")] },
      { type: "personal", items: [chip("i13", "personal-c1", "plants", true), text("i14", "Book the train")] },
      { type: "family", items: [chip("i15", "family-c2", "Leo")] }, { type: "garden", items: [] }], stash: { sports: [text("i16", "Run 5 km")] }, baseline: base(2) },
    { date: "2026-12-10", preset: "weekday", savedAt: null, slots: [{ type: "work", items: [text("i20", "Prepare the review"), text("i21", "Send notes")] }, { type: "personal", items: [chip("i22", "personal-c1", "plants"), chip("i23", "personal-c2", "post"), pulled("i24", "t22", "Mend the lamp")] }], stash: {}, baseline: base() },
  ];
  const tasks = [
    ...["Order paper", "Ask for the new badge", "Read the contract", "Plan the offsite", "Clean the shared folder", "Write to the bank", "Answer the survey"].map((t, i) => task(`t${i + 1}`, `12-0${i + 1}`, "work", t, i === 6 ? { who: "Ines", why: "they close the list on Friday", due: "2026-12-18" } : {})),
    task("t8", "12-08", "personal", "Fix the kitchen tap that drips and wakes the whole house at night before spring"), task("t9", "11-20", "family", "Find the old photos", { who: "Leo" }),
    task("t10", "12-05", "garden", "Buy seeds"), task("t11", "12-07", null, "Something about the blue one", { error: { kind: "http", status: 400, type: "invalid_request_error", message: "no" } }), task("t12", "12-02", null, "Look up the opening hours", { attempts: 3, error: { kind: "tries" } }),
    task("t20", "12-01", "work", "Send the old invoices", { status: "done", day: "2026-12-08" }), task("t21", "12-03", "work", "Ask Marta about the invoice", { status: "pulled", day: "2026-12-09", who: "Marta" }),
    task("t22", "12-04", "personal", "Mend the lamp", { status: "pulled", day: "2026-12-10" }),
  ];
  return { settings: { apiKey: null, baseline: base().map(({ id, label }) => ({ id, label })) }, shown: "2026-12-09", slotTypes, days, tasks };
}

/** The rows in the shape of a dump. */
export const rows = ({ settings, shown, slotTypes, days, tasks }) => ({ version: 2, stores: [
  { name: "days", keyPath: "date", auto: false, indexes: [], rows: days.map((d) => [d.date, d]) },
  { name: "meta", keyPath: null, auto: false, indexes: [], rows: [["meta", { schemaVersion: 2 }], ...(shown ? [["shown", { date: shown }]] : [])] },
  { name: "settings", keyPath: null, auto: false, indexes: [], rows: [["settings", settings]] },
  { name: "slotTypes", keyPath: "id", auto: false, indexes: [], rows: slotTypes.map((t) => [t.id, t]) },
  { name: "tasks", keyPath: "id", auto: false, indexes: [{ name: "status", keyPath: "status", unique: false, multi: false }], rows: tasks.map((t) => [t.id, t]) },
] });
