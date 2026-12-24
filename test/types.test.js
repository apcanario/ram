// npm run check: the loose type check (apcanario/toolkit, gate/README.md). TypeScript reads the plain modules of the app and finds a wrong name,
// a wrong argument, a wrong use of the browser. By hand: npx tsc -p tsconfig.check.json. After apcanario/esc test/types.test.mjs, commit 070c8f4.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const types = (project) => { const got = spawnSync(process.execPath, ["node_modules/typescript/bin/tsc", "--pretty", "false", "-p", project], { cwd: ROOT, encoding: "utf8" }); return { ok: got.status === 0, said: (got.stdout + got.stderr).trim() }; };

test("the app has no error of types", () => { const { ok, said } = types("tsconfig.check.json"); assert.ok(ok, said); });

test("the check finds the three faults of test/types-bad/bad.js", () => {
  const lines = types("test/types-bad/tsconfig.json").said.split("\n");
  assert.equal(lines.length, 3, lines.join("\n"));
  for (const n of [4, 5, 6]) assert.ok(lines.some((l) => l.includes(`bad.js(${n},`)), `line ${n}`);
});
