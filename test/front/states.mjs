// Every state of the app that a person can stand in: each tab, each sheet, each toast. Each one begins on a fresh page (app.mjs) and ends
// in a picture, the computed style, box and words of every element, and the tree of a screen reader.
const tab = (a, t) => a.tap(`#tab-${t}`);
const plan = (a) => tab(a, "plan"), parked = (a) => tab(a, "parked");
const back = async (a, n = 1) => { for (let i = 0; i < n; i++) await a.tap("#today-prev"); };
const slot = async (a, t) => { await plan(a); await a.tap(`#plan-board [data-type=${t}] .tile-main`); };
const today = async (a) => { await plan(a); await a.tap("#plan-prev"); };
const slotToday = async (a, t) => { await today(a); await a.tap(`#plan-board [data-type=${t}] .tile-main`); };
const picker = async (a) => { await plan(a); await a.tap("#plan-board .open"); };
const pick = async (a, t) => { await picker(a); await a.tap(`#picker-grid [data-type=${t}]`); };
const settings = async (a) => { await parked(a); await a.tap("#open-settings"); };
const at = async (a, s) => { await a.page.evaluate((q) => document.querySelector(q).scrollIntoView({ block: "start", behavior: "instant" }), s); await a.arrived(); };
const capture = async (a) => { await a.tap("#micbar"); };
const park = async (a, words, ms = 0) => { await capture(a); await a.type("#cap-input", words); await a.tap("#cap-park"); await a.run(ms); };
const focus = async (a, w) => { await a.key("Shift"); await a.page.focus(w); await a.run(100); };
const none = async () => {};
export const reply = (o, status = 200) => ({ status, body: { id: "msg", type: "message", role: "assistant", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(o) }] } });
export const KEY = "invented-key-for-the-proof", keyed = (d) => { d.settings.apiKey = KEY; };
const placed = reply({ slot: "work", title: "Water the office plants", who: "Ines", why: null, due: null });
const only = (n) => (d) => { const day = d.days.find((x) => x.date === "2026-12-09"); day.slots = day.slots.slice(0, n); };

const TODAY = {
  home: none, "slots-1": { db: only(1), go: none }, "slots-2": { db: only(2), go: none }, "slots-3": { db: only(3), go: none },
  ticked: async (a) => { await a.tap("#today-board .item|Draft"); await a.run(400); await a.tap("#today-baseline .chip|water"); }, "tick-drawing": async (a) => { await a.down("#today-board .item|Draft"); await a.up(); await a.run(60); },
  "past-1": (a) => back(a), "past-2": (a) => back(a, 2), "past-3": (a) => back(a, 3), "past-focus": async (a) => { await back(a); await a.tap("#today-board .tile-name|Work"); },
  "focus-work": (a) => a.tap("#today-board .tile-name|Work"), "focus-chips": (a) => a.tap("#today-board .tile-name|Personal"), "focus-empty": (a) => a.tap("#today-board .tile-name|Garden"), "focus-ticked": async (a) => { await a.tap("#today-board .tile-name|Work"); await a.tap("#focus-items .frow|Draft"); await a.run(400); },
  "sheet-comes": async (a) => { await a.down("#today-board .tile-name|Work"); await a.up(); await a.run(100); },
  empty: { db: false, go: none }, "no-plan": { db: (d) => { d.days.splice(4); }, go: none },
  act: (a) => a.hold("#today-board .item|Draft"), "act-edit": async (a) => { await a.hold("#today-board .item|Draft"); await a.tap("#act-edit-btn"); }, "act-long": (a) => a.hold("#today-board .item|Review"),
  deleted: async (a) => { await a.hold("#today-board .item|Draft"); await a.tap("#act-delete"); },
};
const PLAN = {
  plan, "plan-today": today, "plan-next": async (a) => { await plan(a); await a.tap("#plan-next"); }, "plan-saved": async (a) => { await plan(a); await a.tap("#save-day"); await plan(a); }, "plan-weekend": async (a) => { await plan(a); await a.tap("[data-preset=weekend]"); }, "plan-trip": async (a) => { await plan(a); await a.tap("[data-preset=trip]"); },
  "picker-add": picker, "picker-swap": async (a) => { await plan(a); await a.tap("#plan-board [data-type=work] .tag"); }, "picker-today": async (a) => { await today(a); await a.tap("#plan-board [data-type=garden] .tag"); },
  "slot-work": (a) => slot(a, "work"), "slot-work-full": (a) => slotToday(a, "work"), "slot-chips-full": (a) => slot(a, "personal"), "slot-chips": (a) => slotToday(a, "personal"), "slot-family": (a) => slotToday(a, "family"), "slot-garden": (a) => slotToday(a, "garden"), "slot-free": (a) => pick(a, "sports"),
  "slot-person": async (a) => { await slotToday(a, "family"); await a.tap("#slot-body .person-add"); await a.run(50); }, "slot-draft": async (a) => { await slotToday(a, "personal"); await a.tap("#slot-body .add"); await a.run(50); },
  look: async (a) => { await slot(a, "work"); await a.tap("#slot-body .look-row"); }, "look-older": async (a) => { await slot(a, "work"); await a.tap("#slot-body .look-row"); await a.tap("#slot-body .more"); }, "look-empty": async (a) => { await pick(a, "sports"); await a.tap("#slot-body .look-row").catch(() => {}); },
  "look-full": async (a) => { await slot(a, "work"); await a.tap("#slot-body .look-row"); await a.tap("#slot-body .look-add"); }, "slot-act": async (a) => { await slot(a, "work"); await a.hold("#slot-body [data-item=i20]"); },
};
// the picker closes on the board: the sheet of the new slot opens with a tap on its tile
PLAN["slot-free"] = async (a) => { await pick(a, "sports"); await a.tap("#plan-board [data-type=sports] .tile-main"); };
PLAN["look-empty"] = async (a) => { await PLAN["slot-free"](a); await a.tap("#slot-body .look-row"); };
const PARKED = {
  parked, "parked-end": async (a) => { await parked(a); await at(a, "#open-settings"); }, "parked-older": async (a) => { await parked(a); await a.tap("[data-group=work] .more"); },
  "parked-row": async (a) => { await parked(a); await a.tap("[data-task=t7] .prow-head"); }, "parked-row-error": async (a) => { await parked(a); await a.tap("[data-task=t11] .prow-head"); }, "parked-act": async (a) => { await parked(a); await a.hold("[data-task=t8] .prow-head"); },
  "parked-edit": async (a) => { await parked(a); await a.tap("[data-task=t7] .prow-head"); await a.tap("[data-act=edit]"); }, "parked-none": { db: (d) => { d.tasks = []; }, go: parked },
  "parked-moved": async (a) => { await parked(a); await a.tap("[data-task=t11] .prow-head"); await a.choose("[data-task=t11] select", "apps"); },
};
const CAPTURE = {
  "capture-typed": capture, "capture-couldnt": (a) => park(a, "Return the ladder"), "capture-picked": async (a) => { await park(a, "Return the ladder"); await a.choose("#toast select", "apps"); },
  "capture-listens": { speech: true, go: capture }, "capture-hears": { speech: true, go: async (a) => { await capture(a); await a.ear("hears", "ask Leo about"); await a.ear("hears", "the garden chairs"); } }, "capture-stops": { speech: true, go: async (a) => { await capture(a); await a.ear("hears", "ask Leo"); await a.down("#cap-stop"); await a.up(); } },
  "capture-instead": { speech: true, go: async (a) => { await capture(a); await a.ear("hears", "ask Leo about"); await a.tap("#cap-type"); } }, "capture-denied": { speech: true, go: async (a) => { await capture(a); await a.ear("error", "not-allowed"); } }, "capture-nothing": { speech: true, go: async (a) => { await capture(a); await a.tap("#cap-stop"); await a.run(100); } },
  "capture-no-speech": { native: true, go: capture }, "toast-parked": { native: true, db: keyed, answers: [placed], go: (a) => park(a, "water the office plants", 400) }, "toast-saved": { native: true, db: keyed, set: { __offline: true }, go: (a) => park(a, "water the office plants") }, "toast-key": { native: true, db: keyed, answers: [{ status: 401, body: {} }], go: (a) => park(a, "water the office plants", 400) },
};
const SETTINGS = {
  settings, "settings-native": { native: true, go: settings }, "settings-key": { native: true, db: keyed, go: settings }, "settings-cat": async (a) => { await settings(a); await at(a, "[data-cat=garden]"); }, "settings-new": async (a) => { await settings(a); await at(a, "#cat-new"); await a.tap("#cat-new .hue:nth-child(4)"); await a.tap("#cat-add"); },
  "settings-end": async (a) => { await settings(a); await at(a, "#copy-backup"); }, "settings-copied": async (a) => { await settings(a); await a.tap("#copy-backup"); }, "settings-no-clip": { set: { __broken: "clipboard" }, go: async (a) => { await settings(a); await a.tap("#copy-export"); } },
  "settings-paste": async (a) => { await settings(a); await a.tap("#paste-backup"); }, "settings-bad": { set: { __clip: "no backup" }, go: async (a) => { await settings(a); await a.tap("#paste-backup"); } }, confirm: async (a) => { await settings(a); await a.tap("[data-delete=work]"); },
  "settings-deleted": async (a) => { await settings(a); await a.tap("[data-delete=work]"); await a.tap("#confirm-yes"); }, "settings-label-gone": async (a) => { await settings(a); await a.tap("#baseline-list .btn|Remove stretch"); }, "settings-last": { db: (d) => { for (const t of d.slotTypes.slice(1)) t.deleted = true; }, go: async (a) => { await settings(a); await at(a, "#cat-list"); } },
};
const ODD = { "no-database": { db: false, set: { __broken: "no database" }, go: none }, "more-contrast": { low: true, go: none } };

// each kind of control: with the ring of the keys, pressed, under a mouse
const CONTROLS = { tab: [none, "#tab-plan"], "tab-on": [none, "#tab-today"], mic: [none, "#micbar"], step: [none, "#today-prev"], chip: [none, "#today-baseline .chip"], item: [none, "#today-board .item"], name: [none, "#today-board .tile-name"], tile: [plan, "#plan-board .tile-main"], tag: [plan, "#plan-board .tag"], open: [plan, "#plan-board .open"], preset: [plan, "[data-preset=trip]"], save: [plan, "#save-day"],
  field: [(a) => slot(a, "work"), "#slot-body .item-field"], pick: [picker, "#picker-grid .pick:not(.taken)"], look: [(a) => slot(a, "work"), "#slot-body .look-row"], row: [parked, ".prow-head"], text: [parked, "#open-settings"], hue: [settings, ".hue"], remove: [settings, "#baseline-list .btn[aria-label^=Remove]"], frow: [TODAY["focus-work"], "#focus-items .frow"], area: [capture, "#cap-input"], select: [PARKED["parked-row"], ".select"] };
const every = (kind, act) => Object.fromEntries(Object.entries(CONTROLS).map(([k, [way, where]]) => [`${kind}-${k}`, async (a) => { await way(a); await act(a, where); await a.run(100); }]));

const EVERY = { ...TODAY, ...PLAN, ...PARKED, ...CAPTURE, ...SETTINGS, ...ODD };
export const STATES = { p390: { ...EVERY, ...every("ring", focus) }, dark: EVERY, desk: { ...EVERY, ...every("over", (a, w) => a.over(w)), ...every("press", async (a, w) => { await a.over(w); await a.page.mouse.down(); await a.arrived(); }) }, small: { home: none, plan, "slot-chips": PLAN["slot-chips"], parked, settings, "capture-typed": capture } };
// The gate (GATE_TIER=small) takes a picture of these alone: what the values do not hold (a font file, what lies over what, the drawing of a list).
export const PICTURES = ["home", "ticked", "tick-drawing", "past-1", "past-3", "focus-work", "empty", "act-edit", "deleted", "plan", "plan-trip", "picker-add", "slot-work", "slot-chips-full", "look", "parked", "parked-row", "capture-typed", "capture-hears", "capture-couldnt", "settings", "settings-cat", "confirm", "no-database", "ring-item", "ring-select"].map((n) => `p390 ${n}`)
  .concat(["home", "plan", "slot-work", "parked", "settings", "capture-typed"].flatMap((n) => [`dark ${n}`, `desk ${n}`]), "small home", "small plan");
