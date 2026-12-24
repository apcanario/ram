// npm run check: www/lib/ is as it came from the behaviour library of apcanario/toolkit. What `ui/take.py --check www/lib` does, with no clone of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const LIB = fileURLToPath(new URL("../www/lib/", import.meta.url));

test("www/parts/ only sends old scripts of a cache to www/lib/ (backlog/34)", () => {
  const parts = LIB.replace("/lib/", "/parts/"), files = readdirSync(parts).sort();
  assert.deepEqual(files, ["core.js", "edit-list.js", "fit.js", "grouped-list.js", "long-press.js", "tick-row.js"]);
  for (const f of files) assert.deepEqual(readFileSync(parts + f, "utf8").split("\n").filter((l) => l && !l.startsWith("//")), [`export * from "../lib/${f}";`]);
});

test("www/lib/ is as it came: change a part in the toolkit, and take it again", () => {
  const lock = JSON.parse(readFileSync(`${LIB}lock.json`, "utf8"));
  assert.equal(lock.repo, "apcanario/toolkit");
  assert.match(lock.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(readdirSync(LIB).sort(), [...Object.keys(lock.files), "lock.json"].sort());
  for (const [f, sha] of Object.entries(lock.files)) assert.equal(createHash("sha256").update(readFileSync(LIB + f)).digest("hex"), sha, f);
});
