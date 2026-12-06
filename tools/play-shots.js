// S6: the Play Store phone screenshots, kit/play/screenshots/, 1080x1920 (414x736 css px at 1080/414 = 2.61x, 9:16), PNG.
// Taken by Playwright from a fixture database with invented content only: tools/play-fixture.json (S7: the demo seed's
// invented names and parked tasks, without the task in the shomen category, a real brand, and with an invented baseline:
// water, stretch, read, no screens) plus the days below, written through the store as Plan would. The app runs as
// the APK does (window.Capacitor native), with no API key set, on a fake clock (Monday 7 Dec 2026, 09:00), so the
// shots are the same every run. Nothing is hand-edited: run `npm run play-shots`, or `npm run smoke`, which calls this
// and checks every file. Screens: Today, the focus view, Plan, a slot sheet, Parked, Settings without a key.
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const SHOTS_DIR = `${ROOT}kit/play/screenshots/`;
export const SHOTS = ["1-today", "2-focus", "3-plan", "4-slot-sheet", "5-parked", "6-settings"];
const seed = JSON.parse(readFileSync(`${ROOT}tools/play-fixture.json`, "utf8"));

// The fixture days, invented. Items: text, {chip}, or {task} (a parked title from the seed, pulled onto the day).
const TODAY = "2026-12-07";
const TOMORROW = "2026-12-08";
const DAYS = {
  [TODAY]: [
    { type: "work", items: ["Draft the quarterly brief", "Review the hiring loop", "Call the printer"] },
    { type: "personal", items: [{ chip: "partner" }, { task: "Fix the leaking kitchen tap" }, "Pick up the dry cleaning"] },
    { type: "family", items: [{ chip: "parents" }, "Book dinner with Leo"] },
  ],
  [TOMORROW]: [
    { type: "work", items: ["Prepare the roadmap review", "Send notes to Marta"] },
    { type: "personal", items: [{ chip: "meals" }] },
    { type: "sports", items: ["Swim 2 km"] },
  ],
};
// Ticked on today: the first work item, the partner chip, one baseline chip.
const TICKS = [["work", 0], ["personal", 0]];

const settled = (page) => page.waitForFunction(() => !document.body.dataset.busy && document.body.dataset.ready === "1");

function inStore(page, fn, arg = null) {
  return page.evaluate(async ([src, a]) => {
    const { openStore } = await import("./js/store.js");
    const rules = await import("./js/rules.js");
    const s = await openStore();
    try {
      // eslint-disable-next-line no-new-func
      return await new Function("s", "r", "a", `return (${src})(s, r, a);`)(s, rules, a);
    } finally {
      s.close();
    }
  }, [fn.toString(), arg]);
}

async function fixture(page) {
  await inStore(page, async (s, r, { seed, days, today, ticks }) => {
    const b = await s.importBackup(seed);
    if (!b.ok) throw new Error(b.reason);
    for (const [date, slots] of Object.entries(days)) {
      const types = await s.slotTypes();
      const day = { ...r.makeDay(date, "weekday", slots.map((x) => x.type)), baseline: r.baselineSnapshot(await s.baseline()) };
      const put = await s.putDay(day);
      if (!put.ok) throw new Error(put.reason);
      for (const { type, items } of slots) {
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
      await s.saveDay(date);
    }
    const d = await s.day(today);
    for (const [type, n] of ticks) {
      const slot = d.slots.find((x) => x.type === type);
      await s.tickItem(today, type, slot.items[n].id, today);
    }
    await s.tickBaseline(today, d.baseline[1].id, today);
    return true;
  }, { seed, days: DAYS, today: TODAY, ticks: TICKS });
  await page.reload();
  await page.waitForSelector("body[data-ready='1']");
  await settled(page);
}

async function tab(page, name) {
  await page.click(`#tab-${name}`);
  await page.waitForSelector(`#view-${name}:not([hidden])`);
  await settled(page);
}

/**
 * Takes the six shots with `browser` against the app served at `base`. Returns, per shot, its file and the text that was
 * on screen (for smoke's checks), and the requests that left the page.
 */
export async function playShots(browser, base) {
  mkdirSync(SHOTS_DIR, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 414, height: 736 }, deviceScaleFactor: 1080 / 414, reducedMotion: "reduce" });
  await context.clock.install({ time: new Date(2026, 11, 7, 9, 0, 0) });
  await context.addInitScript(() => { window.Capacitor = { isNativePlatform: () => true }; });
  const page = await context.newPage();
  const outside = [];
  const errors = [];
  page.on("request", (r) => { if (!r.url().startsWith(base)) outside.push(r.url()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(base);
  await page.waitForSelector("body[data-ready='1']");
  await fixture(page);
  const out = [];
  const shot = async (name, selector) => {
    await page.evaluate(() => document.fonts.ready);
    await settled(page);
    const file = `${SHOTS_DIR}${name}.png`;
    await page.screenshot({ path: file });
    out.push({ name, file, text: await page.locator(selector).innerText() });
  };

  await tab(page, "today");
  await shot("1-today", "#view-today");

  await page.click("#today-board [data-type=work] .tile-name");
  await page.waitForSelector("#focus:not([hidden])");
  await shot("2-focus", "#focus");
  await page.click("#focus-back");
  await page.waitForSelector("#focus", { state: "hidden" });

  await tab(page, "plan");
  await shot("3-plan", "#view-plan");

  await page.click("#plan-board .tile.set[data-type=work] .tile-main");
  await page.waitForSelector("#slot:not([hidden])");
  await shot("4-slot-sheet", "#slot");
  await page.click("#slot-done");
  await page.waitForSelector("#slot", { state: "hidden" });

  await tab(page, "parked");
  await shot("5-parked", "#view-parked");

  await page.click("#open-settings");
  await page.waitForSelector("#settings:not([hidden])");
  await page.waitForSelector("#api-key");
  await settled(page);
  const key = await page.locator("#api-key").count() ? await page.locator("#api-key").inputValue() : null;
  await shot("6-settings", "#settings");
  const stored = await inStore(page, async (s) => s.apiKey());

  await context.close();
  return { shots: out, outside, errors, keyField: key, storedKey: stored };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chromium } = await import("playwright");
  const { serve } = await import("./serve.js");
  const server = await serve(0);
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}).catch(() => chromium.launch({ channel: "chrome" }));
  try {
    const r = await playShots(browser, `http://127.0.0.1:${server.address().port}/`);
    for (const s of r.shots) console.log(s.file);
    if (r.errors.length) { console.error(r.errors.join("\n")); process.exitCode = 1; }
  } finally {
    await browser.close();
    server.close();
  }
}
