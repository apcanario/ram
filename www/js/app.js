// ram · the tabs Today · Plan · Parked, the capture sheet and its toasts, the Parked tab, and the Settings sheet
// (docs/SPEC.md 7, 6, 8, 9, 10). Everything that reads or writes data goes through store.js; the rules are in
// rules.js; filing a capture is filing.js; speech is speech.js.

import { openStore, Store } from "./store.js";
import {
  localDateKey, addDays, dayLabel, CHIP_MAX, newId, parkedGroups, ageLabel, SLOT_TYPES, SHOWN, UNDO_MS, SAFETY_STOP_MS,
  MAX_SLOTS, MAX_ITEMS, CHIP_TYPES, planFloor, stepPlan, canStepBack, planLabel, sheetHeader, isFull, fullLine, pickerTiles,
  canRemoveSlot, parkedFor, canApplyPreset, isPlanned, boardGrid, isPast, msToMidnight,
} from "./rules.js";
import { makeFiler } from "./filing.js";
import { createSpeech, ERROR_LINES } from "./speech.js";
import { fitAll } from "./fit.js";
import { VERSION, BUILD } from "./version.js";

const $ = (id) => document.getElementById(id);
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
};

/** True only inside the Capacitor APK. The API key field exists only there (section 8.6). */
export const isNative = () => !!globalThis.Capacitor?.isNativePlatform?.();

let store;
let tab = "today";

// ---- Tabs ----

/** Plan opens on tomorrow from the tab bar (6.1); showTab("plan", {date}) opens it on a given date (S4's "Plan today"). */
function showTab(name, { date = null } = {}) {
  if (name === "plan") plan.date = date ?? addDays(localDateKey(), 1);
  if (name === "today") view.date = null; // the Today tab always opens on today (7.4: "Today" returns)
  tab = name;
  for (const b of document.querySelectorAll(".tabs [role=tab]")) {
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

const render = () => busy(draw);
/** Resolves once no render is in flight. */
const settledRender = () => new Promise((resolve) => { const t = () => (renders ? setTimeout(t, 10) : resolve()); t(); });

async function draw() {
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
  btn.addEventListener("click", () => busy(async () => {
    const on = !btn.classList.contains("done");
    btn.classList.toggle("done", on);
    btn.setAttribute("aria-pressed", String(on));
    const box = btn.querySelector(".box");
    if (box) box.textContent = on ? "✓" : "";
    const r = await write();
    if (!r?.ok || r.dropped) await draw(); // refused, or a past day's task item left with its task (7.3)
  }));
  return btn;
}

function itemButton(date, type, item, cls) {
  const b = el("button", { class: `${cls}${item.done ? " done" : ""}`, type: "button", "aria-pressed": String(item.done), "data-item": item.id },
    ...(cls === "frow" ? [el("i", { class: "box", "aria-hidden": "true", text: item.done ? "✓" : "" })] : []),
    el("span", { class: cls === "frow" ? "t" : "t fit", text: item.text }));
  return ticker(b, () => store.tickItem(date, type, item.id));
}

function baselineRow(day) {
  return (day?.baseline ?? []).map((c) => ticker(
    el("button", { class: `chip base fit${c.done ? " done" : ""}`, type: "button", "aria-pressed": String(c.done), "data-chip": c.id, text: c.label }),
    () => store.tickBaseline(day.date, c.id)));
}

async function renderToday() {
  const today = localDateKey();
  if (view.date && !isPast(view.date, today)) view.date = null;
  let day = view.date ? await store.day(view.date) : await store.showToday(today);
  if (view.date && !isPlanned(day)) {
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
  $("today-baseline").replaceChildren(...baselineRow(day));
  const board = $("today-board");
  if (isPlanned(day)) {
    const g = boardGrid(day.slots.length);
    board.className = "board day-board";
    board.style.gridTemplateColumns = `repeat(${g.cols}, minmax(0, 1fr))`;
    board.style.gridTemplateRows = `repeat(${g.rows}, minmax(0, 1fr))`;
    board.dataset.slots = String(day.slots.length);
    const types = await store.slotTypes();
    board.replaceChildren(...day.slots.map((s) => {
      const t = types.find((x) => x.id === s.type) ?? typeOf(s.type);
      return el("div", { class: "tile day-tile", style: `--c: ${t.hue}`, "data-type": s.type },
        el("button", { class: "tile-name fit", type: "button", text: `${t.name} ›`, onclick: () => openFocus(s.type) }),
        el("div", { class: "day-items" }, ...s.items.map((i) => itemButton(date, s.type, i, "item"))));
    }));
  } else {
    // 7.1: no day planned for today. (A past day on screen is always a planned one: history stops only on those.)
    board.className = "board day-board empty";
    board.style.gridTemplateColumns = "";
    board.style.gridTemplateRows = "";
    board.dataset.slots = "0";
    board.replaceChildren(el("div", { class: "empty-in" },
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
  $("focus").hidden = false;
  await render();
  $("focus-back").focus();
}

async function closeFocus() {
  view.focus = null;
  $("focus").hidden = true;
  await render();
}

async function renderFocus() {
  const date = view.date ?? localDateKey();
  const day = await store.day(date);
  const slot = day?.slots.find((s) => s.type === view.focus);
  if (!slot) { view.focus = null; $("focus").hidden = true; return; }
  const t = (await store.slotTypes()).find((x) => x.id === slot.type) ?? typeOf(slot.type);
  $("focus").style.setProperty("--c", t.hue);
  $("focus").dataset.type = slot.type;
  $("focus-name").textContent = t.name;
  $("focus-items").replaceChildren(...slot.items.map((i) => itemButton(date, slot.type, i, "frow")));
  requestAnimationFrame(() => fitAll($("focus")));
}

// ---- The date changes (7.3): on app open, on coming to the foreground, and at local midnight while open ----

let shownDate = null;
let midnight = null;

async function dateCheck() {
  const today = localDateKey();
  if (shownDate && today !== shownDate) {
    // Today shows the new date's day; Plan's "tomorrow" moves with it; yesterday becomes history. A slot sheet or the
    // picker left open across midnight writes what was typed, then closes, so nothing more is written to a past day.
    view.date = null;
    if (!$("focus").hidden) { view.focus = null; $("focus").hidden = true; }
    if (!$("slot").hidden) await flushFields();
    plan.slot = null;
    plan.picker = null;
    $("slot").hidden = true;
    $("picker").hidden = true;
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

const typeOf = (id) => SLOT_TYPES.find((t) => t.id === id);

async function planDay() {
  const today = localDateKey();
  plan.date = planFloor(plan.date ?? addDays(today, 1), today);
  return { today, day: await store.planDay(plan.date) };
}

async function renderPlan() {
  const { today, day } = await planDay();
  $("plan-date").textContent = dayLabel(plan.date);
  $("plan-sub").textContent = planLabel(plan.date, today);
  $("plan-prev").disabled = !canStepBack(plan.date, today);
  for (const b of document.querySelectorAll("#plan-presets [data-preset]")) {
    b.setAttribute("aria-pressed", String(b.dataset.preset === day.preset));
    // A saved day keeps a slot (6.4): Trip, which would leave none, is dimmed on it.
    b.disabled = b.dataset.preset !== day.preset && !canApplyPreset(day, b.dataset.preset);
  }
  const tiles = day.slots.map((s) => {
    const t = typeOf(s.type);
    return el("div", { class: "tile set", style: `--c: ${t.hue}`, "data-type": s.type },
      el("button", { class: "tile-main", type: "button", "aria-label": `${t.name}, ${s.items.length} of ${MAX_ITEMS}`, onclick: () => openSlot(s.type) },
        el("b", { class: "fit", text: t.name }), el("span", { class: "fit", text: `${s.items.length} of ${MAX_ITEMS}` })),
      el("button", { class: "tag fit", type: "button", "aria-label": `Swap ${t.name}`, text: "swap", onclick: () => openPicker(s.type) }));
  });
  while (tiles.length < MAX_SLOTS) {
    tiles.push(el("button", { class: "tile open", type: "button", "aria-label": "Add a slot (optional)", onclick: () => openPicker(null) },
      el("b", { class: "fit", text: "+ Slot" }), el("span", { class: "fit", text: "optional" })));
  }
  $("plan-board").replaceChildren(...tiles);
  $("save-day").disabled = day.slots.length === 0;
}

async function stepDay(n) {
  plan.date = stepPlan(plan.date, n, localDateKey());
  await render();
}

/** Section 4: tapping another chip re-applies its default; the chip the day carries does nothing. */
async function choosePreset(preset) {
  const { day } = await planDay();
  if (!canApplyPreset(day, preset)) return;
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
  $("slot").hidden = false;
  await render();
  $("slot-done").focus();
}

async function closeSlot() {
  plan.slot = null;
  $("slot").hidden = true;
  await render();
}

/** Writes through the store, then redraws; a refused write simply leaves the sheet as it was. */
async function act(promise) {
  await promise;
  await render();
}

/**
 * 6.2: every change is written at once. A field's words are written while typing (after a short pause), on Enter or
 * blur, and when the app is put away (flushFields), so nothing typed is lost if the app is closed mid-word. Each field
 * carries its commit; a commit that has nothing new to write does nothing.
 */
const TYPE_PAUSE_MS = 400;

function committing(f, commit) {
  f.dataset.commit = "1";
  f._commit = commit;
  return f;
}

/** Writes every field of the open sheet that holds unwritten words (the app is being put away). */
async function flushFields() {
  for (const f of document.querySelectorAll("#slot [data-commit]")) await f._commit?.();
}

/** A typed item: its field; an emptied field removes the item (6.3). */
function textField(item, label) {
  const f = el("input", { class: "field item-field", type: "text", maxlength: "80", "aria-label": label, "data-item": item.id });
  f.value = item.text;
  let written = item.text;
  let timer = null;
  const write = (value) => {
    clearTimeout(timer);
    if (value === written) return null;
    written = value;
    return store.setItemText(plan.date, plan.slot, item.id, value);
  };
  // While typing, only words are written: an empty field is removed on Enter, blur or when the app is put away.
  f.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (f.value.trim()) write(f.value); }, TYPE_PAUSE_MS);
  });
  f.addEventListener("change", () => act(write(f.value)));
  f.addEventListener("keydown", (e) => { if (e.key === "Enter") f.blur(); });
  return committing(f, () => write(f.value));
}

/** An empty field: typing into it adds a typed item (the first of the cap's three entry points). */
function newField(label, { focus = false } = {}) {
  const f = el("input", { class: "field item-field", type: "text", maxlength: "80", "aria-label": label, placeholder: label, "data-new": "1" });
  let added = false;
  const add = () => {
    if (added || !f.value.trim()) return null;
    added = true;
    plan.draft = false;
    return store.addItem(plan.date, plan.slot, { kind: "text", text: f.value });
  };
  f.addEventListener("change", () => act(add()));
  f.addEventListener("keydown", (e) => { if (e.key === "Enter") f.blur(); });
  if (focus) requestAnimationFrame(() => f.focus());
  return committing(f, add);
}

/** A pulled task in the day: its title and a way back to parked. */
function taskRow(item) {
  return el("div", { class: "task-item", "data-item": item.id },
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
      box.append(el("div", { class: "num" }, el("i", { text: String(i + 1) }), it ? itemRow(it, `Big ${i + 1}`) : newField(`Big ${i + 1}`)));
    }
    return box;
  }
  items.forEach((it, i) => box.append(itemRow(it, `Item ${i + 1}`)));
  if (!full) {
    if (plan.draft) box.append(newField("New item", { focus: true }));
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
    return el("button", { class: "chip fit", type: "button", "aria-pressed": String(!!item), disabled: off, "data-chip": c.id, text: c.label,
      onclick: () => act(item ? store.removeItem(plan.date, type, item.id) : store.addItem(plan.date, type, { kind: "chip", chipId: c.id, text: c.label })) });
  }));
  if (type === "family") {
    if (plan.person && !full) {
      const f = el("input", { class: "field person", type: "text", maxlength: String(CHIP_MAX), "aria-label": "Name", placeholder: "Name" });
      let added = false;
      const add = () => {
        if (added || !f.value.trim()) return null;
        added = true;
        plan.person = false;
        return store.addPerson(plan.date, f.value);
      };
      f.addEventListener("change", () => act(add()));
      f.addEventListener("keydown", (e) => { if (e.key === "Enter") f.blur(); });
      requestAnimationFrame(() => f.focus());
      row.append(committing(f, add));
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
  box.append(el("ul", { class: "plist" }, ...shown.map((t) => el("li", { class: "prow look-task", "data-task": t.id },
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
  if (!slot) { plan.slot = null; $("slot").hidden = true; return; }
  const type = plan.slot;
  const t = (await store.slotTypes()).find((x) => x.id === type);
  const full = isFull(slot);
  $("slot-band").style.setProperty("--c", t.hue);
  $("slot-back").textContent = `‹ ${dayLabel(plan.date)}`;
  $("slot-name").textContent = t.name;
  const kids = [el("h2", { class: "sec-head fit", id: "slot-head", text: sheetHeader(type, plan.date, today, slot.items.length) })];
  if (CHIP_TYPES.includes(type)) {
    kids.push(chipRow(type, slot, t.bakedIn, full));
    kids.push(el("h3", { class: "also fit", text: "Also" }));
    kids.push(freeItems(slot.items.filter((i) => i.kind !== "chip"), full));
  } else {
    kids.push(freeItems(slot.items, full, { numbered: type === "work" }));
  }
  if (full) kids.push(el("p", { class: "full-line", id: "slot-full", text: fullLine(type) }));
  kids.push(await lookInParked(type, full, today));
  $("slot-body").replaceChildren(...kids);
  requestAnimationFrame(() => fitAll($("slot")));
}

// ---- Slot picker and swap (6.4) ----

async function openPicker(from) {
  plan.picker = { from };
  $("picker").hidden = false;
  await render();
}

async function closePicker() {
  plan.picker = null;
  $("picker").hidden = true;
  await render();
}

async function renderPicker() {
  const day = await store.day(plan.date);
  const { from } = plan.picker ?? {};
  const tiles = pickerTiles(day, await store.slotTypes());
  $("picker-grid").replaceChildren(...tiles.map((t) => el("button", {
    class: `pick fit${t.taken ? " taken" : ""}`, type: "button", style: `--c: ${t.hue}`, "data-type": t.id, disabled: t.taken, text: t.name,
    onclick: () => pick(t.id),
  })), ...(tiles.length % 2 ? [el("div", { class: "pick-fill", "aria-hidden": "true" })] : []));
  const foot = [];
  if (from && canRemoveSlot(day)) {
    foot.push(el("button", { class: "btn grow fit", type: "button", id: "remove-slot", text: "Remove slot",
      onclick: async () => { await store.removeSlot(plan.date, from); await closePicker(); } }));
  }
  foot.push(el("button", { class: "btn grow fit", type: "button", id: "picker-cancel", text: "Cancel", onclick: closePicker }));
  $("picker-foot").replaceChildren(el("div", { class: "row" }, ...foot));
  requestAnimationFrame(() => fitAll($("picker")));
}

/** No confirm on swap or remove: nothing is lost (6.4). */
async function pick(type) {
  const { from } = plan.picker ?? {};
  if (from) await store.swapSlot(plan.date, from, type);
  else await store.addSlot(plan.date, type);
  await closePicker();
}

// ---- Parked tab (section 9) ----

let openRow = null; // the task id whose row is open in place
const showAll = new Set(); // groups whose "+N older" was tapped

/** "Move to": the slot names; the same control as the "Couldn't place this" toast (8.4). */
function slotSelect(current, label, onPick) {
  const sel = el("select", { class: "field select", "aria-label": label });
  sel.append(el("option", { value: "", text: label, disabled: true, selected: !current }));
  for (const t of SLOT_TYPES) sel.append(el("option", { value: t.id, text: t.name, selected: t.id === current }));
  sel.addEventListener("change", () => { if (sel.value) onPick(sel.value); });
  return el("div", { class: "selectwrap" }, sel, el("i", { "aria-hidden": "true", text: "▾" }));
}

function parkedRow(task, today) {
  const open = openRow === task.id;
  const meta = [ageLabel(task.createdAt, today), task.who].filter(Boolean).join(" · ");
  const row = el("li", { class: `prow${open ? " open" : ""}`, "data-task": task.id });
  const head = el("button", { class: "prow-head", type: "button", "aria-expanded": String(open),
    onclick: () => { openRow = open ? null : task.id; render(); } },
  el("span", { class: "prow-title fit", text: task.title }), el("span", { class: "prow-meta fit", text: meta }));
  row.append(head);
  if (open) {
    const dl = el("dl", { class: "prow-more" });
    const add = (k, v) => { if (v) dl.append(el("dt", { text: k }), el("dd", { text: v })); };
    add("Why", task.why);
    add("Due", task.due ? dayLabel(task.due) : null);
    add("Said", task.transcript);
    row.append(dl, slotSelect(task.status === "parked" ? task.slot : null, "Move to", async (slot) => {
      await store.moveTo(task.id, slot);
      await render();
    }));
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
  return el("section", { class: "pgroup", "data-group": key }, ...kids);
}

async function renderParked() {
  const today = localDateKey();
  const { groups, unfiltered } = parkedGroups(await store.tasks(), await store.slotTypes());
  const body = $("parked-body");
  if (!groups.length && !unfiltered.length) {
    body.replaceChildren(el("p", { class: "empty", text: "Nothing parked." }));
    return;
  }
  const out = groups.map((g) => parkedGroup(g.type, g.name, g.hue, g.tasks, today));
  if (unfiltered.length) out.push(parkedGroup("unfiltered", "Unfiltered", null, unfiltered, today));
  body.replaceChildren(...out);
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
    line.append(el("button", { class: "btn toast-undo fit", type: "button", text: "Undo", onclick: async () => {
      hideToast();
      await t.undo(shownAt);
      render();
    } }));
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
  box.style.bottom = `${document.querySelector(".tabs").offsetHeight}px`;
  box.hidden = false;
  makeRoom();
  requestAnimationFrame(() => { fitAll(box); makeRoom(); });
  if (t.kind !== "couldnt") toastTimer = setTimeout(hideToast, UNDO_MS);
}

/** After a pick in the "Couldn't place this" toast: 6 s, and Undo puts it back in Unfiltered (rule 5: no deletion now). */
function pickedToast(task) {
  const name = SLOT_TYPES.find((x) => x.id === task.slot)?.name;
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
  hideSettingsIfOpen();
  $("capture").hidden = false;
  $("cap-text").textContent = "";
  $("cap-input").value = "";
  const s = createSpeech();
  if (!s.kind) {
    // No recogniser: the web preview without one opens on the typed field; the APK says why.
    typed(isNative() ? ERROR_LINES.unavailable : "");
    return;
  }
  speech = s;
  capMode("listening");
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
  $("capture").hidden = true;
  $("cap-input").value = "";
  $("cap-text").textContent = "";
}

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

function hideSettingsIfOpen() {
  if (!$("settings").hidden) $("settings").hidden = true;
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
  $("settings").hidden = false;
  $("backup-status").textContent = "";
  $("paste-fallback").hidden = true;
  $("export-fallback").hidden = true;
  $("export-area").value = "";
  renderSettings();
  $("close-settings").focus();
}

function closeSettings() {
  $("settings").hidden = true;
  render();
  $("open-settings").focus();
}

function renderSettings() {
  return busy(drawSettings);
}

async function drawSettings() {
  await Promise.all([renderKey(), renderBaseline(), renderChips()]);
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
function labelList(container, list, save, { reorder = false, name }) {
  const write = async (next) => {
    const stored = await save(next);
    labelList(container, stored, save, { reorder, name });
    requestAnimationFrame(() => fitAll(container));
  };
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
  labelList($("baseline-list"), await store.baseline(), (l) => store.setBaseline(l), { reorder: true, name: "Baseline" });
}

async function renderChips() {
  const types = await store.slotTypes();
  for (const id of ["personal", "family"]) {
    const t = types.find((x) => x.id === id);
    const box = $(`chips-${id}`);
    const list = el("div");
    box.replaceChildren(el("h3", { class: "band fit", style: `--c: ${t.hue}`, text: t.name }), list);
    labelList(list, t.bakedIn, (l) => store.setBakedIn(id, l), { name: `${t.name} chips` });
  }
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
  for (const b of document.querySelectorAll(".tabs [role=tab]")) b.addEventListener("click", () => showTab(b.dataset.tab));
  $("open-settings").addEventListener("click", openSettings);
  $("plan-prev").addEventListener("click", () => stepDay(-1));
  $("plan-next").addEventListener("click", () => stepDay(1));
  for (const b of document.querySelectorAll("#plan-presets [data-preset]")) b.addEventListener("click", () => choosePreset(b.dataset.preset));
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
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("settings").hidden) closeSettings();
    else if (!$("focus").hidden) closeFocus();
    else if (!$("picker").hidden) closePicker();
    else if (!$("slot").hidden) closeSlot();
  });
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
