// The moving parts of ram, before and after: the strikethrough of a tick (.25 s), the same in the focus view, a sheet that slides up (.22 s).
// Real clock, processor slowed 6 times: node fade.mjs <dist main> <dist branch>. Runs alternate, the median of 9 is printed.
import { createRequire } from "node:module"; import { resolve } from "node:path"; import { pathToFileURL } from "node:url";
const { chromium } = createRequire(resolve("x.js"))("playwright"), { serve } = await import(pathToFileURL(resolve("tools/serve.js")));
const br = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" }), dists = process.argv.slice(2), got = {};
const date = `{ const R = Date, off = new R(2026, 11, 7, 9) - R.now(); window.Date = class extends R { constructor(...a) { if (a.length) super(...a); else super(R.now() + off); } static now() { return R.now() + off; } }; }`;
const pages = [];
for (const d of dists) { const srv = await serve(0, resolve(d) + "/"), c = await br.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 }), p = await c.newPage();
  await p.addInitScript(date); await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`); await p.waitForSelector("body[data-ready='1']"); await p.waitForTimeout(300);
  const cdp = await c.newCDPSession(p); await cdp.send("Performance.enable"); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 6 }); pages.push({ d, p, cdp, srv }); }
const one = async ({ d, p, cdp }, name, sel) => { await p.bringToFront(); const m = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value])); const a = await m();
  const n = await p.evaluate((s) => { document.querySelector(s).click(); return new Promise((r) => { let n = 0; const t0 = performance.now(), f = () => (n++, performance.now() - t0 < 400 ? requestAnimationFrame(f) : r(n)); requestAnimationFrame(f); }); }, sel);
  const b = await m(); (got[name] ??= {})[d] ??= []; got[name][d].push([n, (b.RecalcStyleDuration - a.RecalcStyleDuration) * 1000, (b.LayoutDuration - a.LayoutDuration) * 1000]); };
for (let i = 0; i < 9; i++) for (const x of i % 2 ? [...pages].reverse() : pages) {
  await one(x, "tick on the board", "#today-board .item"); await one(x, "sheet slides up", "#today-board .tile-name"); await one(x, "tick in the focus view", "#focus-items .frow");
  await x.p.evaluate(() => document.querySelector("#focus-back").click()); await x.p.waitForTimeout(150); }
const mid = (v) => v.sort((a, b) => a - b)[v.length >> 1];
for (const [name, by] of Object.entries(got)) for (const d of dists) console.log(name.padEnd(24), d.split("/").pop().padEnd(10), `${mid(by[d].map((v) => v[0]))} frames in 0.4 s, style ${mid(by[d].map((v) => v[1])).toFixed(1)} ms, layout ${mid(by[d].map((v) => v[2])).toFixed(1)} ms`);
await br.close(); for (const { srv } of pages) srv.close();
