// What a person does today, and what comes of it: what is on the screen, where the focus is, what is written into the database, what is
// sent, copied and asked. record/behaviour.txt is the answer of the app, a block for each case. A case with `fault` shows a fault of
// today: it is named here and not repaired. A later session that repairs it changes the block and takes the word away.
import { createHash } from "node:crypto";
import { open, pool } from "./app.mjs";
import { KEY, keyed, reply } from "./states.mjs";

const HOUR = 36e5, MIDNIGHT = 16 * HOUR; // the clock stands at 08:00
const plan = (r) => r.tap("#tab-plan"), parked = (r) => r.tap("#tab-parked"), settings = async (r) => { await parked(r); await r.tap("#open-settings"); };
const slot = async (r, t) => { await plan(r); await r.tap(`#plan-board [data-type=${t}] .tile-main`); };
const note = (slot, title, more = {}) => reply({ slot, title, who: null, why: null, due: null, ...more });
const park = async (r, words) => { await r.tap("#micbar"); await r.type("#cap-input", words); await r.tap("#cap-park"); };
const phone = { native: true, db: keyed };

export const CASES = [
  // ---- the start ----
  { name: "start: no database yet", db: false, go: (r) => r.wait(0) },
  { name: "start: a day whose time has passed goes back", db: (d) => { d.shown = "2026-12-08"; const y = d.days.find((x) => x.date === "2026-12-08"); y.slots[0].items[2].done = false; d.tasks.find((t) => t.id === "t20").status = "pulled"; }, go: (r) => r.wait(0) },
  { name: "start: no way to the database", db: false, set: { __broken: "no database" }, fault: "the words of the browser are shown as they come, and nothing says what to do", go: (r) => r.tree() },
  { name: "start: the web page asks to keep the data; notes that wait stay", db: (d) => { d.tasks.push({ ...d.tasks[0], id: "w1", status: "pending", slot: null, title: "wait" }); }, go: (r) => r.wait(1000) },
  { name: "start: the phone sends the notes that wait", ...phone, db: (d) => { keyed(d); for (const n of [1, 2]) d.tasks.push({ ...d.tasks[0], id: `w${n}`, status: "pending", slot: null, title: `wait ${n}`, transcript: `wait ${n}`, createdAt: `2026-12-08T0${n}:00:00.000Z` }); }, answers: [note("work", "One"), note(null, "Two")], go: (r) => r.wait(1000) },
  { name: "start: from the shortcut of the phone", native: true, set: { __launch: "com.apcanario.ram://capture" }, go: async (r) => { await r.tap("#cap-cancel"); await r.phone("appUrlOpen", { url: "com.apcanario.ram://other" }); await r.phone("appUrlOpen", { url: "com.apcanario.ram://capture?x=1" }); } },
  // ---- today ----
  { name: "today: tick, untick, a note, a chip of the baseline", go: async (r) => { await r.tap("#today-board .item|Draft"); await r.tap("#today-board .item|Draft"); await r.tap("#today-board .item|Marta"); await r.tap("#today-board .item|Marta"); await r.tap("#today-baseline .chip|water"); await r.tap("#today-baseline .chip|stretch"); } },
  { name: "today: low motion draws nothing", low: true, go: async (r) => { await r.tap("#today-board .item|Draft"); await r.tap("#today-board .tile-name|Work"); } },
  { name: "today: the focus view", go: async (r) => { await r.tap("#today-board .tile-name|Work"); await r.tap("#focus-items .frow|Review"); await r.tap("#focus-back"); await r.tap("#today-board .tile-name|Garden"); await r.key("Escape"); } },
  { name: "today: the days before", go: async (r) => { await r.tap("#today-prev"); await r.tap("#today-prev"); await r.tap("#today-prev"); await r.tap("#today-back"); await r.tap("#today-prev"); await r.tap("#tab-today"); } },
  { name: "today: a day before takes ticks, and a note goes back", go: async (r) => { await r.tap("#today-prev"); await r.tap("#today-board .item|Call"); await r.tap("#today-board .item|Send"); await r.tap("#today-baseline .chip|read"); await r.tap("#today-back"); } },
  { name: "today: hold, and what is no hold", go: async (r) => { await r.press("#today-board .item|Draft", 450); await r.slide("#today-board .item|Draft", 0, 14, 600); await r.hold("#today-board .item|Draft"); await r.tap("#act-cancel"); await r.hold("#today-baseline .chip|water"); await r.hold("#today-board .tile-name|Work"); } },
  { name: "today: edit an item, and the title of a note", go: async (r) => { await r.hold("#today-board .item|Draft"); await r.tap("#act-edit-btn"); await r.type("#act-input", "  Draft the short plan  "); await r.tap("#act-save"); await r.hold("#today-board .item|Marta"); await r.tap("#act-edit-btn"); await r.type("#act-input", "Ask Ines"); await r.key("Enter"); await r.hold("#today-board .item|plants"); await r.tap("#act-edit-btn"); await r.type("#act-input", ""); await r.tap("#act-save"); await r.key("Escape"); } },
  { name: "today: delete, undo, and an undo that is late", go: async (r) => { await r.hold("#today-board .item|Marta"); await r.tap("#act-delete"); await r.tap("#toast .toast-undo"); await r.hold("#today-board .item|Draft"); await r.tap("#act-delete"); await r.wait(5500); await r.wait(700); } },
  { name: "today: an undo after another change of the same day", fault: "the undo says nothing when it brings nothing back", go: async (r) => { await r.hold("#today-board .item|Draft"); await r.tap("#act-delete"); await r.tap("#today-board .item|Review"); await r.tap("#toast .toast-undo"); } },
  { name: "today: midnight comes", go: async (r) => { await r.wait(MIDNIGHT - 5000); await r.wait(10000); await r.tap("#today-prev"); } },
  { name: "today: midnight comes in an open sheet", go: async (r) => { await plan(r); await r.tap("#plan-prev"); await r.tap("#plan-board [data-type=garden] .tile-main"); await r.tap("#slot-body .add"); await r.type("#slot-body [data-new]", "Prune the fig"); await r.wait(MIDNIGHT + 1000); } },
  { name: "today: the phone comes back a day later", go: async (r) => { await r.front(false); await r.sleep(24 * HOUR); await r.front(true); } },
  { name: "today: no plan, and the way to one", db: (d) => { d.days.splice(4); }, go: async (r) => { await r.tap("#plan-today"); await r.tap("#plan-board [data-type=work] .tile-main"); await r.type("#slot-body .item-field", "First thing"); await r.key("Enter"); await r.tap("#slot-done"); await r.tap("#tab-today"); } },
  // ---- plan ----
  { name: "plan: the days ahead, never before today", go: async (r) => { await plan(r); await r.tap("#plan-next"); await r.tap("#plan-next"); await r.tap("#plan-prev"); await r.tap("#plan-prev"); await r.tap("#plan-prev"); await r.tap("#plan-prev"); await plan(r); } },
  { name: "plan: the three defaults", go: async (r) => { await plan(r); for (const p of ["weekend", "trip", "weekday", "weekday"]) await r.tap(`[data-preset=${p}]`); } },
  { name: "plan: add a slot, up to four", go: async (r) => { await plan(r); await r.tap("#plan-board .open"); await r.tap("#picker-grid [data-type=sports]"); await r.tap("#plan-board .open"); await r.tap("#picker-grid [data-type=garden]"); await r.tap("#plan-board [data-type=garden] .tag"); await r.tap("#picker-cancel"); } },
  { name: "plan: swap a slot and swap it back", go: async (r) => { await plan(r); await r.tap("#plan-board [data-type=personal] .tag"); await r.tap("#picker-grid [data-type=apps]"); await r.tap("#plan-board [data-type=apps] .tag"); await r.tap("#picker-grid [data-type=personal]"); } },
  { name: "plan: remove slots, and save", go: async (r) => { await plan(r); await r.tap("#plan-board [data-type=personal] .tag"); await r.tap("#remove-slot"); await r.tap("#save-day"); await plan(r); await r.tap("#plan-board [data-type=work] .tag"); await r.key("Escape"); } },
  { name: "plan: type, edit and empty the fields", fault: "after an edit, the step to the next field loses the focus: the sheet is drawn again under the finger, and the first letters go nowhere", go: async (r) => { await slot(r, "work"); await r.type("#slot-body [data-new]", "Third thing"); await r.key("Enter"); await r.type("#slot-body [data-item=i20]", "Prepare it"); await r.wait(450); await r.type("#slot-body [data-item=i21]", ""); await r.type("#slot-body [data-item=i21]", ""); await r.wait(1000); await r.key("Enter"); await r.tap("#slot-done"); } },
  { name: "plan: what is typed is kept when the app is put away", go: async (r) => { await slot(r, "work"); await r.type("#slot-body [data-item=i20]", "Prepare the short review"); await r.front(false); await r.front(true); await r.type("#slot-body [data-new]", "and one more"); await r.front(false); } },
  { name: "plan: the chips of a slot", go: async (r) => { await slot(r, "personal"); await r.tap("#slot-body .chip|meals"); await r.tap("#slot-body .chip|post"); await r.tap("#slot-body .chip|meals"); await r.tap("#slot-body .task-item .btn"); await r.tap("#slot-body .add"); await r.type("#slot-body [data-new]", "Swim"); await r.key("Enter"); } },
  { name: "plan: a person of the family", go: async (r) => { await plan(r); await r.tap("#plan-prev"); await r.tap("#plan-board [data-type=family] .tile-main"); await r.tap("#slot-body .person-add"); await r.type("#slot-body .person", "Ines"); await r.key("Enter"); await r.tap("#slot-body .person-add"); await r.type("#slot-body .person", "leo"); await r.key("Enter"); } },
  { name: "plan: look in parked, and take one", go: async (r) => { await slot(r, "work"); await r.tap("#slot-body .look-row"); await r.tap("#slot-body .more"); await r.tap("#slot-body .look-task .btn|+ add"); await r.tap("#slot-body .look-task .btn"); await r.tap("#slot-body .task-item .btn"); await r.tap("#slot-body .look-row"); await r.key("Escape"); } },
  { name: "plan: hold an item of a sheet", go: async (r) => { await slot(r, "work"); await r.type("#slot-body [data-item=i21]", "Send the notes"); await r.hold("#slot-body [data-item=i21]"); await r.tap("#act-delete"); await r.tap("#toast .toast-undo"); } },
  // ---- parked ----
  { name: "parked: open a row, close it, open another", go: async (r) => { await parked(r); await r.tap("[data-task=t7] .prow-head"); await r.tap("[data-task=t6] .prow-head"); await r.tap("[data-task=t6] .prow-head"); await r.tap("[data-group=work] .more"); } },
  { name: "parked: move a note", go: async (r) => { await parked(r); await r.tap("[data-task=t11] .prow-head"); await r.choose("[data-task=t11] select", "garden"); await r.choose("[data-task=t11] select", "work"); } },
  { name: "parked: edit and delete, by hold and by the row", go: async (r) => { await parked(r); await r.hold("[data-task=t8] .prow-head"); await r.tap("#act-edit-btn"); await r.type("#act-input", "Fix the tap"); await r.key("Enter"); await r.tap("[data-task=t9] .prow-head"); await r.tap("[data-act=delete]"); await r.tap("#toast .toast-undo"); await r.hold("[data-task=t10] .prow-head"); await r.tap("#act-delete"); } },
  // ---- capture ----
  { name: "capture: typed, and no place for it", go: async (r) => { await park(r, "  "); await r.type("#cap-input", " Return the ladder \n to Leo "); await r.tap("#cap-park"); await r.wait(20000); await r.choose("#toast select", "apps"); await r.tap("#toast .toast-undo"); } },
  { name: "capture: a toast is swept away", go: async (r) => { await park(r, "Return the ladder"); await r.slide("#toast .toast-text", 60, 0); await r.slide("#toast .toast-text", 100, 0); } },
  { name: "capture: cancel leaves nothing", go: async (r) => { await r.tap("#micbar"); await r.type("#cap-input", "nothing of this"); await r.tap("#cap-cancel"); await r.tap("#micbar"); } },
  { name: "capture: Escape does not close it", fault: "Escape closes each other sheet, and not this one", go: async (r) => { await r.tap("#micbar"); await r.key("Escape"); } },
  { name: "capture: by voice", speech: true, go: async (r) => { await r.tap("#micbar"); await r.ear("hears", "ask Leo about"); await r.ear("ends"); await r.ear("hears", "the garden chairs"); await r.tap("#cap-stop"); await r.wait(100); } },
  { name: "capture: by voice, forgotten for a minute", speech: true, go: async (r) => { await r.tap("#micbar"); await r.ear("hears", "ask Leo"); await r.wait(61000); } },
  { name: "capture: by voice, the ways to fail", speech: true, go: async (r) => { for (const e of ["not-allowed", "network", "audio-capture"]) { await r.tap("#micbar"); await r.ear("error", e); await r.tap("#cap-cancel"); } await r.tap("#micbar"); await r.tap("#cap-stop"); await r.wait(100); } },
  { name: "capture: filed by the network", ...phone, answers: [{ ...note("coaching", "Book the hall", { who: "Ines", due: "2026-12-20" }), ms: 900 }], go: async (r) => { await park(r, "book the hall with Ines"); await r.wait(1000); await r.tap("#toast .toast-undo"); } },
  { name: "capture: the network says no, in each way", ...phone, answers: [{ status: 401, body: { error: { message: "bad key" } } }, { status: 529, body: {} }, { status: 400, body: { error: { type: "invalid_request_error", message: "no" } } }, { status: "network" }, { status: "timeout" }], go: async (r) => { for (const w of ["one", "two", "three", "four"]) { await park(r, `note ${w}`); await r.wait(400); } await park(r, "note five"); await r.wait(16000); } },
  { name: "capture: no network, then there is", ...phone, set: { __offline: true }, answers: [note("work", "Order chairs")], go: async (r) => { await park(r, "order chairs"); await r.online(); await r.wait(500); } },
  { name: "capture: no key", native: true, go: (r) => park(r, "order chairs") },
  // ---- settings ----
  { name: "settings: the key of the phone", native: true, set: { __clip: ` ${KEY} ` }, go: async (r) => { await settings(r); await r.tap("#key-body .btn|Paste"); await r.tap("#key-body .btn|Clear"); await r.type("#api-key", KEY); await r.key("Enter"); } },
  { name: "settings: the baseline", fault: "each change of a list draws it again, and the focus is lost: a person with keys begins at the top", go: async (r) => { await settings(r); await r.type("#baseline-list .field[aria-label='Baseline 1']", "tea"); await r.key("Tab"); await r.tap("#baseline-list .btn|Move stretch up"); await r.tap("#baseline-list .btn|Move stretch down"); await r.tap("#baseline-list .btn|Remove read"); await r.tap("#toast .toast-undo"); await r.type("#baseline-list .field[placeholder=Add]", "walk"); await r.key("Enter"); await r.tap("#baseline-list .btn|Add"); await r.tap("#close-settings"); } },
  { name: "settings: a new label stays away from the day that is open (SPEC 7.4)", go: async (r) => { await settings(r); await r.type("#baseline-list .field[aria-label='Baseline 1']", "tea"); await r.key("Tab"); await r.tap("#close-settings"); await r.tap("#tab-today"); } },
  { name: "settings: a category, changed", go: async (r) => { await settings(r); await r.type("[data-cat=garden] .cat-name", "Balcony"); await r.key("Enter"); await r.tap("[data-cat=garden] .hue:nth-child(2)"); await r.type("[data-cat=garden] .cat-desc", "pots"); await r.key("Enter"); await r.tap("[data-cat=garden] .cat-head .btn|up"); await r.type("[data-cat=garden] .cat-name", ""); await r.key("Enter"); await r.tap("#chips-garden .btn|Remove weed"); await r.type("#chips-garden .field[placeholder=Add]", "sow"); await r.key("Enter"); } },
  { name: "settings: a category, new", go: async (r) => { await settings(r); await r.tap("#cat-add"); await r.type("#cat-new .cat-name", "Music"); await r.tap("#cat-new .hue:nth-child(3)"); await r.type("#cat-new .cat-desc", "the piano"); await r.tap("#cat-add"); await r.tap("#close-settings"); await plan(r); await r.tap("#plan-board .open"); } },
  { name: "settings: a category, deleted and brought back", go: async (r) => { await settings(r); await r.tap("[data-delete=work]"); await r.tap("#confirm-no"); await r.tap("[data-delete=work]"); await r.key("Escape"); await r.tap("[data-delete=work]"); await r.tap("#confirm-yes"); await r.tap("#toast .toast-undo"); await r.tap("[data-delete=personal]"); await r.tap("#confirm-yes"); await r.tap("#close-settings"); await r.tap("#tab-today"); } },
  { name: "settings: the backup goes out and comes in", go: async (r) => { await settings(r); await r.tap("#copy-backup"); await r.tap("#baseline-list .btn|Remove water"); await r.tap("#paste-backup"); await r.tap("#copy-export"); await r.tap("#paste-backup"); await r.tap("#close-settings"); } },
  { name: "settings: the backup, told no", set: { __no: true }, go: async (r) => { await settings(r); await r.tap("#copy-backup"); await r.tap("#paste-backup"); } },
  { name: "settings: no clipboard", set: { __broken: "clipboard" }, go: async (r) => { await settings(r); await r.tap("#copy-backup"); await r.tap("#copy-export"); await r.tap("#paste-backup"); await r.type("#paste-area", "{}"); await r.tap("#paste-restore"); } },
  // ---- the disk ----
  { name: "full: a tick, a note, an item, on a full disk", set: { __broken: "full" }, fault: "a write that the disk refuses is not said to the person: the tick stays on the screen until the next draw, the note is gone", start: false, go: async (r) => { await r.tap("#today-board .item|Draft"); await r.tap("#tab-parked"); await r.tap("#tab-today"); await park(r, "this note is lost"); await r.wait(1000); } },
  // ---- the keys ----
  { name: "keys: Tab over Today", screen: "desk", go: async (r) => { for (let i = 0; i < 24; i++) await r.key("Tab"); } },
  { name: "keys: Tab over Plan and its sheet", screen: "desk", fault: "Tab leaves an open sheet and goes to the page under it", go: async (r) => { await plan(r); for (let i = 0; i < 14; i++) await r.key("Tab"); await r.tap("#plan-board [data-type=work] .tile-main"); for (let i = 0; i < 10; i++) await r.key("Tab"); } },
  { name: "keys: the arrows on the tabs", screen: "desk", fault: "the tabs say that they are tabs, and the arrow keys do nothing: only the chosen one can have the focus, so the keys cannot reach the others", go: async (r) => { await r.focus("#tab-today"); for (const k of ["ArrowRight", "ArrowLeft", "Home", "End", "Enter", "Tab"]) await r.key(k); } },
  { name: "keys: Enter and Space on each kind", screen: "desk", go: async (r) => { await r.focus("#today-board .item"); await r.key("Enter"); await r.key("Space"); await r.focus("#today-board .tile-name"); await r.key("Enter"); await r.key("Enter"); await r.focus("#micbar"); await r.key("Space"); } },
  { name: "keys: Edit and Delete of an item", screen: "desk", fault: "the sheet for Edit and Delete opens only with a hold: no key opens it on Today", go: async (r) => { await r.focus("#today-board .item"); await r.key("ContextMenu"); await r.key("Shift+F10"); await r.hold("#today-board .item"); await r.key("Tab"); await r.key("Enter"); } },
  { name: "keys: where the focus goes when a sheet closes", screen: "desk", fault: "the focus is lost when a sheet closes: it does not go back to the control that opened it (Settings alone gives it back)", go: async (r) => { await r.tap("#today-board .tile-name|Work"); await r.key("Escape"); await plan(r); await r.tap("#plan-board [data-type=work] .tile-main"); await r.key("Escape"); await r.tap("#plan-board .open"); await r.key("Escape"); await settings(r); await r.key("Escape"); } },
  { name: "mouse: the right button", screen: "desk", go: async (r) => { await r.right("#today-board .item"); await r.right("#today-baseline .chip"); } },
  // ---- what a screen reader is told ----
  { name: "names: Today, a day before, the focus view", go: async (r) => { await r.tree(); await r.tap("#today-prev"); await r.tree(); await r.tap("#today-board .tile-name|Work"); await r.tree(); } },
  { name: "names: Plan, its picker and a sheet", fault: "the page under an open sheet is still told to a screen reader", go: async (r) => { await plan(r); await r.tree(); await r.tap("#plan-board .open"); await r.tree("#picker"); await r.key("Escape"); await r.tap("#plan-board [data-type=personal] .tile-main"); await r.tree(); } },
  { name: "names: Parked and Settings", go: async (r) => { await parked(r); await r.tap("[data-task=t7] .prow-head"); await r.tree(); await r.tap("#open-settings"); await r.tree("#settings"); } },
];

const SHORT = 260, short = (s) => (s.length > SHORT ? `${s.slice(0, 160)}… ${s.length} letters, ${createHash("sha256").update(s).digest("hex").slice(0, 12)}` : s);
/** What changed in the rows: a new row whole, a changed one by its fields. */
function rowsOf(was, now) {
  const out = [];
  for (const k of [...new Set([...Object.keys(was), ...Object.keys(now)])].sort()) {
    const a = JSON.stringify(was[k]), b = JSON.stringify(now[k]); if (a === b) continue;
    if (!b) out.push(`    gone ${k}`); else if (!a) out.push(`    new ${k}: ${short(b)}`);
    else { const f = [...new Set([...Object.keys(was[k]), ...Object.keys(now[k])])].filter((x) => JSON.stringify(was[k][x]) !== JSON.stringify(now[k][x])); out.push(`    writes ${k}: ${f.length ? f.map((x) => `${x} ${short(JSON.stringify(now[k][x]) ?? "gone")}`).join("; ") : "the fields in another order"}`); }
  }
  return out;
}
async function play(b, url, { name, fault, go, screen = "p390", ...how }, names) {
  const a = await open(b, url, screen, { ...how, names }), out = [`## ${name}${screen === "p390" ? "" : ` (${screen})`}`];
  if (fault) out.push(`TODAY: FAULT: ${fault}`);
  let was = await a.state(), had = await a.stored();
  const sum = (l) => createHash("sha256").update(l.join("\n")).digest("hex").slice(0, 10);
  out.push(`begins: ${Object.entries(was.out).map(([k, v]) => `${k}: ${v}`).join(", ")}; ${was.lines.length} lines, ${sum(was.lines)}`);
  const events = (log) => { for (const [k, v] of log) if (!["motion"].includes(k)) out.push(`    ${k} ${k === "copies" ? short(JSON.stringify(v)) : k === "sends" ? short(v) : v}`); const m = [...new Set(log.filter((l) => l[0] === "motion").map((l) => l[1]))].sort(); if (m.length) out.push(`    moves ${m.join(" · ")}`); };
  events(a.loaded);
  if (name.startsWith("start:")) out.push(...was.lines.map((l) => `    | ${l}`), ...rowsOf({}, had));
  const after = async (text) => {
    out.push(`- ${text}`); events(await a.log());
    const now = await a.state(), rows = await a.stored(); out.push(...rowsOf(had, rows)); had = rows;
    for (const k of new Set([...Object.keys(was.out), ...Object.keys(now.out)])) if (now.out[k] !== was.out[k]) out.push(`    ${k}: ${was.out[k] ?? "-"} -> ${now.out[k] ?? "-"}`);
    if (sum(was.lines) !== sum(now.lines)) {
      const left = [...now.lines], gone = was.lines.filter((l) => { const i = left.indexOf(l); if (i < 0) return true; left.splice(i, 1); return false; }); // what stays of `left` has come
      if (gone.length + left.length) out.push(`    gone: ${gone.map(short).join(" | ") || "-"}`, `    come: ${left.map(short).join(" | ") || "-"}`);
      out.push(`    ${now.lines.length} lines, ${sum(now.lines)}`);
    }
    was = now;
  };
  const r = {
    tap: async (w) => { await a.tap(w); await after(`tap ${w}`); }, hold: async (w) => { await a.hold(w); await after(`hold ${w}`); },
    press: async (w, ms) => { await a.down(w); await a.run(ms); await a.up(); await a.run(100); await after(`press ${w} for ${ms} ms`); },
    slide: async (w, dx, dy, ms = 0) => { await a.down(w); for (let i = 0; i < 4; i++) await a.by(dx / 4, dy / 4); await a.run(ms); await a.up(); await a.run(100); await after(`press ${w}, move ${dx}, ${dy}${ms ? `, stay ${ms} ms` : ""}, let go`); },
    right: async (w) => { await a.over(w); await a.page.mouse.down({ button: "right" }); await a.page.mouse.up({ button: "right" }); await a.arrived(); await after(`the right button on ${w}`); },
    key: async (k) => { await a.key(k); await after(`key ${k}`); }, focus: async (w) => { await a.page.focus(w); await a.run(0); await after(`focus ${w}`); },
    type: async (w, words) => { await a.type(w, words); await after(`type ${JSON.stringify(words)} in ${w}`); }, choose: async (w, v) => { await a.choose(w, v); await after(`choose ${v} in ${w}`); },
    wait: async (ms) => { await a.run(ms); await after(`wait ${ms / 1000} s`); }, sleep: async (ms) => { await a.page.evaluate((n) => window.__still.jump(n), ms); await after(`the phone sleeps ${ms / HOUR} hours`); },
    front: async (on) => { await a.front(on); await after(on ? "the app is in front" : "the app is put away"); }, phone: async (k, v) => { await a.phone(k, v); await after(`the phone says ${k} ${JSON.stringify(v)}`); },
    online: async () => { await a.page.evaluate(() => { window.__offline = false; dispatchEvent(new Event("online")); }); await a.arrived(); await a.run(100); await after("the network is back"); },
    ear: async (k, v) => { await a.ear(k, v); await after(`the microphone ${k}${v ? ` "${v}"` : ""}`); },
    tree: async (s = "body") => { out.push(...(await a.tree(s)).split("\n").map((l) => `    ${l}`)); },
  };
  try { await go(r); return out.join("\n"); } catch (e) { throw new Error(`case "${name}", after ${out.length} lines (${out.findLast((l) => l.startsWith("-"))}): ${e.message}`); } finally { await a.close(); }
}
/** The behaviour of the app as text. only: the cases whose name begins with one of these. */
export async function behaviour(b, url, workers, names, only) {
  const list = CASES.filter((c) => !only || only.some((n) => c.name.startsWith(n)));
  return `${(await pool(list, workers, (c) => play(b, url, c, names))).join("\n\n")}\n`;
}
