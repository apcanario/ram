// Planted faults of the store: `node test/data/data.mjs plant` puts each one into the code that the scenes load (never on the disk)
// and looks if the record finds it. see: the scenes that must say it, by the beginning of the name.
const swap = (file) => (from, to) => ({ [file]: (text) => text.replace(from, to) });
const store = swap("js/store.js"), rules = swap("js/rules.js"), engine = swap("engines/storage.js");

export const PLANTS = [
  { name: "the upgrade changes only the first row of a store", files: store("    c.continue();\n", ""), see: ["open: v1-last"] },
  { name: "the index of the tasks has another name", files: store('createIndex("status", "status")', 'createIndex("state", "status")'), see: ["open: no database"] },
  { name: "a field of version 1 is lost in the upgrade", files: rules("bakedIn: (t.bakedIn ?? []).map(({ id, label }) => ({ id, label })), description: base", "bakedIn: [], description: base"), see: ["open: v1-first"] },
  { name: "the note of the version is not written", files: store("tx.objectStore(META).put({ schemaVersion: v }, META);", ""), see: ["open: v1-new"] },
  { name: "the import does not clear the days", files: store('for (const name of ["slotTypes", "days", "tasks"]) {', 'for (const name of ["slotTypes", "tasks"]) {'), see: ["cut: the import"] },
  { name: "the import takes the key away", files: store("{ apiKey: s.apiKey ?? null, baseline: data.baseline }", "{ apiKey: null, baseline: data.baseline }"), see: ["import:"] },
  { name: "the backup holds the key", files: rules("settings: { baseline: structuredClone(settings?.baseline ?? []) }", "settings: structuredClone(settings)"), see: ["open: v2"] },
  { name: "the backup has another space in it", files: store("JSON.stringify(await this.exportBackup(now), null, 1)", "JSON.stringify(await this.exportBackup(now), null, 2)"), see: ["open: v2"] },
  { name: "a write that fails is not taken back", files: engine("try { tx.abort(); } catch { /* it is over already */ }", ""), see: ["cut: the import", "cut: a small write"] },
  { name: "a write says done before the disk has it", files: engine("    await end; ", "    end.catch(() => {}); "), see: ["full: the disk has no room"] },
  { name: "a blocked open waits for ever", files: { "engines/storage.js": (t) => t.replace("req.onblocked = blocked;", "").replace("if (idb.databases)", "if (false)") }, see: ["tabs: an older one"] },
  // the faults that RAM-4 repaired, put back
  { name: "a tab does not let go when a later version comes", files: store("if (e.newVersion !== null) base.close();", ""), see: ["tabs: this one is open"] },
  { name: "an open that was given up keeps its connection", files: engine("if (over) req.result.close(); else resolve", "resolve"), see: ["tabs: an older one"] },
  { name: "a third tab hears nothing", files: engine("if (idb.databases)", "if (false)"), see: ["tabs: a third one"] },
  { name: "a backup with a task twice is taken", files: rules('return "a task twice";', "{}"), see: ["import:"] },
  { name: "the reason of the browser is lost", files: engine("tx.onabort = () =>", "tx.onabort = tx.onerror = () =>"), see: ["cut: the import"] },
  { name: "the database is opened under another name", files: store('name = "ram"', 'name = "ram2"'), see: ["open: v2"] },
  { name: "an undo writes in the wrong order", files: store("[...token.changes].reverse()", "token.changes.slice(0, 1)"), see: ["use: v1-last"] },
  { name: "the import is two transactions", files: store("await done(os.clear());", "await done(os.clear()); if (name === 'tasks') { tx.commit(); await new Promise((ok) => { tx.addEventListener('complete', ok); }); tx = this.db.transaction(STORES, 'readwrite'); }"), see: ["cut: the browser is killed in the import"] },
  // what a fresh reader planted in the first form of this proof, and it was not found (RAM-1)
  { name: "an item is added to a day that was read in another transaction", files: { "js/store.js": (t) => t.replace(/(  addItem\(date, type, item\) \{\n)    return this\._write\((.*?), async \(tx\) => \{\n      const day = .*?\n([\s\S]*?)\n    \}\);\n/, "$1    return this.day(date).then((day) => this._write($2, async (tx) => {\n$3\n    }));\n") }, see: ["much: calls"] },
  { name: "the backup holds 100 notes at most", files: store('tasks: await done(tx.objectStore("tasks").getAll()),\n    }));\n    return makeBackup', 'tasks: await done(tx.objectStore("tasks").getAll(null, 100)),\n    }));\n    return makeBackup'), see: ["much: each"] },
  { name: "the backup holds 60 days at most", files: store('days: await done(tx.objectStore("days").getAll()),\n      tasks: await done(tx.objectStore("tasks").getAll()),\n    }));\n    return makeBackup', 'days: await done(tx.objectStore("days").getAll(null, 60)),\n      tasks: await done(tx.objectStore("tasks").getAll()),\n    }));\n    return makeBackup'), see: ["much: each"] },
  { name: "the words of a long note are cut", files: rules('transcript: String(transcript ?? "").trim(), createdAt', 'transcript: String(transcript ?? "").trim().slice(0, 300), createdAt'), see: ["much: each"] },
  { name: "the rollover sends back 20 notes at most", files: store('getAll("pulled")), today)', 'getAll("pulled", 20)), today)'), see: ["much: each"] },
  { name: "a day is planned again when two ask at once", files: store("const have = await done(os.get(date));\n      if (have) return have;", "if (this.sure) { const have = await done(os.get(date)); if (have) return have; }"), see: ["much: calls"] },
];
