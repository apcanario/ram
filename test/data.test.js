// npm run check: each old database over a fake IndexedDB gives what test/data/record/ holds (made by the code of main, in Chromium).
// The whole proof, with cut-off writes, two tabs and a full disk, needs the browser: npm run data.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { IDBFactory } from "fake-indexeddb";
import { openStore } from "../www/js/store.js";
import { dump, load, tell } from "./data/parts.js";

const read = (f) => readFileSync(new URL(`data/${f}`, import.meta.url), "utf8");
const NOON = new Date("2026-12-09T12:00:00.000Z");
process.env.TZ = "UTC"; // the export writes local times; the record is of a browser in UTC

for (const f of ["v1-new", "v1-first", "v1-last", "v1-odd", "v2", "v2-odd"]) {
  test(`the database ${f}: what the upgrade leaves, and the export byte for byte`, async () => {
    const idb = new IDBFactory();
    await load(idb, "ram", JSON.parse(read(`fixtures/${f}.json`)));
    const s = await openStore({ idb });
    const out = `the backup\n${await s.exportJSON(NOON)}\nthe export\n${await s.exportText(NOON)}\n`;
    s.close();
    const record = read(`record/open-${f}.txt`);
    assert.equal(tell(await dump(idb, "ram")), record.slice(record.indexOf("after the first open\n") + 21, record.indexOf("\n\nafter the second open")));
    assert.equal(out, record.slice(record.indexOf("the backup\n")));
  });
}
