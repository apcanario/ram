// npm run check: what must hold in the repo itself (docs/SPEC.md sections 1 and 12, docs/PROCESS.md hard rules).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { css as look } from "../tools/css.js";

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
  assert.match(g, /versionName webVersion/); // no run number in the name that the store shows
});

test("the manifest: INTERNET and RECORD_AUDIO only, the speech service query, no backup, portrait", () => {
  const m = readFileSync(join(ROOT, "android/app/src/main/AndroidManifest.xml"), "utf8");
  assert.deepEqual([...m.matchAll(/uses-permission[^>]*android:name="([^"]+)"/g)].map((x) => x[1]),
    ["android.permission.INTERNET", "android.permission.RECORD_AUDIO"]);
  assert.match(m, /<queries>\s*<intent>\s*<action android:name="android\.speech\.RecognitionService" \/>\s*<\/intent>\s*<\/queries>/);
  assert.match(m, /android:allowBackup="false"/);
  assert.match(m, /android:screenOrientation="portrait"/);
  assert.match(m, /<meta-data android:name="android\.app\.shortcuts" android:resource="@xml\/shortcuts" \/>/);
});

test("the Capture shortcut: a static shortcut whose intent www/ reads as com.apcanario.ram://capture", () => {
  const x = readFileSync(join(ROOT, "android/app/src/main/res/xml/shortcuts.xml"), "utf8");
  assert.match(x, /android:shortcutId="capture"/);
  assert.match(x, /android:shortcutShortLabel="@string\/shortcut_capture"/);
  assert.match(x, /android:action="android\.intent\.action\.VIEW"/);
  assert.match(x, /android:data="com\.apcanario\.ram:\/\/capture"/);
  assert.match(x, /android:targetClass="com\.apcanario\.ram\.MainActivity"/);
  assert.match(readFileSync(join(ROOT, "android/app/src/main/res/values/strings.xml"), "utf8"), /<string name="shortcut_capture">Capture<\/string>/);
  assert.ok(files.includes("android/app/src/main/res/drawable/ic_shortcut_capture.xml"));
  assert.match(readFileSync(join(ROOT, "www/js/app.js"), "utf8"), /com\\\.apcanario\\\.ram:\\\/\\\/capture/);
});

test("KS-NAME: installed, the app is ram in each place that gives the name; what makes it the same app is unchanged", () => {
  const read = (f) => readFileSync(join(ROOT, f), "utf8");
  const NAME = "ram"; // the one place to change when the name changes: the test is then red for each place that is left
  const x = read("android/app/src/main/res/values/strings.xml");
  const string = (k) => x.match(new RegExp(`<string name="${k}">([^<]*)</string>`))?.[1];
  // The launcher shows the label of the activity, and Android's Settings the label of the application.
  const m = read("android/app/src/main/AndroidManifest.xml");
  const labels = [...m.matchAll(/android:label="([^"]*)"/g)].map((l) => l[1]);
  assert.deepEqual(labels, ["@string/app_name", "@string/title_activity_main"]);
  for (const l of labels) assert.equal(string(l.slice("@string/".length)), NAME, l);
  // No other strings.xml (a language, a build type) gives another name.
  assert.deepEqual(files.filter((f) => /^android\/.*\/strings\.xml$/.test(f)), ["android/app/src/main/res/values/strings.xml"]);
  const c = read("capacitor.config.ts");
  assert.equal(c.match(/appName: "([^"]*)"/)?.[1], NAME);
  assert.equal(read("fastlane/metadata/android/en-GB/title.txt"), `${NAME}: one-day planner\n`);
  assert.ok(read("docs/INSTALL.md").includes(`The name under the icon is "${NAME}"`), "docs/INSTALL.md");
  // Pedro: "Ram is not kuro". The release notes and the texts of the store give it no other name.
  for (const [f, t] of [["[Unreleased]", read("docs/CHANGELOG.md").split("\n## ")[1]], ["listing.md", read("kit/play/listing.md")], ["INSTALL.md", read("docs/INSTALL.md")], ["README.md", read("README.md")]]) assert.doesNotMatch(t, /\bks\b|kuro/i, f);
  // The web preview has no manifest. One that comes later needs this name too.
  assert.doesNotMatch(read("www/index.html"), /rel="?manifest/, "a manifest: test its name and short_name here");
  assert.deepEqual(files.filter((f) => /^www\/.*(manifest.*\.json|\.webmanifest)$/.test(f)), []);
  // The same app for the phone and the same data: the package, the address of the shortcut, the database.
  assert.match(read("android/app/build.gradle"), /applicationId "com\.apcanario\.ram"/);
  assert.match(c, /appId: "com\.apcanario\.ram"/);
  assert.equal(string("package_name"), "com.apcanario.ram");
  assert.equal(string("custom_url_scheme"), "com.apcanario.ram");
  assert.match(read("www/js/store.js"), /name = "ram"/);
});

test("the native plugins: pinned to Capacitor 8, synced into android/, reached only through window.Capacitor", () => {
  const p = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
  assert.equal(p.devDependencies["@capacitor-community/speech-recognition"], "8.0.0");
  assert.equal(p.devDependencies["@capacitor/app"], "8.1.2");
  assert.equal(p.devDependencies["@capacitor/core"], "8.6.3");
  const g = readFileSync(join(ROOT, "android/app/capacitor.build.gradle"), "utf8");
  assert.match(g, /implementation project\(':capacitor-community-speech-recognition'\)/);
  assert.match(g, /implementation project\(':capacitor-app'\)/);
  const sp = readFileSync(join(ROOT, "www/js/speech.js"), "utf8");
  assert.match(sp, /Capacitor\.Plugins\.SpeechRecognition/);
  assert.match(sp, /"en-GB"/);
});

test("no request or header is logged, and the key never leaves Settings and the parse call", () => {
  for (const f of files.filter((f) => f.startsWith("www/js/"))) {
    const s = readFileSync(join(ROOT, f), "utf8");
    assert.doesNotMatch(s, /console\.(log|info|debug|warn|error|trace)/, f);
  }
  const callers = files.filter((f) => f.startsWith("www/js/") && /\bapiKey\(\)/.test(readFileSync(join(ROOT, f), "utf8")));
  assert.deepEqual(callers.sort(), ["www/js/app.js", "www/js/filing.js", "www/js/store.js"]);
});

test("the pages log one constant line and no other: the release check waits for it (scripts/release/smoke.sh)", () => {
  const html = files.filter((f) => /^www\/.*\.html$/.test(f)).map((f) => readFileSync(join(ROOT, f), "utf8")).join("\n");
  assert.deepEqual(html.match(/console\b[^;]*;/g), ['console.log("release: page ready");']);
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
  const css = look(); // both CSS files, the values of the tokens in place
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
