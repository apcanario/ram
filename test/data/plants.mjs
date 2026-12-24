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
  { name: "a blocked open waits for ever", files: engine("req.onblocked = () => reject(new Error('database blocked by another tab'));", ""), see: ["tabs: an older one"] },
  { name: "this tab lets go when a later version comes", files: engine("resolve(work(req.result))", "{ req.result.onversionchange = () => req.result.close(); resolve(work(req.result)); }"), see: ["tabs: this one is open"] },
  { name: "the database is opened under another name", files: store('name = "ram"', 'name = "ram2"'), see: ["open: v2"] },
  { name: "an undo writes in the wrong order", files: store("[...token.changes].reverse()", "token.changes.slice(0, 1)"), see: ["use: v1-last"] },
  { name: "the import is two transactions", files: store("await done(os.clear());", "await done(os.clear()); if (name === 'tasks') { tx.commit(); await new Promise((ok) => { tx.addEventListener('complete', ok); }); tx = this.db.transaction(STORES, 'readwrite'); }"), see: ["cut: the browser is killed in the import"] },
];
