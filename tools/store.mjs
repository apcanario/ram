// The phone pictures of Google Play: takes each screen of [store] in media.toml from the app as it is, with the invented day of
// tools/play-fixture.json, and frames it. Writes kit/play/screenshots/, the same files in fastlane/, and media.lock.
// `npm run store` draws the icon and the banner first (tools/make_icon.py), then runs this.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { launch } from "../test/browser.mjs";
import { buildMediaApp } from "./media/build.mjs";
import { serve } from "./serve.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const OUT = ["kit/play/screenshots", "fastlane/metadata/android/en-GB/images/phoneScreenshots"];

/** media.toml (Python reads the TOML; node has no reader). */
const media = () => JSON.parse(execFileSync("python3", ["-c", "import json,tomllib;print(json.dumps(tomllib.load(open('media.toml','rb'))))"], { cwd: ROOT, encoding: "utf8" }));

/** Opens each store screen and calls `each(page, screen)`; `opened(page, base)` runs before the page loads. Smoke uses it too. */
export async function storeScreens(browser, each, opened = () => {}) {
  const { store, time } = media();
  const app = await serve(0, buildMediaApp());
  const base = `http://127.0.0.1:${app.address().port}`;
  try {
    for (const s of store.screens) {
      const context = await browser.newContext({ viewport: { width: store.width, height: store.height }, deviceScaleFactor: store.scale, reducedMotion: "reduce", timezoneId: "UTC", locale: "en-US" });
      const page = await context.newPage();
      await page.clock.setFixedTime(time.fixed);
      opened(page, base);
      await page.goto(base + s.route);
      for (const sel of s.clicks ?? []) await page.click(sel);
      await page.waitForSelector(s.wait);
      await page.evaluate(() => document.fonts.ready);
      await each(page, s);
      await context.close();
    }
  } finally {
    app.close();
  }
}

/** The frame, the same in all apps of the family: ground, caption, one circle at place 1 of a row of 6, the app's own screen. */
const frame = (font, caption, screen) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Caption; font-weight: 800; src: url(data:font/woff2;base64,${font}) format("woff2"); }
body { margin: 0; background: #1c1d1f; }
svg { display: block; font: 800 76px Caption; }
img { position: absolute; left: 80px; top: 320px; width: 920px; height: 1520px; border-radius: 24px; }
</style><svg width="1080" height="1920"><text x="80" y="160" fill="#fff">${caption}</text><circle cx="114" cy="240" r="34" fill="#F58FB8"/></svg>
<img src="data:image/png;base64,${screen}">`;

async function main() {
  const browser = await launch();
  try {
    const font = readFileSync(`${ROOT}node_modules/@fontsource/dm-sans/files/dm-sans-latin-800-normal.woff2`).toString("base64");
    const framer = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    const made = [];
    await storeScreens(browser, async (page, s) => {
      await framer.setContent(frame(font, s.caption, (await page.screenshot()).toString("base64")));
      const fits = await framer.evaluate(async () => {
        await Promise.all([document.fonts.load("800 76px Caption"), document.querySelector("img").decode()]);
        return document.fonts.check("800 76px Caption") && document.querySelector("text").getBoundingClientRect().right <= 1000;
      });
      if (!fits) throw new Error(`${s.name}: the caption is wider than the screen, or its font is not there`);
      made.push([`${s.name}-play.png`, await framer.screenshot()]);
    });
    for (const dir of OUT) {
      rmSync(`${ROOT}${dir}`, { recursive: true });
      mkdirSync(`${ROOT}${dir}`);
      for (const [name, png] of made) writeFileSync(`${ROOT}${dir}/${name}`, png);
    }
    // The lock: the same list as the media kit makes (icons, kit/play/, the case shots), with the hashes of now.
    const others = readFileSync(`${ROOT}media.lock`, "utf8").trim().split("\n").map((l) => l.slice(66)).filter((f) => !f.startsWith(OUT[0]));
    const hash = (f) => createHash("sha256").update(readFileSync(ROOT + f)).digest("hex");
    writeFileSync(`${ROOT}media.lock`, [...others, ...made.map(([name]) => `${OUT[0]}/${name}`)].sort().map((f) => `${hash(f)}  ${f}\n`).join(""));
    console.log(`${made.length} pictures in ${OUT[0]}/`);
  } finally {
    await browser.close();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
