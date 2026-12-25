// Runs in the page before the app. It holds time and chance still, and writes down what the app does with the phone.
// The app is not changed: what it calls (clock, ids, network, speech, clipboard, the question of the browser) is replaced under it.
// Time moves only in __still.run(ms): Date, performance.now, timers, animation frames, and each CSS transition and animation.
// The database is the true one of the browser: run() waits in real time until no transaction is open, and then goes on.
// From apcanario/rdr tests/front/still.js, commit db0bd61 (first in apcanario/esc). The database, the phone and "what the app is in" are ram's own.
(() => {
  const frame = window.requestAnimationFrame.bind(window), later = window.setTimeout.bind(window);
  let t = 0, ids = 0, uuid = 900;
  const epoch = window.__now, queue = new Map(), log = [], Real = Date;
  const say = (kind, what) => log.push([kind, what]);
  const add = (fn, at, every, args) => { queue.set(++ids, { fn, at, every, args }); return ids; };
  const wait = (ms) => Math.max(1, Number(ms) || 0);
  window.setTimeout = (fn, ms, ...args) => add(fn, t + wait(ms), 0, args);
  window.setInterval = (fn, ms, ...args) => add(fn, t + wait(ms), wait(ms), args);
  window.requestAnimationFrame = (fn) => add(fn, (Math.floor(t / 16) + 1) * 16, 0);
  window.clearTimeout = window.clearInterval = window.cancelAnimationFrame = (id) => { queue.delete(id); };
  window.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [epoch + t])); } static now() { return epoch + t; } };
  performance.now = () => t;
  Object.defineProperty(crypto, "randomUUID", { value: () => `new-${++uuid}`, configurable: true });

  // ---- the database: how many opens and transactions are under way ----
  let open = 0;
  const begin = () => { open++; let on = true; return () => { if (on) { on = false; open--; } }; };
  const F = IDBFactory.prototype, D = IDBDatabase.prototype, realOpen = F.open, realTx = D.transaction;
  F.open = function (...a) {
    if (window.__broken === "no database") throw new DOMException("The operation is insecure.", "SecurityError");
    const q = realOpen.apply(this, a), end = begin();
    for (const e of ["success", "error", "blocked"]) q.addEventListener(e, end);
    return q;
  };
  D.transaction = function (...a) {
    const x = realTx.apply(this, a), end = begin();
    for (const e of ["complete", "abort"]) x.addEventListener(e, end);
    if (window.__broken === "full" && a[1] === "readwrite") { const os = x.objectStore.bind(x); x.objectStore = (n) => { const s = os(n), put = s.put.bind(s); s.put = (...v) => { const q = put(...v); q.addEventListener("success", () => { try { x.abort(); } catch { /* the first put did it */ } }); return q; }; return s; }; }
    return x;
  };
  const turns = [], bell = new MessageChannel(); bell.port1.onmessage = () => turns.shift()?.(); // a task of the browser, with no wait: a timer of 0 ms waits 4
  const task = () => new Promise((ok) => { turns.push(ok); bell.port2.postMessage(0); });
  /** Until the database is at rest and what waits for it has run. */
  async function quiet() {
    for (let calm = 0, n = 0; calm < 2; n++) { if (n > 4000) throw new Error("the database is never at rest"); for (let i = 0; i < 12; i++) await null; await (n < 50 ? task() : new Promise((ok) => later(ok, 1))); calm = open ? 0 : calm + 1; }
  }

  // ---- the phone ----
  const answers = [];
  Object.defineProperty(Navigator.prototype, "onLine", { get: () => !window.__offline, configurable: true });
  Object.defineProperty(Navigator.prototype, "storage", { value: { persist: async () => { say("asks", "to keep the data"); return true; } }, configurable: true });
  Object.defineProperty(Navigator.prototype, "clipboard", { configurable: true, value: {
    writeText: async (x) => { if (window.__broken === "clipboard") throw new Error("no clipboard"); window.__clip = x; say("copies", x); },
    readText: async () => { if (window.__broken === "clipboard") throw new Error("no clipboard"); return window.__clip ?? ""; } } });
  document.execCommand = (what) => { say("asks", `the old way to ${what}`); return false; };
  window.confirm = (x) => { say("asks", `${x} It is told ${window.__no ? "no" : "yes"}`); return !window.__no; };
  window.fetch = (url, how) => new Promise((ok, no) => {
    say("sends", `${how.method} ${url} ${Object.entries(how.headers).map((h) => h.join(": ")).join(", ")} ${how.body}`);
    const a = answers.shift() ?? { status: "network" };
    how.signal?.addEventListener("abort", () => no(new DOMException("stopped", "AbortError")));
    if (a.status === "timeout") return;
    window.setTimeout(() => (a.status === "network" ? no(new TypeError("Failed to fetch")) : ok({ status: a.status, json: async () => a.body })), a.ms ?? 300);
  });
  if (window.__speech) {
    window.webkitSpeechRecognition = class {
      start() { say("speech", `starts, ${this.lang}`); window.__ear = this; this.heard = []; }
      stop() { say("speech", "stops"); window.setTimeout(() => this.onend?.(), 20); }
      abort() { say("speech", "is cut"); }
    };
  }
  else for (const k of ["webkitSpeechRecognition", "SpeechRecognition"]) Object.defineProperty(window, k, { value: undefined, configurable: true, writable: true }); // the true one of Chromium answers on real time: a chance
  if (window.__native) {
    const on = {}; window.__app = on;
    window.Capacitor = { isNativePlatform: () => true, Plugins: { App: { addListener: (k, fn) => { (on[k] ??= []).push(fn); return { remove: async () => {} }; }, getLaunchUrl: async () => (window.__launch ? { url: window.__launch } : {}) },
      ...(window.__speech ? { SpeechRecognition: { available: async () => ({ available: true }), checkPermissions: async () => ({ speechRecognition: window.__speech }), requestPermissions: async () => ({ speechRecognition: window.__speech }),
        start: async (o) => { say("speech", `starts ${JSON.stringify(o)}`); }, stop: async () => { say("speech", "stops"); }, isListening: async () => ({ listening: true }), addListener: (k, fn) => { (on[k] ??= []).push(fn); return { remove: async () => {} }; } } } : {}) } };
  }

  // ---- names: the id, or the place under the nearest id. A part that moves gets its old name in known.json ----
  const over = window.__names ?? {}, by = new Map();
  function bind() { by.clear(); for (const [old, now] of Object.entries(over)) { const el = now && document.querySelector(now); if (el) by.set(el, old); } }
  function name(el) {
    if (by.has(el)) return by.get(el);
    if (el === document.documentElement || el === document.body) return el.localName;
    const own = el.id ? `#${el.id}` : el.parentElement ? `${name(el.parentElement)}/${[...el.parentElement.children].indexOf(el)}` : el.localName;
    return own in over ? `new ${own}` : own;
  }

  // ---- motion: each transition and animation stands at the time that run() gives it ----
  const seen = new Map();
  const words = (a) => { const e = a.effect, x = e.getTiming(); return `${name(e.target)}${e.pseudoElement ?? ""} ${a.transitionProperty ?? a.animationName} ${Math.round(x.duration)}ms${x.delay ? ` after ${x.delay}ms` : ""} ${x.easing}`; };
  function adopt() { for (const a of document.getAnimations()) if (!seen.has(a)) { a.pause(); a.currentTime = 0; seen.set(a, 0); say("motion", words(a)); } }
  function move(ms) { for (const [a, at] of [...seen]) { const end = a.effect ? a.effect.getComputedTiming().endTime : 0;
    if (a.playState === "idle" || a.playState === "finished") seen.delete(a);
    else if (at + ms >= end) { seen.delete(a); a.finish(); } else { seen.set(a, at + ms); a.currentTime = at + ms; } } }
  async function timers(ms) {
    const end = t + ms;
    for (;;) {
      let id, next; for (const [k, v] of queue) if (v.at <= end && (!next || v.at < next.at)) { id = k; next = v; }
      if (!next) break;
      t = Math.max(t, next.at); if (next.every) next.at += next.every; else queue.delete(id);
      next.fn(...(next.args ?? [t])); await quiet();
    }
    t = end;
  }
  async function run(ms) {
    await quiet(); adopt();
    for (let left = ms; left > 0;) { // in small steps while something moves, so that it has its right age; else to the next timer
      const due = Math.min(...[...queue.values()].map((v) => v.at)) - t, step = Math.min(left, seen.size ? 20 : Math.max(1, due)); await timers(step); move(step); adopt(); left -= step; }
  }

  // ---- what a page looks like: every computed value of every element, its box, its words ----
  const PSEUDO = ["::before", "::after", "::marker", "::placeholder"];
  const SKIP = /^(--.*|frame-sizing|margin-trim|position-visibility|text-decoration-inset|background-blend-mode)$/; // --c shows in the colour that it makes; the others another Chromium writes in other words
  // What joins an element to the library (www/lib): no person meets it. A button that is off with aria-disabled is told as one with `disabled`: it is off for a person too.
  const WIRES = /^(data-(part|el|at|step|value|controlled|show|hold)=.*|aria-disabled=false|role=none|closedby=none)$/;
  let list;
  function look() { // a style is a list of numbers in `values`; equal styles are one row of `styles`
    const values = new Map(), styles = new Map(), at = (map, v) => { if (!map.has(v)) map.set(v, map.size); return map.get(v); };
    const all = (s) => at(styles, list.map((p) => at(values, s.getPropertyValue(p).replace(/^none(, none)+$/, "none"))).join());
    bind(); list ??= [...getComputedStyle(document.body)].filter((p) => !SKIP.test(p)).sort();
    const out = {};
    for (const el of [document.documentElement, document.body, ...document.body.querySelectorAll("*:not(script)")]) {
      if (el.closest("[hidden]") && !el.hidden) continue; // inside a part that is not there: only the part itself is written down
      const s = getComputedStyle(el), r = el.getBoundingClientRect(), key = name(el);
      const marks = [...el.attributes].filter((a) => !["style", "class", "id"].includes(a.name) && !WIRES.test(`${a.name}=${a.value}`)).map((a) => (a.name === "aria-disabled" ? "disabled=" : `${a.name}=${a.value}`)).sort().join(" ");
      out[key] = { tag: el.localName, style: all(s), box: [r.x, r.y, r.width, r.height, el.scrollTop, el.scrollHeight].map((v) => +v.toFixed(3)).join(" "),
        text: [[...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).join("|"), "value" in el && el.localName !== "button" ? `value "${el.value}"` : "", marks].join(" ; ") };
      for (const p of PSEUDO) {
        if (p === "::marker" && s.display !== "list-item") continue; if (p === "::placeholder" && !el.placeholder) continue;
        const q = getComputedStyle(el, p); if (/before|after/.test(p) && q.content === "none") continue;
        out[key + p] = { tag: p, style: all(q), box: "", text: q.content };
      }
    }
    const head = [`title ${document.title}`, `lang ${document.documentElement.lang}`, ...[...document.querySelectorAll("meta[name]")].map((m) => `${m.name} ${m.content}`)].join(" | ");
    return { list, values: [...values.keys()], styles: [...styles.keys()], out, head };
  }

  // ---- what the app is in, in the words of a person ----
  const LAYERS = ["confirm", "act", "settings", "capture", "picker", "focus", "slot"];
  const visible = (el) => el.checkVisibility({ visibilityProperty: true });
  function state() {
    bind();
    const out = {}, a = document.activeElement, lines = [];
    out.tab = [...document.querySelectorAll("[role=tab]")].filter((b) => b.getAttribute("aria-selected") === "true").map((b) => b.textContent).join(" + ");
    out.over = LAYERS.filter((id) => !document.getElementById(id)?.hidden).join(" + ") || "-";
    // in the order of the page as it is written: the message, Edit and Delete, and the confirm can stand in the sheet on top
    const turn = (el) => [["body > p, main", 0], ["#toast", 1], ["#act", 3], ["#confirm", 4]].find(([q]) => el.closest(q))?.[1] ?? 2;
    for (const el of [...document.body.querySelectorAll("*:not(script):not(option):not(svg):not(path)")].sort((x, y) => turn(x) - turn(y))) {
      if (!visible(el)) continue;
      const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data.trim()).filter(Boolean).join(" ");
      const field = ["input", "textarea", "select"].includes(el.localName);
      if (!own && !field && el.localName !== "button") continue;
      const is = [field ? `holds "${el.value}"` : "", el.getAttribute("aria-label") ? `(${el.getAttribute("aria-label")})` : "", el.getAttribute("aria-pressed") === "true" ? "pressed" : "", el.getAttribute("aria-expanded") === "true" ? "open" : "", el.disabled || el.getAttribute("aria-disabled") === "true" ? "off" : "", el.classList.contains("done") ? "crossed" : "", el.classList.contains("taken") ? "taken" : ""].filter(Boolean);
      lines.push([own, ...is].filter(Boolean).join(" ") || el.localName);
    }
    out.at = [...document.querySelectorAll(".view, .sheet, .day-tile")].filter((v) => visible(v) && v.scrollTop).map((v) => `${name(v)} ${Math.round(v.scrollTop)}`).join(", ") || "the top";
    out.focus = a && a !== document.body ? `${name(a)} "${(a.getAttribute("aria-label") ?? a.textContent).trim().replace(/\s+/g, " ").slice(0, 40)}"${a.matches(":focus-visible") ? " (ring)" : ""}` : "nothing";
    if (document.body.dataset.busy) out.busy = "yes";
    return { out, lines };
  }
  // ---- what is stored: read from the database itself, on a connection of its own ----
  let mine = null;
  async function stored() {
    if (window.__broken === "no database") return {};
    if (!mine) { if (!(await indexedDB.databases()).some((d) => d.name === "ram")) return {}; const q = realOpen.call(indexedDB, "ram"); mine = await new Promise((ok, no) => { q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }); mine.onversionchange = () => { mine.close(); mine = null; }; }
    const names = [...mine.objectStoreNames], out = {}; if (!names.length) return out;
    const x = realTx.call(mine, names), got = (q) => new Promise((ok) => { q.onsuccess = () => ok(q.result); });
    for (const n of names) { const keys = await got(x.objectStore(n).getAllKeys()), rows = await got(x.objectStore(n).getAll()); keys.forEach((k, i) => { out[`${n} ${String(k).replace(/^draft .*/, "draft")}`] = rows[i]; /* the draft of this page: its key is chance */ }); }
    return out;
  }

  const front = (on) => { Object.defineProperty(document, "hidden", { value: !on, configurable: true }); Object.defineProperty(document, "visibilityState", { value: on ? "visible" : "hidden", configurable: true }); document.dispatchEvent(new Event("visibilitychange", { bubbles: true })); };
  window.__still = { run, look, state, stored, front, answers, jump: (ms) => { t += ms; }, name: (el) => (bind(), name(el)), frames: () => new Promise((ok) => frame(() => frame(ok))), log: () => log.splice(0) };
  addEventListener("error", (e) => say("error", e.message)); addEventListener("unhandledrejection", (e) => say("error", `nobody catches: ${e.reason?.name}: ${e.reason?.message}`));
})();
