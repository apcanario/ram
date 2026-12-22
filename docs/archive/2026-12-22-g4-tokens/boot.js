// Seeds the database, then boots the app (dist.sh puts this file in place of js/app.js). window.SCENE is set by states.mjs.
// All content is invented. The clock is Monday 7 December 2026.
import { openStore } from "./js/store.js";
import * as r from "./js/rules.js";

const TODAY = "2026-12-07", PAST = "2026-12-04", TOMORROW = "2026-12-08";
if (window.SCENE !== "empty") {
  const data = await (await fetch("play-fixture.json")).json();
  const more = (n, o) => ({ ...data.tasks[0], id: `00000000-0000-4000-8000-00000000000${n}`, title: `Older note number ${n}`, createdAt: `2026-11-0${n}T10:00:00.000Z`, ...o });
  Object.assign(data.tasks[0], { who: "Marta", why: "She presents it on Thursday", due: "2026-12-10" });
  data.tasks.push(...[1, 2, 3, 4, 5, 6].map((n) => more(n, {})));
  data.tasks.push(more(7, { title: "A note that was not filed", slot: null, status: "unplaced", error: { kind: "http", status: 400, type: "invalid_request_error", message: "An invented reason" } }));
  const s = await openStore();
  try {
    await s.showToday(TODAY);
    const b = await s.importBackup(data);
    if (!b.ok) throw new Error(b.reason);
    const put = async (date, slots, save = true) => {
      const types = await s.slotTypes();
      const p = await s.putDay({ ...r.makeDay(date, "weekday", slots.map((x) => x[0])), baseline: r.baselineSnapshot(await s.baseline()) });
      if (!p.ok) throw new Error(p.reason);
      for (const [type, ...items] of slots) for (const it of items) {
        const chip = types.find((t) => t.id === type).bakedIn.find((c) => c.label === it), task = (await s.tasks()).find((t) => t.title === it);
        const a = await s.addItem(date, type, chip ? { kind: "chip", chipId: chip.id, text: chip.label } : task ? { kind: "task", taskId: task.id } : { kind: "text", text: it });
        if (!a.ok) throw new Error(`${type}: ${a.reason}`);
      }
      if (save) await s.saveDay(date);
    };
    await put(PAST, [["work", "Send the numbers"], ["studio", "Order the labels", "Write to the printer"], ["coaching", "Print the roster"]]);
    await put(TODAY, [["work", "Draft the quarterly brief", "Review the hiring loop", "Call the printer"], ["personal", "partner", "Fix the leaking kitchen tap", "Pick up the dry cleaning"], ["family", "parents", "Book dinner with Leo"]]);
    await put(TOMORROW, [["work", "Prepare the roadmap review", "Book a room for the hiring panel"], ["personal", "meals", "partner", "house"], ["family"]]);
    const d = await s.day(TODAY);
    for (const type of ["work", "personal"]) await s.tickItem(TODAY, type, d.slots.find((x) => x.type === type).items[0].id, TODAY);
    await s.tickBaseline(TODAY, d.baseline[1].id, TODAY);
    if (window.APIKEY) await s.setApiKey(window.APIKEY);
  } finally { s.close(); }
}
await import("./js/app.js");
