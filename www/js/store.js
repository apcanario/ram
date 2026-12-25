// ram store: the one module that reads and writes IndexedDB (docs/SPEC.md section 5), through ../engines/storage.js.
// Database `ram`, stores meta, settings, slotTypes, days, tasks. The rules live in rules.js; the cap is rules.addItem.

import {
  SCHEMA_VERSION, seed, addItem as addItemRule, dayError, makeBackup, readBackup, exportText, cleanLabels, clampText,
  makePending, applyOutcome, moveTask, canUndo,
  plannedDay, addSlot, swapSlot, removeSlot, applyPreset, removeItem, setItemText, saveDay, releaseTask, CHIP_MAX, newId,
  baselineSnapshot, previousDay, tickItem, tickBaseline, taskAfterTick, staleTasks, dropTaskItem, localDateKey,
  upgradeSlotType, upgradeTask, liveIds, liveCategories, hasChips, makeCategory, editCategory, moveCategory, canDeleteCategory,
  dropCategory, editItem, deleteItem, itemBack, labelsBack, taskItemOn, retitle, inUndoWindow, sameRecord, orphanToUnfiltered,
} from "./rules.js";
import * as rules from "./rules.js"; // for a name that is new in it: a rules.js from before, out of a cache, must not stop the app
import { openDb, done } from "../engines/storage.js"; // a copy with a lock: change it in apcanario/toolkit, and take it again

const META = "meta";
const SHOWN = "shown"; // a second row of the meta store: {date}, the latest date shown as today (7.4's snapshot; SPEC 5)
const DRAFT = "draft "; // and rows of meta "draft <page>": words that a person typed and that have no row of their own yet, one row for each page of ram that is open (SPEC 5)
const SETTINGS = "settings";
const STORES = ["meta", "settings", "slotTypes", "days", "tasks"];

/** What a page changed in a list of labels, put into the list that is stored. */
const labelsNow = (now, was, list) => cleanLabels(was && rules.mergeLabels ? rules.mergeLabels(now, was, cleanLabels(list)) : list);

/** Walks every row of an object store inside the upgrade transaction, writing back what `fn` returns. */
function rewriteAll(tx, name, fn) {
  const req = tx.objectStore(name).openCursor();
  req.onsuccess = () => {
    const c = req.result;
    if (!c) return;
    c.update(fn(c.value));
    c.continue();
  };
}

/**
 * One step per schema version: UPGRADE_STEPS[v](db, tx) takes a database at v-1 to v, inside onupgradeneeded.
 * Version 1 creates the five stores and seeds them from section 3. Version 2 (S7) makes the slot types categories
 * (description, order, deleted) and gives each task an `error`, with rules.DATA_STEPS[2] doing the same to a backup.
 * A new database runs both: step 1 seeds schema-1 rows, step 2 upgrades them, as on a phone that had v1.
 */
export const UPGRADE_STEPS = {
  1(db, tx) {
    db.createObjectStore("meta"); // one row, key "meta": {schemaVersion}
    db.createObjectStore("settings"); // one row, key "settings": {apiKey, baseline}
    db.createObjectStore("slotTypes", { keyPath: "id" });
    db.createObjectStore("days", { keyPath: "date" });
    const tasks = db.createObjectStore("tasks", { keyPath: "id" });
    tasks.createIndex("status", "status");
    const s = seed();
    tx.objectStore("settings").put(s.settings, SETTINGS);
    for (const { id, name, hue, bakedIn } of s.slotTypes) tx.objectStore("slotTypes").put({ id, name, hue, bakedIn }); // v1 rows
  },
  2(db, tx) {
    rewriteAll(tx, "slotTypes", upgradeSlotType);
    rewriteAll(tx, "tasks", upgradeTask);
  },
};

/**
 * Opens (and creates or upgrades) the database. Tests pass a fake `idb` factory, and may pass their own steps and
 * version to exercise the migration mechanism.
 */
export async function openStore({ idb = globalThis.indexedDB, name = "ram", version = SCHEMA_VERSION, steps = UPGRADE_STEPS } = {}) {
  const open = () => openDb(name, version, (db, from, tx) => {
    for (let v = from + 1; v <= version; v++) {
      if (typeof steps[v] !== "function") throw new Error(`no upgrade step to version ${v}`);
      steps[v](db, tx);
      tx.objectStore(META).put({ schemaVersion: v }, META);
    }
  }, idb);
  return new Store(await open(), open);
}

export class Store {
  /** @param {Awaited<ReturnType<typeof openDb>>} base @param {() => ReturnType<typeof openDb>} open opens it again */
  constructor(base, open) {
    this._have(base);
    this.open = open;
    this.closed = false;
    /** @type {Promise<void> | null} */
    this.opening = null;
    /** @type {((what: "note" | "filing" | "change" | "day" | "own" | "draft", err: any) => boolean) | null} called when the phone refuses a write (a full disk): app.js says it. "filing": the note itself is stored. "day": the default of a day that Plan shows. "own": nobody asked for this write. "draft": the words are still on the screen. False: no sentence stands for it */
    this.refused = null;
    /** @type {(() => void) | null} called when each refused change is stored after all: app.js takes its sentence away */
    this.saved = null;
    this.draftKey = DRAFT + crypto.getRandomValues(new Uint32Array(3)).join("-"); // of this page
    this.missing = new Map(); // the refused changes that are not stored yet: which one it is (`about`, or an object when nothing says it), and `what`
  }

  _have(base) {
    this.base = base;
    this.db = base.db;
    // A later version of the app wants the database: this tab lets go, or that one is blocked. A delete is not for this tab to allow.
    this.db.onversionchange = (e) => { if (e.newVersion !== null) base.close(); };
  }

  /** This change is stored now, perhaps with newer words. */
  stored(about) {
    if (about && this.missing.delete(JSON.stringify(about)) && !this.waits) this.saved?.();
  }

  /** A change that a person made is not stored yet. What the app writes by itself is written again at the next drawing. */
  get waits() {
    return [...this.missing.values()].includes("change");
  }

  close() {
    this.closed = true;
    this.base.close();
  }

  /**
   * A transaction. After a write that a full disk cut off, the browser closes the connection and each later call fails, also when
   * there is room again: then the database is opened again, once. Only for a call that has not begun, so nothing is written twice.
   * @template T @param {string[]} names @param {IDBTransactionMode} mode @param {(tx: IDBTransaction) => T | Promise<T>} fn
   */
  async _run(names, mode, fn) {
    const base = this.base;
    let begun = false;
    const work = (tx) => { begun = true; return fn(tx); };
    try {
      return await base.run(names, mode, work);
    } catch (err) {
      if (begun || this.closed || err?.name !== "InvalidStateError") throw err;
      if (this.base === base) {
        this.opening ??= this.open().then((again) => this._have(again)).finally(() => { this.opening = null; });
        await this.opening.catch((e) => { throw e?.name === "VersionError" ? e : err; }); // a later version of ram has it: that is the reason
      }
      return this.base.run(names, mode, work);
    }
  }

  /** @template T @param {string[]} names @param {(tx: IDBTransaction) => T | Promise<T>} fn */
  _read(names, fn) {
    return this._run(names, "readonly", fn);
  }

  /** @template T @param {string[]} names @param {(tx: IDBTransaction) => T | Promise<T>} fn all that it writes, or nothing. @param {"note" | "filing" | "change" | "day" | "own" | "draft"} [what] @param {any[] | null} [about] which change it is: the same one, tried again, has the same */
  async _write(names, fn, what = "change", about = null) {
    try {
      const out = await this._run(names, "readwrite", fn);
      if (/** @type {any} */ (out)?.ok !== false) this.stored(about);
      return out;
    } catch (err) {
      // the browser's own errors, and the engine's word for an end without one; what a method of this file throws is no refusal
      if (err instanceof DOMException || err?.message === "transaction aborted") {
        Object.assign(err, { refused: true, about });
        if (this.refused?.(what, err) !== false) this.missing.set(about ? JSON.stringify(about) : {}, what);
      }
      throw err;
    }
  }

  meta() {
    return this._read([META], (tx) => done(tx.objectStore(META).get(META)));
  }

  /** Inside a transaction: every category row (deleted ones too), the set of their ids, and the live ids in order. */
  async _cats(tx) {
    const all = await done(tx.objectStore("slotTypes").getAll());
    return { all, ids: new Set(all.map((t) => t.id)), live: liveIds(all) };
  }

  /**
   * S7, rule 5: a write that can be undone. `fn(tx, w)` writes through w.put(store, value) and w.del(store, key), which
   * keep each record's before and after; the token returned with the result lets Undo put back what this write changed.
   */
  async _undoable(names, fn, about) {
    return this._write(names, async (tx) => {
      const changes = [];
      const keyOf = { slotTypes: "id", days: "date", tasks: "id" };
      const w = {
        put: async (name, value) => {
          const key = value[keyOf[name]];
          const before = (await done(tx.objectStore(name).get(key))) ?? null;
          changes.push({ store: name, key, before, after: structuredClone(value) });
          tx.objectStore(name).put(value);
        },
        del: async (name, key) => {
          const before = (await done(tx.objectStore(name).get(key))) ?? null;
          if (before === null) return;
          changes.push({ store: name, key, before, after: null });
          tx.objectStore(name).delete(key);
        },
      };
      const out = await fn(tx, w);
      if (out?.ok) out.undo = { changes };
      return out;
    }, "change", about);
  }

  /**
   * S7, rule 5: Undo within 6 s of the toast that offered it (opened at `shownAt`). Each record the delete changed goes
   * back to what it was, unless something has changed it since (then it is left as it is). A deleted item also comes back
   * to a day that has changed since, among what is there now (rules.itemBack). One that finds no place goes to Parked (Pedro,
   * 24 Dec 2026): a note under its category, other words to Unfiltered. {ok, restored, why} or {ok: false}; why: no place.
   */
  undo(token, shownAt, now = Date.now()) {
    if (!token?.changes || !inUndoWindow(shownAt, now)) return Promise.resolve({ ok: false, reason: "late" });
    const names = [...new Set([...token.changes.map((c) => c.store), "slotTypes", "tasks"])];
    return this._write(names, async (tx) => {
      let restored = 0, why;
      const last = (c) => Number(c.store === "tasks"); // a task looks at its day
      for (const c of [...token.changes].reverse().sort((a, b) => last(a) - last(b))) {
        const os = tx.objectStore(c.store);
        const cur = (await done(os.get(c.key))) ?? null;
        let back = c.before;
        if (!sameRecord(cur, c.after)) {
          const r = c.store === "days" && cur ? itemBack(cur, c.before, c.after) : { day: null };
          back = r.day;
          why = r.why ?? why;
          if (r.item && r.item.kind !== "task") {
            const { text } = r.item, title = clampText(text);
            tx.objectStore("tasks").put(applyOutcome(makePending(text, new Date(now)), { outcome: "unplaced", fields: { title } }));
            restored++;
          }
        } else if (c.store === "tasks" && names.includes("days") && back?.day && !taskItemOn(await done(tx.objectStore("days").get(back.day)), back.id)) {
          back = releaseTask({ ...back, status: "pulled" }, back.day, (await this._cats(tx)).live); // also a ticked one: done and on no day, it is on no screen
        }
        if (back) os.put(back);
        else if (c.before === null && sameRecord(cur, c.after)) os.delete(c.key);
        else continue;
        restored++;
      }
      return { ok: true, restored, ...(why ? { why } : {}) };
    });
  }

  // ---- Settings ----

  async _settings(tx) {
    return (await done(tx.objectStore(SETTINGS).get(SETTINGS))) ?? { apiKey: null, baseline: [] };
  }

  /** The baseline list (the key is read only through apiKey()). */
  baseline() {
    return this._read([SETTINGS], async (tx) => (await this._settings(tx)).baseline);
  }

  /** `about`: which change of the list this is, for the sentence of a refused one (app.js). `was`: the list that the page changed; what another tab wrote since stays (rules.mergeLabels). */
  setBaseline(list, about = null, was = null) {
    return this._write([SETTINGS], async (tx) => {
      const s = await this._settings(tx);
      s.baseline = labelsNow(s.baseline, was, list);
      tx.objectStore(SETTINGS).put(s, SETTINGS);
      return s.baseline;
    }, "change", about && ["setBaseline", ...about]);
  }

  apiKey() {
    return this._read([SETTINGS], async (tx) => (await this._settings(tx)).apiKey);
  }

  setApiKey(key) {
    return this._write([SETTINGS], async (tx) => {
      const s = await this._settings(tx);
      const k = String(key ?? "").trim();
      s.apiKey = k || null;
      tx.objectStore(SETTINGS).put(s, SETTINGS);
    }, "change", ["setApiKey"]);
  }

  // ---- Categories (S7, SPEC 3 and 10): the slot types ----

  /** Every category row, deleted ones included (rules.liveCategories gives the live ones in order). */
  slotTypes() {
    return this._read(["slotTypes"], (tx) => done(tx.objectStore("slotTypes").getAll()));
  }

  /** The live categories, in order. */
  async categories() {
    return liveCategories(await this.slotTypes());
  }

  /** The fixed items (formerly baked-in chips) of any live category (section 10: add, rename, remove, reorder). */
  setFixedItems(typeId, list, about = null, was = null) {
    return this._write(["slotTypes"], async (tx) => {
      const t = await done(tx.objectStore("slotTypes").get(typeId));
      if (!t || t.deleted) throw new Error(`${typeId} is not a category`);
      t.bakedIn = labelsNow(t.bakedIn, was, list);
      tx.objectStore("slotTypes").put(t);
      return t.bakedIn;
    }, "change", about && ["setFixedItems", typeId, ...about]);
  }

  /**
   * S7, rule 5 (review should-fix 1): Undo for a label removed in Settings, from the baseline list or a category's fixed
   * items. `token`: {kind: "baseline" | "fixed", id, before, after}, the lists around the removal. Within 6 s
   * the list goes back to `before`; when it has changed since, the label comes back among what is there now (rules.labelsBack).
   * {ok} or {ok: false, reason}.
   */
  undoLabels(token, shownAt, now = Date.now()) {
    if (!token || !inUndoWindow(shownAt, now)) return Promise.resolve({ ok: false, reason: "late" });
    const back = (now) => cleanLabels(sameRecord(now, token.after) ? token.before : labelsBack(now, token.before, token.after));
    if (token.kind === "baseline") {
      return this._write([SETTINGS], async (tx) => {
        const s = await this._settings(tx);
        tx.objectStore(SETTINGS).put({ ...s, baseline: back(s.baseline) }, SETTINGS);
        return { ok: true };
      });
    }
    return this._write(["slotTypes"], async (tx) => {
      const t = await done(tx.objectStore("slotTypes").get(token.id));
      if (!t || t.deleted) return { ok: false, reason: "changed" };
      tx.objectStore("slotTypes").put({ ...t, bakedIn: back(t.bakedIn) });
      return { ok: true };
    });
  }

  /** S1's name for setFixedItems (until S7 only personal and family had them). */
  setBakedIn(typeId, list) {
    return this.setFixedItems(typeId, list);
  }

  /** B1: a new category, after the last one; a generated id, never reused. {ok, category} or {ok: false, reason}. */
  addCategory(fields, makeId = newId) {
    return this._write(["slotTypes"], async (tx) => {
      const r = makeCategory(fields, await done(tx.objectStore("slotTypes").getAll()), makeId);
      if (!r.ok) return r;
      tx.objectStore("slotTypes").put(r.category);
      return r;
    }, "change", ["addCategory"]);
  }

  /** B1: rename, recolour or describe a live category. {ok, category} or {ok: false, reason}. */
  editCategory(id, changes) {
    return this._write(["slotTypes"], async (tx) => {
      const r = editCategory(await done(tx.objectStore("slotTypes").get(id)), changes);
      if (r.ok) tx.objectStore("slotTypes").put(r.category);
      return r;
    }, "change", ["editCategory", id, ...Object.keys(changes)]);
  }

  /** B1: reorder, one place up (-1) or down (+1) among the live categories. */
  moveCategory(id, dir) {
    return this._write(["slotTypes"], async (tx) => {
      const r = moveCategory(await done(tx.objectStore("slotTypes").getAll()), id, dir);
      if (r.ok) for (const t of r.changed) tx.objectStore("slotTypes").put(t);
      return { ok: r.ok, reason: r.reason };
    }, "change", ["moveCategory", id, dir]);
  }

  /**
   * B1: a category is deleted, in one transaction, refused for the last live one. It is kept, marked deleted, so its id
   * is never reused. Its parked tasks go to Unfiltered; today and later days drop its slot by 6.4's swap rules (pulled
   * tasks back, then to Unfiltered with the rest); past days keep the slot with its name and hue snapshotted. Returns
   * {ok, undo} (the token for store.undo) or {ok: false, reason}.
   */
  deleteCategory(id, today = localDateKey()) {
    return this._undoable(["slotTypes", "days", "tasks"], async (tx, w) => {
      const { all } = await this._cats(tx);
      const cat = all.find((t) => t.id === id);
      if (!cat || cat.deleted) return { ok: false, reason: "no-category" };
      if (!canDeleteCategory(all, id)) return { ok: false, reason: "last-category" };
      await w.put("slotTypes", { ...cat, deleted: true });
      const released = new Set();
      for (const day of await done(tx.objectStore("days").getAll())) {
        const r = dropCategory(day, cat, today);
        if (r.day === day) continue;
        await w.put("days", r.day);
        for (const t of r.release) released.add(t);
      }
      for (const t of await done(tx.objectStore("tasks").getAll())) {
        const out = t.slot === id && (t.status === "parked" || (t.status === "pulled" && released.has(t.id)));
        if (out) await w.put("tasks", { ...t, slot: null, status: "unplaced", day: null });
      }
      return { ok: true, category: cat };
    }, ["deleteCategory", id]);
  }

  // ---- Days ----

  day(date) {
    return this._read(["days"], (tx) => done(tx.objectStore("days").get(date)));
  }

  /** Writes a whole day, refused when it breaks section 5 or the cap (rules.dayError). {ok} or {ok: false, reason}. */
  putDay(day) {
    return this._write(["days", "slotTypes"], async (tx) => {
      const reason = dayError(day, (await this._cats(tx)).ids);
      if (reason) return { ok: false, reason };
      await done(tx.objectStore("days").put(day));
      return { ok: true };
    });
  }

  /**
   * Adds an item to a slot of a day: the only way in (section 1, rule 1). The cap itself is rules.addItem.
   * A `task` item also moves its task from parked to pulled (section 5), in the same transaction.
   * Returns {ok: true, item} or {ok: false, reason}.
   */
  addItem(date, type, item) {
    return this._write(["days", "tasks", "slotTypes"], async (tx) => {
      const day = await done(tx.objectStore("days").get(date));
      if (!day) return { ok: false, reason: "no-day" };
      if (item?.kind === "chip") {
        // 6.3 (S7): a chip item comes from that category's fixed items, for any category that has them.
        const t = await done(tx.objectStore("slotTypes").get(type));
        if (!t || !hasChips(t)) return { ok: false, reason: "no-chips" };
        if (!t.bakedIn.some((c) => c.id === item.chipId)) return { ok: false, reason: "no-such-chip" };
      }
      let task = null;
      if (item?.kind === "task") {
        task = await done(tx.objectStore("tasks").get(item.taskId));
        if (!task || task.status !== "parked" || task.slot !== type) return { ok: false, reason: "not-parked" };
        item = { ...item, text: task.title };
      }
      const r = addItemRule(day, type, item);
      if (!r.ok) return r;
      tx.objectStore("days").put(r.day);
      if (task) tx.objectStore("tasks").put({ ...task, status: "pulled", day: date });
      return { ok: true, item: r.item };
    }, "change", ["addItem", date, type, item?.kind, item?.chipId ?? item?.taskId ?? item?.text]);
  }

  // ---- Plan (sections 4 and 6): every move of a day, each in one transaction with the tasks it sends back ----

  /**
   * The day Plan shows for `date`. The first time an unplanned date is opened its default (section 4) is applied and
   * written at once (6.2), so later opens find it as it was left.
   */
  planDay(date) {
    return this._write(["days", SETTINGS, "slotTypes"], async (tx) => {
      const os = tx.objectStore("days");
      const have = await done(os.get(date));
      if (have) return have;
      // 7.4: the baseline snapshot is taken when the day is created. Section 4 (S7): a deleted category is skipped.
      const day = plannedDay(date, (await this._settings(tx)).baseline, (await this._cats(tx)).live);
      await done(os.put(day));
      return day;
    }, "day", ["planDay", date]);
  }

  /**
   * Applies one pure rule of section 6 to a stored day and writes the result, refused when dayError rejects it (the
   * cap holds for every whole-day write). The pulled tasks the rule lets go (`release`) go back to parked in the same
   * transaction. Returns {ok: true, day} or {ok: false, reason}.
   */
  _dayMove(date, rule, about) {
    return this._write(["days", "tasks", "slotTypes"], async (tx) => {
      const day = await done(tx.objectStore("days").get(date));
      if (!day) return { ok: false, reason: "no-day" };
      const { ids, live } = await this._cats(tx);
      const r = rule(day, live);
      if (!r.ok) return r;
      const reason = dayError(r.day, ids);
      if (reason) return { ok: false, reason };
      tx.objectStore("days").put(r.day);
      for (const id of r.release ?? []) {
        const back = releaseTask(await done(tx.objectStore("tasks").get(id)), date, live);
        if (back) tx.objectStore("tasks").put(back);
      }
      return { ok: true, day: r.day };
    }, "change", about);
  }

  /** Section 4: a chip re-applies its default; slots that leave are swaps (6.4). */
  setPreset(date, preset) {
    return this._dayMove(date, (d, live) => applyPreset(d, preset, live), ["setPreset", date, preset]);
  }

  /** 6.4 "+ Slot". */
  addSlot(date, type) {
    return this._dayMove(date, (d, live) => addSlot(d, type, live), ["addSlot", date, type]);
  }

  /** 6.4 "swap": pulled tasks back to parked, other items to the stash; a stashed type comes back with its items. */
  swapSlot(date, from, to) {
    return this._dayMove(date, (d, live) => swapSlot(d, from, to, live), ["swapSlot", date, from, to]);
  }

  /** 6.4 "Remove slot". */
  removeSlot(date, type) {
    return this._dayMove(date, (d) => removeSlot(d, type), ["removeSlot", date, type]);
  }

  /** 6.3: an item leaves its slot; a pulled task returns to parked. */
  removeItem(date, type, itemId) {
    return this._dayMove(date, (d) => removeItem(d, type, itemId), ["removeItem", date, type, itemId]);
  }

  /** 6.3: a typed item is edited; emptied, it is removed. */
  setItemText(date, type, itemId, text) {
    return this._dayMove(date, (d) => setItemText(d, type, itemId, text), ["setItemText", date, type, itemId]);
  }

  /** 6.2 "Save day": stamps savedAt. */
  saveDay(date, now = new Date()) {
    return this._dayMove(date, (d) => saveDay(d, now), ["saveDay", date]);
  }

  /**
   * 6.3 "+ person" (family): the name becomes a baked-in chip from now on and an included chip on this day, in one
   * transaction; refused (and nothing written) when the family slot is full. A name already in the list is reused.
   */
  addPerson(date, label) {
    const name = clampText(label, CHIP_MAX);
    if (!name) return Promise.resolve({ ok: false, reason: "empty" });
    return this._write(["days", "slotTypes"], async (tx) => {
      const day = await done(tx.objectStore("days").get(date));
      if (!day) return { ok: false, reason: "no-day" };
      const t = await done(tx.objectStore("slotTypes").get("family"));
      if (!t || t.deleted) return { ok: false, reason: "no-category" };
      let chip = t.bakedIn.find((c) => c.label.toLowerCase() === name.toLowerCase());
      const fresh = !chip;
      if (fresh) chip = { id: newId(), label: name };
      const r = addItemRule(day, "family", { kind: "chip", chipId: chip.id, text: chip.label });
      if (!r.ok) return r;
      if (fresh) tx.objectStore("slotTypes").put({ ...t, bakedIn: [...t.bakedIn, chip] });
      tx.objectStore("days").put(r.day);
      return { ok: true, item: r.item, chip };
    }, "change", ["addPerson", date, name]);
  }

  // ---- Today and history (section 7) ----

  /** Every stored day (history's "‹" looks for the nearest earlier planned one). */
  days() {
    return this._read(["days"], (tx) => done(tx.objectStore("days").getAll()));
  }

  /**
   * 7.4: the nearest date before `date` with a planned day, or null. Today asks at each drawing, so it reads back from
   * `date` and stops there; after a month with no plan the whole list is faster than one day at a time.
   */
  previousDay(date) {
    return this._read(["days", "slotTypes"], async (tx) => {
      const { live } = await this._cats(tx), days = tx.objectStore("days"), back = days.openCursor(null, "prev");
      let steps = 0;
      for (let c = await done(back); c; c = await done(back)) {
        if (previousDay([c.value], date, live)) return c.value.date;
        if (++steps > 30) return previousDay(await done(days.getAll()), date, live);
        if (c.key > date) c.continue(date); else c.continue();
      }
      return null;
    });
  }

  /**
   * 7.3: the date rollover. Every pulled task whose day has passed unticked goes back to parked (section 5), in one
   * transaction. Run on app open, when the app comes to the foreground and at local midnight. Returns the ids sent back.
   */
  rollover(today = localDateKey()) {
    return this._write(["days", "tasks", "slotTypes"], (tx) => this._rollover(tx, today), "own", ["rollover"]);
  }

  /** The rollover inside a transaction over days and tasks: each stale task to parked, its unticked item off its day. */
  async _rollover(tx, today) {
    const tasks = tx.objectStore("tasks");
    const days = tx.objectStore("days");
    const stale = staleTasks(await done(tasks.index("status").getAll("pulled")), today);
    const { live } = await this._cats(tx);
    for (const t of stale) {
      tasks.put(releaseTask(t, t.day, live)); // a deleted category's task goes to Unfiltered (review should-fix 3)
      const day = await done(days.get(t.day));
      const next = dropTaskItem(day, t.id);
      if (next !== day) days.put(next);
    }
    return stale.map((t) => t.id);
  }

  /**
   * Today shows `today` (7.1, 7.3, 7.4), in one transaction: the rollover runs; a date with no day gets its default
   * (as Plan would on first open) so its baseline chips can be ticked; and the first time a date is shown as today its
   * baseline snapshot is taken again from Settings, then never rewritten. Returns the day.
   */
  showToday(today = localDateKey()) {
    return this._write(["days", "tasks", SETTINGS, META, "slotTypes"], async (tx) => {
      await this._rollover(tx, today);
      const os = tx.objectStore("days");
      const meta = tx.objectStore(META);
      // First shown: later than any date shown before, so a clock moved backwards never retakes a snapshot (7.4).
      const last = (await done(meta.get(SHOWN)))?.date;
      const first = !last || today > last;
      let day = await done(os.get(today));
      if (!day) {
        day = plannedDay(today, (await this._settings(tx)).baseline, (await this._cats(tx)).live);
        os.put(day);
      } else if (first) {
        day = { ...day, baseline: baselineSnapshot((await this._settings(tx)).baseline, day.baseline) };
        os.put(day);
      }
      if (first) meta.put({ date: today }, SHOWN);
      return day;
    }, "own", ["showToday"]).then((day) => { this.stored(["rollover"]); return day; }); // it was done here too
  }

  /**
   * 7.2: an item is ticked or unticked, on today or a past day (7.4: ticks are the one change a past day takes). A task
   * item moves its task in the same transaction (section 5: pulled ⇄ done). Returns {ok, item} or {ok: false, reason}.
   * `on`: ticked or not, as the person saw it; another tab can have done it already. Without it the tick turns over.
   */
  tickItem(date, type, itemId, today = localDateKey(), on = null) {
    return this._write(["days", "tasks", "slotTypes"], async (tx) => {
      const day = await done(tx.objectStore("days").get(date));
      if (!day) return { ok: false, reason: "no-day" };
      if (date > today) return { ok: false, reason: "future" };
      const r = tickItem(day, type, itemId, on);
      if (!r.ok) return r;
      let next = r.day;
      if (r.item.kind === "task") {
        const task = orphanToUnfiltered(taskAfterTick(await done(tx.objectStore("tasks").get(r.item.taskId)), date, r.item.done, today), (await this._cats(tx)).live);
        if (task) tx.objectStore("tasks").put(task);
        // Unticked on a past day, the task goes back to parked (or Unfiltered) and its item leaves the day, as at the rollover.
        if (task?.status === "parked" || task?.status === "unplaced") next = dropTaskItem(next, r.item.taskId);
      }
      tx.objectStore("days").put(next);
      return { ok: true, item: r.item, dropped: next !== r.day };
    }, "change", ["tickItem", date, type, itemId]);
  }

  /** 7.2: a baseline chip of the day's snapshot is ticked or unticked (today or a past day). */
  tickBaseline(date, chipId, today = localDateKey(), on = null) {
    return this._write(["days"], async (tx) => {
      const day = await done(tx.objectStore("days").get(date));
      if (!day) return { ok: false, reason: "no-day" };
      if (date > today) return { ok: false, reason: "future" };
      const r = tickBaseline(day, chipId, on);
      if (!r.ok) return r;
      tx.objectStore("days").put(r.day);
      return { ok: true, chip: r.chip };
    }, "change", ["tickBaseline", date, chipId]);
  }

  // ---- Tasks ----

  tasks() {
    return this._read(["tasks"], (tx) => done(tx.objectStore("tasks").getAll()));
  }

  task(id) {
    return this._read(["tasks"], (tx) => done(tx.objectStore("tasks").get(id)));
  }

  putTask(task) {
    return this._write(["tasks"], (tx) => done(tx.objectStore("tasks").put({ ...task, title: clampText(task.title), error: task.error ?? null })));
  }

  // ---- Capture (section 8): every state move of a captured task, each in one transaction ----

  /**
   * spoken → pending: the transcript is saved before anything else happens to it (8.5). Returns the task. With `result`, an
   * outcome that is known before (8.6: the web preview), it is filed in the same write (8.4: "saved at once").
   * `id`: the one that the page gave the note when it left the sheet; the draft has it too, so nobody takes a stored note for one that is not.
   */
  capture(transcript, now = new Date(), result = null, id = newId()) {
    let t = makePending(transcript, now, () => id);
    if (!t.transcript) return Promise.reject(new Error("nothing to capture"));
    if (result) t = applyOutcome(t, result);
    return this._write(["tasks"], async (tx) => {
      await done(tx.objectStore("tasks").put(t));
      return t;
    }, "note");
  }

  /**
   * pending → parked, unplaced, or still pending, by the outcome of one parse (rules.applyOutcome). Returns the task
   * as stored, or null when it is no longer pending (undone, or filed by another trigger meanwhile).
   */
  file(id, result) {
    return this._write(["tasks", "slotTypes"], async (tx) => {
      const t = await done(tx.objectStore("tasks").get(id));
      if (!t || t.status !== "pending") return null;
      // S7: a category deleted while the note was in flight is not a place: it goes to Unfiltered.
      if (result.outcome === "placed" && !(await this._cats(tx)).live.includes(result.fields?.slot)) {
        result = { outcome: "unplaced", fields: { ...result.fields, slot: null } };
      }
      const next = applyOutcome(t, result);
      await done(tx.objectStore("tasks").put({ ...next, title: clampText(next.title) }));
      return next;
    }, "filing");
  }

  /** The pending tasks, oldest first (8.5's retry order). */
  async pending() {
    const all = await this._read(["tasks"], (tx) => done(tx.objectStore("tasks").index("status").getAll("pending")));
    return all.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  }

  /** "Move to": an unplaced or parked task goes under `slot`, or back to Unfiltered with null. Returns the task. */
  moveTo(id, slot) {
    return this._write(["tasks", "slotTypes"], async (tx) => {
      const t = await done(tx.objectStore("tasks").get(id));
      if (!t) return null;
      const next = moveTask(t, slot, (await this._cats(tx)).live);
      await done(tx.objectStore("tasks").put(next));
      return next;
    }, "change", ["moveTo", id]);
  }

  /**
   * Undo (rule 5): the only deletion in the app, refused once the toast that offered it (opened at `shownAt`) has
   * run out, and for a pulled or done task. Returns whether the task was deleted.
   */
  undoCapture(id, shownAt, now = Date.now()) {
    return this._write(["tasks"], async (tx) => {
      const t = await done(tx.objectStore("tasks").get(id));
      if (!canUndo(t, shownAt, now)) return false;
      await done(tx.objectStore("tasks").delete(id));
      return true;
    }, "change", ["undoCapture", id]);
  }

  // ---- Edit and delete any item or task (S7, B3, rule 5): each delete returns an Undo token ----

  /**
   * Edit an item of a day in place (any day, any kind; 80 characters; empty refused). A task item's task takes the same
   * title. Returns {ok, item} or {ok: false, reason}.
   */
  editItem(date, type, itemId, text) {
    return this._write(["days", "tasks"], async (tx) => {
      const day = await done(tx.objectStore("days").get(date));
      if (!day) return { ok: false, reason: "no-day" };
      const r = editItem(day, type, itemId, text);
      if (!r.ok) return r;
      tx.objectStore("days").put(r.day);
      if (r.item.kind === "task") {
        const t = await done(tx.objectStore("tasks").get(r.item.taskId));
        if (t) tx.objectStore("tasks").put({ ...t, title: r.item.text });
      }
      return { ok: true, item: r.item };
    }, "change", ["editItem", date, type, itemId]);
  }

  /** Delete an item from a day (any day, any kind). A task item's task is deleted too. {ok, undo} or {ok: false, reason}. */
  deleteItem(date, type, itemId) {
    return this._undoable(["days", "tasks"], async (tx, w) => {
      const day = await done(tx.objectStore("days").get(date));
      if (!day) return { ok: false, reason: "no-day" };
      const r = deleteItem(day, type, itemId);
      if (!r.ok) return r;
      await w.put("days", r.day);
      if (r.taskId) await w.del("tasks", r.taskId);
      return { ok: true, item: r.item };
    }, ["deleteItem", date, type, itemId]);
  }

  /** Edit a task's title (Parked, 9). A pulled or done task's item on its day takes the same words. {ok, task}. */
  editTask(id, text) {
    return this._write(["tasks", "days"], async (tx) => {
      const r = retitle(await done(tx.objectStore("tasks").get(id)), text);
      if (!r.ok) return r;
      tx.objectStore("tasks").put(r.task);
      if (r.task.day) {
        const day = await done(tx.objectStore("days").get(r.task.day));
        const on = taskItemOn(day, id);
        if (on) {
          const e = editItem(day, on.type, on.item.id, r.task.title);
          if (e.ok) tx.objectStore("days").put(e.day);
        }
      }
      return { ok: true, task: r.task };
    }, "change", ["editTask", id]);
  }

  /** Delete a task (any state); a pulled or done one leaves its day too. {ok, undo} or {ok: false, reason}. */
  deleteTask(id) {
    return this._undoable(["tasks", "days"], async (tx, w) => {
      const t = await done(tx.objectStore("tasks").get(id));
      if (!t) return { ok: false, reason: "no-task" };
      if (t.day) {
        const day = await done(tx.objectStore("days").get(t.day));
        const on = taskItemOn(day, id);
        if (on) await w.put("days", deleteItem(day, on.type, on.item.id).day);
      }
      await w.del("tasks", id);
      return { ok: true, task: t };
    }, ["deleteTask", id]);
  }

  // ---- Draft (section 5): words that are typed and not stored as a note, an item or a label yet. Not in a backup or an export ----

  /** Writes the draft of this page, whole; null when there are no such words. */
  keepDraft(draft) {
    return this._write([META], (tx) => {
      const meta = tx.objectStore(META);
      if (draft) meta.put(draft, this.draftKey); else meta.delete(this.draftKey);
    }, "draft");
  }

  /** The keys of the drafts that other pages wrote, the newest first. Whether such a page is still open, app.js knows. */
  drafts() {
    return this._read([META], async (tx) => {
      const meta = tx.objectStore(META), keys = await done(meta.getAllKeys()), rows = await done(meta.getAll());
      return keys.map((key, i) => ({ key: String(key), at: Number(rows[i]?.at) || 0 })).filter(({ key }) => key.startsWith(DRAFT) && key !== this.draftKey)
        .sort((a, b) => b.at - a.at).map(({ key }) => key);
    });
  }

  /** The draft of a page that is gone becomes the one of this page, in one write. Null when another page took it first. */
  takeDraft(key) {
    return this._write([META], async (tx) => {
      const meta = tx.objectStore(META), draft = (await done(meta.get(key))) ?? null;
      if (!draft) return null;
      meta.put(draft, this.draftKey);
      meta.delete(key);
      return draft;
    }, "draft");
  }

  // ---- Backup (section 5): export without the key, import replaces everything but the key ----

  async exportBackup(now = new Date()) {
    const snap = await this._read(STORES, async (tx) => ({
      settings: await this._settings(tx),
      slotTypes: await done(tx.objectStore("slotTypes").getAll()),
      days: await done(tx.objectStore("days").getAll()),
      tasks: await done(tx.objectStore("tasks").getAll()),
    }));
    return makeBackup(snap, now);
  }

  async exportJSON(now = new Date()) {
    return JSON.stringify(await this.exportBackup(now), null, 1);
  }

  /**
   * Section 10, "Copy export": the readable text of rules.exportText, from one read-only transaction. Only the
   * baseline list leaves the settings row, so the API key never reaches the text. Nothing is written.
   */
  async exportText(now = new Date()) {
    const snap = await this._read(["settings", "slotTypes", "days", "tasks"], async (tx) => ({
      baseline: (await this._settings(tx)).baseline ?? [],
      slotTypes: await done(tx.objectStore("slotTypes").getAll()),
      days: await done(tx.objectStore("days").getAll()),
      tasks: await done(tx.objectStore("tasks").getAll()),
    }));
    return exportText(snap, now);
  }

  /** Parses and validates a backup without touching the database. {ok, data} or {ok: false, reason}. */
  static check(textOrObject) {
    let b = textOrObject;
    if (typeof b === "string") {
      try {
        b = JSON.parse(b);
      } catch {
        return { ok: false, reason: "not JSON" };
      }
    }
    return readBackup(b);
  }

  /** Replaces everything except the API key with a checked backup (Store.check's data). */
  importChecked(data) {
    return this._write(STORES, async (tx) => {
      const s = await this._settings(tx);
      tx.objectStore(SETTINGS).put({ apiKey: s.apiKey ?? null, baseline: data.baseline }, SETTINGS);
      for (const name of ["slotTypes", "days", "tasks"]) {
        const os = tx.objectStore(name);
        await done(os.clear());
      }
      for (const t of data.slotTypes) tx.objectStore("slotTypes").put(t);
      for (const d of data.days) tx.objectStore("days").put(d);
      for (const t of data.tasks) tx.objectStore("tasks").put(t);
    }, "change", ["importChecked"]);
  }

  async importBackup(textOrObject) {
    const r = Store.check(textOrObject);
    if (!r.ok) return r;
    await this.importChecked(r.data);
    return { ok: true };
  }
}
