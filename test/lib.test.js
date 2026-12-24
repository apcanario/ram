// npm run check: www/lib/ is as it came from the behaviour library of apcanario/toolkit. What `ui/take.py --check www/lib` does, with no clone of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const LIB = fileURLToPath(new URL("../www/lib/", import.meta.url));

test("www/lib/ is as it came: change a part in the toolkit, and take it again", () => {
  const lock = JSON.parse(readFileSync(`${LIB}lock.json`, "utf8"));
  assert.equal(lock.repo, "apcanario/toolkit");
  assert.match(lock.commit, /^[0-9a-f]{40}$/);
  assert.deepEqual(readdirSync(LIB).sort(), [...Object.keys(lock.files), "lock.json"].sort());
  for (const [f, sha] of Object.entries(lock.files)) assert.equal(createHash("sha256").update(readFileSync(LIB + f)).digest("hex"), sha, f);
});
