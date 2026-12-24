// npm run check: ram's own parts for the behaviour library (docs/plans/ram-2/lib/, for apcanario/toolkit). www/parts/ is a plain copy, each part has its
// contract, its bare markup and its guide in the form of the library, and no part knows ram. What they do in a browser: npm run parts.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { SLOT_TYPES } from "../www/js/rules.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url)), LIB = `${ROOT}docs/plans/ram-2/lib/`, COPY = `${ROOT}www/parts/`;
const PARTS = readdirSync(LIB).filter((f) => f.endsWith(".js")).map((f) => f.slice(0, -3)), json = (f) => JSON.parse(readFileSync(`${LIB}parts/${f}`, "utf8"));

test("www/parts/ is its source, byte for byte: change docs/plans/ram-2/lib/, then copy it", () => {
  assert.deepEqual(readdirSync(COPY).sort(), ["core.js", ...PARTS.map((p) => `${p}.js`)].sort());
  for (const p of PARTS) assert.ok(readFileSync(`${LIB}${p}.js`).equals(readFileSync(`${COPY}${p}.js`)), p);
  assert.match(readFileSync(`${COPY}core.js`, "utf8"), /^export \* from '\.\.\/lib\/core\.js';$/m, "one core in the page");
});

test("each part has a contract, markup with its elements, and a guide", () => {
  const all = [...PARTS, "button", "card", "choice", "disclosure", "field", "pager", "row", "sheet", "slider", "switch", "tabs", "toast"];
  const named = PARTS.flatMap((p) => { const g = json(`${p}.guide.json`); return [...g.related, ...g.not_when.map((n) => n.instead)].filter((n) => n !== p); });
  for (const p of PARTS) {
    const c = json(`${p}.json`), g = json(`${p}.guide.json`);
    assert.deepEqual([c.part, g.part], [p, p]);
    for (const k of ["elements", "states", "events", "keys", "sets", "controlled", "front_draws", "library_never"]) assert.ok(k in c, `${p}.json: ${k}`);
    assert.deepEqual(Object.keys(g), ["part", "is", "use_when", "not_when", "app_gives", "words", "examples", "access", "limits", "related", "status"]);
    assert.ok(g.is.length <= 140, `${p}: is`);
    for (const u of g.use_when) assert.match(u.seen, /^[\w.-]+ \S+: .+, at [0-9a-f]{7,40}$|^docs\/plans\/\S+\.md, .+/, `${p}: ${u.say}`);
    for (const n of [...g.related, ...g.not_when.map((x) => x.instead)]) assert.ok(all.includes(n) || n === "none" || n.startsWith("native:"), `${p}: ${n}`);
    assert.doesNotMatch(JSON.stringify({ ...g, use_when: g.use_when.map((u) => u.say) }), /\b(Arrow\w*|Enter|Space|Tab|Home|End|Escape|Shift|Backspace|Delete)\b/, `${p}: the contract has the keys`);
    assert.ok(named.includes(p), `${p}: another guide names it`);
    assert.equal(g.examples[0].good, true);
    for (const e of g.examples) {
      const markup = readFileSync(`${LIB}parts/${e.markup}`, "utf8"), must = Object.entries(c.elements).filter(([, v]) => !/^optional\b/.test(v)).map(([k]) => k);
      for (const k of must) assert.match(markup, new RegExp(`data-el="${k}"`), `${e.markup}: ${k}`);
    }
  }
});

test("a part has no word of ram and no colour", () => {
  for (const f of readdirSync(LIB).filter((n) => n.endsWith(".js"))) {
    const s = readFileSync(LIB + f, "utf8");
    assert.doesNotMatch(s, /\bram\b|parked|baseline|capture sheet|\bslot\b/i, f);
    assert.doesNotMatch(s, /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch/i, f);
    for (const t of SLOT_TYPES.filter((x) => x.name.length > 5)) assert.ok(!s.includes(t.name), `${f}: ${t.name}`);
  }
});
