// npm run check: the values of the look come from design/tokens.json, and each page and each copy of a value has them.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { SLOT_TYPES } from "../www/js/rules.js";
import { css, tokens } from "../tools/css.js";

const ROOT = new URL("..", import.meta.url).pathname;
const read = (f) => readFileSync(ROOT + f, "utf8");

test("www/css/tokens.css is what design/tokens.json gives (tools/tokens.mjs, the toolkit's check)", () => {
  assert.match(execFileSync("node", ["tools/tokens.mjs", "design/tokens.json", "www/css/tokens.css"], { cwd: ROOT, encoding: "utf8" }), /^tokens ok/);
});

test("every page links tokens.css, then app.css; the page of the app the library's rules before them", () => {
  const pages = readdirSync(`${ROOT}www`).filter((f) => f.endsWith(".html"));
  assert.deepEqual(pages, ["index.html", "privacy.html"]);
  for (const f of pages) {
    const sheets = [...read(`www/${f}`).replace(/<!--[\s\S]*?-->/g, "").matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
    assert.deepEqual(sheets, f === "index.html" ? ["lib/lib.css", "css/tokens.css", "css/app.css?v=2"] : ["css/tokens.css", "css/app.css"], f);
  }
});

test("the APK takes the folder that holds tokens.css", () => {
  assert.match(read("capacitor.config.ts"), /webDir: "www"/);
});

test("app.css defines no token, uses no unknown name and holds no colour of its own", () => {
  const own = read("www/css/app.css").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(own, /[{;\s]--[\w-]+\s*:/);
  assert.doesNotMatch(own, /#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/i);
  assert.deepEqual([...new Set([...css().matchAll(/var\(--([\w-]+)/g)].map((m) => m[1]))].filter((k) => !(k in tokens())), ["c"]); // --c: the hue the app sets
});

test("the same colours outside the CSS: the seeded categories, the browser bar, the APK's ground", () => {
  const t = tokens();
  assert.equal(SLOT_TYPES.length, 7);
  for (const s of SLOT_TYPES) assert.equal(s.hue, t[s.id], s.id);
  for (const f of ["www/index.html", "www/privacy.html"]) assert.equal(read(f).match(/name="theme-color" content="([^"]+)"/)[1], t.ground, f);
  assert.equal(read("capacitor.config.ts").match(/backgroundColor: "([^"]+)"/)[1], t.ground);
  assert.equal(read("android/app/src/main/res/values/ic_launcher_background.xml").match(/>(#[^<]+)</)[1], t.ground);
});
