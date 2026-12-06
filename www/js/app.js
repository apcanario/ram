// ram · the tabs Today · Plan · Parked, the capture sheet and its toasts, the Parked tab, and the Settings sheet
// (docs/SPEC.md 7, 6, 8, 9, 10). Everything that reads or writes data goes through store.js; the rules are in
// rules.js; filing a capture is filing.js; speech is speech.js.

import { openStore, Store } from "./store.js";
import { localDateKey, addDays, dayLabel, CHIP_MAX, newId, parkedGroups, ageLabel, SLOT_TYPES, SHOWN, UNDO_MS, SAFETY_STOP_MS } from "./rules.js";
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

function showTab(name) {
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

async function render() {
  renders++;
  document.body.dataset.busy = "1";
  try {
    await draw();
  } finally {
    if (--renders === 0) delete document.body.dataset.busy;
  }
}

async function draw() {
  const today = localDateKey();
  if (tab === "today") {
    $("today-date").textContent = dayLabel(today);
  } else if (tab === "plan") {
    // Plan opens on tomorrow (6.1). S1 draws the board's four open positions; S3 makes them work.
    $("plan-date").textContent = dayLabel(addDays(today, 1));
    $("plan-sub").textContent = "tomorrow";
    const board = $("plan-board");
    board.replaceChildren(
      ...[0, 1, 2, 3].map(() => el("div", { class: "tile open" }, el("b", { class: "fit", text: "+ Slot" }), el("span", { class: "fit", text: "optional" }))),
    );
  } else if (tab === "parked") {
    await renderParked();
  }
  requestAnimationFrame(() => fitAll());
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
  App.addListener?.("appStateChange", (d) => { if (d?.isActive) filer.retry().then(render); });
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
  renderSettings();
  $("close-settings").focus();
}

function closeSettings() {
  $("settings").hidden = true;
  render();
  $("open-settings").focus();
}

async function renderSettings() {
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
  $("close-settings").addEventListener("click", closeSettings);
  $("copy-backup").addEventListener("click", copyBackup);
  $("paste-backup").addEventListener("click", pasteBackup);
  $("paste-restore").addEventListener("click", () => restore($("paste-area").value));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("settings").hidden) closeSettings(); });
  window.addEventListener("resize", () => fitAll());
  document.fonts?.ready.then(() => fitAll());

  filer = makeFiler({ store, native: isNative, online: () => navigator.onLine !== false, toast: toastFromFiler });
  $("micbar").addEventListener("click", openCapture);
  $("cap-stop").addEventListener("click", stopListening);
  $("cap-cancel").addEventListener("click", closeCapture);
  $("cap-type").addEventListener("click", () => typed());
  $("cap-park").addEventListener("click", parkTyped);
  swipeable($("toast"));
  window.addEventListener("online", () => filer.retry().then(render));

  showTab("today");
  document.body.dataset.ready = "1";
  await shortcuts();
  filer.retry().then(render); // 8.5: on app open
}

start().catch((err) => {
  document.body.dataset.ready = "error";
  document.body.prepend(el("p", { class: "status", role: "alert", text: `ram could not open its data: ${err?.message ?? err}` }));
});
