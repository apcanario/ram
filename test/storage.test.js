// npm run check: the engine `storage` of apcanario/toolkit: its own tests on the copy in the app (test/engines/), that copy against its lock, each file
// of the app in its page, and the shapes of data that ram and two other apps keep, over a fake IndexedDB.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { IDBFactory } from "fake-indexeddb";
import { done, openDb } from "../www/engines/storage.js";
import { openStore } from "../www/js/store.js";
import "./engines/storage/storage.test.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), WWW = join(ROOT, "www");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const all = (dir) => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? all(p) : [p]; });

test("www/engines/ is as it came: change an engine in the toolkit, and take it again", () => {
  const ENGINES = join(WWW, "engines"), lock = JSON.parse(readFileSync(join(ENGINES, "lock.json"), "utf8"));
  assert.equal(lock.repo, "apcanario/toolkit");
  assert.equal(lock.path, "engines");
  assert.match(lock.commit, /^[0-9a-f]{40}$/);
  assert.ok(lock.files["storage.js"]);
  assert.deepEqual(readdirSync(ENGINES).sort(), [...Object.keys(lock.files), "lock.json"].sort());
  for (const [f, sha] of Object.entries(lock.files)) assert.equal(createHash("sha256").update(readFileSync(join(ENGINES, f))).digest("hex"), sha, f);
});

test("the engine's own test is the one of the same commit, as it came", () => {
  const lock = JSON.parse(read("test/engines/lock.json"));
  assert.equal(lock.commit, JSON.parse(read("www/engines/lock.json")).commit, "the engine was taken again: copy its test too, and write test/engines/lock.json");
  assert.deepEqual(all(join(ROOT, "test/engines")).map((f) => relative(join(ROOT, "test/engines"), f)).sort(), [...Object.keys(lock.files), "lock.json", "storage/storage.js"].sort());
  for (const [f, sha] of Object.entries(lock.files)) assert.equal(createHash("sha256").update(readFileSync(join(ROOT, "test/engines", f))).digest("hex"), sha, f);
});

/** What `from` reaches, itself too. */
function reached(from) {
  const seen = new Set(), next = [...from];
  while (next.length) {
    const f = next.pop();
    if (seen.has(f)) continue;
    seen.add(f);
    assert.ok(existsSync(f), `${relative(ROOT, f)} is named and not there`);
    const text = readFileSync(f, "utf8"), found = f.endsWith(".html") ? [...text.matchAll(/(?:src|href)="([\w./-]+\.(?:js|css))(?:\?v=\d+)?"/g)] : f.endsWith(".js") ? [...text.matchAll(/^(?:import|export)\b[^;]*?["'](\.{1,2}\/[^"']+)["'];/gm), ...text.matchAll(/\bimport\(\s*["']([^"']+)["']/g)] : [];
    for (const m of found) next.push(resolve(dirname(f), m[1]));
  }
  return seen;
}

test("each script and style of www/ is reached from a page, and each one that a page reaches is there", () => {
  const seen = reached(all(WWW).filter((f) => f.endsWith(".html")));
  const left = all(WWW).filter((f) => /\.(js|css)$/.test(f) && !seen.has(f)).map((f) => relative(ROOT, f));
  assert.deepEqual(left, [], "no page reaches this file");
  assert.ok(seen.has(join(WWW, "engines/storage.js")));
});

test("index.html asks at once for each script that app.js imports, and for no other", () => {
  const html = read("www/index.html"), list = html.match(/for \(const file of (\[[^\]]+\])\) [^\n]*rel: "modulepreload", href: file/)[1], app = join(WWW, "js/app.js");
  assert.ok(html.indexOf(list) > html.indexOf("</dialog>") && !/<link[^>]*modulepreload/.test(html), "after the page: the styles and the first paint come first");
  assert.deepEqual([...list.matchAll(/"([^"]+)"/g)].map((m) => m[1].replace(/\?v=\d+$/, "")).sort(), [...reached([app])].filter((f) => f !== app).map((f) => relative(WWW, f)).sort());
  // a core.js out of a cache does not go with parts that ask it for a name that is new in it: both ways to it have the same new address
  const { imports } = JSON.parse(html.match(/<script type="importmap">(.+)<\/script>/)[1]);
  assert.deepEqual(Object.entries(imports).map(([from, to]) => [from, to.replace(/\?v=\d+$/, "")]), [["./lib/core.js", "./lib/core.js"]]);
  assert.deepEqual([...list.matchAll(/"([^"]+\?v=\d+)"/g)].map((m) => `./${m[1]}`), Object.values(imports));
  // the number belongs to these bytes: another core.js gets the next number, and its hash (www/lib/lock.json) here
  assert.deepEqual([imports["./lib/core.js"], JSON.parse(read("www/lib/lock.json")).files["core.js"]], ["./lib/core.js?v=2", "24e6abb1a52051702311e54a07b35018dd8208ed1c30c7b00c557560db999907"]);
  assert.ok(html.indexOf('type="importmap"') < html.indexOf('type="module"'), "before the first script that imports");
});

test("the APK, the site and the media kit take the whole of www/, so a new folder comes with it", () => {
  assert.match(read("capacitor.config.ts"), /webDir: "www",/);
  assert.match(read(".github/workflows/pages.yml"), /upload-pages-artifact@[^\n]*\n\s+with:\n\s+path: www\n/);
  assert.match(read("tools/media/build.mjs"), /cpSync\(`\$\{ROOT\}www`, APP_DIR, \{ recursive: true \}\)/);
  const ignore = read("android/.gitignore").split("\n").filter((l) => l && !l.startsWith("#"));
  assert.ok(!ignore.some((l) => /^!?www|engines/.test(l)), "android/.gitignore names a folder of the app");
});

test("www/js/store.js is the only file of the app that names IndexedDB or the engine", () => {
  const users = all(join(WWW, "js")).filter((f) => /indexedDB|engines\/storage/.test(readFileSync(f, "utf8").replace(/^\s*(?:\/\/|\*|\/\*).*$/gm, ""))).map((f) => relative(WWW, f));
  assert.deepEqual(users, ["js/store.js"]);
});

test("a copy of ram's whole database goes out of the engine and into another phone", async () => {
  const one = await openStore({ idb: new IDBFactory() }), two = await openStore({ idb: new IDBFactory() });
  await one.capture("a note", new Date("2026-12-06T10:00:00Z"));
  await one.setApiKey("invented");
  const copy = await one.base.exportAll();
  assert.deepEqual(Object.keys(copy.stores), ["days", "meta", "settings", "slotTypes", "tasks"]);
  await two.base.importAll(copy);
  assert.deepEqual(await two.base.exportAll(), copy);
  assert.equal(await two.apiKey(), "invented", "the engine takes all, also what is secret: the backup of ram does not use it");
  assert.equal((await two.pending()).length, 1, "the index is filled too");
  one.close(); two.close();
});

// How two other apps would take it, with their names and shapes, and no word about them in the engine.
test("groovebox (src/store/idb.ts): three stores of key and value", async () => {
  const s = await openDb("groovebox", 1, (db) => { for (const n of ["songs", "logs", "meta"]) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n); }, new IDBFactory());
  const kv = {
    get: (store, key) => s.run(store, "readonly", (tx) => done(tx.objectStore(store).get(key))), put: (store, key, value) => s.run(store, "readwrite", (tx) => { tx.objectStore(store).put(value, key); }),
    del: (store, key) => s.run(store, "readwrite", (tx) => { tx.objectStore(store).delete(key); }), all: (store) => s.run(store, "readonly", (tx) => done(tx.objectStore(store).getAll())),
  };
  await kv.put("songs", "a", { bpm: 90 }); await kv.put("songs", "b", { bpm: 120 }); await kv.del("songs", "a");
  assert.equal(await kv.get("songs", "a"), undefined);
  assert.deepEqual(await kv.all("songs"), [{ bpm: 120 }]);
  s.close();
});

test("rstr (src/photos.ts): two stores of rows with a blob, from its version 1 to 2; the tab lets go for a later one", async () => {
  const idb = new IDBFactory(), upgrade = (db) => { for (const n of ["photos", "logos"]) if (!db.objectStoreNames.contains(n)) db.createObjectStore(n, { keyPath: "id" }); };
  const old = await openDb("rstr-photos", 1, (db) => { db.createObjectStore("photos", { keyPath: "id" }); }, idb);
  await old.run("photos", "readwrite", (tx) => { tx.objectStore("photos").put({ id: "p1", blob: new Blob(["ink"]), w: 2, h: 1 }); });
  old.db.onversionchange = () => old.close();
  const s = await openDb("rstr-photos", 2, upgrade, idb);
  assert.deepEqual(await s.run("photos", "readonly", (tx) => done(tx.objectStore("photos").getAllKeys())), ["p1"]);
  assert.deepEqual([...s.db.objectStoreNames], ["logos", "photos"]);
  assert.equal(await (await s.exportAll()).stores.photos[0][1].blob.text(), "ink");
  s.close();
});
