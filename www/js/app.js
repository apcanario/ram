// ram · S1 shell: the tabs Today · Plan · Parked, their empty states, and the Settings sheet (docs/SPEC.md 7, 6, 9, 10).
// Everything that reads or writes data goes through store.js; the rules are in rules.js.

import { openStore, Store } from "./store.js";
import { localDateKey, addDays, dayLabel, CHIP_MAX, newId } from "./rules.js";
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

async function render() {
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
    // Section 9's empty state. The groups themselves are S2; until then a store with tasks says only that.
    const tasks = await store.tasks();
    const waiting = tasks.filter((t) => t.status === "parked" || t.status === "unplaced").length > 0;
    $("parked-body").replaceChildren(el("p", { text: waiting ? "Parked tasks are listed here from the next update." : "Nothing parked." }));
  }
  requestAnimationFrame(() => fitAll());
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
  showTab("today");
  document.body.dataset.ready = "1";
}

start().catch((err) => {
  document.body.dataset.ready = "error";
  document.body.prepend(el("p", { class: "status", role: "alert", text: `ram could not open its data: ${err?.message ?? err}` }));
});
