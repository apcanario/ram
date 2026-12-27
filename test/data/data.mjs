// The proof of the data: what the store does with a database of each old version, a cut-off write, two tabs, a full disk, a blocked open.
//   node test/data/data.mjs                    the check: the code of this folder against record/
//   node test/data/data.mjs plant              planted faults of the store: each one must be found
//   node test/data/data.mjs write <commit>     makes the record again, from a commit of main (never to make a red check green)
//   node test/data/data.mjs meant              writes meant/: the scenes that a change of this row makes different, as they are now. Each line that differs from the
//                                              record, and each new scene, needs a rule in known.json with its reason, or the command and the check fail
//   node test/data/data.mjs fixtures           makes fixtures/ again: each old database is written by the code of its own time
//   --only a,b   scenes whose name begins with a or b
// The record is what the app of `record/commit.txt` does, also where that is not good: known.md names those faults.
// Each scene runs in a Chromium of its own database. A scene of the group "hand" is written by one code and read by the other.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { launch, launchIn } from "../browser.mjs";
import { PLANTS } from "./plants.mjs";

const HERE = fileURLToPath(new URL(".", import.meta.url)), ROOT = resolve(HERE, "../..");
const FIRST = "57fc4eda8c31dc5ae9a65818e03ddbe4d9e3535a"; // S1: the first code that wrote version 1
const LAST = "7474780d6da787cbd4407eabe68027a6693e8802"; // S5: the last code that wrote version 1 (S6 did not touch the store)
const args = process.argv.slice(2), at = args.indexOf("--only"), only = at < 0 ? null : args.splice(at, 2)[1].split(",");
const [command = "check", from] = args;
const read = (f) => readFileSync(join(HERE, f), "utf8");
const FIXTURES = ["v1-new", "v1-first", "v1-last", "v1-odd", "v2", "v2-odd"];

// ---- the code: this folder, or a commit ----
const git = (...a) => execFileSync("git", a, { cwd: ROOT, stdio: ["ignore", "pipe", "ignore"], maxBuffer: 1 << 26 });
const here = (commit) => { try { git("cat-file", "-e", `${commit}^{commit}`); } catch { git("fetch", "--depth=1", "origin", commit); } }; // a shallow clone (the nightly run)
function code(source, plant = {}) {
  if (source !== "now") here(source);
  return (file) => {
    const body = source === "now" ? readFileSync(join(ROOT, "www", file)) : git("show", `${source}:www/${file}`);
    if (!plant[file]) return body;
    const text = body.toString(), next = plant[file](text);
    if (next === text) throw new Error(`the plant in ${file} changes nothing`);
    return Buffer.from(next);
  };
}
/** /now/…, /old/…: www/ of each code; /parts.js; /blank: a page with nothing in it. */
async function serve(codes) {
  const kept = new Map();
  const server = createServer((q, r) => {
    const path = new URL(q.url, "http://x").pathname.slice(1);
    try {
      if (path === "blank") { r.writeHead(200, { "content-type": "text/html" }); return r.end("<!doctype html><title>data</title>"); }
      if (!kept.has(path)) kept.set(path, path === "parts.js" ? readFileSync(join(HERE, "parts.js")) : codes[path.split("/")[0]](path.slice(path.indexOf("/") + 1)));
      r.writeHead(200, { "content-type": extname(path) === ".js" ? "text/javascript" : "application/octet-stream" });
      r.end(kept.get(path));
    } catch { r.writeHead(404).end(); }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() };
}

// ---- in the page: `T` holds what a scene needs ----
const IN_PAGE = `
  window.T = {};
  T.ready = Promise.all([import("/parts.js"), import("/W/js/store.js"), import("/W/js/rules.js"), import("/R/js/store.js")]).then(([p, w, rules, r]) => {
    Object.assign(T, p, { rules, writer: w, reader: r, NAME: "ram", NOON: new Date("2026-12-09T12:00:00.000Z") });
    T.free = p.hold(500);
    T.open = (what) => Promise.race([T.said(T.writer.openStore(what).then((s) => { s.close(); return "a store"; })), new Promise((ok) => setTimeout(ok, 5000, "never answers"))]);
    T.text = async () => T.tell(await T.dump(indexedDB, T.NAME));
    T.put = (f) => T.load(indexedDB, T.NAME, f);
    T.exports = async (s) => "the backup\\n" + await s.exportJSON(T.NOON) + "\\nthe export\\n" + await s.exportText(T.NOON);
    // holds the transaction of the write that is under way: it asks again and again, so the browser never ends it
    T.stall = (after, method = "put") => { let n = 0; const real = IDBObjectStore.prototype[method]; IDBObjectStore.prototype[method] = function (...a) {
      const q = real.apply(this, a); if (++n === after) { const os = this, on = () => { os.count().onsuccess = on; }; on(); window.stalled = true; } return n > after ? { set onsuccess(f) {}, set onerror(f) {} } : q; }; };
    T.breakAt = (method, nth, how, on = IDBObjectStore) => { let n = 0; const real = on.prototype[method]; on.prototype[method] = function (...a) { if (++n === nth) return how.call(this, real, a); return real.apply(this, a); }; return () => { on.prototype[method] = real; }; };
  });`;

/** Each scene: name, and go(tools) that gives the text of the record. */
const SCENES = [];
const scene = (name, go, more = {}) => SCENES.push({ name, go, ...more });

// one page, one function in it
const simple = (name, fn, arg, more) => scene(name, async ({ page }) => (await page()).evaluate(fn, arg), more);

simple("open: no database", async () => {
  const s = await T.writer.openStore(); s.close();
  return T.text();
});
for (const f of FIXTURES) {
  const fixture = () => JSON.parse(read(`fixtures/${f}.json`));
  scene(`open: ${f}`, async ({ page }) => (await page()).evaluate(async (fx) => {
    await T.put(fx); const before = await T.text();
    const s = await T.writer.openStore(); s.close(); const once = await T.text();
    const r = await T.reader.openStore(); const out = await T.exports(r); r.close(); const twice = await T.text();
    return `before\n${before}\n\nafter the first open\n${once}\n\nafter the second open, and an export: ${twice === once ? "the same" : `other\n${twice}`}\n\n${out}`;
  }, fixture()), { hand: true });
  // the same database, then every method of the store on it: what each gives, and what is left
  scene(`use: ${f}`, async ({ page }) => (await page()).evaluate(async (fx) => {
    await T.put(fx); const s = await T.writer.openStore(), out = await T.life(s, T.rules, 7); s.close();
    const r = await T.reader.openStore(), text = await T.exports(r); r.close();
    return `${out.join("\n")}\n\n${await T.text()}\n\n${text}`;
  }, fixture()), { hand: true });
}
simple("use: no database", async () => {
  const s = await T.writer.openStore(), out = await T.life(s, T.rules); s.close();
  const r = await T.reader.openStore(), text = await T.exports(r); r.close();
  return `${out.join("\n")}\n\n${await T.text()}\n\n${text}`;
}, undefined, { hand: true });
simple("open: a later version than the code knows", async () => {
  const q = indexedDB.open("ram", 3); q.onupgradeneeded = () => q.result.createObjectStore("meta").put({ schemaVersion: 3 }, "meta");
  await new Promise((ok) => { q.onsuccess = ok; }); q.result.close();
  return `${await T.open()}\n${await T.text()}`;
});
simple("open: a version with no step", async () => {
  const s = await T.writer.openStore(); s.close();
  return `${await T.open({ version: 3 })}\n${await T.text()}`;
});
simple("open: the browser has no database, or refuses it", async () => {
  const none = await T.open({ idb: null });
  const thrown = await T.open({ idb: { open() { throw new DOMException("not allowed here", "SecurityError"); } } });
  return `none: ${none}\nrefused: ${thrown}`;
});

// ---- import ----
const backup = () => read("fixtures/backup.json"), v1 = () => JSON.parse(read("fixtures/v1-last.json")), v2 = () => JSON.parse(read("fixtures/v2.json"));
// a backup of version 1 with the default list of its time: the demo seed, with the words that the first version wrote (RA-13 gave the seed the list of today)
const firstBackup = () => { const demo = JSON.parse(readFileSync(join(ROOT, "tools/seed-demo.json"), "utf8")), words = JSON.parse(read("fixtures/v1-new.json")).stores.find((s) => s.name === "settings").rows[0][1].baseline;
  demo.settings.baseline = demo.settings.baseline.map((c, i) => ({ ...c, label: words[i].label })); return JSON.stringify(demo); };
const LINES = async ({ v1, v2, fx }) => {
  await T.load(indexedDB, "other", fx); const o = await T.writer.openStore({ name: "other" }), mine = await o.exportJSON(T.NOON); o.close();
  const s = await T.writer.openStore(), out = []; await s.setApiKey("invented-key");
  for (const [name, b] of Object.entries({ "a backup of version 1": v1, "a backup of version 2": v2, "a backup with days": mine })) {
    out.push(`${name}: ${await T.said(s.importBackup(b))}`, await T.text());
    const first = await s.exportJSON(T.NOON); out.push(`the backup of it goes in: ${await T.said(s.importBackup(first))}, and comes out ${await s.exportJSON(T.NOON) === first ? "the same" : "OTHER"}`);
  }
  const was = await T.text(), good = JSON.parse(mine);
  const bad = { "no JSON": "{ half", "a list": [], "another app": { ...good, app: "esc" }, "a later version": { ...good, schemaVersion: 3 }, "no days": { ...good, days: undefined }, "a day over the cap": { ...good, days: good.days.map((d, i) => (i ? d : { ...d, slots: d.slots.map((t) => ({ ...t, items: [1, 2, 3, 4].map((n) => ({ id: `i${n}`, text: "x", done: false, kind: "text" })) })) })) }, "a task twice": { ...good, tasks: [good.tasks[0], good.tasks[0]] } };
  for (const [name, b] of Object.entries(bad)) out.push(`${name}: ${await T.said(s.importBackup(b))}; the database is ${await T.text() === was ? "as it was" : "OTHER"}`);
  s.close(); return `${out.join("\n")}\n\n${await T.text()}`;
};
scene("import: old and new backups, and bad ones", async ({ page }) => (await page()).evaluate(LINES, { v1: firstBackup(), v2: backup(), fx: v2() }), { hand: true });

// ---- a write that is cut off ----
scene("cut: the import, by a fault in the code", async ({ page }) => (await page()).evaluate(async ({ fx, b }) => {
  await T.put(fx); const s = await T.writer.openStore(), was = await T.text(), out = [];
  const rows = 1 + JSON.parse(b).slotTypes.length + JSON.parse(b).days.length + JSON.parse(b).tasks.length, mid = Math.floor(rows / 2);
  for (const [name, method, nth, how] of [
    ["the second clear throws", "clear", 2, () => { throw new Error("cut here"); }], ["the first row throws", "put", 2, () => { throw new Error("cut here"); }], ["the last row throws", "put", rows, () => { throw new Error("cut here"); }],
    ["the browser ends the transaction in the middle", "put", mid, function (real, a) { const q = real.apply(this, a); this.transaction.abort(); return q; }],
    ["the browser ends it with the last row", "put", rows, function (real, a) { const q = real.apply(this, a); this.transaction.abort(); return q; }],
    ["a row that the browser cannot keep", "put", mid, function (real) { return real.call(this, { id: () => 1 }); }],
    ["a request that fails", "put", mid, function (real, a) { real.apply(this, a); return this.add(a[0]); }]]) {
    const back = T.breakAt(method, nth, how); const line = await T.said(s.importBackup(b)); back();
    out.push(`${name}: ${line}; the database is ${await T.text() === was ? "as it was" : "OTHER"}; then ${await T.said(s.baseline())}`);
  }
  out.push(`then a whole import: ${await T.said(s.importBackup(b))}`); s.close(); return `${out.join("\n")}\n\n${await T.text()}`;
}, { fx: v2(), b: backup() }));
scene("cut: the upgrade, by a fault in the code", async ({ page }) => (await page()).evaluate(async (fx) => {
  await T.put(fx); const was = await T.text(), out = [];
  for (const [name, method, nth, how, on] of [
    ["the third row throws", "update", 3, () => { throw new Error("cut here"); }, IDBCursor], ["a row cannot be kept", "update", 9, function (real) { return real.call(this, { id: () => 1 }); }, IDBCursor],
    ["the browser ends it", "update", 5, function (real, a) { const q = real.apply(this, a); this.request.transaction.abort(); return q; }, IDBCursor], ["the note of the version throws", "put", 1, () => { throw new Error("cut here"); }, IDBObjectStore]]) {
    const back = T.breakAt(method, nth, how, on); const line = await T.open(); back();
    out.push(`${name}: ${line}; the database is ${await T.text() === was ? "as it was, version 1" : "OTHER"}`);
  }
  const s = await T.writer.openStore(); s.close(); return `${out.join("\n")}\nthen a whole open\n${await T.text()}`;
}, v1()));
scene("cut: a small write, by a fault in the code", async ({ page }) => (await page()).evaluate(async (fx) => {
  await T.put(fx); const s = await T.writer.openStore(), out = [], cut = () => { throw new Error("cut here"); }, date = "2026-12-21", note = (id) => ({ id, slot: "work", title: `Note ${id}`, who: null, why: null, due: null, transcript: id, createdAt: "2026-12-06T09:00:00.000Z", status: "parked", day: null, attempts: 0, error: null });
  await s.putTask(note("n1")); await s.putTask(note("n2")); await s.planDay(date); await s.addItem(date, "work", { kind: "task", taskId: "n2" }); const was = await T.text();
  for (const [name, method, nth, go] of [["a pulled task", "put", 2, () => s.addItem(date, "work", { kind: "task", taskId: "n1" })], ["a deleted category", "put", 2, () => s.deleteCategory("work", "2026-12-07")],
    ["the rollover", "put", 2, () => s.showToday("2027-01-02")], ["a deleted task", "delete", 1, () => s.deleteTask("n2")]]) {
    const back = T.breakAt(method, nth, cut); const line = await T.said(go()); back(); out.push(`${name}: ${line}; the database is ${await T.text() === was ? "as it was" : "OTHER"}`);
  }
  const a = s.capture("two at the same time, one"), b = s.capture("two at the same time, two"), c = s.setBaseline([{ id: "z", label: "third" }]);
  out.push(`three writes at once: ${(await Promise.all([a, b, c].map(T.said))).join(" | ")}`);
  const late = s.capture("the page lets go"); s.close(); out.push(`the connection closes behind a write: ${await T.said(late)}`, `a write after that: ${await T.said(s.capture("x"))}`, `a read after that: ${await T.said(s.tasks())}`);
  return `${out.join("\n")}\n\n${await T.text()}`;
}, v2()));
// the whole browser is killed (as Android does with an app) while the write stands in the middle
const killed = (name, fx, start, before) => scene(name, async ({ own }) => {
  const one = await own(), p = await one.page(); await p.evaluate(async (f) => { await T.put(f); }, fx());
  const was = await p.evaluate(before); await p.evaluate(start[0], start[1]?.());
  await p.waitForFunction(() => window.stalled === true); await one.kill();
  const two = await own(one.dir), q = await two.page(), text = await q.evaluate(() => T.text());
  const then = await q.evaluate(async () => { const s = await T.writer.openStore(), out = await T.exports(s); s.close(); return `${await T.text()}\n\n${out}`; }); await two.kill();
  return `after the kill the database is ${text === was ? "as it was" : `OTHER\n${text}`}\nthen it opens\n${then}`;
});
killed("cut: the browser is killed in the import", v2, [async (b) => { const s = await T.writer.openStore(); T.stall(14); s.importBackup(b); }, backup], () => T.text());
killed("cut: the browser is killed in the upgrade", v1, [async () => { let n = 0; const real = IDBCursor.prototype.continue; IDBCursor.prototype.continue = function () { if (++n < 4) return real.call(this); const os = this.source, on = () => { os.count().onsuccess = on; }; on(); window.stalled = true; }; T.writer.openStore(); }], () => T.text());

// ---- two tabs ----
scene("tabs: an older one is open during the upgrade", async ({ page }) => {
  const a = await page(), b = await page(), out = [];
  await a.evaluate(async (fx) => { await T.put(fx); const q = indexedDB.open("ram", 1); await new Promise((ok) => { q.onsuccess = ok; }); window.old = q.result; window.asked = 0; old.onversionchange = () => { asked++; }; }, v1());
  out.push(`the new tab: ${await b.evaluate(() => T.open())}`);
  out.push(`the old tab was asked to let go ${await a.evaluate(() => asked)} times, and still reads ${await a.evaluate(() => new Promise((ok) => { old.transaction("tasks").objectStore("tasks").count().onsuccess = (e) => ok(e.target.result); }))} tasks`);
  await a.evaluate(() => old.close());
  // the open that was given up goes on by itself: when it is done, the version is 2
  await b.evaluate(async () => { for (let i = 0; i < 200; i++) { if ((await indexedDB.databases()).some((d) => d.name === "ram" && d.version === 2)) return; await new Promise((ok) => setTimeout(ok, 20)); } });
  out.push("the old tab closes", await a.evaluate(() => T.text()));
  out.push(`a connection is still open that nobody has: ${await a.evaluate(() => new Promise((ok) => { const q = indexedDB.open("ram", 9); q.onblocked = () => ok("yes, it blocks the next version"); q.onsuccess = () => { q.result.close(); ok("no"); }; q.onupgradeneeded = () => {}; }))}`);
  return out.join("\n");
});
scene("tabs: a third one waits behind the upgrade that an older one blocks", async ({ page }) => {
  const a = await page(), b = await page(), c = await page(), out = [];
  await a.evaluate(async (fx) => { await T.put(fx); const q = indexedDB.open("ram", 1); await new Promise((ok) => { q.onsuccess = ok; }); window.old = q.result; }, v1());
  out.push(`the second tab: ${await b.evaluate(() => T.open())}`, `the third tab: ${await c.evaluate(() => T.open())}`);
  await a.evaluate(() => old.close()); await a.evaluate(async () => { for (let i = 0; i < 200; i++) { if ((await indexedDB.databases()).some((d) => d.name === "ram" && d.version === 2)) return; await new Promise((ok) => setTimeout(ok, 20)); } });
  out.push(`the old tab closes, and a fourth one: ${await a.evaluate(() => T.open())}`, await a.evaluate(() => T.text())); return out.join("\n");
});
scene("tabs: this one is open and a later version comes", async ({ page }) => {
  const a = await page(), b = await page();
  await a.evaluate(async (fx) => { await T.put(fx); window.s = await T.writer.openStore(); }, v2());
  const out = [`the later version: ${await b.evaluate(() => new Promise((ok) => { const q = indexedDB.open("ram", 3); q.onblocked = () => ok("is blocked: this tab does not let go"); q.onsuccess = () => { q.result.close(); ok("opens"); }; q.onerror = () => ok(q.error.name); }))}`];
  out.push(`this tab: ${await a.evaluate(() => T.said(s.baseline()))}`); return out.join("\n");
});
scene("tabs: two of the same version write in turn", async ({ page }) => {
  const a = await page(), b = await page(), out = [];
  await a.evaluate(async (fx) => { await T.put(fx); window.s = await T.writer.openStore(); }, v2()); await b.evaluate(async () => { window.s = await T.reader.openStore(); });
  const date = await a.evaluate(async () => { const d = "2026-12-21"; await s.planDay(d); return d; });
  for (const [i, p] of [a, b, a, b].entries()) out.push(await p.evaluate(([d, n]) => T.said(s.addItem(d, "work", { kind: "text", text: `item ${n}` })), [date, i]));
  out.push(await a.evaluate(() => T.said(s.setBaseline([{ id: "a", label: "from a" }]))), await b.evaluate(() => T.said(s.baseline())), await b.evaluate(() => T.text()));
  return out.join("\n").replace(/"id":"[^"]{36}"/g, '"id":"…"');
}, { hand: true });

// ---- a full disk ----
// Chromium keeps the free space in a cache while a database is in use, so the disk is made full before the first write of a new browser.
const full = (name, fx, go) => scene(name, async ({ own }) => {
  const one = await own(), p = await one.page(), was = await p.evaluate(async (f) => { await T.put(f); return T.text(); }, fx()); await one.close();
  const two = await own(one.dir), q = await two.page(), cdp = await q.context().newCDPSession(q), origin = new URL(q.url()).origin;
  await cdp.send("Storage.overrideQuotaForOrigin", { origin, quotaSize: 1 });
  const lines = await q.evaluate(go[0], { was, ...go[1] }); await two.close();
  const three = await own(one.dir), r = await three.page(), then = await r.evaluate(async () => { const s = await T.writer.openStore(), line = await T.said(s.capture("it goes on")); s.close(); return `there is room again: ${line}\n\n${await T.text()}`; }); await three.close();
  return `${lines}\n${then}`;
});
full("full: the disk has no room", v2, [async ({ was, b }) => {
  const s = await T.writer.openStore(), day = (await s.days())[0], out = [];
  for (const [name, go] of Object.entries({ "a capture": () => s.capture("y".repeat(80)), "a tick": () => s.tickBaseline(day.date, day.baseline[0].id, "2027-01-01"), "a day": () => s.planDay("2026-12-30"), "an import": () => s.importBackup(b), "a deleted category": () => s.deleteCategory("work", "2026-12-01"), "a read": async () => (await s.tasks()).length, "the backup": async () => (await s.exportJSON(T.NOON)).length }))
    out.push(`${name}: ${await T.said(go())}; the database is ${await T.text() === was ? "as it was" : "OTHER"}`);
  s.close(); return out.join("\n");
}, { b: backup() }]);
// the text of this AbortError is one of two, by chance: only its name is kept
full("full: the disk has no room for the upgrade", v1, [async ({ was }) => `the open ${(await T.open()).replace(/(AbortError): .*/, "$1")}\nthe database is ${await T.text() === was ? "as it was, version 1" : "OTHER"}`]);

// ---- much, and at the same time ----
// 1,300 notes, 130 days, a note of 6,000 letters. The record holds counts and a sum of the whole, not each row.
const MUCH = () => {
  const d = v2(), rows = (n) => d.stores.find((s) => s.name === n).rows, day = (i) => new Date(Date.UTC(2026, 7, 1 + i)).toISOString().slice(0, 10), long = "a long note, ".repeat(500);
  rows("tasks").length = 0; rows("days").length = 0; rows("meta")[1] = ["shown", { date: "2026-12-08" }];
  for (let i = 0; i < 1300; i++) { const id = `t${String(i).padStart(4, "0")}`, pulled = i < 130; rows("tasks").push([id, { id, slot: ["work", "family", "sports"][i % 3], title: `Note ${i}`, who: null, why: null, due: null, transcript: i === 7 ? long : `note ${i}`, createdAt: `2026-0${1 + (i % 7)}-11T10:00:00.000Z`, status: pulled ? "pulled" : i % 50 ? "parked" : "pending", day: pulled ? day(i) : null, attempts: 0, error: null }]); }
  for (let i = 0; i < 130; i++) { const id = `t${String(i).padStart(4, "0")}`, type = ["work", "family", "sports"][i % 3]; rows("days").push([day(i), { date: day(i), preset: "weekday", savedAt: null, slots: [{ type, items: [{ id: `i${i}`, text: `Note ${i}`, done: false, kind: "task", taskId: id }] }], stash: {}, baseline: [] }]); }
  return d;
};
scene("much: each step on a large database", async ({ page }) => (await page()).evaluate(async ({ fx, long }) => {
  await T.put(fx); const out = [], sum = async (x) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)))].slice(0, 8).map((n) => n.toString(16).padStart(2, "0")).join("");
  const tell = async (what, s) => { const d = await T.dump(indexedDB, "ram"), b = await s.exportJSON(T.NOON), e = await s.exportText(T.NOON); out.push(`${what}: ${d.stores.map((x) => `${x.rows.length} ${x.name}`).join(", ")}, ${await sum(T.tell(d))}; the backup ${b.length} letters, ${await sum(b)}; the export ${e.length} letters, ${await sum(e)}`); return b; };
  let s = await T.writer.openStore(); const b = await tell("opened", s);
  out.push(`the notes that wait: ${(await s.pending()).length}`, `the rollover sends back ${(await s.rollover("2026-12-09")).length}`); await tell("after it", s);
  const c = await s.capture(long); out.push(`a note of ${long.length} letters: ${c.transcript.length} are kept, the title has ${c.title.length}`);
  const gone = await s.deleteCategory("work", "2026-10-01"); await tell("a category is deleted", s); out.push(`the undo: ${JSON.stringify(await s.undo(gone.undo, Date.now()))}`); await tell("after it", s);
  out.push(`the backup comes in: ${JSON.stringify(await s.importBackup(b))}`); await tell("after it", s); s.close(); s = await T.reader.openStore(); await tell("opened by the other", s); s.close();
  return out.join("\n");
}, { fx: MUCH(), long: "spoken words ".repeat(400) }), { hand: true });
scene("much: calls at the same time on the same rows", async ({ page }) => (await page()).evaluate(async (fx) => {
  await T.put(fx); const s = await T.writer.openStore(), r = await T.reader.openStore(), out = [], all = async (what, list) => { const got = await Promise.all(list.map(T.said)); out.push(`${what}: ${got.map((x) => x.replace(/"id":"[^"]{36}"/g, '"id":"…"')).sort().join(" | ")}`); }, d = "2026-12-21", text = (t) => ({ kind: "text", text: t });
  await all("one day, planned four times", [s, r, s, r].map((x) => x.planDay(d)));
  await all("five items for three places", ["a", "b", "c", "d", "e"].map((t) => s.addItem(d, "work", text(t)))); await all("planned again, with items in it", [s.planDay(d), r.planDay(d)]); const kept = (await s.day(d)).slots[0].items; out.push(`kept: ${kept.length}`);
  await all("a tick of each", kept.map((i) => s.tickItem(d, "work", i.id, d))); out.push(`ticked: ${(await s.day(d)).slots[0].items.filter((i) => i.done).length}`);
  await all("a slot, a default, a save", [s.addSlot(d, "sports"), s.addSlot(d, "family"), s.saveDay(d, T.NOON)]); out.push(`slots: ${(await s.day(d)).slots.map((x) => x.type).sort().join()}, saved ${(await s.day(d)).savedAt}`);
  await s.putTask({ id: "n1", slot: "work", title: "one note", who: null, why: null, due: null, transcript: "", createdAt: "2026-12-06T09:00:00.000Z", status: "parked", day: null, attempts: 0 }); await s.planDay("2026-12-22"); await s.planDay("2026-12-23");
  const both = await Promise.all(["2026-12-22", "2026-12-23"].map((x) => s.addItem(x, "work", { kind: "task", taskId: "n1" }))); out.push(`one note for two days: ${both.map((x) => x.ok).sort().join()}`);
  await all("a person, two times", [s.addSlot("2026-12-22", "family"), s.addPerson("2026-12-22", "Noa"), s.addPerson("2026-12-22", "noa")]); out.push(`fixed items with that name: ${(await s.slotTypes()).find((t) => t.id === "family").bakedIn.filter((c) => /noa/i.test(c.label)).length}`);
  await Promise.all([...Array(40)].map((_, i) => (i % 2 ? s : r).capture(`note ${i}`))); out.push(`forty notes at once: ${(await s.pending()).filter((t) => /^note \d+$/.test(t.transcript)).length}`);
  s.close(); r.close(); return out.join("\n");
}, v2()), { hand: true });

// ---- the runs ----
const ARGS = ["--disable-gpu"];
async function run(list, { writer, reader }) {
  const s = await serve({ W: writer, R: reader }), b = await launch({ args: ARGS }), got = {}, todo = [...list];
  const prepare = async (context, path = "blank") => { const p = await context.newPage(); await p.goto(s.url + path); await p.evaluate(`(async () => { ${IN_PAGE} await T.ready; })()`); return p; };
  try {
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (todo.length) {
        const one = todo.shift(), context = await b.newContext(), own = async (dir = mkdtempSync(join(tmpdir(), "ram-data-"))) => {
          const c = await launchIn(dir, { args: ARGS });
          return { dir, page: () => prepare(c), kill: () => kill(c, dir), close: () => c.close() };
        };
        try { got[one.name] = `${await one.go({ page: () => prepare(context), own })}\n`; } catch (e) { got[one.name] = `the scene stopped: ${e.message}\n`; } finally { await context.close(); }
      }
    }));
  } finally { await b.close(); s.close(); }
  return got;
}
/** SIGKILL to each process of the browser that has this profile: nothing gets the time to write. */
async function kill(context, dir) {
  const list = execFileSync("ps", ["-eo", "pid,args"], { maxBuffer: 1 << 24 }).toString().split("\n").filter((l) => l.includes(`--user-data-dir=${dir}`)).map((l) => Number(l.trim().split(" ")[0]));
  const gone = new Promise((ok) => { context.once("close", ok); });
  if (!list.length) throw new Error("no process of this browser was found");
  for (const pid of list) try { process.kill(pid, "SIGKILL"); } catch { /* it went with its parent */ }
  await gone;
}

const STOPPED = /^the scene stopped: /; // never in the record: the scene itself is wrong
const file = (name, dir = "record") => join(HERE, dir, `${name.replace(/: /g, "-").replace(/[^\w-]+/g, "-")}.txt`), meant = (name) => (existsSync(file(name, "meant")) ? file(name, "meant") : file(name));
const RULES = JSON.parse(read("known.json")).map((r) => { if (Object.keys(r).sort().join() !== "lines,scenes,why" || Object.values(r).some((v) => typeof v !== "string" || !v)) throw new Error(`known.json: a rule needs scenes, lines and why: ${JSON.stringify(r)}`);
  const [s, l] = [r.scenes, r.lines].map((v) => new RegExp(`^(?:${v})$`)); return (name, line) => s.test(name) && l.test(line); });
/** The lines of a scene that have gone and come, and that no rule of known.json names. */
function unnamed(name, text) {
  const was = existsSync(file(name)) ? readFileSync(file(name), "utf8").split("\n") : [], now = text.split("\n");
  return [...was.filter((l) => !now.includes(l)).map((l) => ["was", l]), ...now.filter((l) => !was.includes(l)).map((l) => ["now", l])].filter(([, l]) => l && !RULES.some((r) => r(name, l))).map(([w, l]) => `    ${name}: ${w} ${l.slice(0, 300)}`);
}
const wanted = SCENES.filter((s) => !only || only.some((o) => s.name.startsWith(o)));
const COMMIT = () => read("record/commit.txt").trim();
/** The first lines that differ. */
function lines(was, now) {
  const p = was.split("\n"), q = now.split("\n"), i = p.findIndex((l, n) => l !== q[n]), n = i < 0 ? p.length : i;
  return `    line ${n + 1}\n    was ${String(p[n]).slice(0, 300)}\n    now ${String(q[n]).slice(0, 300)}`;
}
/** of: where the text stands that must come: `meant` for the code of this folder, `file` for that of the record. */
function compare(got, of = meant) { return Object.entries(got).filter(([name, text]) => !existsSync(of(name)) || readFileSync(of(name), "utf8") !== text).map(([name, text]) => `${name}\n${existsSync(of(name)) ? lines(readFileSync(of(name), "utf8"), text) : "    not in the record"}`); }

const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(1);
let bad = 0;
if (command === "fixtures") {
  mkdirSync(join(HERE, "fixtures"), { recursive: true });
  const make = async (commit, use = true) => { const got = await run([{ name: "x", go: async ({ page }) => JSON.stringify(await (await page()).evaluate(async (use) => { T.free(); T.hold(0); const s = await T.writer.openStore(); if (use) await T.life(s, T.rules); s.close(); return T.dump(indexedDB, "ram"); }, use)) }], { writer: code(commit), reader: code(commit) }); return JSON.parse(got.x); };
  const keep = (name, d) => { for (const s of d.stores) for (const i of s.indexes) delete i.found; writeFileSync(join(HERE, `fixtures/${name}.json`), `${JSON.stringify(d, null, 1)}\n`); };
  const first = await make(FIRST), last = await make(LAST), two = await make(from ?? COMMIT());
  keep("v1-new", await make(LAST, false)); keep("v1-first", first); keep("v1-last", last); keep("v2", two);
  const rows = (d, name) => d.stores.find((s) => s.name === name).rows, copy = (d) => structuredClone(d);
  // what a store can hold and the app of that time did not write in `life`: a place that no longer exists, fields too many and too few, no settings, no second row of meta
  const odd = copy(last); rows(odd, "slotTypes").push(["attic", { id: "attic", name: "Attic", hue: "#123456" }]); rows(odd, "tasks")[0][1].slot = "attic"; rows(odd, "tasks")[1][1].extra = { deep: [1, null, "ü"] }; delete rows(odd, "tasks")[2][1].attempts; rows(odd, "settings").length = 0; rows(odd, "meta").splice(rows(odd, "meta").findIndex(([k]) => k === "shown"), 1);
  keep("v1-odd", odd);
  const wild = copy(two); rows(wild, "settings").length = 0; rows(wild, "days").splice(1); rows(wild, "tasks").splice(3); rows(wild, "tasks")[0][1].slot = "nowhere"; rows(wild, "meta")[0][1].more = true;
  keep("v2-odd", wild);
  console.log(`fixtures: ${readdirSync(join(HERE, "fixtures")).join(", ")}`);
} else if (command === "write") {
  if (!from || only) throw new Error("write <commit>: the whole record, from a commit of main");
  const commit = git("rev-parse", `${from}^{commit}`).toString().trim(), c = code(commit), one = await run(SCENES, { writer: c, reader: c }), two = await run(SCENES, { writer: c, reader: c });
  const stopped = Object.entries(one).filter(([, text]) => STOPPED.test(text)); if (stopped.length) throw new Error(stopped.flat().join("\n"));
  const other = Object.keys(one).filter((k) => one[k] !== two[k]); if (other.length) throw new Error(`two runs differ: ${other.map((k) => `${k}\n${lines(one[k], two[k])}`).join("\n")}`);
  mkdirSync(join(HERE, "record"), { recursive: true }); for (const [name, text] of Object.entries(one)) writeFileSync(file(name), text); writeFileSync(join(HERE, "record/commit.txt"), `${commit}\n`);
  console.log(`the record: ${SCENES.length} scenes, equal two times, from ${commit}; ${secs()} s`);
} else if (command === "meant") {
  if (only) throw new Error("meant: all scenes");
  const now = code("now"), got = await run(SCENES, { writer: now, reader: now }), other = Object.entries(got).filter(([name, text]) => !existsSync(file(name)) || readFileSync(file(name), "utf8") !== text), left = other.flatMap(([name, text]) => (STOPPED.test(text) ? [text] : unnamed(name, text)));
  if (left.length) { bad++; console.log(`lines that no rule of known.json names\n${left.join("\n")}`); } else {
    rmSync(join(HERE, "meant"), { recursive: true, force: true }); mkdirSync(join(HERE, "meant")); for (const [name, text] of other) writeFileSync(file(name, "meant"), text);
    console.log(`meant/: ${other.length} scenes: ${other.map(([name]) => name).join(" | ")}; ${secs()} s`);
  }
} else if (command === "plant") {
  let n = 0;
  await Promise.all(PLANTS.map(async ({ name, files, see }) => {
    const list = SCENES.filter((s) => see.some((x) => s.name.startsWith(x))); if (!list.length) throw new Error(`${name}: no such scene`);
    const now = code("now", files), found = compare(await run(list, { writer: now, reader: now }));
    if (found.length) { n++; console.log(`found: ${name}\n  ${found[0].slice(0, 420)}`); } else { bad++; console.log(`NOT FOUND: ${name}`); }
  }));
  console.log(`${n} found, ${bad} not found; ${secs()} s`);
} else if (command === "check") {
  const now = code("now"), old = code(COMMIT()), hand = wanted.filter((s) => s.hand);
  const all = await Promise.all([run(wanted, { writer: now, reader: now }), run(hand, { writer: now, reader: old }), run(hand, { writer: old, reader: now })]);
  for (const [i, who] of ["this code", "this code writes, the code of the record reads", "the code of the record writes, this code reads"].entries()) for (const d of compare(all[i], i === 2 ? file : meant)) { bad++; console.log(`DIFFERENT (${who}): ${d}`); }
  for (const s of wanted) if (existsSync(file(s.name, "meant"))) for (const l of unnamed(s.name, readFileSync(file(s.name, "meant"), "utf8"))) { bad++; console.log(`meant/ has a line that no rule of known.json names\n${l}`); }
  if (!only) for (const f of [...readdirSync(join(HERE, "record")), ...(existsSync(join(HERE, "meant")) ? readdirSync(join(HERE, "meant")) : [])]) if (f !== "commit.txt" && !SCENES.some((s) => file(s.name).endsWith(`/${f}`))) { bad++; console.log(`DIFFERENT: ${f} has no scene`); }
  // the whole copy of the engine, which ram does not use: in the browser, with a blob, a date and a key that is a list
  if (!only) {
    const whole = async ({ page }) => (await page()).evaluate(async () => {
      const { openDb } = await import("/W/engines/storage.js"), up = (db) => { db.createObjectStore("given"); db.createObjectStore("own", { keyPath: "id" }).createIndex("n", "n"); };
      const one = await openDb("one", 1, up), two = await openDb("two", 1, up), blob = new Blob(["ink"], { type: "text/plain" });
      await one.run(["given", "own"], "readwrite", (tx) => { tx.objectStore("given").put(blob, ["a", 1]); tx.objectStore("own").put({ id: "x", n: 2, when: new Date(5), blob }); });
      await two.run("own", "readwrite", (tx) => { tx.objectStore("own").put({ id: "gone", n: 1 }); });
      await two.importAll(await one.exportAll()); const { version, stores: { given: [[key, b]], own } } = await two.exportAll();
      return [version, key.join(), await b.text(), b.type, own.length, own[0][1].when.getTime(), await own[0][1].blob.text()].join(" ");
    });
    const { whole: said } = await run([{ name: "whole", go: whole }], { writer: now, reader: now });
    if (said !== "1 a,1 ink text/plain 1 5 ink\n") { bad++; console.log(`DIFFERENT: the whole copy of the engine gives ${said}`); }
  }
  if (!wanted.length) { bad++; console.log("nothing was compared: no scene has this name"); }
  console.log(`${bad ? "DIFFERENT" : "EQUAL"}: ${wanted.length} scenes, ${hand.length} of them also with the two codes on one database, both ways; ${secs()} s; the record is from ${COMMIT().slice(0, 7)}`);
} else throw new Error(`no command ${command}`);
process.exitCode = bad ? 1 : 0;
