// The media kit's seeding harness (built into .media/app by tools/media/build.mjs; never shipped). ?scene= names what
// the database holds before the real app boots. All content is invented (tools/play-fixture.json, tools/seed-demo.json,
// and the words below), written through the store as Plan would. The kit freezes Date at media.toml's [time].
import { openStore } from "./js/store.js";
import * as r from "./js/rules.js";

const scene = new URLSearchParams(location.search).get("scene");
const native = () => { window.Capacitor = { isNativePlatform: () => true }; };
const json = async (file) => (await fetch(file)).json();

/** Moves Date back whole days, for the two case shots first taken on Sunday 6 Dec (kept, so their dates still match). */
function daysBack(n) {
  const Real = Date;
  const now = () => Real.now() - n * 864e5;
  globalThis.Date = class extends Real {
    constructor(...a) { if (a.length) super(...a); else super(now()); }
    static now() { return now(); }
  };
}

/** Saved days, as Plan would leave them. Items: text, {chip}, or {task} (a parked title pulled onto the day). */
async function putDays(s, days, { save = true } = {}) {
  for (const [date, slots] of Object.entries(days)) {
    const types = await s.slotTypes();
    const day = { ...r.makeDay(date, "weekday", slots.map((x) => x.type)), baseline: r.baselineSnapshot(await s.baseline()) };
    const put = await s.putDay(day);
    if (!put.ok) throw new Error(put.reason);
    for (const { type, items = [] } of slots) {
      for (const it of items) {
        let item;
        if (typeof it === "string") item = { kind: "text", text: it };
        else if (it.chip) {
          const c = types.find((t) => t.id === type).bakedIn.find((x) => x.label === it.chip);
          item = { kind: "chip", chipId: c.id, text: c.label };
        } else item = { kind: "task", taskId: (await s.tasks()).find((x) => x.title === it.task).id };
        const a = await s.addItem(date, type, item);
        if (!a.ok) throw new Error(`${type}: ${a.reason}`);
      }
    }
    if (save) await s.saveDay(date);
  }
}

async function load(s, file, change = (data) => data) {
  await s.showToday(r.localDateKey()); // as the app's first open, before the data arrives
  const b = await s.importBackup(await change(await json(file)));
  if (!b.ok) throw new Error(b.reason);
}

/** The case shots: the demo seed (the tests read it too, so the file stays) with the neutral baseline of the store shots. */
async function loadCase(s) {
  const { baseline } = (await json("play-fixture.json")).settings;
  await load(s, "seed-demo.json", (demo) => ({ ...demo, settings: { ...demo.settings, baseline } }));
}

const SCENES = {
  // The Play Store shots: the APK's look (native), no API key.
  async play(s) {
    native();
    await load(s, "play-fixture.json");
    const today = "2026-12-07";
    await putDays(s, {
      [today]: [
        { type: "work", items: ["Draft the quarterly brief", "Review the hiring loop", "Call the printer"] },
        { type: "personal", items: [{ chip: "partner" }, { task: "Fix the leaking kitchen tap" }, "Pick up the dry cleaning"] },
        { type: "family", items: [{ chip: "parents" }, "Book dinner with Leo"] },
      ],
      "2026-12-08": [
        { type: "work", items: ["Prepare the roadmap review", "Send notes to Marta"] },
        { type: "personal", items: [{ chip: "meals" }] },
        { type: "sports", items: ["Swim 2 km"] },
      ],
    });
    // Ticked on today: the first work item, the partner chip, one baseline chip.
    const d = await s.day(today);
    for (const type of ["work", "personal"]) await s.tickItem(today, type, d.slots.find((x) => x.type === type).items[0].id, today);
    await s.tickBaseline(today, d.baseline[1].id, today);
  },
  async "case-today"(s) {
    await loadCase(s);
    await putDays(s, {
      [r.localDateKey()]: [
        { type: "work", items: ["Ship the roadmap", "Hiring panel notes", "Review Marta's deck"] },
        { type: "personal", items: [{ chip: "partner" }, { task: "Fix the leaking kitchen tap" }] },
        { type: "sports", items: ["Easy run", "Stretch"] },
      ],
    });
  },
  async "case-plan"(s) {
    daysBack(1);
    await loadCase(s);
    await putDays(s, {
      [r.addDays(r.localDateKey(), 1)]: [
        { type: "work", items: ["Ship the roadmap", "Hiring panel notes", "Review Marta's deck"] },
        { type: "personal", items: [{ chip: "partner" }, { chip: "house" }] },
      ],
    }, { save: false }); // planned, not saved: all three default chips are on
  },
  async "case-parked"(s) {
    daysBack(1);
    await loadCase(s);
  },
  // Web preview with a stand-in recogniser that hears one invented note.
  async "case-capture"(s) {
    window.webkitSpeechRecognition = class {
      start() {
        setTimeout(() => this.onresult?.({ results: [[{ transcript: "Ask Sofia about the gi samples for spring" }]] }), 0);
      }
      stop() { setTimeout(() => this.onend?.(), 0); }
      abort() {}
    };
    await loadCase(s);
  },
  // Settings, scrolled to an invented eighth category.
  async "case-categories"(s) {
    native();
    await loadCase(s);
    const g = await s.addCategory({ name: "Garden", hue: "#3FD0AC", description: "the garden: plants, watering, the tomatoes" }, () => "garden");
    if (!g.ok) throw new Error(g.reason);
    await s.setFixedItems("garden", [{ id: "g1", label: "mow" }, { id: "g2", label: "weed" }]);
    // The kit has no scroll step: once Settings has drawn, put Garden's name at y = 269 css px and say so.
    const timer = setInterval(async () => {
      const name = document.querySelector('[data-cat="garden"] .cat-name');
      const sheet = document.getElementById("settings");
      if (!name || sheet.hidden || document.body.dataset.busy) return;
      clearInterval(timer);
      await document.fonts.ready;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        sheet.scrollTop += name.getBoundingClientRect().top - 269;
        document.body.dataset.scrolled = "1";
      }));
    }, 20);
  },
};

const store = await openStore();
try {
  await SCENES[scene](store);
} finally {
  store.close();
}
await import("./js/app.js");
