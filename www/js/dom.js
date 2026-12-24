// ram · how the screens are drawn: el() makes an element, settle() puts a new drawing over the one that is there and keeps what stays
// (its focus, its place, the letters in a field), field() is a line of text that writes itself. No rule and no word of the app is here.

/** @type {(id: string) => any} an element of index.html: which kind it is, only the page knows */
export const $ = (id) => document.getElementById(id);

/** Listens on `e` with one function for each kind of event; settle() gives an element that stays the function of its new drawing. */
export function on(e, type, fn) {
  if (!e._on) e._on = {};
  if (!(type in e._on)) e.addEventListener(type, (ev) => e._on[type]?.(ev));
  e._on[type] = fn;
}

/** attrs: class, text, on<event>, key (what this element is, among its neighbours), my (what the app keeps with it), and attributes. */
export const el = (tag, attrs = {}, ...kids) => {
  const e = /** @type {any} */ (document.createElement(tag));
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k === "text") e.textContent = v;
    else if (k === "key") e._key = v;
    else if (k === "my") e._my = v;
    else if (k.startsWith("on")) on(e, k.slice(2), v);
    else if (v === true) e.setAttribute(k, "");
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...kids);
  return e;
};

// ---- A new drawing over the old one ----

const nameOf = (n) => (n.nodeType === 1 ? `${n.localName} ${n._key ?? (n.id || n.classList[0] || "")}` : `${n.nodeType}`);

/** `parent` gets `kids`. A kid that is there already (the same tag and key, id or first class) stays, and takes the new words, attributes and listeners. */
export function settle(parent, ...kids) {
  const old = new Map();
  for (const n of parent.childNodes) old.set(nameOf(n), [...(old.get(nameOf(n)) ?? []), n]);
  const next = kids.map((kid) => { const was = old.get(nameOf(kid))?.shift(); if (was) take(was, kid); return was ?? kid; });
  for (const left of old.values()) for (const n of left) {
    // a field that goes with words that are not stored writes them first: the disk can have room again
    if (n.nodeType === 1) for (const f of [n, ...n.querySelectorAll("input")]) if (f._save && f.value.trim() && f.value !== f._saved) f._on.change?.({ currentTarget: f });
    n.remove();
  }
  let at = parent.firstChild;
  for (const n of next) {
    // the one with the focus never moves, for a move would take the focus: the others go round it
    if (n !== at && n.parentNode === parent && n.contains(document.activeElement)) while (at !== n) { const after = at.nextSibling; parent.append(at); at = after; }
    if (n === at) at = at.nextSibling; else parent.insertBefore(n, at);
  }
}

/** The element `e` stays and becomes what `now` says. */
function take(e, now) {
  if (e._queue) return; // a list with writes under way draws itself at their end
  if (e.nodeType !== 1) { if (e.data !== now.data) e.data = now.data; return; }
  for (const a of [...e.attributes]) if (!now.hasAttribute(a.name)) e.removeAttribute(a.name);
  for (const a of now.attributes) if (e.getAttribute(a.name) !== a.value) e.setAttribute(a.name, a.value);
  if (now._my) e._my = now._my;
  for (const k of Object.keys(e._on ?? {})) if (!now._on?.[k]) delete e._on[k];
  for (const [k, fn] of Object.entries(now._on ?? {})) on(e, k, fn);
  settle(e, ...now.childNodes);
  if (e.localName === "select") e.value = now.value;
  else if (e.localName === "input") {
    if (now._saved || !e._saved) e._save = now._save; // an empty field that has written words by now goes on with them
    // a field in the hand of a person, one with words that are not stored, and one with words that came after this drawing was begun, keep their words
    const fresh = now._isNew?.(e) ?? (e._save && e.value !== e._saved);
    const held = e === document.activeElement && (!e._save || e.value.trim() === now.value);
    // while its write is under way the store can still have the old words
    if (!held && !fresh && !e._writing && !((e._at ?? 0) > drawnAt)) { e.value = now.value; e._saved = now._saved; }
  }
}

let clock = 0; // counts the writes of the fields
let drawnAt = 0; // the count when the drawing that is under way began to read
export const beginDrawing = () => { drawnAt = clock; };

// ---- Fields ----

/**
 * A line of text. save(words, field) writes them. It is called by put(): when the field changes (Enter, the step away), with `pause`
 * also that many ms after the last letter (words only: an empty field is no change until the step away), and by putAll().
 */
export function field(attrs, value, save, { pause = 0, changed = /** @type {(p: any, f?: any) => any} */ ((p) => p) } = {}) {
  const f = el("input", { type: "text", ...attrs,
    onchange: (e) => changed(put(e.currentTarget), e.currentTarget), onkeydown: (e) => { if (e.key === "Enter") e.currentTarget.blur(); },
    ...(pause ? { oninput: (e) => { const g = e.currentTarget; clearTimeout(g._timer); g._timer = setTimeout(() => { if (g.value.trim()) put(g); }, pause); } } : {}) });
  f.value = f._saved = value;
  f._save = save;
  return f;
}

/** What a field was refused and has stored now, perhaps with newer words: the app hears which change that was. */
export const later = { stored: /** @type {(about: any) => void} */ (() => {}) };

/** Writes what is new in the field, after the write that is under way. Null when there is nothing new. A write that fails leaves the words new. */
export function put(f) {
  clearTimeout(f._timer);
  if (f.value === f._saved) return f._writing ?? null;
  const words = f.value, was = f._saved, write = () => f._save(words, f);
  f._saved = words;
  f._at = ++clock;
  const all = f._writing ? f._writing.then(write, write) : write();
  const mine = Promise.resolve(all).then(
    (r) => {
      if (f._writing === mine) f._writing = null;
      if (r?.ok !== false) for (const about of f._refused?.splice(0) ?? []) later.stored(about);
      else if (words.trim() && r.reason !== "duplicate" && f._saved === words) f._saved = was; // there is no place for the words: they are still new
      return r;
    },
    (err) => {
      if (f._writing === mine) f._writing = null;
      if (f._saved === words) f._saved = was;
      if (err?.refused) (f._refused ??= []).push(err.about);
      throw err;
    },
  );
  f._writing = mine;
  return mine;
}

/** Writes every field in `root`; with `away` not one that is empty now, for it can be in the middle. True when the store has all the words. */
export async function putAll(root, away = false) {
  const fields = /** @type {any[]} */ ([...root.querySelectorAll("input")]).filter((f) => f._save && !(away && !f.value.trim()));
  const got = await Promise.allSettled(fields.map(put));
  return got.every((g, i) => g.status === "fulfilled" && !(g.value?.ok === false && fields[i].value.trim() && fields[i].value !== fields[i]._saved));
}
