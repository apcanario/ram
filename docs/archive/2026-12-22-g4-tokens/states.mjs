// The states of the capture for step G4 (toolkit tokens/capture.mjs). The tool holds the clock and Math.random; here the
// date is Monday 7 December 2026, the ids are counted, and the web preview has no recogniser unless a state gives one.
export const init = `(() => {
  const R = Date, off = R.UTC(2026, 11, 7, 9) - R.UTC(2026, 0, 1); let n = 0;
  window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } };
  crypto.randomUUID = () => "10000000-0000-4000-8000-" + String(++n).padStart(12, "0");
  delete window.webkitSpeechRecognition; delete window.SpeechRecognition;
  const c = { value: { readText: async () => { throw new Error("no"); }, writeText: async () => { throw new Error("no"); } } };
  Object.defineProperty(navigator, "clipboard", c); document.execCommand = () => false;
})();`;
const NATIVE = "window.Capacitor = { isNativePlatform: () => true };";
const HEARS = `window.webkitSpeechRecognition = class { start() { setTimeout(() => this.onresult?.({ results: [[{ transcript: "Ask Sofia about the samples for spring" }]] }), 0); }
  stop() { setTimeout(() => this.onend?.(), 0); } abort() {} };`;
// The API answers that no slot fits: the toast "Couldn't place this". No request leaves the page.
const NOFIT = `${NATIVE} window.APIKEY = "invented"; const real = window.fetch; window.fetch = async (u, o) => /anthropic/.test(u)
  ? new Response(JSON.stringify({ content: [{ type: "text", text: JSON.stringify({ slot: null, title: "Ask about the samples", who: null, why: null, due: null }) }], stop_reason: "end_turn" }), { status: 200, headers: { "content-type": "application/json" } }) : real(u, o);`;

const idle = async (p, run) => { // no render in flight, twice, with the clock moved between
  for (let i = 0; i < 3; i++) { await p.waitForTimeout(40); // polled from here: a poll in the page would wait on the clock that stands still
    for (let k = 0; k < 500 && await p.evaluate(() => !!document.body.dataset.busy); k++) await p.waitForTimeout(20);
    await run(40); }
};
export const ready = async (p) => {
  p.on("pageerror", (e) => console.log("start:", e.message)); await p.evaluate(() => addEventListener("unhandledrejection", (e) => { window.WHY = String(e.reason); }));
  for (let i = 0; i < 400; i++) { if (await p.evaluate(() => (window.__run(20), document.body.dataset.ready))) return; await p.waitForTimeout(10); }
  throw new Error(`the app did not start: ${await p.evaluate(() => window.WHY)}`);
};
// The last step of each state: fonts, one full layout, and no caret.
const settle = async (p, run) => { await idle(p, run); await p.evaluate(async () => { await document.fonts.ready; const s = document.documentElement.style;
  s.caretColor = "transparent"; s.zoom = "1.01"; void document.body.offsetWidth; s.zoom = ""; void document.body.offsetWidth; }); await p.waitForTimeout(60); };
const tap = (sel) => async (p, run) => { await p.locator(sel).first().click(); await idle(p, run); };
const seq = (...f) => async (p, run) => { for (const g of f) await g(p, run); };
const plan = tap("#tab-plan"), parked = tap("#tab-parked"), settings = seq(parked, tap("#open-settings"));
const slot = (t) => seq(plan, tap(`#plan-board [data-type=${t}] .tile-main`));
const focus = tap("#today-board [data-type=work] .tile-name");
const see = (sel) => (p) => p.evaluate((s) => document.querySelector(s).scrollIntoView({ block: "start" }), sel);
const end = (sel) => (p) => p.evaluate((s) => { const e = document.querySelector(s); e.scrollTop = e.scrollHeight; }, sel);
const press = (sel) => async (p, run) => { const b = await p.locator(sel).first().boundingBox(); await p.mouse.move(b.x + 20, b.y + 20); await p.mouse.down(); await run(600); await p.mouse.up(); await idle(p, run); };
const row = seq(parked, tap(".prow-head"));
const keys = (n) => async (p) => { for (let i = 0; i < n; i++) await p.keyboard.press("Tab"); };
const low = (go) => async (p, run) => { await p.emulateMedia({ reducedMotion: "reduce" }); await run(20); await go(p, run); };
const EMPTY = "window.SCENE = 'empty';", none = async () => {};
const all = {
  today: none, "today-native": { init: NATIVE, go: none }, "today-ticked": tap("#today-board .item:not(.done)"),
  "today-unticked": tap("#today-board .item.done"), "today-past": tap("#today-prev"), "today-empty": { init: EMPTY, go: none },
  "today-dark": (p) => p.emulateMedia({ colorScheme: "dark" }),
  focus, "focus-ticked": seq(focus, tap("#focus-items .frow:not(.done)")), "focus-past": seq(tap("#today-prev"), tap("#today-board [data-type=studio] .tile-name")),
  plan, "plan-saved-day": seq(plan, tap("#plan-prev")), "plan-default": seq(plan, tap("#plan-next")), "plan-trip": seq(plan, tap("#plan-next"), tap("#plan-presets [data-preset=trip]")),
  "slot-work": slot("work"), "slot-chips-full": slot("personal"), "slot-family": slot("family"), "slot-person": seq(slot("family"), tap(".person-add")),
  "slot-new-item": seq(slot("family"), tap(".textbtn.add")), "slot-look": seq(slot("work"), tap(".look-row")), "slot-look-older": seq(slot("work"), tap(".look-row"), tap(".look .more")),
  "slot-look-none": seq(plan, tap("#plan-next"), tap("#plan-presets [data-preset=trip]"), tap("#plan-board .tile.open"), tap("#picker [data-type=studio]"), tap("#plan-board [data-type=studio] .tile-main"), tap(".look-row")),
  "picker-add": seq(plan, tap("#plan-board .tile.open")), "picker-swap": seq(plan, tap("#plan-board [data-type=work] .tag")),
  parked, "parked-row": row, "parked-older": seq(parked, tap(".more"), end("#view-parked")), "parked-end": seq(parked, end("#view-parked")), "parked-not-filed": seq(parked, tap("[data-group=unfiltered] .prow:last-child .prow-head"), end("#view-parked")), "parked-empty": { init: EMPTY, go: parked },
  "act-task": seq(parked, press(".prow-head")), "act-edit": seq(row, tap("[data-act=edit]")), "act-item": press("#today-board .item"),
  "toast-deleted": seq(row, tap("[data-act=delete]")), "toast-deleted-today": seq(press("#today-board .item"), tap("#act-delete")),
  "toast-no-fit": { init: NOFIT, go: async (p, run) => { await tap("#micbar")(p, run); await p.fill("#cap-input", "Ask about the samples"); await tap("#cap-park")(p, run); await p.waitForSelector("#toast[data-kind=couldnt]:not([hidden])"); } },
  "capture-listening": { init: HEARS, go: tap("#micbar") }, "capture-filing": { init: HEARS.replace("this.onend?.()", "0"), go: seq(tap("#micbar"), tap("#cap-stop")) },
  "capture-typed": tap("#micbar"), "capture-error": { init: NATIVE, go: tap("#micbar") },
  settings, "settings-key": { init: NATIVE, go: settings }, "settings-categories": seq(settings, see("#cat-list")), "settings-new": seq(settings, see("#cat-new"), tap("#cat-new .hue:nth-child(4)"), tap("#cat-add")),
  "settings-end": seq(settings, end("#settings")), "settings-export-box": seq(settings, tap("#copy-export"), end("#settings")), "settings-paste-box": seq(settings, tap("#paste-backup"), end("#settings")),
  "settings-copy-refused": seq(settings, tap("#copy-backup"), end("#settings")), "settings-confirm": seq(settings, see("#cat-list"), tap("[data-delete=work]")),
  "focus-ring-tab": keys(2), "focus-ring-button": seq(plan, keys(2)), "focus-ring-field": seq(slot("work"), async (p) => { await p.focus(".item-field"); await p.keyboard.press("End"); }),
  "error-no-data": { init: "indexedDB.open = () => { throw new Error('closed'); }; window.SCENE = 'empty';", go: none },
  privacy: async (p) => { await p.goto(new URL("privacy.html", p.url()).href); },
  "low-today": low(tap("#today-board .item:not(.done)")), "low-focus": low(focus), "low-slot": low(slot("work")), "low-plan": low(plan), "low-parked": low(row), "low-settings": low(settings),
};

// SHARD=i/n takes every n-th state, so that n captures run at the same time; ONLY=a,b takes these
const [i, n] = (process.env.SHARD ?? "0/1").split("/").map(Number), only = process.env.ONLY?.split(",");
export const states = Object.fromEntries(Object.entries(all).filter(([k]) => !only || only.includes(k)).filter((_, k) => k % n === i)
  .map(([k, v]) => [k, { init: v.init, go: async (p, run) => { await idle(p, run); await (v.go ?? v)(p, run); await (k === "privacy" ? p.evaluate(() => document.fonts.ready.then(() => {})) : settle(p, run)); } }]));
