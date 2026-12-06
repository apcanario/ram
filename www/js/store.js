// ram store: the one module that reads and writes IndexedDB (docs/SPEC.md section 5).
// Database `ram`, stores meta, settings, slotTypes, days, tasks. The rules live in rules.js; the cap is rules.addItem.

import {
  SCHEMA_VERSION, seed, addItem as addItemRule, dayError, makeBackup, readBackup, cleanLabels, clampText, CHIP_TYPES,
  makePending, applyOutcome, moveTask, canUndo,
} from "./rules.js";

const META = "meta";
const SETTINGS = "settings";
const STORES = ["meta", "settings", "slotTypes", "days", "tasks"];

/**
 * One step per schema version: UPGRADE_STEPS[v](db, tx) takes a database at v-1 to v, inside onupgradeneeded.
 * Version 1 creates the five stores and seeds them from section 3. A v2 adds UPGRADE_STEPS[2] (and
 * rules.DATA_STEPS[2] for backups); nothing else changes.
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
    for (const t of s.slotTypes) tx.objectStore("slotTypes").put(t);
  },
};

const done = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const finished = (tx) =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error ?? new Error("transaction aborted"));
  });

/**
 * Opens (and creates or upgrades) the database. Tests pass a fake `idb` factory, and may pass their own steps and
 * version to exercise the migration mechanism.
 */
export function openStore({ idb = globalThis.indexedDB, name = "ram", version = SCHEMA_VERSION, steps = UPGRADE_STEPS } = {}) {
  return new Promise((resolve, reject) => {
    const req = idb.open(name, version);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      const tx = req.transaction;
      for (let v = e.oldVersion + 1; v <= e.newVersion; v++) {
        if (typeof steps[v] !== "function") throw new Error(`no upgrade step to version ${v}`);
        steps[v](db, tx);
        tx.objectStore(META).put({ schemaVersion: v }, META);
      }
    };
    req.onsuccess = () => resolve(new Store(req.result));
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("database blocked by another tab"));
  });
}

export class Store {
  constructor(db) {
    this.db = db;
  }

  close() {
    this.db.close();
  }

  async _read(names, fn) {
    const tx = this.db.transaction(names, "readonly");
    const out = await fn(tx);
    await finished(tx);
    return out;
  }

  async _write(names, fn) {
    const tx = this.db.transaction(names, "readwrite");
    const fin = finished(tx);
    let out;
    try {
      out = await fn(tx);
    } catch (err) {
      try { tx.abort(); } catch { /* already finished */ }
      await fin.catch(() => {});
      throw err;
    }
    await fin;
    return out;
  }

  meta() {
    return this._read([META], (tx) => done(tx.objectStore(META).get(META)));
  }

  // ---- Settings ----

  async _settings(tx) {
    return (await done(tx.objectStore(SETTINGS).get(SETTINGS))) ?? { apiKey: null, baseline: [] };
  }

  /** The baseline list (the key is read only through apiKey()). */
  baseline() {
    return this._read([SETTINGS], async (tx) => (await this._settings(tx)).baseline);
  }

  setBaseline(list) {
    return this._write([SETTINGS], async (tx) => {
      const s = await this._settings(tx);
      s.baseline = cleanLabels(list);
      tx.objectStore(SETTINGS).put(s, SETTINGS);
      return s.baseline;
    });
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
    });
  }

  // ---- Slot types ----

  slotTypes() {
    return this._read(["slotTypes"], (tx) => done(tx.objectStore("slotTypes").getAll()));
  }

  /** Baked-in chips of personal or family (section 10: add, rename, remove). */
  setBakedIn(typeId, list) {
    if (!CHIP_TYPES.includes(typeId)) return Promise.reject(new Error(`${typeId} has no baked-in chips`));
    return this._write(["slotTypes"], async (tx) => {
      const t = await done(tx.objectStore("slotTypes").get(typeId));
      t.bakedIn = cleanLabels(list);
      tx.objectStore("slotTypes").put(t);
      return t.bakedIn;
    });
  }

  // ---- Days ----

  day(date) {
    return this._read(["days"], (tx) => done(tx.objectStore("days").get(date)));
  }

  /** Writes a whole day, refused when it breaks section 5 or the cap (rules.dayError). {ok} or {ok: false, reason}. */
  putDay(day) {
    const reason = dayError(day);
    if (reason) return Promise.resolve({ ok: false, reason });
    return this._write(["days"], async (tx) => {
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
      if (item?.kind === "chip" && CHIP_TYPES.includes(type)) {
        // 6.3: a chip item comes from that type's baked-in list (rules.addItem refuses chips outside personal and family).
        const t = await done(tx.objectStore("slotTypes").get(type));
        if (t && !t.bakedIn.some((c) => c.id === item.chipId)) return { ok: false, reason: "no-such-chip" };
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
    });
  }

  // ---- Tasks ----

  tasks() {
    return this._read(["tasks"], (tx) => done(tx.objectStore("tasks").getAll()));
  }

  task(id) {
    return this._read(["tasks"], (tx) => done(tx.objectStore("tasks").get(id)));
  }

  putTask(task) {
    return this._write(["tasks"], (tx) => done(tx.objectStore("tasks").put({ ...task, title: clampText(task.title) })));
  }

  // ---- Capture (section 8): every state move of a captured task, each in one transaction ----

  /** spoken → pending: the transcript is saved before anything else happens to it (8.5). Returns the task. */
  capture(transcript, now = new Date()) {
    const t = makePending(transcript, now);
    if (!t.transcript) return Promise.reject(new Error("nothing to capture"));
    return this._write(["tasks"], async (tx) => {
      await done(tx.objectStore("tasks").put(t));
      return t;
    });
  }

  /**
   * pending → parked, unplaced, or still pending, by the outcome of one parse (rules.applyOutcome). Returns the task
   * as stored, or null when it is no longer pending (undone, or filed by another trigger meanwhile).
   */
  file(id, result) {
    return this._write(["tasks"], async (tx) => {
      const t = await done(tx.objectStore("tasks").get(id));
      if (!t || t.status !== "pending") return null;
      const next = applyOutcome(t, result);
      await done(tx.objectStore("tasks").put({ ...next, title: clampText(next.title) }));
      return next;
    });
  }

  /** The pending tasks, oldest first (8.5's retry order). */
  async pending() {
    const all = await this._read(["tasks"], (tx) => done(tx.objectStore("tasks").index("status").getAll("pending")));
    return all.sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0));
  }

  /** "Move to": an unplaced or parked task goes under `slot`, or back to Unfiltered with null. Returns the task. */
  moveTo(id, slot) {
    return this._write(["tasks"], async (tx) => {
      const t = await done(tx.objectStore("tasks").get(id));
      if (!t) return null;
      const next = moveTask(t, slot);
      await done(tx.objectStore("tasks").put(next));
      return next;
    });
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
    });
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
    });
  }

  async importBackup(textOrObject) {
    const r = Store.check(textOrObject);
    if (!r.ok) return r;
    await this.importChecked(r.data);
    return { ok: true };
  }
}
