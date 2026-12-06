// npm run check: what must hold in the repo itself (docs/SPEC.md sections 1 and 12, docs/PROCESS.md hard rules).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname;
const SKIP = new Set(["node_modules", ".git", ".gradle", "build", "capacitor-cordova-android-plugins"]);
const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else files.push(relative(ROOT, p));
  }
})(ROOT);

// Anything shaped like an Anthropic key: the prefix followed by a run of key characters. Built in two parts so
// this file does not match itself; the bare prefix in prose (SPEC section 12) is not key-shaped.
const KEY_SHAPE = new RegExp("sk-" + "ant-[A-Za-z0-9_-]{16,}");

test("no key-shaped string anywhere in the repo", () => {
  const hits = files.filter((f) => KEY_SHAPE.test(readFileSync(join(ROOT, f), "latin1")));
  assert.deepEqual(hits, []);
});

test("no keystore but android/app/debug.keystore", () => {
  const stores = files.filter((f) => /\.(keystore|jks|p12|pfx|bks)$/i.test(f));
  assert.deepEqual(stores, ["android/app/debug.keystore"]);
});

test("the APK is signed only with the debug key: no release signing", () => {
  const g = readFileSync(join(ROOT, "android/app/build.gradle"), "utf8");
  const signing = g.slice(g.indexOf("signingConfigs {"), g.indexOf("buildTypes {"));
  assert.match(signing, /debug \{[^}]*storeFile file\("debug\.keystore"\)/);
  assert.doesNotMatch(signing, /release/);
  const release = g.slice(g.indexOf("release {"));
  assert.doesNotMatch(release.slice(0, release.indexOf("}")), /signingConfig/);
  assert.match(g, /versionCode runNumber/);
});

test("the manifest: INTERNET only, no backup, portrait", () => {
  const m = readFileSync(join(ROOT, "android/app/src/main/AndroidManifest.xml"), "utf8");
  assert.deepEqual([...m.matchAll(/uses-permission[^>]*android:name="([^"]+)"/g)].map((x) => x[1]), ["android.permission.INTERNET"]);
  assert.match(m, /android:allowBackup="false"/);
  assert.match(m, /android:screenOrientation="portrait"/);
});

test("www loads nothing from the network and imports no package", () => {
  for (const f of files.filter((f) => f.startsWith("www/") && /\.(html|css|js)$/.test(f))) {
    const s = readFileSync(join(ROOT, f), "utf8");
    assert.doesNotMatch(s, /https?:\/\/(?!localhost)[^\s"')]+\.(js|css|woff2?)/, f);
    assert.doesNotMatch(s, /fonts\.googleapis|fonts\.gstatic/, f);
    assert.doesNotMatch(s, /from\s+["'](?![./])/, `${f}: bare import`);
  }
});

test("the bundled fonts and their licences are there", () => {
  for (const f of ["anton-latin-400-normal.woff2", "anton-latin-ext-400-normal.woff2", "newsreader-latin-400-normal.woff2",
    "newsreader-latin-ext-400-normal.woff2", "OFL-Anton.txt", "OFL-Newsreader.txt"]) {
    assert.ok(files.includes(`www/fonts/${f}`), f);
  }
});

test("the look: no radius, no shadow, no gradient, no grey in the CSS", () => {
  const css = readFileSync(join(ROOT, "www/css/app.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(css, /border-radius:(?!\s*0[;\s}])/);
  assert.doesNotMatch(css, /box-shadow|text-shadow|gradient\(/);
  assert.doesNotMatch(css, /\bgr[ae]y\b/i);
  const colours = new Set([...css.matchAll(/#[0-9a-fA-F]{3,6}\b/g)].map((m) => m[0].toUpperCase()));
  assert.deepEqual([...colours].sort(), ["#0B0B0B", "#3FD0AC", "#5AA7F2", "#A98BF0", "#B6DB3F", "#F1E9DA", "#F2503F", "#FF8F80", "#FFC233"]);
});

test("the APK workflow keeps grv's guard rails", () => {
  const y = readFileSync(join(ROOT, ".github/workflows/apk.yml"), "utf8");
  assert.match(y, /cancel-in-progress: false/);
  assert.match(y, /java-version: 21/);
  assert.match(y, /ram-debug\.apk/);
  assert.match(y, /--prerelease/);
});
