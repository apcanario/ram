// ram · filing a capture (docs/SPEC.md 8.4, 8.5, 8.6): what happens to a transcript after Stop or Park, and the
// retries of pending tasks. Every state move is a store.js call; every rule (validation, outcomes, attempts) is in
// rules.js. This module decides only which move and which toast. No DOM: app.js draws the toasts it is handed.

import { localDateKey, slotName } from "./rules.js";
import { parseNote } from "./haiku.js";

/**
 * deps: {store, native(): bool, online(): bool, fetchFn, toast(t), now(): Date}
 * A toast handed to `toast` is one of:
 *   {kind: "parked", task, text}    "Parked in {slot} · Undo", 6 s, Undo deletes (rule 5)
 *   {kind: "couldnt", task, text}   "Couldn't place this", the title and a slot dropdown, stays (8.4)
 *   {kind: "saved", task, text}     "Saved · files when online", 6 s, Undo deletes (8.5)
 *   {kind: "key", text}             "API key rejected · check Settings", 6 s (8.5)
 * @param {any} deps
 */
export function makeFiler({ store, native, online, fetchFn = (...a) => /** @type {any} */ (globalThis).fetch(...a), toast = () => {}, now = () => new Date() }) {
  const busy = new Set(); // task ids with a parse in flight, so a retry trigger never sends the same note twice

  let types = null; // the categories as the last parse saw them, for the toast's name
  const parkedToast = (task) => ({ kind: "parked", task, text: `Parked in ${slotName(task.slot, types ?? undefined)} · Undo` });
  const couldntToast = (task) => ({ kind: "couldnt", task, text: "Couldn't place this" });
  const savedToast = (task) => ({ kind: "saved", task, text: "Saved · files when online" });
  const keyToast = () => ({ kind: "key", text: "API key rejected · check Settings" });

  async function parseOnce(task, key, what = undefined) {
    busy.add(task.id);
    try {
      types = await store.slotTypes();
      const result = await parseNote({ key, transcript: task.transcript, today: localDateKey(now()), slotTypes: types, fetchFn });
      return { result, next: await store.file(task.id, result, what) };
    } finally {
      busy.delete(task.id);
    }
  }

  /** A new transcript (spoken or typed). Saves it, files it, shows one toast. Returns the task as it ended. */
  async function capture(transcript) {
    const task = await store.capture(transcript, now()).catch((err) => { throw Object.assign(err, { unsaved: true }); }); // the words are nowhere yet: app.js shows them again
    // 8.6: the web preview never calls the API; 8.4: no key set is "could not place".
    if (!native()) return unplace(task);
    const key = await store.apiKey();
    if (!key) return unplace(task);
    // Offline: saved as pending without spending an attempt; it is sent when the network is back (8.5).
    if (!online()) {
      toast(savedToast(task));
      return task;
    }
    const { result, next } = await parseOnce(task, key);
    if (!next) return null; // undone meanwhile
    if (result.outcome === "placed") toast(parkedToast(next));
    else if (next.status === "unplaced" && result.silent) { /* any other 4xx: to Unfiltered silently, its error kept (8.5) */ }
    else if (next.status === "unplaced") toast(couldntToast(next));
    else if (result.outcome === "rejected") toast(keyToast());
    else toast(savedToast(next)); // network, timeout, 429, 5xx
    return next;
  }

  async function unplace(task) {
    const next = await store.file(task.id, { outcome: "unplaced", fields: { title: task.title, slot: null, who: null, why: null, due: null } });
    toast(couldntToast(next));
    return next;
  }

  /**
   * 8.5's retry, on app open and on the `online` event: each pending task once, oldest first. Filing is silent
   * (nothing is surfaced unasked); the one toast is a rejected key, and then the rest wait for the next trigger.
   */
  async function retry() {
    if (!native() || !online()) return;
    const key = await store.apiKey();
    for (const task of await store.pending()) {
      if (busy.has(task.id)) continue;
      if (!key) {
        await store.file(task.id, { outcome: "unplaced", fields: { title: task.title, slot: null, who: null, why: null, due: null } }, "own");
        continue;
      }
      const { result } = await parseOnce(task, key, "own");
      if (result.outcome === "rejected") {
        toast(keyToast());
        return;
      }
    }
  }

  return { capture, retry };
}
