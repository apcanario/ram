// ram · the tabs Today · Plan · Parked, the capture sheet and its toasts, the Parked tab, and the Settings sheet
// (docs/SPEC.md 7, 6, 8, 9, 10). Everything that reads or writes data goes through store.js; the rules are in
// rules.js; filing a capture is filing.js; speech is speech.js.

import { openStore, Store } from "./store.js";
import {
  localDateKey, addDays, dayLabel, CHIP_MAX, DESC_MAX, TEXT_MAX, newId, parkedGroups, ageLabel, SLOT_TYPES, SHOWN, UNDO_MS, SAFETY_STOP_MS,
  MAX_SLOTS, MAX_ITEMS, planFloor, stepPlan, canStepBack, planLabel, sheetHeader, isFull, fullLine, pickerTiles,
  canRemoveSlot, parkedFor, canApplyPreset, isPlanned, boardGrid, isPast, msToMidnight,
  liveCategories, liveIds, categoryOf, hasChips, slotLook, errorLine, canDeleteCategory, HUES, HUE_NAMES, LONG_PRESS_MS,
} from "./rules.js";
import { makeFiler } from "./filing.js";
import { createSpeech, ERROR_LINES } from "./speech.js";
import { fitAll } from "./fit.js";
import { mount } from "../lib/core.js";
import { noThrow } from "../lib/strokes.js";
import "../lib/sheet.js";
import "../lib/tabs.js";
import "../lib/pager.js";
import "../lib/long-press.js";
import "../lib/tick-row.js";
import "../lib/grouped-list.js";
import { commit, read, unsent, wrote } from "../lib/edit-list.js";
import { $, beginDrawing, el, field, later, on, put, putAll, settle } from "./dom.js";
import { VERSION, BUILD } from "./version.js";

/** True only inside the Capacitor APK. The API key field exists only there (section 8.6). */
export const isNative = () => !!globalThis.Capacitor?.isNativePlatform?.();

/** The desktop layout (app.css, at its end): the tabs in a rail at the left, a message at its foot, a sheet beside the page. */
const wide = matchMedia("(min-width: 900px)");

let store;
let tab = "today";
let cats = SLOT_TYPES; // S7: every category row (deleted ones too), read again at each draw

async function loadCats() {
  cats = await store.slotTypes();
  return cats;
}

// ---- Sheets: a native dialog each (www/lib/sheet.js). It holds the focus and gives it back, and the page under it is silent ----

/** The dialogs that are open, the one on top last. */
const open = [];

/**
 * Edit and Delete, the confirm and the toast are no dialogs: what is beside them can still be tapped. Under a dialog they would be
 * dead, so they stand in the one on top, and go home when none is open.
 */
function carry() {
  for (const id of ["act", "confirm", "toast"]) {
    const box = $(id), tabs = /** @type {any} */ (document.querySelector(".tabs"));
    const [home, next] = open.length ? [open.at(-1), null] : id === "toast" ? [tabs.parentNode, tabs] : [document.body, null];
    if (box.parentNode === home) continue;
    if (home.moveBefore) home.moveBefore(box, next); // it keeps its motion and its focus
    else home.insertBefore(box, next);
  }
  makeRoom();
  if (wide.matches) requestAnimationFrame(() => fitAll()); // a sheet beside the page makes the page narrower
}

function showSheet(id) {
  const sheet = $(id);
  if (!sheet.hidden) return;
  sheet.hidden = false;
  sheet._from = document.activeElement;
  if (!sheet.showModal) return; // the page of an older version, from a cache: there a sheet is a section, and it works as it did
  sheet.showModal();
  open.push(sheet);
  carry();
}

function hideSheet(id) {
  const sheet = $(id), at = /** @type {any} */ (document.activeElement);
  if (sheet.hidden) return;
  const small = $("act").contains(at);
  if (sheet.contains(at) && !small) at.blur(); // a field writes its words while its sheet is still there
  if (open.includes(sheet)) open.splice(open.indexOf(sheet), 1);
  carry();
  sheet.close?.();
  sheet.hidden = true;
  if (small && document.activeElement !== at) at.focus(); // Edit goes on with no sheet under it
}

/** Each way to close goes through the function of the sheet: Escape, and a browser that closes a dialog by itself. */
const CLOSE = {
  capture: () => { if (!speech && !capturedWords()) closeCapture(); }, // what is typed, heard or still on its way goes only with Cancel
  settings: () => closeSettings(), focus: () => closeFocus(), picker: () => closePicker(), slot: () => closeSlot(),
};

function closings() {
  for (const [id, close] of Object.entries(CLOSE)) {
    const sheet = $(id);
    sheet.addEventListener("cancel", (e) => { if (e.target === sheet) { e.preventDefault(); close(); } });
    // The browser did not ask (a second Escape can do that): the sheet is there again, and then it is closed in our way.
    sheet.addEventListener("close", () => {
      if (sheet.hidden || sheet.open) return;
      sheet.showModal();
      close();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.isComposing) return;
    const top = open.at(-1)?.id ?? Object.keys(CLOSE).find((id) => !$(id).hidden);
    if (tellsUnsaved()) putAway(); // first: the words that it speaks of are still in what is under it
    else if (!$("confirm").hidden) $("confirm").hidden = true;
    else if (!$("act").hidden) closeAct();
    else if (top) CLOSE[top]();
    else if (wide.matches && !$("toast").hidden) endToast(); // a finger sweeps it away; the keys had no way
    else return;
    e.preventDefault(); // or the browser closes the next one with the same key
  });
}

// ---- The desktop: what a finger does by a hold or a sweep, a mouse and the keys do too ----

const isIn = (box, e) => { const r = box.getBoundingClientRect(); return e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom; };

/**
 * A click on the page beside a sheet closes the sheet, as its own button does, and then does what it does with no sheet there.
 * Beside Edit and Delete, or the question before a delete, it closes that alone; words that are changed in Edit stay.
 */
let began = false; // a press beside is under way; openAct() ends it, for the end of a hold is no click beside what it opened
function clicksBeside() {
  const small = () => ["act", "confirm"].map($).find((box) => !box.hidden);
  const isBeside = (e) => {
    const box = small();
    if (!wide.matches || (box ? box.contains(e.target) || $("toast").contains(e.target) : false)) return false;
    return !!box || (open.length > 0 && e.target === open.at(-1) && !isIn(e.target, e));
  };
  document.addEventListener("pointerdown", (e) => { began = isBeside(e); }, true);
  document.addEventListener("click", async (e) => {
    if (!began || !e.detail || !isBeside(e)) return; // a press that began in the sheet chose words there, and the keys have no place
    e.stopImmediatePropagation();
    e.preventDefault();
    const sheet = open.at(-1), box = small();
    if (box === $("confirm")) { box.hidden = true; makeRoom(); return; }
    if (box) { if ($("act-edit").hidden || $("act-input").value === acting.text) closeAct(); return; }
    // found now: the page is wider when the sheet is gone. The words of a full tile go on under its edge.
    const at = [...$("app").querySelectorAll("button")].find((b) => !b.disabled && b.checkVisibility() && isIn(b, e) && isIn(b.closest(".tile") ?? b, e));
    await CLOSE[sheet.id]();
    if (sheet.hidden && at !== sheet._from && at?.isConnected) { at.focus(); at.click(); }
  }, true);
}

/** The right button opens Edit and Delete, as the hold and the key for a menu do. */
function rightButton(e) {
  const held = e.target.closest?.("[data-hold]");
  if (wide.matches && held && e.pointerType !== "touch" && (e.button === 2 || e.ctrlKey)) held.dispatchEvent(new CustomEvent("partchange", { bubbles: true, cancelable: true, detail: { hold: "key" } }));
}

/** The rail: the tabs stand one under the other, so the arrows up and down move too. */
function rail() {
  const bar = $("tab-today").parentElement;
  const turn = () => {
    if (wide.matches) bar.setAttribute("aria-orientation", "vertical"); else bar.removeAttribute("aria-orientation");
    makeRoom();
  };
  wide.addEventListener("change", turn);
  turn();
  bar.addEventListener("keydown", (e) => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key], tabs = [...bar.querySelectorAll("button")], at = tabs.indexOf(e.target);
    if (!wide.matches || !by || at < 0 || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    e.preventDefault();
    const next = tabs[(at + by + tabs.length) % tabs.length];
    next.focus();
    showTab(next.dataset.tab);
  });
}

/** A note needs no mouse: a letter ends the listening and begins the words, Enter parks them, Shift and Enter is a new line. */
function capturesByKeys(e) {
  if (!wide.matches || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Enter" && !e.shiftKey && e.target === $("cap-input")) { e.preventDefault(); parkTyped(); }
  else if (speech && $("capture").dataset.mode === "listening" && e.key.length === 1 && e.key !== " ") { // the letter goes into the field that has the focus now, after what was heard
    typed();
    if (/\S$/.test($("cap-input").value)) $("cap-input").value += " ";
  }
}

// ---- Tabs (www/lib/tabs.js has the arrows and the one stop) ----

/** Plan opens on tomorrow from the tab bar (6.1); showTab("plan", {date}) opens it on a given date (S4's "Plan today"). */
function showTab(name, { date = null } = {}) {
  if (name === "plan") plan.date = date ?? addDays(localDateKey(), 1);
  if (name === "today") view.date = null; // the Today tab always opens on today (7.4: "Today" returns)
  tab = name;
  for (const b of (/** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll(".tabs [role=tab]")))) {
    const on = b.dataset.tab === name;
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
  }
  for (const v of ["today", "plan", "parked"]) $(`view-${v}`).hidden = v !== name;
  render();
}

let renders = 0; // renders in flight; body[data-busy] while any is (the smoke run waits on it)

async function busy(fn) {
  renders++;
  document.body.dataset.busy = "1";
  try {
    return await fn();
  } finally {
    if (--renders === 0) { delete document.body.dataset.busy; keepSoon(0); }
  }
}

// One drawing at a time, in the order of asking: an older one that ends late would show old words. A call while one waits takes that one.
let drawing = Promise.resolve();
/** @type {Promise<void> | null} */
let waiting = null;
const render = () => busy(() => {
  if (!waiting) {
    waiting = drawing.then(() => { waiting = null; return draw(); });
    drawing = waiting.catch(() => {});
  }
  return waiting;
});
/** Resolves once no render is in flight. */
const settledRender = () => /** @type {Promise<void>} */ (new Promise((resolve) => { const t = () => (renders ? setTimeout(t, 10) : resolve()); t(); }));

async function draw() {
  beginDrawing();
  await loadCats();
  if (tab === "today") {
    await renderToday();
  } else if (tab === "plan") {
    await renderPlan();
  } else if (tab === "parked") {
    await renderParked();
  }
  if (!$("focus").hidden) await renderFocus();
  if (!$("slot").hidden) await renderSlot();
  if (!$("picker").hidden) await renderPicker();
  requestAnimationFrame(() => fitAll());
}

// ---- Long-press (S7, B3): 500 ms on any item, or the key for a menu, opens Edit and Delete (6.3, 7.2, 9) ----

/** The attributes of an element that can be held (www/lib/long-press.js). `open` gets the element when a key asked: the focus goes back there. */
const HOLD = { "data-hold": String(LONG_PRESS_MS), "data-longpress": "1" };
const held = (open) => ({ ...HOLD, onpartchange: (e) => { if (e.detail.hold) open(byKey(e), e.currentTarget); } });
const byKey = (e) => (e.detail.hold === "key" ? e.currentTarget : null);

/** The Edit/Delete sheet: what it acts on ({kind: "item", date, type, itemId, text} or {kind: "task", id, text}). */
let acting = null;

function openAct(target, { edit = false, back = null } = {}) {
  acting = { back, ...target };
  began = false;
  const kept = edit ? waitingEdits.findIndex((w) => sameTarget(w, target)) : -1; // words that the app was ended on
  $("act-text").textContent = target.text;
  $("act-input").value = kept < 0 ? target.text : waitingEdits.splice(kept, 1)[0].words;
  $("act-edit").hidden = !edit;
  $("act-buttons").hidden = edit;
  $("act").hidden = false;
  makeRoom();
  requestAnimationFrame(() => fitAll($("act")));
  if (edit) $("act-input").focus();
  else $("act-edit-btn").focus();
}

function closeAct() {
  const back = acting?.back;
  acting = null;
  $("act").hidden = true;
  makeRoom();
  $("act-input").value = "";
  back?.focus();
  keepSoon(0);
}

/** Edit: the words change in place (80 characters; a task's title). Empty words change nothing. */
async function saveAct() {
  const a = acting;
  if (!a) return;
  const text = $("act-input").value;
  let r = a.kind === "task" ? await store.editTask(a.id, text) : await store.editItem(a.date, a.type, a.itemId, text);
  if (r?.reason === "no-item" && a.taskId) r = await store.editTask(a.taskId, text); // midnight came: the note is in Parked again
  if (!r?.ok) { $("act-input").focus(); return; }
  closeAct();
  await render();
}

/** Delete: no confirm; the toast "Deleted · Undo" stays 6 s (rule 5). It names nothing, so no parked title shows. */
async function deleteAct() {
  const a = acting;
  if (!a) return;
  closeAct();
  const r = a.kind === "task" ? await store.deleteTask(a.id) : await store.deleteItem(a.date, a.type, a.itemId);
  if (r?.ok) undoToast("Deleted · Undo", r.undo, render);
  await render();
}

/** What an Undo says when the item has no place on its day any more (rules.itemBack). */
const NO_PLACE = { full: "The slot is full. It's in Parked.", gone: "The slot is gone. It's in Parked.", there: "It's in Parked." };

/** A timed toast whose Undo puts back what a delete removed (store.undo), then redraws with `after`. */
function undoToast(text, token, after) {
  showToast({ kind: "deleted", text, undo: async (shownAt) => {
    const r = await store.undo(token, shownAt);
    await after?.();
    if (r.why) showToast({ kind: "moved", text: NO_PLACE[r.why] });
  } });
}

// ---- Today (section 7): the board, ticks, the focus view, history. Every move is store.js; every rule rules.js. ----

const view = {
  date: null, // the past day on screen (history, 7.4), or null for today
  focus: null, // the slot type whose focus view is open
  day: null, // the day last drawn (the focus view reads the same data)
};

/**
 * 7.2: a tap ticks or unticks (www/lib/tick-row.js). The element changes in place, so the strikethrough draws (about
 * 250 ms, none with reduced motion); the store writes it, and a refused write takes the tick back. No confirm, sound or counter.
 */
function ticks(e, write) {
  const b = e.currentTarget, { on: done, phase } = e.detail;
  b.classList.toggle("done", done);
  b._key = tickKey(b.dataset.item ?? b.dataset.chip, done);
  const box = b.querySelector(".box");
  if (box) box.textContent = done ? "✓" : "";
  if (phase !== "turn") return;
  e.detail.until = busy(async () => {
    const r = await write(done);
    // refused, a past day's task item left with its task (7.3), or a drawing is under way that read the day before this tick
    if (!r?.ok || r.dropped || renders > 1) await render();
    return !!r?.ok;
  });
}

/** A row whose tick the store has otherwise is a new row, so the line through its words does not draw itself again. */
const tickKey = (id, done) => `${id} ${done}`;

function itemButton(date, type, item, cls) {
  // S7: a long-press opens Edit and Delete (today, the focus view and past days alike).
  const open = (e) => openAct({ kind: "item", date, type, itemId: item.id, taskId: item.taskId, text: item.text }, { back: byKey(e) });
  return el("button", { key: tickKey(item.id, item.done), class: `${cls}${item.done ? " done" : ""}`, type: "button", "aria-pressed": String(item.done), "data-item": item.id, "data-part": "tick-row",
    ...HOLD, onpartchange: (e) => (e.detail.hold ? open(e) : ticks(e, (done) => store.tickItem(date, type, item.id, undefined, done))) },
  ...(cls === "frow" ? [el("i", { class: "box", "aria-hidden": "true", text: item.done ? "✓" : "" })] : []),
  el("span", { class: cls === "frow" ? "t" : "t fit", text: item.text }));
}

function baselineRow(day) {
  return (day?.baseline ?? []).map((c) => el("button", { key: tickKey(c.id, c.done), class: `chip base fit${c.done ? " done" : ""}`, type: "button", "aria-pressed": String(c.done),
    "data-chip": c.id, "data-part": "tick-row", text: c.label, onpartchange: (e) => ticks(e, (done) => store.tickBaseline(day.date, c.id, undefined, done)) }));
}

/** A refused write of the app's own: go on with `other`. Any other error goes on as it is. */
const ifRefused = (err, other = () => {}) => { if (!err?.refused) throw err; return other(); };
/** Today's day. On a full disk it is the one that is stored, if there is one. */
const showToday = (today) => store.showToday(today).catch((err) => ifRefused(err, () => store.day(today)));

async function renderToday() {
  const today = localDateKey();
  if (view.date && !isPast(view.date, today)) view.date = null;
  let day = view.date ? await store.day(view.date) : await showToday(today);
  const live = liveIds(cats);
  if (view.date && !isPlanned(day, live)) {
    view.date = null;
    day = await showToday(today);
  }
  const date = view.date ?? today;
  const past = !!view.date;
  view.day = day;
  $("view-today").dataset.past = past ? "1" : "";
  $("today-date").textContent = dayLabel(date);
  $("today-prev").hidden = !(await store.previousDay(date));
  $("today-back").hidden = !past;
  settle($("today-baseline"), ...baselineRow(day));
  const board = $("today-board");
  if (isPlanned(day, live)) {
    const g = boardGrid(day.slots.length);
    board.className = "board day-board";
    board.style.gridTemplateColumns = `repeat(${g.cols}, minmax(0, 1fr))`;
    board.style.gridTemplateRows = `repeat(${g.rows}, minmax(0, 1fr))`;
    board.dataset.slots = String(day.slots.length);
    settle(board, ...day.slots.map((s) => {
      const t = slotLook(s, cats); // S7: a deleted category's past slot keeps its snapshot name and hue
      return el("div", { key: `${date} ${s.type}`, class: "tile day-tile", style: `--c: ${t.hue}`, "data-type": s.type },
        el("button", { class: "tile-name fit", type: "button", text: `${t.name} ›`, onclick: () => openFocus(s.type) }),
        el("div", { class: "day-items" }, ...s.items.map((i) => itemButton(date, s.type, i, "item"))));
    }));
  } else {
    // 7.1: no day planned for today. (A past day on screen is always a planned one: history stops only on those.)
    board.className = "board day-board empty";
    board.style.gridTemplateColumns = "";
    board.style.gridTemplateRows = "";
    board.dataset.slots = "0";
    settle(board, el("div", { class: "empty-in" },
      el("p", { class: "empty-line", text: "Nothing planned for today." }),
      el("button", { class: "btn primary wide fit", type: "button", id: "plan-today", text: "Plan today",
        onclick: () => showTab("plan", { date: localDateKey() }) })));
  }
  $("micbar").hidden = past; // 7.4: no mic bar on a past day
}

/** 7.4: "‹" steps to the nearest earlier day that has a plan, one at a time. */
async function stepBack() {
  const prev = await store.previousDay(view.date ?? localDateKey());
  if (!prev) return;
  view.date = prev;
  await render();
}

async function backToToday() {
  view.date = null;
  await render();
}

// ---- Focus view (7.2): one slot full screen in its hue; its ticks are the board's data ----

async function openFocus(type) {
  view.focus = type;
  showSheet("focus");
  await render();
  $("focus-back").focus();
}

async function closeFocus() {
  view.focus = null;
  hideSheet("focus");
  await render();
}

async function renderFocus() {
  const date = view.date ?? localDateKey();
  const day = await store.day(date);
  const slot = day?.slots.find((s) => s.type === view.focus);
  if (!slot) { view.focus = null; hideSheet("focus"); return; }
  const t = slotLook(slot, cats);
  $("focus").style.setProperty("--c", t.hue);
  $("focus").dataset.type = slot.type;
  $("focus-name").textContent = t.name;
  settle($("focus-items"), ...slot.items.map((i) => itemButton(date, slot.type, i, "frow")));
  requestAnimationFrame(() => fitAll($("focus")));
}

// ---- The date changes (7.3): on app open, on coming to the foreground, and at local midnight while open ----

let shownDate = null;
let midnight = null;

async function dateCheck() {
  const today = localDateKey();
  clearTimeout(midnight);
  if (shownDate && today !== shownDate) {
    ownSaid = false;
    // Words that the disk refuses stay in their sheet, and so does the date; it is asked again in a minute.
    if (!$("slot").hidden && !(await flushFields())) {
      midnight = setTimeout(dateCheck, 60000);
      return;
    }
    // Today shows the new date's day; Plan's "tomorrow" moves with it; yesterday becomes history. A slot sheet or the
    // picker left open across midnight writes what was typed, then closes, so nothing more is written to a past day.
    view.date = null;
    for (const id of ["focus", "slot", "picker"]) hideSheet(id);
    view.focus = null;
    plan.slot = null;
    plan.picker = null;
    plan.date = null;
  }
  shownDate = today;
  await store.rollover(today).catch(ifRefused); // it is done again at the next draw
  clearTimeout(midnight);
  midnight = setTimeout(dateCheck, msToMidnight(new Date()) + 50);
  await render();
}

// ---- Plan (sections 4 and 6). Every change is written at once through store.js; the rules are rules.js. ----

const plan = {
  date: null, // the date on the board; never before today
  slot: null, // the type whose slot sheet is open
  lookOpen: false, // "Look in parked" open in the sheet (collapsed every time the sheet opens)
  lookAll: false, // its "+N older" tapped
  draft: false, // "+ add item" tapped: an empty field is showing
  person: false, // "+ person" tapped: the name field is showing
  picker: null, // {from: type} opened by swap, {from: null} opened by + Slot
  drawn: null, // the date that the board shows
};

const typeOf = (id) => categoryOf(cats, id);

async function planDay() {
  const today = localDateKey();
  const date = plan.date = planFloor(plan.date ?? addDays(today, 1), today);
  try {
    return { today, day: await store.planDay(date) };
  } catch (err) {
    if (plan.drawn >= today && plan.date === date) plan.date = plan.drawn; // a new day that the disk refuses: the board still shows the one before
    throw err;
  }
}

async function renderPlan() {
  const { today, day } = await planDay();
  $("plan-date").textContent = dayLabel(plan.date);
  $("plan-sub").textContent = planLabel(plan.date, today);
  $("plan-prev").parentElement.dataset.at = String(daysFrom(today, plan.date) + 1); // the pager: today is the first place, and there is no last one
  for (const b of (/** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll("#plan-presets [data-preset]")))) {
    b.setAttribute("aria-pressed", String(b.dataset.preset === day.preset));
    // A saved day keeps a slot (6.4): Trip, which would leave none, is dimmed on it.
    b.disabled = b.dataset.preset !== day.preset && !canApplyPreset(day, b.dataset.preset, liveIds(cats));
  }
  const tiles = day.slots.map((s) => {
    const t = slotLook(s, cats);
    return el("div", { key: s.type, class: "tile set", style: `--c: ${t.hue}`, "data-type": s.type },
      el("button", { class: "tile-main", type: "button", "aria-label": `${t.name}, ${s.items.length} of ${MAX_ITEMS}`, onclick: () => openSlot(s.type) },
        el("b", { class: "fit", text: t.name }), el("span", { class: "fit", text: `${s.items.length} of ${MAX_ITEMS}` })),
      el("button", { class: "tag fit", type: "button", "aria-label": `Swap ${t.name}`, text: "swap", onclick: () => openPicker(s.type) }));
  });
  while (tiles.length < MAX_SLOTS) {
    tiles.push(el("button", { class: "tile open", type: "button", "aria-label": "Add a slot (optional)", onclick: () => openPicker(null) },
      el("b", { class: "fit", text: "+ Slot" }), el("span", { class: "fit", text: "optional" })));
  }
  settle($("plan-board"), ...tiles);
  plan.drawn = day.date;
  $("save-day").disabled = day.slots.length === 0;
}

const daysFrom = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** The stepper is a pager of www/lib (its end keeps the focus). Dressed here, so that a page from a cache has it too. */
function stepper() {
  const head = $("plan-prev").parentElement;
  Object.assign(head.dataset, { part: "pager", at: "2" });
  head.setAttribute("role", "none"); // the two buttons say what they do: a group with no name would say nothing
  $("plan-prev").dataset.step = "-1";
  $("plan-next").dataset.step = "1";
  on(head, "partchange", async (e) => {
    plan.date = stepPlan(plan.date, e.detail.at - Number(head.dataset.at), localDateKey());
    await render();
  });
}

/** Section 4: tapping another chip re-applies its default; the chip the day carries does nothing. */
async function choosePreset(preset) {
  const { day } = await planDay();
  if (!canApplyPreset(day, preset, liveIds(cats))) return;
  await store.setPreset(plan.date, preset);
  await render();
}

async function saveTheDay() {
  const r = await store.saveDay(plan.date);
  if (r.ok) showTab("today");
}

// ---- Slot sheet (6.3) ----

async function openSlot(type) {
  Object.assign(plan, { slot: type, lookOpen: false, lookAll: false, draft: false, person: false });
  showSheet("slot");
  await render();
  $("slot-done").focus();
}

/** What is typed is written first, always (6.2): the write begins in the tap, and the sheet goes when the store has it. */
async function closeSlot() {
  if (!(await flushFields()) && !gaveUp("slot")) return;
  hideSheet("slot");
  plan.slot = null;
  await render();
}

/**
 * A disk that refuses the words: the sheet stays, with the words in it. A second close with the same words, a second or
 * more after that, lets them go, or a person could not leave the sheet. They are then nowhere: not in a hidden field either.
 */
const refused = {};
function gaveUp(id) {
  const words = [...$(id).querySelectorAll("input")].map((f) => f.value).join("\n");
  const was = refused[id], same = was?.words === words;
  if (!same) refused[id] = { words, at: Date.now() };
  if (!same || Date.now() - was.at < 1000) return false;
  refused[id] = null;
  for (const f of $(id).querySelectorAll("input")) if (f._save) f.value = f._saved;
  for (const box of $(id).querySelectorAll('[data-part="edit-list"]')) for (const f of unsent(box)) f.value = read(box).find((r) => r.value === f.closest('[data-el="row"]').dataset.value).text;
  return true;
}

/** Writes through the store, then redraws; a refused write simply leaves the sheet as it was. */
const act = (promise) => busy(async () => {
  await promise;
  await render();
});

/**
 * 6.2: every change is written at once. A field's words are written while typing (after a short pause), on Enter or
 * blur, and when the app is put away (flushFields), so nothing typed is lost if the app is closed mid-word (dom.js, field).
 */
const TYPE_PAUSE_MS = 400;

/** Writes every field of the slot sheet and of Settings that holds unwritten words (the app is put away, a sheet closes). True when all is stored. */
const flushFields = (away = false) => busy(async () => {
  const lists = [...$("settings").querySelectorAll('[data-part="edit-list"]')];
  for (const box of lists) commit(box);
  const fields = await putAll($("slot"), away), more = await putAll($("settings"), away);
  await Promise.allSettled(lists.map((box) => box._writing));
  return fields && more && lists.every((box) => !unsent(box).length);
});

/** The app goes to the back: the phone can end it there. */
const putBack = () => { flushFields(true); keepWords(); };

/** What writes a typed item of this day; an emptied field removes the item (6.3). Words that come after that are a new item. */
const itemText = (date, type, id) => async (text, f) => {
  const r = await store.setItemText(date, type, id, text);
  return r.reason === "no-item" && text.trim() ? addText(date, type, text, f) : r;
};

/** A new item with these words. What is typed in the field from now on is of this item. */
async function addText(date, type, text, f) {
  const r = await store.addItem(date, type, { kind: "text", text });
  if (r.ok) {
    f._save = itemText(date, type, r.item.id);
    delete f.dataset.new;
    f.dataset.item = r.item.id;
    const row = f.closest(".num") ?? f;
    row._key = f._key = r.item.id;
  }
  return r;
}

/** A typed item: its field. */
function textField(item, label) {
  const { date, slot: type } = plan;
  // S7: a long-press opens Edit and Delete; what was typed is written first.
  const hold = held(async (back, g) => {
    await put(g);
    openAct({ kind: "item", date, type, itemId: g.dataset.item, text: g.value.trim() || item.text }, { back });
  });
  return field({ key: item.id, class: "field item-field", maxlength: "80", "aria-label": label, "data-item": item.id, "data-commit": "1", ...hold },
    item.text, itemText(date, type, item.id), { pause: TYPE_PAUSE_MS, changed: act });
}

/** An empty field: typing into it adds a typed item (the first of the cap's three entry points), and it is then that item's field. */
function newField(label, place, { focus = false } = {}) {
  const { date, slot: type } = plan;
  const f = field({ key: `new ${date} ${type} ${place}`, class: "field item-field", maxlength: "80", "aria-label": label, placeholder: label, "data-new": "1", "data-commit": "1" }, "", async (text, g) => {
    if (!text.trim()) return null;
    const r = await addText(date, type, text, g);
    plan.draft = false;
    return r;
  }, { changed: act });
  if (focus) requestAnimationFrame(() => f.focus());
  return f;
}

/** The field `f` once more, with the words that have no place yet. */
function leftField(f) {
  const g = newField("New item", "left");
  g.value = f.value;
  g._refused = f._refused;
  g._isNew = () => true;
  return g;
}

/** A pulled task in the day: its title and a way back to parked. */
function taskRow(item) {
  return el("div", { key: item.id, class: "task-item", "data-item": item.id,
    ...held((back) => openAct({ kind: "item", date: plan.date, type: plan.slot, itemId: item.id, taskId: item.taskId, text: item.text }, { back: back && document.activeElement })) },
    el("span", { class: "fit", text: item.text }),
    el("button", { class: "btn sq", type: "button", "aria-label": `Back to parked: ${item.text}`, text: "×",
      onclick: () => act(store.removeItem(plan.date, plan.slot, item.id)) }));
}

function itemRow(item, label) {
  return item.kind === "task" ? taskRow(item) : textField(item, label);
}

function freeItems(items, full, { numbered = false } = {}) {
  const box = el("div", { class: "items" });
  if (numbered) {
    // Work: three numbered fields; a pulled task fills the first empty one (it is the next item).
    for (let i = 0; i < MAX_ITEMS; i++) {
      const it = items[i];
      const row = it ? itemRow(it, `Big ${i + 1}`) : newField(`Big ${i + 1}`, i);
      box.append(el("div", { key: row._key, class: "num" }, el("i", { text: String(i + 1) }), row));
    }
    if (!full) return box;
  } else items.forEach((it, i) => box.append(itemRow(it, `Item ${i + 1}`)));
  if (full) {
    // Words that a full disk refused, and the slot has filled since: they stay in a field, so nobody loses them unseen.
    const f = [...$("slot-body").querySelectorAll("[data-new]")].find((x) => x.value.trim() && x.value !== x._saved);
    if (f) box.append(leftField(f));
  } else {
    if (plan.draft) box.append(newField("New item", "", { focus: true }));
    else box.append(el("button", { class: "textbtn add fit", type: "button", text: "+ add item", onclick: () => { plan.draft = true; render(); } }));
  }
  return box;
}

/** Writes the name of a new person. The app put away in the middle of a name writes the half: the whole one then takes its place. */
const personName = (date, half = null) => async (name, f) => {
  if (!name.trim()) return null;
  const chips = async () => (await store.slotTypes()).find((t) => t.id === "family")?.bakedIn ?? [];
  if (half) {
    await store.removeItem(date, "family", half.item.id);
    if (half.fresh) { const was = await chips(); await store.setFixedItems("family", was.filter((c) => c.id !== half.chip.id), null, was); }
  }
  const before = await chips(), r = await store.addPerson(date, name);
  if (r.ok) f._save = personName(date, { item: r.item, chip: r.chip, fresh: !before.some((c) => c.id === r.chip.id) });
  return r;
};

function chipRow(type, slot, bakedIn, full) {
  const included = new Map(slot.items.filter((i) => i.kind === "chip").map((i) => [i.chipId, i]));
  const chips = [...bakedIn];
  for (const i of included.values()) if (!chips.some((c) => c.id === i.chipId)) chips.push({ id: i.chipId, label: i.text });
  const row = el("div", { class: "chips" }, ...chips.map((c) => {
    const item = included.get(c.id);
    const off = !item && full;
    // S7: an included chip shows the item's own words (Edit may have changed them) and takes a long-press.
    return el("button", { key: c.id, class: "chip fit", type: "button", "aria-pressed": String(!!item), disabled: off, "data-chip": c.id, text: item ? item.text : c.label,
      onclick: () => act(item ? store.removeItem(plan.date, type, item.id) : store.addItem(plan.date, type, { kind: "chip", chipId: c.id, text: c.label })),
      ...(item ? held((back) => openAct({ kind: "item", date: plan.date, type, itemId: item.id, text: item.text }, { back })) : {}) });
  }));
  if (type === "family") {
    const typing = /** @type {any} */ ($("slot-body").querySelector(".person"));
    if (plan.person && (!full || typing?._saved || typing?.value.trim())) {
      const { date } = plan;
      const f = field({ key: `person ${date}`, class: "field person", maxlength: String(CHIP_MAX), "aria-label": "Name", placeholder: "Name", "data-commit": "1" }, "", personName(date), {
        changed: (written, g) => act(Promise.resolve(written).then(() => { if (g._saved.trim()) plan.person = false; })) }); // it goes when a person has left it
      requestAnimationFrame(() => f.focus());
      row.append(f);
    } else {
      row.append(el("button", { class: "chip person-add fit", type: "button", disabled: full, text: "+ person", onclick: () => { plan.person = true; render(); } }));
    }
  }
  return row;
}

/** "Look in parked ›": no count, no preview; collapsed each time the sheet opens; dimmed and shut at 3 of 3. */
async function lookInParked(type, full, today) {
  const box = el("div", { class: "look", ...older(() => { plan.lookAll = true; }) });
  const open = plan.lookOpen;
  box.append(el("button", { class: "look-row fit", type: "button", "aria-expanded": String(open), disabled: full && !open,
    text: "Look in parked ›", onclick: () => { plan.lookOpen = !open; plan.lookAll = false; render(); } }));
  if (!open) return box;
  const tasks = parkedFor(await store.tasks(), type);
  if (!tasks.length) {
    box.append(el("p", { class: "look-empty", text: "Nothing parked here." }));
    return box;
  }
  const shown = plan.lookAll ? tasks : tasks.slice(0, SHOWN);
  box.append(el("ul", { class: "plist" }, ...shown.map((t) => el("li", { key: t.id, class: "prow look-task", "data-task": t.id, "data-el": "row" },
    el("div", { class: "look-text" },
      el("span", { class: "prow-title fit", text: t.title }),
      el("span", { class: "prow-meta fit", text: [ageLabel(t.createdAt, today), t.who].filter(Boolean).join(" · ") })),
    el("button", { class: "btn fit look-add", type: "button", disabled: full, text: full ? "full" : "+ add",
      onclick: () => act(store.addItem(plan.date, type, { kind: "task", taskId: t.id })) })))));
  if (tasks.length > SHOWN && !plan.lookAll) {
    box.append(el("button", { class: "textbtn more fit", type: "button", "data-el": "more", text: `+${tasks.length - SHOWN} older` }));
  }
  return box;
}

async function renderSlot() {
  const today = localDateKey();
  const day = await store.day(plan.date);
  const slot = day?.slots.find((s) => s.type === plan.slot);
  if (!slot) { hideSheet("slot"); plan.slot = null; return; }
  const type = plan.slot;
  const t = typeOf(type) ?? slotLook(slot, cats);
  const full = isFull(slot);
  $("slot-band").style.setProperty("--c", t.hue);
  $("slot-back").textContent = `‹ ${dayLabel(plan.date)}`;
  $("slot-name").textContent = t.name;
  const kids = [el("h2", { class: "sec-head fit", id: "slot-head", text: sheetHeader(type, plan.date, today, slot.items.length, t) })];
  if (hasChips(t)) {
    // S7: any category with fixed items (and family, for "+ person") has the chip row.
    kids.push(chipRow(type, slot, t.bakedIn ?? [], full));
    kids.push(el("h3", { class: "also fit", text: "Also" }));
    kids.push(freeItems(slot.items.filter((i) => i.kind !== "chip"), full));
  } else {
    kids.push(freeItems(slot.items, full, { numbered: type === "work" }));
  }
  if (full) kids.push(el("p", { class: "full-line", id: "slot-full", text: fullLine(type, t) }));
  kids.push(await lookInParked(type, full, today));
  settle($("slot-body"), ...kids);
  requestAnimationFrame(() => fitAll($("slot")));
}

// ---- Slot picker and swap (6.4) ----

async function openPicker(from) {
  plan.picker = { from };
  showSheet("picker");
  await render();
  $("picker-grid").querySelector("button:enabled")?.focus();
}

async function closePicker() {
  plan.picker = null;
  hideSheet("picker");
  await render();
}

/** The tile that had the focus is another one now: the focus goes to the one in its place. */
function toTile(where) {
  if (document.activeElement === document.body) $("plan-board").querySelector(where)?.focus();
}

async function renderPicker() {
  const day = await store.day(plan.date);
  const { from } = plan.picker ?? {};
  const tiles = pickerTiles(day, cats);
  settle($("picker-grid"), ...tiles.map((t) => el("button", {
    key: t.id,
    class: `pick fit${t.taken ? " taken" : ""}`, type: "button", style: `--c: ${t.hue}`, "data-type": t.id, disabled: t.taken, text: t.name,
    onclick: () => pick(t.id),
  })), ...(tiles.length % 2 ? [el("div", { class: "pick-fill", "aria-hidden": "true" })] : []));
  const foot = [];
  if (from && canRemoveSlot(day)) {
    foot.push(el("button", { class: "btn grow fit", type: "button", id: "remove-slot", text: "Remove slot",
      onclick: async () => { await store.removeSlot(plan.date, from); await closePicker(); toTile(".tile.open"); } }));
  }
  foot.push(el("button", { class: "btn grow fit", type: "button", id: "picker-cancel", text: "Cancel", onclick: closePicker }));
  settle($("picker-foot"), el("div", { class: "row" }, ...foot));
  requestAnimationFrame(() => fitAll($("picker")));
}

/** No confirm on swap or remove: nothing is lost (6.4). */
async function pick(type) {
  const { from } = plan.picker ?? {};
  if (from) await store.swapSlot(plan.date, from, type);
  else await store.addSlot(plan.date, type);
  await closePicker();
  toTile(`[data-type="${CSS.escape(type)}"] ${from ? ".tag" : ".tile-main"}`);
}

// ---- Parked tab (section 9) ----

let openRow = null; // the task id whose row is open in place
const showAll = new Set(); // groups whose "+N older" was tapped

/** Groups that show five rows and "+N older" (www/lib/grouped-list.js). ram draws the rows itself: what is not asked for is not in the page (rule 2). */
const older = (all) => ({ "data-part": "grouped-list", "data-controlled": true, onpartchange: (e) => { if (e.detail.open) { all(e.detail.value); e.detail.until = render(); } } });

/** "Move to": the slot names; the same control as the "Couldn't place this" toast (8.4). */
function slotSelect(current, label, onPick) {
  const sel = el("select", { class: "field select", "aria-label": label });
  sel.append(el("option", { value: "", text: label, disabled: true, selected: !current }));
  for (const t of liveCategories(cats)) sel.append(el("option", { value: t.id, text: t.name, selected: t.id === current }));
  sel.addEventListener("change", () => { if (sel.value) onPick(sel.value); });
  return el("div", { class: "selectwrap" }, sel, el("i", { "aria-hidden": "true", text: "▾" }));
}

function parkedRow(task, today) {
  const open = openRow === task.id;
  const meta = [ageLabel(task.createdAt, today), task.who].filter(Boolean).join(" · ");
  const row = el("li", { key: task.id, class: `prow${open ? " open" : ""}`, "data-task": task.id, "data-el": "row" });
  const head = el("button", { class: "prow-head", type: "button", "aria-expanded": String(open),
    ...held((back) => openAct({ kind: "task", id: task.id, text: task.title }, { back })), // S7
    onclick: () => { openRow = open ? null : task.id; render(); } },
  el("span", { class: "prow-title fit", text: task.title }), el("span", { class: "prow-meta fit", text: meta }));
  row.append(head);
  if (open) {
    const dl = el("dl", { class: "prow-more" });
    const add = (k, v) => { if (v) dl.append(el("dt", { text: k }), el("dd", { text: v })); };
    add("Why", task.why);
    add("Due", task.due ? dayLabel(task.due) : null);
    add("Said", task.transcript);
    // S7, 8.5: why a note was not filed, in one small line under the words; shown here and nowhere else.
    const err = task.error ? el("p", { class: "prow-error", text: errorLine(task.error) }) : null;
    row.append(dl, ...(err ? [err] : []), slotSelect(task.status === "parked" ? task.slot : null, "Move to", async (slot) => {
      undoAgain = undoAgain.filter((t) => t.kind !== "picked" || t.task.id !== task.id); // an older Undo of its place is not offered again
      try { await store.moveTo(task.id, slot); } finally { await render(); } // refused: the control goes back
    }), el("div", { class: "prow-acts" },
      el("button", { class: "textbtn fit", type: "button", text: "Edit", "data-act": "edit",
        onclick: () => openAct({ kind: "task", id: task.id, text: task.title }, { edit: true }) }),
      el("button", { class: "textbtn fit", type: "button", text: "Delete", "data-act": "delete",
        onclick: () => busy(async () => {
          const r = await store.deleteTask(task.id);
          if (r?.ok) { openRow = null; undoToast("Deleted · Undo", r.undo, render); }
          await render();
        }) })));
  }
  return row;
}

function parkedGroup(key, name, hue, tasks, today) {
  const all = showAll.has(key);
  const shown = all ? tasks : tasks.slice(0, SHOWN);
  const list = el("ul", { class: "plist" }, ...shown.map((t) => parkedRow(t, today)));
  const kids = [el("h2", { class: `ptile fit${hue ? "" : " unfiltered"}`, style: hue ? `--c: ${hue}` : null, text: name }), list];
  if (tasks.length > SHOWN && !all) {
    kids.push(el("button", { class: "textbtn more fit", type: "button", "data-el": "more", text: `+${tasks.length - SHOWN} older` }));
  }
  return el("section", { key, class: "pgroup", "data-group": key, "data-el": "group", "data-value": key }, ...kids);
}

async function renderParked() {
  const today = localDateKey();
  const { groups, unfiltered } = parkedGroups(await store.tasks(), cats);
  const body = $("parked-body"), { onpartchange, ...marks } = older((key) => showAll.add(key));
  for (const [k, v] of Object.entries(marks)) body.setAttribute(k, v === true ? "" : v);
  on(body, "partchange", onpartchange);
  if (!groups.length && !unfiltered.length) {
    settle(body, el("p", { class: "empty", text: "Nothing parked." }));
    return;
  }
  const out = groups.map((g) => parkedGroup(g.type, g.name, g.hue, g.tasks, today));
  if (unfiltered.length) out.push(parkedGroup("unfiltered", "Unfiltered", null, unfiltered, today));
  settle(body, ...out);
  requestAnimationFrame(() => fitAll(body));
}

// ---- Toasts (8.4, 8.5): one at a time, above the tab bar; a new one replaces the one showing ----

let toastTimer = null;

/** What the app says when the phone refuses a write (Pedro, 24 Dec 2026: these words). store.js knows it (Store.refused). */
const UNSAVED = { note: "Your phone is full. This note isn't saved.", change: "Your phone is full. This change isn't saved." };
let unsaved = null; // the sentence that nobody has put away yet: after another toast it comes back
let undoAgain = []; // the toasts whose Undo was refused: they are offered again, one by one, when the sentence is put away
let ownSaid = false; // a refused write that nobody asked for (a new day, a note that waits) is said one time for each day
/** A refused note is in its sheet: no other write, refused or stored, takes its sentence away. */
const noteWaits = () => unsaved === UNSAVED.note && !$("capture").hidden;

/** It stays until it is put away (a swipe, a tap on it, or Escape), or until each change that was refused is stored after all. */
function sayUnsaved(what) {
  if (what === "own") { if (ownSaid) return false; ownSaid = true; }
  if (what === "note" || !noteWaits()) unsaved = what === "note" ? UNSAVED.note : UNSAVED.change;
  showToast({ kind: "unsaved", text: unsaved });
  return true;
}
/** Each refused change is stored now: the sentence would be false. */
function allSaved() {
  if (unsaved !== UNSAVED.change) return;
  const told = tellsUnsaved();
  unsaved = null;
  if (told) endToast();
}
const tellsUnsaved = () => !$("toast").hidden && $("toast").dataset.kind === "unsaved";
function putAway() {
  unsaved = null;
  store.missing.clear();
  endToast();
}

/**
 * The toast sits above the tab bar; the views give up its height while it is up, so nothing under it (the mic bar on
 * Today, Settings at the foot of Parked) is ever covered: the mic bar moves up, Parked scrolls to its foot.
 * It also stands above Edit and Delete, or its Undo would lie on Delete. The sheet that one that stays is in gives it room.
 */
function makeRoom() {
  if (wide.matches) { // it stands at the foot of the rail, over nothing
    $("toast").style.bottom = $("views").style.paddingBottom = "";
    for (const id of Object.keys(CLOSE)) $(id).style.paddingBottom = "";
    return;
  }
  const box = $("toast"), stays = tellsUnsaved(), bar = /** @type {HTMLElement} */ (document.querySelector(".tabs")).offsetHeight;
  const small = ["act", "confirm"].map((id) => $(id).offsetHeight).find(Boolean); // 0 when it is hidden
  if (!box.hidden) box.style.bottom = `${small || bar}px`;
  if (beside) return; // what is under a finger stays there until its tap is over
  $("views").style.paddingBottom = box.hidden ? "" : `${box.offsetHeight}px`;
  for (const id of Object.keys(CLOSE)) $(id).style.paddingBottom = stays && box.parentNode === $(id) ? `${box.offsetHeight + bar}px` : "";
}

/**
 * A finger that is down beside the toast has begun a tap there. Until that tap is over it goes through the toast, and nothing
 * moves: a toast that comes in under the finger, or goes, would give the end of the tap to something else (RAM-9).
 */
let beside = false;
function tapsBeside(box) {
  let over = null;
  const end = () => { clearTimeout(over); beside = false; box.style.pointerEvents = ""; makeRoom(); };
  const on = (type, fn) => document.addEventListener(type, fn, true);
  on("pointerdown", (e) => {
    if (e.button) return; // the menu of a mouse
    clearTimeout(over);
    const r = box.getBoundingClientRect(); // of a hidden one: nothing
    if (e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom) { if (beside) end(); return; }
    beside = true;
    if (!box.hidden) box.style.pointerEvents = "none";
  });
  on("click", (e) => { if (beside && e.isTrusted) end(); });
  on("pointerup", () => { if (beside) { clearTimeout(over); over = setTimeout(end, 400); } }); // the click of a touch comes after this, and a stroke has none
  on("pointercancel", () => { if (beside) end(); }); // the browser scrolls: no click comes
}

/** The finger lets go of the toast: what comes next in its place is another one. */
let letGo = () => {};

function hideToast() {
  letGo();
  clearTimeout(toastTimer);
  toastTimer = null;
  $("toast").hidden = true;
  $("toast").replaceChildren();
  makeRoom();
}

/** A toast has done its work; what is not saved and not put away is said again. */
function endToast() {
  hideToast();
  if (unsaved) showToast({ kind: "unsaved", text: unsaved });
  else if (undoAgain.length) showToast(undoAgain.shift());
}

function showToast(t) {
  hideToast();
  const box = $("toast");
  const shownAt = Date.now(), stays = t.kind === "unsaved";
  box.dataset.kind = t.kind;
  box.setAttribute("role", stays ? "alert" : "status");
  box.setAttribute("aria-live", stays ? "assertive" : "polite");
  const line = el("div", { class: "toast-line" }, el("span", { class: "toast-text fit", text: t.text.replace(/ · Undo$/, "") }));
  const kids = [line];
  if (t.undo) {
    line.append(el("button", { class: "btn toast-undo fit", type: "button", text: "Undo", onclick: () => busy(async () => {
      endToast();
      await t.undo(shownAt).catch((err) => { if (err?.refused) undoAgain.push(t); throw err; }); // what was deleted is nowhere else
      await render();
    }) }));
  }
  if (t.kind === "couldnt") {
    kids.push(el("p", { class: "toast-title fit", text: t.task.title }));
    kids.push(slotSelect(null, "Pick a slot", async (slot) => {
      const next = await store.moveTo(t.task.id, slot);
      if (!next) return endToast();
      showToast(pickedToast(next));
      render();
    }));
  }
  box.replaceChildren(...kids);
  if (beside) box.style.pointerEvents = "none";
  box.hidden = false;
  makeRoom();
  requestAnimationFrame(() => { fitAll(box); makeRoom(); });
  if (t.kind !== "couldnt" && !stays) toastTimer = setTimeout(endToast, UNDO_MS);
}

/** After a pick in the "Couldn't place this" toast: 6 s, and Undo puts it back in Unfiltered (rule 5: no deletion now). */
function pickedToast(task) {
  const name = categoryOf(cats, task.slot)?.name;
  return { kind: "picked", task, text: `Parked in ${name} · Undo`, undo: () => store.moveTo(task.id, null) };
}

/** What filing.js hands over, given its Undo where it has one. */
function toastFromFiler(t) {
  if (t.kind === "parked" || t.kind === "saved") t.undo = (shownAt) => store.undoCapture(t.task.id, shownAt);
  showToast(t);
  render();
}

/** Swipe a toast sideways to put it away (8.4). The one that stays goes with a tap too: a screen reader has no swipe. */
function swipeable(box) {
  let x0 = null, finger = 0; // where the finger came down that the toast follows, and which one it is
  noThrow(box, ".toast", true); // or a quick stroke to the side takes the next tap away, on any button; up and down stays with the browser (pull to refresh)
  letGo = () => { x0 = null; box.style.transform = ""; };
  box.addEventListener("click", (e) => { if (tellsUnsaved() && !e.target.closest("button")) putAway(); }); // the tap on an Undo that was here is not for it
  box.addEventListener("pointerdown", (e) => {
    if (x0 !== null && !e.isPrimary) return; // a second finger is not followed
    x0 = e.target.closest("button, select") ? null : e.clientX;
    finger = e.pointerId;
  });
  box.addEventListener("pointermove", (e) => {
    if (x0 === null || e.pointerId !== finger) return;
    box.style.transform = `translateX(${e.clientX - x0}px)`;
  });
  const end = (e) => {
    if (x0 === null || e.pointerId !== finger) return;
    const dx = e.clientX - x0;
    x0 = null;
    box.style.transform = "";
    if (Math.abs(dx) > 80) { if (tellsUnsaved()) putAway(); else endToast(); }
  };
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", (e) => { if (e.pointerId === finger) letGo(); });
  addEventListener("pointerup", (e) => { if (e.pointerType === "mouse") letGo(); }); // a mouse can be let go outside of the toast
}

// ---- Capture sheet (8.1) ----

let speech = null;
let safety = null;
let filer;

function capMode(mode, line = "") {
  const typed = mode === "typed";
  $("cap-head").textContent = typed ? "Park something" : mode === "stopping" ? "Filing…" : "Listening…";
  $("cap-line").textContent = line;
  $("cap-typed").hidden = !typed;
  $("cap-stop").hidden = typed;
  $("cap-type").hidden = typed;
  $("cap-stop").disabled = mode === "stopping";
  $("capture").dataset.mode = mode;
  requestAnimationFrame(() => fitAll($("capture")));
}

function endSpeech() {
  clearTimeout(safety);
  safety = null;
  const s = speech;
  speech = null;
  return s;
}

function typed(line = "") {
  endSpeech()?.cancel();
  const heard = $("cap-text").textContent;
  $("cap-text").textContent = "";
  capMode("typed", line);
  if (heard && !$("cap-input").value) $("cap-input").value = heard;
  $("cap-input").focus();
}

/** Opens the capture sheet, listening (the mic bar and the Capture shortcut both land here). */
async function openCapture() {
  if (!$("capture").hidden) return; // already open, listening or typing: the shortcut keeps what is there
  hideSheet("settings");
  $("cap-text").textContent = "";
  $("cap-input").value = "";
  const s = createSpeech();
  capMode(s.kind ? "listening" : "typed"); // before the sheet opens: it gives the focus to the first control, and a text field would bring the keyboard
  showSheet("capture");
  if (!s.kind) {
    // No recogniser: the web preview without one opens on the typed field; the APK says why.
    typed(isNative() ? ERROR_LINES.unavailable : "");
    return;
  }
  speech = s;
  s.onPartial((text) => { if (speech === s) { $("cap-text").textContent = text; keepSoon(); } });
  s.onError((kind) => { if (speech === s) typed(ERROR_LINES[kind] ?? ERROR_LINES.failed); });
  s.onFinal((text) => {
    if (speech !== s) return;
    endSpeech();
    if (!text.trim()) return typed(ERROR_LINES.nothing);
    park(text);
  });
  // Safety stop: a forgotten sheet does not listen on; what was heard is filed.
  safety = setTimeout(() => stopListening(), SAFETY_STOP_MS);
  await s.start();
}

function stopListening() {
  if (!speech) return;
  clearTimeout(safety);
  capMode("stopping");
  speech.stop();
}

function closeCapture() {
  endSpeech()?.cancel();
  hideSheet("capture");
  $("cap-input").value = "";
  $("cap-text").textContent = "";
  keepSoon(0);
}

const capturedWords = () => $("cap-input").value.trim() || $("cap-text").textContent.trim();

function parkTyped() {
  const text = $("cap-input").value.trim();
  if (!text) { $("cap-input").focus(); return; }
  park(text);
}

/** The words leave the sheet. They are in the draft, with the id of the note, before that note is written: whenever the phone ends the app, they are there one time. */
function park(text) {
  const note = { id: newId(), text };
  leaving.push(note);
  closeCapture();
  keepWords(); // before the note: the database writes in the order of asking
  fileText(note);
}

/** The disk refused the note: its words are in the sheet again, before those of a note that was begun since. */
function wordsBack(text) {
  if ($("capture").hidden) { capMode("typed"); $("cap-input").value = ""; showSheet("capture"); }
  typed();
  $("cap-input").value = [text, $("cap-input").value].filter(Boolean).join("\n");
  sayUnsaved("note");
}

async function fileText(note) {
  const { id, text } = note, left = () => { if (leaving.includes(note)) leaving.splice(leaving.indexOf(note), 1); keepSoon(0); };
  try {
    await filer.capture(text, { id, stored: left });
    if (unsaved === UNSAVED.note && !noteWaits()) { if (tellsUnsaved()) hideToast(); unsaved = store.waits ? UNSAVED.change : null; if ($("toast").hidden) endToast(); } // its words are stored now
  } catch (err) {
    if (err?.unsaved) wordsBack(text);
    throw err;
  } finally {
    left();
    render();
  }
}

// ---- Words that have no row in the store yet (SPEC 5, RAM-9): the phone can end the app at any time, and then they come back ----

const KEEP_MS = 400, NO_WORDS = "null";
const leaving = []; // the notes on their way from the sheet to the store: {id, text}
let waitingEdits = []; // words of an Edit that came back and wait until that Edit is opened again: {words, ...what openAct takes}
let labelWords = {}; // the words of new labels, by the id of their list, until Settings is drawn: from then on they are in its fields
let settingsDrawn = false;
let kept = NO_WORDS; // the words that the store has, or "" when that is not known
let keepTimer = 0, keepNow = false, keeping = false;

/** The note that an Edit is of, in Parked or on its day. */
const noteOf = (t) => (t.kind === "task" ? t.id : t.taskId);
const sameTarget = (a, b) => (noteOf(a) ? noteOf(a) === noteOf(b) : a.date === b.date && a.itemId === b.itemId);

/** All such words as they are now, or null. */
function wordsNow() {
  const all = {}, words = $("act-input").value;
  if (leaving.length) all.leaving = [...leaving];
  if (capturedWords()) all.capture = capturedWords();
  const edits = [...waitingEdits];
  if (acting && !$("act-edit").hidden && words.trim() && words !== acting.text) { const { back, ...target } = acting; edits.push({ ...target, words }); }
  if (edits.length) all.edits = edits;
  if (settingsDrawn) labelWords = Object.fromEntries([...$("settings").querySelectorAll('[data-part="edit-list"]')].map((box) => [box.id, box.querySelector('[data-el="field"]')?.value.trim()]).filter(([, w]) => w));
  if (Object.keys(labelWords).length) all.labels = labelWords;
  if (newCat.name.trim() || newCat.description.trim()) all.category = newCat;
  return Object.keys(all).length ? all : null;
}

/** Writes them when they have changed. A disk that refuses them says nothing here: they are on the screen, and nothing says that they are stored. */
async function keepWords() {
  clearTimeout(keepTimer);
  keepTimer = 0;
  if (!keeping) return;
  const words = wordsNow(), now = JSON.stringify(words);
  if (now === kept) return;
  kept = now;
  try {
    await store.keepDraft(words && { at: Date.now(), ...words });
  } catch (err) {
    if (kept === now) kept = "";
    if (!err?.refused) throw err;
  }
}
/** While a person types, each KEEP_MS; with 0 at the end of what runs now. */
function keepSoon(ms = KEEP_MS) {
  if (keepTimer && (ms || keepNow)) return;
  clearTimeout(keepTimer);
  keepNow = !ms;
  keepTimer = setTimeout(keepWords, ms);
}

/** Each page of ram that is open holds a lock with the name of its draft: a draft whose lock is free belongs to a page that is gone. */
const lockOf = (key) => `ram ${key}`;
/** Resolves when this page holds its own. No draft is written or taken before that: another page would take it. */
const holdDraft = () => /** @type {Promise<void>} */ (new Promise((resolve) => {
  if (!navigator.locks) resolve();
  else navigator.locks.request(lockOf(store.draftKey), () => { resolve(); return new Promise(() => {}); }).catch(() => resolve());
}));
const LATE_MS = 5000; // a page that the phone ends can hold its lock for some time yet
/** Is the page of this draft gone? */
const isLeft = async (key) => !navigator.locks || navigator.locks.request(lockOf(key), { ifAvailable: true }, (lock) => !!lock).catch(() => false);
/** Its lock is held. A page that lives answers, and keeps its words, also when it is loaded again; one that is ending does not, and its end is waited for. */
const pages = globalThis.BroadcastChannel ? new BroadcastChannel("ram pages") : null;
pages?.addEventListener("message", ({ data }) => { if (data.ask === store?.draftKey) pages.postMessage({ lives: data.ask }); });
async function endsLate(key) {
  const stop = new AbortController(), heard = ({ data }) => { if (data.lives === key) stop.abort(); };
  if (!pages) return false;
  pages.addEventListener("message", heard);
  pages.postMessage({ ask: key });
  setTimeout(() => stop.abort(), LATE_MS);
  const left = await navigator.locks.request(lockOf(key), { signal: stop.signal }, () => true).catch(() => false);
  pages.removeEventListener("message", heard);
  return left;
}

/** On app open: the words that the last page was ended on. A note is in its sheet again, a label in its field, an edit in its Edit. */
async function wordsAgain(own) {
  const keys = await store.drafts();
  if (keys.length) await own;
  let taken = false; // one for each page that opens
  const take = async (key) => {
    if (taken) return;
    taken = true;
    const draft = await store.takeDraft(key);
    if (draft) await showWords(draft); else taken = false;
  };
  for (const key of keys) if (!taken && await isLeft(key)) await take(key);
  if (!taken) for (const key of keys) endsLate(key).then((left) => (left ? take(key) : null)).catch(() => {}); // the app does not wait for it
}

/** A person can have typed since: those words stay. */
async function showWords(draft) {
  kept = "";
  const live = liveCategories(cats), { category, labels, edits, capture, leaving: sent } = draft;
  if (category && !live.some((c) => c.name === category.name?.trim() && c.description === category.description?.trim()) && !newCat.name.trim() && !newCat.description.trim()) newCat = { ...newCat, ...category };
  if (settingsDrawn) {
    for (const [id, words] of Object.entries(labels ?? {})) { const f = $(id)?.querySelector('[data-el="field"]'); if (f && !f.value.trim()) f.value = words; }
    await renderSettings();
  } else labelWords = labels ?? {};
  const notes = [];
  for (const { id, text } of sent ?? []) if (!(await store.task(id).catch(() => null))) notes.push(text); // one that is stored is no draft any more
  for (const { words, ...was } of edits ?? []) {
    try {
      const day = was.kind === "item" ? await store.day(was.date) : null, item = day?.slots.find((s) => s.type === was.type)?.items.find((i) => i.id === was.itemId);
      const id = noteOf(was), task = item || !id ? null : await store.task(id);
      if ((item?.text ?? task?.title ?? words) === words) continue; // stored after all, or there is nothing any more that they are of
      waitingEdits.push(item ? { ...was, text: item.text, words } : { kind: "task", id, text: task.title, words });
    } catch {
      waitingEdits.push({ ...was, words }); // not read now: the words wait
    }
  }
  // A parked note is shown to nobody who did not ask (rule 2): its words wait in its Edit.
  const shown = waitingEdits.filter((w) => w.kind === "item").at(-1);
  if (shown && !acting) { const { words, ...target } = shown; openAct(target, { edit: true }); }
  const words = [...notes, capture, capturedWords()].filter(Boolean).join("\n"); // the last: a person was faster than this
  if (notes.length || capture) { typed(); $("cap-input").value = words; showSheet("capture"); $("cap-input").focus(); }
}

// ---- The Capture shortcut (8.1): read through @capacitor/app, cold and warm ----

const isCaptureUrl = (url) => typeof url === "string" && /^com\.apcanario\.ram:\/\/capture\b/.test(url);

async function shortcuts() {
  const App = globalThis.Capacitor?.Plugins?.App;
  if (!isNative() || !App) return;
  App.addListener?.("appUrlOpen", (d) => { if (isCaptureUrl(d?.url)) openCapture(); });
  App.addListener?.("appStateChange", (d) => { if (d?.isActive) { dateCheck(); filer.retry().then(render); } else putBack(); });
  try {
    const r = await App.getLaunchUrl?.();
    if (isCaptureUrl(r?.url)) openCapture();
  } catch { /* no launch url */ }
}

// ---- Settings (section 10) ----

function openSettings() {
  showSheet("settings");
  $("backup-status").textContent = "";
  $("paste-fallback").hidden = true;
  $("export-fallback").hidden = true;
  $("export-area").value = "";
  renderSettings();
  $("close-settings").focus();
}

async function closeSettings() {
  if ($("settings").contains(document.activeElement)) /** @type {any} */ (document.activeElement).blur(); // a field writes its words
  if (!(await flushFields()) && !gaveUp("settings")) return;
  hideSheet("settings");
  render();
  $("open-settings").blur(); // the dialog gave the focus back with no scroll: given again, the button comes into view
  $("open-settings").focus();
}

function renderSettings() {
  return busy(drawSettings);
}

async function drawSettings() {
  beginDrawing();
  await loadCats();
  await Promise.all([renderKey(), renderBaseline(), renderCategories()]);
  settingsDrawn = true;
  $("version").textContent = `ram ${VERSION} · ${isNative() ? `build ${BUILD}` : "web preview"}`;
  requestAnimationFrame(() => fitAll($("settings")));
}

async function renderKey() {
  const body = $("key-body");
  if (!isNative()) {
    body.replaceChildren(el("p", { text: "Capture files in the installed app." }));
    return;
  }
  const key = await store.apiKey();
  const say = (words) => { body.querySelector(".note").textContent = words; };
  const input = el("input", {
    class: "field", id: "api-key", type: "password", autocomplete: "off", spellcheck: "false",
    "aria-label": "API key", placeholder: "Not set", onchange: (e) => store.setApiKey(e.currentTarget.value),
  });
  input.value = key ?? "";
  const paste = el("button", { class: "btn fit", type: "button", text: "Paste", onclick: async () => {
    let t = "";
    try { t = (await navigator.clipboard.readText()).trim(); } catch { /* by hand, then */ }
    if (!t) {
      $("api-key").focus();
      say("Long-press the field and paste there.");
      return;
    }
    $("api-key").value = t;
    await store.setApiKey(t);
    say("Saved on this phone.");
  } });
  const clear = el("button", { class: "btn fit", type: "button", text: "Clear", onclick: async () => {
    const was = $("api-key").value;
    $("api-key").value = "";
    try { await store.setApiKey(""); } catch (err) { $("api-key").value = was; throw err; }
    say("Cleared.");
  } });
  settle(body, el("div", { class: "row" }, input, paste, clear), el("p", { class: "note", role: "status", text: "Kept on this phone only. Never in a backup." }));
}

/**
 * A list of labels (www/lib/edit-list.js): rename in place, remove, reorder, and an add row. `my.save` writes the whole
 * list and returns what was stored. `_screen` is the list as the screen has it: a write says what it changed there, for another
 * tab can have written the list since (rules.mergeLabels).
 */
function labelList(box, list, my) {
  box._my = { ...my, list };
  box.dataset.part = "edit-list";
  on(box, "partchange", (e) => { if (e.detail.what) e.detail.until = writeList(e.currentTarget, e.detail); });
  // on a phone Enter puts the keyboard away, as in each other field of ram
  on(box, "keydown", (e) => { if (e.key === "Enter" && !e.isComposing && e.target.matches("input") && matchMedia("(pointer: coarse)").matches) e.target.blur(); });
  if (box._queue) return; // its own writes draw it at their end
  Object.assign(box, { _screen: list, _unwritten: null });
  const end = (off) => String(off);
  settle(box, ...list.map((item, i) => {
    const name = el("input", { class: "field", type: "text", maxlength: String(CHIP_MAX), "aria-label": `${my.name} ${i + 1}`, "data-el": "name" });
    name.value = item.label;
    name._isNew = (f) => unsent(f.closest('[data-part="edit-list"]')).includes(f);
    return el("div", { key: item.id, class: "row", "data-el": "row", "data-value": item.id }, name,
      el("button", { key: "up", class: "btn sq", type: "button", "aria-label": `Move ${item.label} up`, "aria-disabled": end(i === 0), "data-el": "up", text: "↑" }),
      el("button", { key: "down", class: "btn sq", type: "button", "aria-label": `Move ${item.label} down`, "aria-disabled": end(i === list.length - 1), "data-el": "down", text: "↓" }),
      el("button", { key: "remove", class: "btn sq", type: "button", "aria-label": `Remove ${item.label}`, "data-el": "remove", text: "×" }));
  }), addRow(my.name, list.some((x) => x.label === labelWords[box.id]) ? "" : labelWords[box.id]));
  told(box);
}

/** The words of a new label stay in the field until they are added: a new drawing leaves them. */
function addRow(name, words = "") {
  const add = el("input", { class: "field", type: "text", maxlength: String(CHIP_MAX), placeholder: "Add", "aria-label": `Add to ${name}`, "data-el": "field" });
  add._isNew = () => true;
  add.value = words;
  return el("div", { key: "add", class: "row" }, add, el("button", { class: "btn fit", type: "button", text: "Add", "data-el": "add" }));
}

/** The library learns which words are stored: the store cuts the spaces off. */
function told(box) {
  for (const row of box.querySelectorAll('[data-el="row"]')) {
    const { label } = box._my.list.find((x) => x.id === row.dataset.value) ?? {};
    if (row.querySelector("input").value === label) wrote(row, label);
  }
}

/**
 * Writes the list as it stands on the screen when the person has changed it, one write after the other. It is drawn from
 * the store at the end of the last one: a drawing between two would take the later change off the screen.
 */
function writeList(box, { what, text, value, from, to }) {
  const about = [what, value ?? text, what === "move" ? to > from : null]; // which change it is: for a new name not the words, for the newest ones count
  const old = box._writing, fresh = what === "add" ? { id: newId(), label: text } : null;
  box._queue = (box._queue ?? 0) + 1;
  if (box._queue === 1) box._coming = []; // labels that are added and have no row yet
  if (fresh) box._coming.push(fresh);
  // the library changes the rows when this function has ended: a step later they are as the person left them
  const asLeft = Promise.resolve().then(() => {
    const known = new Map([...box._my.list, ...box._coming].map((x) => [x.id, x])), rows = read(box);
    const there = rows.filter((r) => known.has(r.value)).map((r) => ({ ...known.get(r.value), label: r.text }));
    const was = box._screen;
    box._screen = [...there, ...box._coming.slice(0, fresh ? box._coming.indexOf(fresh) + 1 : undefined)];
    return { was, next: box._screen };
  });
  const write = async () => {
    const { next, ...left } = await asLeft, was = box._unwritten ?? left.was, { save, undo } = box._my;
    box._unwritten = was; // when it is refused, the next write takes this change with it
    const stored = await save(next, about, was);
    box._unwritten = null;
    box._my = { ...box._my, list: stored };
    // Rule 5 (S7, review should-fix 1): a label removed (×, or a field emptied) has Undo for 6 s.
    if (what === "remove" && !stored.some((c) => c.id === value)) {
      showToast({ kind: "deleted", text: "Deleted · Undo", undo: async (shownAt) => {
        await store.undoLabels({ ...undo, before: was, after: next }, shownAt);
        if (!$("settings").hidden) await renderSettings();
      } });
    }
  };
  const draw = () => { labelList(box, box._my.list, box._my); requestAnimationFrame(() => fitAll(box)); };
  box._writing = busy(async () => {
    await old?.catch(() => {});
    try {
      await write();
      if (--box._queue === 0) draw();
    } catch (err) {
      if (fresh) box._coming = box._coming.filter((x) => x !== fresh);
      // the library puts the row back first
      if (--box._queue === 0) setTimeout(() => { if (!box._queue) draw(); });
      throw err;
    }
  });
  return box._writing;
}

async function renderBaseline() {
  labelList($("baseline-list"), await store.baseline(), { save: (l, about, was) => store.setBaseline(l, about, was), name: "Baseline", undo: { kind: "baseline" } });
}

// ---- Categories (S7, B1 and B2; SPEC 10): add, rename, recolour, describe, reorder, delete; fixed items for each ----

/** The seven hues as swatches (repeats allowed); `pick` gets the hue tapped. */
function hueSwatches(current, name, pick) {
  return el("div", { class: "hues", role: "group", "aria-label": `${name} colour` }, ...HUES.map((hue, i) => el("button", {
    class: "hue", type: "button", style: `--c: ${hue}`, "aria-pressed": String(hue === current), "aria-label": `${name}: ${HUE_NAMES[i]}`,
    "data-hue": hue, onclick: () => pick(hue),
  })));
}

let newCat = { name: "", hue: HUES[0], description: "" }; // the "New category" block, kept across redraws

async function renderCategories() {
  const box = $("cat-list");
  const live = liveCategories(cats);
  const redraw = async () => { beginDrawing(); await loadCats(); await renderCategories(); requestAnimationFrame(() => fitAll($("settings"))); };
  const busyly = (fn) => (...args) => busy(() => fn(...args)); // the smoke run waits on body[data-busy]
  const blocks = live.map((t, i) => {
    const changed = busyly(async (written) => { await written; await redraw(); });
    const name = field({ class: "field cat-name", maxlength: String(CHIP_MAX), "aria-label": `${t.name}: name`, placeholder: "" }, t.name, (v) => store.editCategory(t.id, { name: v }), { changed });
    const desc = field({ class: "field cat-desc", maxlength: String(DESC_MAX), "aria-label": `${t.name}: description`, placeholder: "What goes here (for capture)" },
      t.description ?? "", (v) => store.editCategory(t.id, { description: v }), { changed });
    const fixed = el("div", { id: `chips-${t.id}`, class: "cat-fixed" });
    labelList(fixed, t.bakedIn ?? [], { save: (l, about, was) => store.setFixedItems(t.id, l, about, was), name: `${t.name} fixed items`, undo: { kind: "fixed", id: t.id } });
    const moves = (way, by, end) => el("button", { key: way, class: "btn sq", type: "button", "aria-label": `Move ${t.name} ${way}`, "aria-disabled": String(end), text: by < 0 ? "↑" : "↓",
      onclick: busyly(async () => { if (end) return; await store.moveCategory(t.id, by); await redraw(); }) });
    return el("div", { key: t.id, class: "cat", style: `--c: ${t.hue}`, "data-cat": t.id },
      el("div", { class: "row cat-head" }, name,
        moves("up", -1, i === 0), moves("down", 1, i === live.length - 1),
        el("button", { class: "btn sq", type: "button", "aria-label": `Delete ${t.name}`, "data-delete": t.id, text: "×",
          disabled: !canDeleteCategory(cats, t.id), onclick: () => confirmDelete(t) })),
      hueSwatches(t.hue, t.name, busyly(async (hue) => { await store.editCategory(t.id, { hue }); await redraw(); })),
      desc,
      el("h3", { class: "cat-sub fit", text: "Fixed items" }),
      fixed);
  });
  // The "New category" block: a name is needed; a description may stay empty (S7 default).
  const part = (key, attrs) => field({ ...attrs, "aria-label": `New category: ${key}`, oninput: (e) => { newCat[key] = e.currentTarget.value; } }, newCat[key], (v) => { newCat[key] = v; });
  const nName = part("name", { class: "field cat-name", maxlength: String(CHIP_MAX), placeholder: "Name" });
  const nDesc = part("description", { class: "field cat-desc", maxlength: String(DESC_MAX), placeholder: "What goes here (for capture)" });
  const status = el("p", { class: "status", id: "cat-status", role: "status" });
  const add = el("button", { class: "btn grow fit", type: "button", id: "cat-add", text: "Add category", onclick: busyly(async () => {
    const r = await store.addCategory({ ...newCat });
    if (!r.ok) { $("cat-status").textContent = r.reason === "name" ? "A category needs a name." : `Not added (${r.reason}).`; $("cat-new").querySelector(".cat-name").focus(); return; }
    newCat = { name: "", hue: HUES[0], description: "" };
    await redraw();
  }) });
  const fresh = el("div", { class: "cat cat-new", style: `--c: ${newCat.hue}`, id: "cat-new" },
    el("h3", { class: "cat-sub fit", text: "New category" }),
    nName,
    hueSwatches(newCat.hue, "New category", busyly(async (hue) => { newCat.hue = hue; await renderCategories(); })),
    nDesc,
    el("div", { class: "row" }, add),
    status);
  settle(box, ...blocks, fresh);
  for (const list of box.querySelectorAll(".cat-fixed")) told(list);
}

/** Delete: a confirm sheet says what happens; then the toast "Deleted {name} · Undo" for 6 s (SPEC 10). */
function confirmDelete(cat) {
  $("confirm-text").textContent = `Delete ${cat.name}? Its parked tasks go to Unfiltered. Past days keep it.`;
  $("confirm-yes").onclick = () => busy(async () => {
    $("confirm").hidden = true;
    makeRoom();
    const r = await store.deleteCategory(cat.id, localDateKey());
    if (r.ok) undoToast(`Deleted ${cat.name} · Undo`, r.undo, async () => { if (!$("settings").hidden) await renderSettings(); await render(); });
    await renderSettings();
    await render();
  });
  $("confirm").hidden = false;
  makeRoom();
  requestAnimationFrame(() => fitAll($("confirm")));
  $("confirm-no").focus();
}

// ---- Backup (section 5): copy without the key; paste validates, asks once, replaces all but the key ----

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = el("textarea", { readonly: true, "aria-hidden": "true" });
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "0";
    ta.style.top = "0";
    ta.style.opacity = "0";
    document.body.append(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand("copy"); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

async function copyBackup() {
  const ok = await copyText(await store.exportJSON());
  $("backup-status").textContent = ok
    ? "Copied. No API key in it; your names are: keep it private."
    : "Could not reach the clipboard.";
}

// Section 10, "Copy export": the readable text (rules.exportText), a read of the store with no state move. The same
// clipboard fallback as Copy backup; if both ways to the clipboard fail, the text is shown in a box to copy by hand.
async function copyExport() {
  const text = await store.exportText();
  const ok = await copyText(text);
  $("export-area").value = ok ? "" : text;
  $("export-fallback").hidden = ok;
  if (!ok) $("paste-fallback").hidden = true; // one fallback box at a time (review minor 4)
  $("backup-status").textContent = ok
    ? "Export copied. No API key in it; your names are: keep it private."
    : "Could not reach the clipboard: copy the export from the box.";
  if (!ok) $("export-area").select();
}

async function restore(text) {
  const status = $("backup-status");
  const r = Store.check(text);
  if (!r.ok) {
    status.textContent = `Not a ram backup (${r.reason}). Nothing changed.`;
    return;
  }
  // The only confirm dialog in the app (section 5).
  if (!window.confirm("Replace everything on this phone?")) {
    status.textContent = "Nothing changed.";
    return;
  }
  status.textContent = "";
  await store.importChecked(r.data);
  $("paste-fallback").hidden = true;
  $("paste-area").value = "";
  await renderSettings();
  status.textContent = "Backup restored.";
}

async function pasteBackup() {
  let text = "";
  try {
    text = await navigator.clipboard.readText();
  } catch {
    text = "";
  }
  if (!text.trim()) {
    // The Android WebView may refuse to read the clipboard: paste by hand instead.
    $("paste-fallback").hidden = false;
    $("export-fallback").hidden = true; // one fallback box at a time (review minor 4)
    $("export-area").value = "";
    $("backup-status").textContent = "";
    $("paste-area").focus();
    return;
  }
  await restore(text);
}

// ---- Start ----

async function start() {
  navigator.storage?.persist?.().catch(() => {}); // asked once; the answer is ignored (section 2)
  store = await openStore();
  store.refused = (what, err) => {
    // A later version of ram has the data now: the phone is not full.
    if (err?.name === "VersionError") for (const k of Object.keys(UNSAVED)) UNSAVED[k] = UNSAVED[k].replace("Your phone is full.", "ram could not open its data.");
    return what !== "note" && what !== "filing" && what !== "draft" && sayUnsaved(what);
  }; // a note: wordsBack(), with its words. Its filing: the toast of a note that waits. A draft: keepWords()
  store.saved = allSaved;
  later.stored = (about) => store.stored(about);
  for (const b of (/** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll(".tabs [role=tab]")))) b.addEventListener("click", () => showTab(b.dataset.tab)); // also on the chosen one: back to today, or to tomorrow
  $("tab-today").parentElement.addEventListener("partchange", (e) => showTab(e.detail.item.dataset.tab)); // the arrows
  $("open-settings").addEventListener("click", openSettings);
  stepper();
  for (const b of (/** @type {NodeListOf<HTMLButtonElement>} */ (document.querySelectorAll("#plan-presets [data-preset]")))) b.addEventListener("click", () => choosePreset(b.dataset.preset));
  $("save-day").addEventListener("click", saveTheDay);
  $("today-prev").addEventListener("click", () => busy(stepBack));
  $("today-back").addEventListener("click", () => busy(backToToday));
  $("focus-back").addEventListener("click", closeFocus);
  $("slot-back").addEventListener("click", closeSlot);
  $("slot-done").addEventListener("click", closeSlot);
  $("close-settings").addEventListener("click", closeSettings);
  $("copy-backup").addEventListener("click", copyBackup);
  $("paste-backup").addEventListener("click", pasteBackup);
  $("copy-export").addEventListener("click", copyExport);
  $("paste-restore").addEventListener("click", () => restore($("paste-area").value));
  $("act-edit-btn").addEventListener("click", () => openAct(acting, { edit: true }));
  $("act-delete").addEventListener("click", () => busy(deleteAct));
  $("act-save").addEventListener("click", () => busy(saveAct));
  $("act-input").addEventListener("keydown", (e) => { if (e.key === "Enter") busy(saveAct); });
  $("act-cancel").addEventListener("click", closeAct);
  $("confirm-no").addEventListener("click", () => { $("confirm").hidden = true; makeRoom(); });
  closings();
  window.addEventListener("resize", () => fitAll());
  // 6.2: words typed in a slot sheet are written when the app is put away, not only on Enter or blur.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") putBack(); else { if (tellsUnsaved()) endToast(); dateCheck(); } }); // what was refused at the back is spoken at the front
  window.addEventListener("pagehide", putBack);
  document.addEventListener("input", () => keepSoon(), true);
  document.fonts?.ready.then(() => fitAll());

  filer = makeFiler({ store, native: isNative, online: () => navigator.onLine !== false, toast: toastFromFiler });
  $("micbar").addEventListener("click", openCapture);
  $("cap-stop").addEventListener("click", stopListening);
  $("cap-cancel").addEventListener("click", closeCapture);
  $("cap-type").addEventListener("click", () => typed());
  $("cap-park").addEventListener("click", parkTyped);
  swipeable($("toast"));
  tapsBeside($("toast"));
  clicksBeside();
  document.addEventListener("contextmenu", rightButton);
  $("capture").addEventListener("keydown", capturesByKeys);
  rail();
  window.addEventListener("online", () => filer.retry().then(render));

  mount(document);
  tab = "today";
  await dateCheck(); // 7.3: the rollover on app open, then Today
  showTab("today");
  await settledRender();
  if (store.draftKey) { // not of a store.js from before, out of a cache
    const own = holdDraft();
    await wordsAgain(own).catch(() => {}); // no word of a draft may stop the app; one that could not be taken stays for the next time
    own.then(() => { keeping = true; keepSoon(0); });
  }
  document.body.dataset.ready = "1";
  await shortcuts();
  filer.retry().then(render); // 8.5: on app open
}

/** Why ram cannot open its data, and what to do (Pedro, 24 Dec 2026: these words). */
const notOpen = (err) => (/blocked by another tab/.test(err?.message) ? "ram is open in another tab. Close that tab, then open ram again."
  : err?.name === "VersionError" ? "This is an old page of ram. Load it again." : "ram could not open its data. Close ram and open it again.");

start().catch((err) => {
  document.body.dataset.ready = "error";
  document.body.prepend(el("p", { class: "status", role: "alert", "data-why": String(err?.message ?? err), text: notOpen(err) }));
});
