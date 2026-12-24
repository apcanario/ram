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
import "../lib/sheet.js";
import "../lib/tabs.js";
import "../lib/pager.js";
import { $, beginDrawing, el, field, on, put, putAll, settle } from "./dom.js";
import { VERSION, BUILD } from "./version.js";

/** True only inside the Capacitor APK. The API key field exists only there (section 8.6). */
export const isNative = () => !!globalThis.Capacitor?.isNativePlatform?.();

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
}

function showSheet(id) {
  const sheet = $(id);
  if (!sheet.hidden) return;
  sheet.hidden = false;
  if (!sheet.showModal) return; // the page of an older version, from a cache: there a sheet is a section, and it works as it did
  sheet.showModal();
  open.push(sheet);
  carry();
}

function hideSheet(id) {
  const sheet = $(id), at = /** @type {any} */ (document.activeElement);
  if (sheet.hidden) return;
  if (sheet.contains(at)) at.blur(); // a field writes its words while its sheet is still there
  if (open.includes(sheet)) open.splice(open.indexOf(sheet), 1);
  carry();
  sheet.close?.();
  sheet.hidden = true;
}

/** Each way to close goes through the function of the sheet: Escape, and a browser that closes a dialog by itself. */
const CLOSE = {
  capture: () => { if (!capturedWords()) closeCapture(); }, // words that were typed or heard go only with Cancel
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
    if (!$("confirm").hidden) $("confirm").hidden = true;
    else if (!$("act").hidden) closeAct();
    else if (top) CLOSE[top]();
    else return;
    e.preventDefault(); // or the browser closes the next one with the same key
  });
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
    if (--renders === 0) delete document.body.dataset.busy;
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

// ---- Long-press (S7, B3): 500 ms on any item opens Edit and Delete (6.3, 7.2, 9) ----

/**
 * Calls `open` after a press of LONG_PRESS_MS that does not move; the click that ends it then does nothing (no tick, no
 * toggle). The WebView's own long-press menu is turned off on these elements. With no `open` the element is not held now.
 */
function longPress(node, open) {
  let timer = null;
  let x0 = 0;
  let y0 = 0;
  let fired = false;
  const clear = () => { clearTimeout(timer); timer = null; };
  if (open) {
    on(node, "hold", open);
    node.dataset.longpress = "1";
  }
  node.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    fired = false;
    x0 = e.clientX;
    y0 = e.clientY;
    clear();
    if (!node._on.hold) return;
    timer = setTimeout(() => {
      timer = null;
      fired = true;
      if (document.activeElement === node) node.blur();
      node.dispatchEvent(new Event("hold"));
    }, LONG_PRESS_MS);
  });
  node.addEventListener("pointermove", (e) => { if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clear(); });
  for (const ev of ["pointerup", "pointercancel", "pointerleave"]) node.addEventListener(ev, clear);
  node.addEventListener("click", (e) => {
    if (!fired) return;
    fired = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  node.addEventListener("contextmenu", (e) => { if (node._on.hold) e.preventDefault(); });
  return node;
}

/** The Edit/Delete sheet: what it acts on ({kind: "item", date, type, itemId, text} or {kind: "task", id, text}). */
let acting = null;

function openAct(target, { edit = false } = {}) {
  acting = target;
  $("act-text").textContent = target.text;
  $("act-input").value = target.text;
  $("act-edit").hidden = !edit;
  $("act-buttons").hidden = edit;
  $("act").hidden = false;
  requestAnimationFrame(() => fitAll($("act")));
  if (edit) $("act-input").focus();
  else $("act-edit-btn").focus();
}

function closeAct() {
  acting = null;
  $("act").hidden = true;
  $("act-input").value = "";
}

/** Edit: the words change in place (80 characters; a task's title). Empty words change nothing. */
async function saveAct() {
  const a = acting;
  if (!a) return;
  const text = $("act-input").value;
  const r = a.kind === "task" ? await store.editTask(a.id, text) : await store.editItem(a.date, a.type, a.itemId, text);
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

/** A timed toast whose Undo puts back what a delete removed (store.undo), then redraws with `after`. */
function undoToast(text, token, after) {
  showToast({ kind: "deleted", text, undo: async (shownAt) => { await store.undo(token, shownAt); await after?.(); } });
}

// ---- Today (section 7): the board, ticks, the focus view, history. Every move is store.js; every rule rules.js. ----

const view = {
  date: null, // the past day on screen (history, 7.4), or null for today
  focus: null, // the slot type whose focus view is open
  day: null, // the day last drawn (the focus view reads the same data)
};

/**
 * 7.2: a tap ticks or unticks. The element changes in place, so the strikethrough draws (about 250 ms, none with
 * reduced motion); the store writes it, and a refused write redraws from the store. No confirm, sound or counter.
 */
function ticker(btn, write) {
  on(btn, "click", (e) => {
    const b = e.currentTarget;
    return busy(async () => {
      const done = !b.classList.contains("done");
      b.classList.toggle("done", done);
      b.setAttribute("aria-pressed", String(done));
      b._key = tickKey(b.dataset.item ?? b.dataset.chip, done);
      const box = b.querySelector(".box");
      if (box) box.textContent = done ? "✓" : "";
      const r = await write();
      if (!r?.ok || r.dropped) await render(); // refused, or a past day's task item left with its task (7.3)
    });
  });
  return btn;
}

/** A row whose tick the store has otherwise is a new row, so the line through its words does not draw itself again. */
const tickKey = (id, done) => `${id} ${done}`;

function itemButton(date, type, item, cls) {
  const b = el("button", { key: tickKey(item.id, item.done), class: `${cls}${item.done ? " done" : ""}`, type: "button", "aria-pressed": String(item.done), "data-item": item.id },
    ...(cls === "frow" ? [el("i", { class: "box", "aria-hidden": "true", text: item.done ? "✓" : "" })] : []),
    el("span", { class: cls === "frow" ? "t" : "t fit", text: item.text }));
  // S7: a long-press opens Edit and Delete (today, the focus view and past days alike).
  longPress(b, () => openAct({ kind: "item", date, type, itemId: item.id, text: item.text }));
  return ticker(b, () => store.tickItem(date, type, item.id));
}

function baselineRow(day) {
  return (day?.baseline ?? []).map((c) => ticker(
    el("button", { key: tickKey(c.id, c.done), class: `chip base fit${c.done ? " done" : ""}`, type: "button", "aria-pressed": String(c.done), "data-chip": c.id, text: c.label }),
    () => store.tickBaseline(day.date, c.id)));
}

async function renderToday() {
  const today = localDateKey();
  if (view.date && !isPast(view.date, today)) view.date = null;
  let day = view.date ? await store.day(view.date) : await store.showToday(today);
  const live = liveIds(cats);
  if (view.date && !isPlanned(day, live)) {
    view.date = null;
    day = await store.showToday(today);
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
  await store.rollover(today);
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
};

const typeOf = (id) => categoryOf(cats, id);

async function planDay() {
  const today = localDateKey();
  plan.date = planFloor(plan.date ?? addDays(today, 1), today);
  return { today, day: await store.planDay(plan.date) };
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
 * A disk that refuses the words: the sheet stays, with the words in it. A second close with the same words lets them go,
 * or a person could not leave the sheet.
 */
const refused = {};
function gaveUp(id) {
  const words = [...$(id).querySelectorAll("input")].map((f) => f.value).join("\n");
  const again = refused[id] === words;
  refused[id] = again ? null : words;
  return again;
}

/** Writes through the store, then redraws; a refused write simply leaves the sheet as it was. */
async function act(promise) {
  await promise;
  await render();
}

/**
 * 6.2: every change is written at once. A field's words are written while typing (after a short pause), on Enter or
 * blur, and when the app is put away (flushFields), so nothing typed is lost if the app is closed mid-word (dom.js, field).
 */
const TYPE_PAUSE_MS = 400;

/** Writes every field of the open sheet that holds unwritten words (the app is put away, the sheet closes). */
const flushFields = () => putAll($("slot"));

/** What writes a typed item of this day; an emptied field removes the item (6.3). */
const itemText = (date, type, id) => (text) => store.setItemText(date, type, id, text);

/** A typed item: its field. */
function textField(item, label) {
  const { date, slot: type } = plan;
  const f = field({ key: item.id, class: "field item-field", maxlength: "80", "aria-label": label, "data-item": item.id, "data-commit": "1" },
    item.text, itemText(date, type, item.id), { pause: TYPE_PAUSE_MS, changed: act });
  // S7: a long-press opens Edit and Delete; what was typed is written first.
  return longPress(f, async (e) => {
    const g = e.currentTarget;
    await put(g);
    openAct({ kind: "item", date, type, itemId: g.dataset.item, text: g.value.trim() || item.text });
  });
}

/** An empty field: typing into it adds a typed item (the first of the cap's three entry points), and it is then that item's field. */
function newField(label, place, { focus = false } = {}) {
  const { date, slot: type } = plan;
  const f = field({ key: `new ${date} ${type} ${place}`, class: "field item-field", maxlength: "80", "aria-label": label, placeholder: label, "data-new": "1", "data-commit": "1" }, "", async (text, g) => {
    if (!text.trim()) return null;
    const r = await store.addItem(date, type, { kind: "text", text });
    plan.draft = false;
    if (r.ok) { // what is typed from now on is of this item
      g._save = itemText(date, type, r.item.id);
      delete g.dataset.new;
      g.dataset.item = r.item.id;
      const row = g.closest(".num") ?? g;
      row._key = g._key = r.item.id;
    }
    return r;
  }, { changed: act });
  if (focus) requestAnimationFrame(() => f.focus());
  return longPress(f, null); // held only when it is an item's field
}

/** A pulled task in the day: its title and a way back to parked. */
function taskRow(item) {
  return longPress(el("div", { key: item.id, class: "task-item", "data-item": item.id },
    el("span", { class: "fit", text: item.text }),
    el("button", { class: "btn sq", type: "button", "aria-label": `Back to parked: ${item.text}`, text: "×",
      onclick: () => act(store.removeItem(plan.date, plan.slot, item.id)) })),
  () => openAct({ kind: "item", date: plan.date, type: plan.slot, itemId: item.id, text: item.text }));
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
    return box;
  }
  items.forEach((it, i) => box.append(itemRow(it, `Item ${i + 1}`)));
  if (!full) {
    if (plan.draft) box.append(newField("New item", "", { focus: true }));
    else box.append(el("button", { class: "textbtn add fit", type: "button", text: "+ add item", onclick: () => { plan.draft = true; render(); } }));
  }
  return box;
}

function chipRow(type, slot, bakedIn, full) {
  const included = new Map(slot.items.filter((i) => i.kind === "chip").map((i) => [i.chipId, i]));
  const chips = [...bakedIn];
  for (const i of included.values()) if (!chips.some((c) => c.id === i.chipId)) chips.push({ id: i.chipId, label: i.text });
  const row = el("div", { class: "chips" }, ...chips.map((c) => {
    const item = included.get(c.id);
    const off = !item && full;
    // S7: an included chip shows the item's own words (Edit may have changed them) and takes a long-press.
    const b = el("button", { key: c.id, class: "chip fit", type: "button", "aria-pressed": String(!!item), disabled: off, "data-chip": c.id, text: item ? item.text : c.label,
      onclick: () => act(item ? store.removeItem(plan.date, type, item.id) : store.addItem(plan.date, type, { kind: "chip", chipId: c.id, text: c.label })) });
    return longPress(b, item && (() => openAct({ kind: "item", date: plan.date, type, itemId: item.id, text: item.text })));
  }));
  if (type === "family") {
    if (plan.person && !full) {
      const { date } = plan;
      const f = field({ key: `person ${date}`, class: "field person", maxlength: String(CHIP_MAX), "aria-label": "Name", placeholder: "Name", "data-commit": "1" }, "", async (name) => {
        if (!name.trim()) return null;
        const r = await store.addPerson(date, name);
        plan.person = false;
        return r;
      }, { changed: act });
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
  const box = el("div", { class: "look" });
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
  box.append(el("ul", { class: "plist" }, ...shown.map((t) => el("li", { key: t.id, class: "prow look-task", "data-task": t.id },
    el("div", { class: "look-text" },
      el("span", { class: "prow-title fit", text: t.title }),
      el("span", { class: "prow-meta fit", text: [ageLabel(t.createdAt, today), t.who].filter(Boolean).join(" · ") })),
    el("button", { class: "btn fit look-add", type: "button", disabled: full, text: full ? "full" : "+ add",
      onclick: () => act(store.addItem(plan.date, type, { kind: "task", taskId: t.id })) })))));
  if (tasks.length > SHOWN && !plan.lookAll) {
    box.append(el("button", { class: "textbtn more fit", type: "button", text: `+${tasks.length - SHOWN} older`, onclick: () => { plan.lookAll = true; render(); } }));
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
  const row = el("li", { key: task.id, class: `prow${open ? " open" : ""}`, "data-task": task.id });
  const head = el("button", { class: "prow-head", type: "button", "aria-expanded": String(open),
    onclick: () => { openRow = open ? null : task.id; render(); } },
  el("span", { class: "prow-title fit", text: task.title }), el("span", { class: "prow-meta fit", text: meta }));
  longPress(head, () => openAct({ kind: "task", id: task.id, text: task.title })); // S7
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
      await store.moveTo(task.id, slot);
      await render();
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
    kids.push(el("button", { class: "textbtn more fit", type: "button", text: `+${tasks.length - SHOWN} older`,
      onclick: () => { showAll.add(key); render(); } }));
  }
  return el("section", { key, class: "pgroup", "data-group": key }, ...kids);
}

async function renderParked() {
  const today = localDateKey();
  const { groups, unfiltered } = parkedGroups(await store.tasks(), cats);
  const body = $("parked-body");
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

/**
 * The toast sits above the tab bar; the views give up its height while it is up, so nothing under it (the mic bar on
 * Today, Settings at the foot of Parked) is ever covered: the mic bar moves up, Parked scrolls to its foot.
 */
function makeRoom() {
  const box = $("toast");
  $("views").style.paddingBottom = box.hidden ? "" : `${box.offsetHeight}px`;
}

function hideToast() {
  clearTimeout(toastTimer);
  toastTimer = null;
  $("toast").hidden = true;
  $("toast").replaceChildren();
  makeRoom();
}

function showToast(t) {
  hideToast();
  const box = $("toast");
  const shownAt = Date.now();
  box.dataset.kind = t.kind;
  const line = el("div", { class: "toast-line" }, el("span", { class: "toast-text fit", text: t.text.replace(/ · Undo$/, "") }));
  const kids = [line];
  if (t.undo) {
    line.append(el("button", { class: "btn toast-undo fit", type: "button", text: "Undo", onclick: () => busy(async () => {
      hideToast();
      await t.undo(shownAt);
      await render();
    }) }));
  }
  if (t.kind === "couldnt") {
    kids.push(el("p", { class: "toast-title fit", text: t.task.title }));
    kids.push(slotSelect(null, "Pick a slot", async (slot) => {
      const next = await store.moveTo(t.task.id, slot);
      if (!next) return hideToast();
      showToast(pickedToast(next));
      render();
    }));
  }
  box.replaceChildren(...kids);
  box.style.bottom = `${/** @type {HTMLElement} */ (document.querySelector(".tabs")).offsetHeight}px`;
  box.hidden = false;
  makeRoom();
  requestAnimationFrame(() => { fitAll(box); makeRoom(); });
  if (t.kind !== "couldnt") toastTimer = setTimeout(hideToast, UNDO_MS);
}

/** After a pick in the "Couldn't place this" toast: 6 s, and Undo puts it back in Unfiltered (rule 5: no deletion now). */
function pickedToast(task) {
  const name = categoryOf(cats, task.slot)?.name;
  return { kind: "picked", text: `Parked in ${name} · Undo`, undo: () => store.moveTo(task.id, null) };
}

/** What filing.js hands over, given its Undo where it has one. */
function toastFromFiler(t) {
  if (t.kind === "parked" || t.kind === "saved") t.undo = (shownAt) => store.undoCapture(t.task.id, shownAt);
  showToast(t);
  render();
}

/** Swipe a toast sideways to put it away (8.4). */
function swipeable(box) {
  let x0 = null;
  box.addEventListener("pointerdown", (e) => { if (!e.target.closest("button, select")) x0 = e.clientX; });
  box.addEventListener("pointermove", (e) => {
    if (x0 === null) return;
    box.style.transform = `translateX(${e.clientX - x0}px)`;
  });
  const end = (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    box.style.transform = "";
    if (Math.abs(dx) > 80) hideToast();
  };
  box.addEventListener("pointerup", end);
  box.addEventListener("pointercancel", () => { x0 = null; box.style.transform = ""; });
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
  s.onPartial((text) => { if (speech === s) $("cap-text").textContent = text; });
  s.onError((kind) => { if (speech === s) typed(ERROR_LINES[kind] ?? ERROR_LINES.failed); });
  s.onFinal((text) => {
    if (speech !== s) return;
    endSpeech();
    if (!text.trim()) return typed(ERROR_LINES.nothing);
    closeCapture();
    fileText(text);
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
}

const capturedWords = () => $("cap-input").value.trim() || $("cap-text").textContent.trim();

function parkTyped() {
  const text = $("cap-input").value.trim();
  if (!text) { $("cap-input").focus(); return; }
  closeCapture();
  fileText(text);
}

async function fileText(text) {
  try {
    await filer.capture(text);
  } finally {
    render();
  }
}

// ---- The Capture shortcut (8.1): read through @capacitor/app, cold and warm ----

const isCaptureUrl = (url) => typeof url === "string" && /^com\.apcanario\.ram:\/\/capture\b/.test(url);

async function shortcuts() {
  const App = globalThis.Capacitor?.Plugins?.App;
  if (!isNative() || !App) return;
  App.addListener?.("appUrlOpen", (d) => { if (isCaptureUrl(d?.url)) openCapture(); });
  App.addListener?.("appStateChange", (d) => { if (d?.isActive) { dateCheck(); filer.retry().then(render); } else flushFields(); });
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

function closeSettings() {
  hideSheet("settings");
  render();
  $("open-settings").blur(); // the dialog gave the focus back with no scroll: given again, the button comes into view
  $("open-settings").focus();
}

function renderSettings() {
  return busy(drawSettings);
}

async function drawSettings() {
  await loadCats();
  await Promise.all([renderKey(), renderBaseline(), renderCategories()]);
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
  const input = el("input", {
    class: "field", id: "api-key", type: "password", autocomplete: "off", spellcheck: "false",
    "aria-label": "API key", placeholder: "Not set",
  });
  input.value = key ?? "";
  input.addEventListener("change", () => store.setApiKey(input.value));
  const paste = el("button", { class: "btn fit", type: "button", text: "Paste" });
  paste.addEventListener("click", async () => {
    try {
      const t = (await navigator.clipboard.readText()).trim();
      if (!t) throw new Error("empty");
      input.value = t;
      await store.setApiKey(t);
      note.textContent = "Saved on this phone.";
    } catch {
      input.focus();
      note.textContent = "Long-press the field and paste there.";
    }
  });
  const clear = el("button", { class: "btn fit", type: "button", text: "Clear" });
  clear.addEventListener("click", async () => {
    input.value = "";
    await store.setApiKey("");
    note.textContent = "Cleared.";
  });
  const note = el("p", { class: "note", role: "status", text: "Kept on this phone only. Never in a backup." });
  body.replaceChildren(el("div", { class: "row" }, input, paste, clear), note);
}

/**
 * A list of labels: rename in place, remove, optionally reorder, and an add row. `save` writes the whole list and
 * returns what was stored.
 */
function labelList(container, list, save, { reorder = false, name, undo = null }) {
  const write = (next) => busy(async () => {
    const stored = await save(next);
    labelList(container, stored, save, { reorder, name, undo });
    requestAnimationFrame(() => fitAll(container));
    // Rule 5 (S7, review should-fix 1): a label removed (×, or a field emptied) has Undo for 6 s.
    if (undo && stored.length < list.length) {
      showToast({ kind: "deleted", text: "Deleted · Undo", undo: async (shownAt) => {
        await store.undoLabels({ ...undo, before: list, after: stored }, shownAt);
        if (!$("settings").hidden) await renderSettings();
      } });
    }
  });
  const rows = list.map((item, i) => {
    const input = el("input", { class: "field", type: "text", maxlength: String(CHIP_MAX), "aria-label": `${name} ${i + 1}` });
    input.value = item.label;
    input.addEventListener("change", () => {
      const next = list.map((c) => ({ ...c }));
      next[i].label = input.value;
      write(next);
    });
    const kids = [input];
    if (reorder) {
      kids.push(
        el("button", { class: "btn sq", type: "button", "aria-label": `Move ${item.label} up`, disabled: i === 0, text: "↑",
          onclick: () => { const n = [...list]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; write(n); } }),
        el("button", { class: "btn sq", type: "button", "aria-label": `Move ${item.label} down`, disabled: i === list.length - 1, text: "↓",
          onclick: () => { const n = [...list]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; write(n); } }),
      );
    }
    kids.push(el("button", { class: "btn sq", type: "button", "aria-label": `Remove ${item.label}`, text: "×",
      onclick: () => write(list.filter((_, j) => j !== i)) }));
    return el("div", { class: "row" }, ...kids);
  });
  const add = el("input", { class: "field", type: "text", maxlength: String(CHIP_MAX), placeholder: "Add", "aria-label": `Add to ${name}` });
  const addIt = () => {
    if (!add.value.trim()) return;
    write([...list, { id: newId(), label: add.value }]);
  };
  add.addEventListener("keydown", (e) => { if (e.key === "Enter") addIt(); });
  const addBtn = el("button", { class: "btn fit", type: "button", text: "Add", onclick: addIt });
  container.replaceChildren(...rows, el("div", { class: "row" }, add, addBtn));
}

async function renderBaseline() {
  labelList($("baseline-list"), await store.baseline(), (l) => store.setBaseline(l), { reorder: true, name: "Baseline", undo: { kind: "baseline" } });
}

// ---- Categories (S7, B1 and B2; SPEC 10): add, rename, recolour, describe, reorder, delete; fixed items for each ----

/** The seven hues as swatches (repeats allowed); `pick` gets the hue tapped. */
function hueSwatches(current, name, pick) {
  return el("div", { class: "hues", role: "group", "aria-label": `${name} colour` }, ...HUES.map((hue, i) => el("button", {
    class: "hue", type: "button", style: `--c: ${hue}`, "aria-pressed": String(hue === current), "aria-label": `${name}: ${HUE_NAMES[i]}`,
    "data-hue": hue, onclick: () => pick(hue),
  })));
}

/** A one-line field that writes on change (Enter or blur). */
function lineField(value, { max, label, placeholder = "", cls = "" }, write) {
  const f = el("input", { class: `field ${cls}`.trim(), type: "text", maxlength: String(max), "aria-label": label, placeholder });
  f.value = value ?? "";
  f.addEventListener("change", () => write(f.value));
  f.addEventListener("keydown", (e) => { if (e.key === "Enter") f.blur(); });
  return f;
}

let newCat = { name: "", hue: HUES[0], description: "" }; // the "New category" block, kept across redraws

async function renderCategories() {
  const box = $("cat-list");
  const live = liveCategories(cats);
  const redraw = async () => { await loadCats(); await renderCategories(); requestAnimationFrame(() => fitAll($("settings"))); };
  const busyly = (fn) => (...args) => busy(() => fn(...args)); // the smoke run waits on body[data-busy]
  const blocks = live.map((t, i) => {
    const name = lineField(t.name, { max: CHIP_MAX, label: `${t.name}: name`, cls: "cat-name" }, busyly(async (v) => { await store.editCategory(t.id, { name: v }); await redraw(); }));
    const desc = lineField(t.description, { max: DESC_MAX, label: `${t.name}: description`, placeholder: "What goes here (for capture)", cls: "cat-desc" },
      busyly(async (v) => { await store.editCategory(t.id, { description: v }); await redraw(); }));
    const fixed = el("div", { id: `chips-${t.id}`, class: "cat-fixed" });
    labelList(fixed, t.bakedIn ?? [], (l) => store.setFixedItems(t.id, l), { reorder: true, name: `${t.name} fixed items`, undo: { kind: "fixed", id: t.id } });
    return el("div", { class: "cat", style: `--c: ${t.hue}`, "data-cat": t.id },
      el("div", { class: "row cat-head" }, name,
        el("button", { class: "btn sq", type: "button", "aria-label": `Move ${t.name} up`, disabled: i === 0, text: "↑",
          onclick: busyly(async () => { await store.moveCategory(t.id, -1); await redraw(); }) }),
        el("button", { class: "btn sq", type: "button", "aria-label": `Move ${t.name} down`, disabled: i === live.length - 1, text: "↓",
          onclick: busyly(async () => { await store.moveCategory(t.id, 1); await redraw(); }) }),
        el("button", { class: "btn sq", type: "button", "aria-label": `Delete ${t.name}`, "data-delete": t.id, text: "×",
          disabled: !canDeleteCategory(cats, t.id), onclick: () => confirmDelete(t) })),
      hueSwatches(t.hue, t.name, busyly(async (hue) => { await store.editCategory(t.id, { hue }); await redraw(); })),
      desc,
      el("h3", { class: "cat-sub fit", text: "Fixed items" }),
      fixed);
  });
  // The "New category" block: a name is needed; a description may stay empty (S7 default).
  const nName = lineField(newCat.name, { max: CHIP_MAX, label: "New category: name", placeholder: "Name", cls: "cat-name" }, (v) => { newCat.name = v; });
  const nDesc = lineField(newCat.description, { max: DESC_MAX, label: "New category: description", placeholder: "What goes here (for capture)", cls: "cat-desc" }, (v) => { newCat.description = v; });
  nName.addEventListener("input", () => { newCat.name = nName.value; });
  nDesc.addEventListener("input", () => { newCat.description = nDesc.value; });
  const status = el("p", { class: "status", id: "cat-status", role: "status" });
  const add = el("button", { class: "btn grow fit", type: "button", id: "cat-add", text: "Add category", onclick: busyly(async () => {
    const r = await store.addCategory({ name: nName.value, hue: newCat.hue, description: nDesc.value });
    if (!r.ok) { status.textContent = r.reason === "name" ? "A category needs a name." : `Not added (${r.reason}).`; nName.focus(); return; }
    newCat = { name: "", hue: HUES[0], description: "" };
    await redraw();
  }) });
  const fresh = el("div", { class: "cat cat-new", style: `--c: ${newCat.hue}`, id: "cat-new" },
    el("h3", { class: "cat-sub fit", text: "New category" }),
    nName,
    hueSwatches(newCat.hue, "New category", busyly(async (hue) => { newCat = { name: nName.value, hue, description: nDesc.value }; await renderCategories(); })),
    nDesc,
    el("div", { class: "row" }, add),
    status);
  box.replaceChildren(...blocks, fresh);
}

/** Delete: a confirm sheet says what happens; then the toast "Deleted {name} · Undo" for 6 s (SPEC 10). */
function confirmDelete(cat) {
  $("confirm-text").textContent = `Delete ${cat.name}? Its parked tasks go to Unfiltered. Past days keep it.`;
  $("confirm-yes").onclick = () => busy(async () => {
    $("confirm").hidden = true;
    const r = await store.deleteCategory(cat.id, localDateKey());
    if (r.ok) undoToast(`Deleted ${cat.name} · Undo`, r.undo, async () => { if (!$("settings").hidden) await renderSettings(); await render(); });
    await renderSettings();
    await render();
  });
  $("confirm").hidden = false;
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
  $("confirm-no").addEventListener("click", () => { $("confirm").hidden = true; });
  closings();
  window.addEventListener("resize", () => fitAll());
  // 6.2: words typed in a slot sheet are written when the app is put away, not only on Enter or blur.
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushFields(); else dateCheck(); });
  window.addEventListener("pagehide", () => flushFields());
  document.fonts?.ready.then(() => fitAll());

  filer = makeFiler({ store, native: isNative, online: () => navigator.onLine !== false, toast: toastFromFiler });
  $("micbar").addEventListener("click", openCapture);
  $("cap-stop").addEventListener("click", stopListening);
  $("cap-cancel").addEventListener("click", closeCapture);
  $("cap-type").addEventListener("click", () => typed());
  $("cap-park").addEventListener("click", parkTyped);
  swipeable($("toast"));
  window.addEventListener("online", () => filer.retry().then(render));

  mount(document);
  tab = "today";
  await dateCheck(); // 7.3: the rollover on app open, then Today
  showTab("today");
  await settledRender();
  document.body.dataset.ready = "1";
  await shortcuts();
  filer.retry().then(render); // 8.5: on app open
}

start().catch((err) => {
  document.body.dataset.ready = "error";
  document.body.prepend(el("p", { class: "status", role: "alert", text: `ram could not open its data: ${err?.message ?? err}` }));
});
