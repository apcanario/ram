// npm run check, S6: the app icon at every density, the Play kit (kit/play/) at its exact sizes and lengths, the privacy
// page in step with its Markdown, the guard rails of the signed bundle for Play, and no key anywhere under kit/ or docs/.
// The PNGs are read here with a small decoder (zlib from Node, no dependency) and their pixels asserted.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { inflateSync } from "node:zlib";
import { render, SOURCE, PAGE } from "../tools/make_privacy.js";

const ROOT = new URL("..", import.meta.url).pathname;
const RES = join(ROOT, "android/app/src/main/res");
const KIT = join(ROOT, "kit/play");

/** Decodes an 8-bit, non-interlaced RGB or RGBA PNG: {width, height, colorType, px(x, y) -> [r, g, b, a]}. */
function png(path) {
  const buf = readFileSync(path);
  assert.equal(buf.toString("latin1", 1, 4), "PNG", `${path}: a PNG`);
  let pos = 8;
  let ihdr;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("latin1", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") ihdr = { width: data.readUInt32BE(0), height: data.readUInt32BE(4), depth: data[8], colorType: data[9], interlace: data[12] };
    if (type === "IDAT") idat.push(data);
    pos += 12 + len;
  }
  assert.equal(ihdr.depth, 8, `${path}: 8-bit`);
  assert.equal(ihdr.interlace, 0, `${path}: not interlaced`);
  assert.ok(ihdr.colorType === 2 || ihdr.colorType === 6, `${path}: RGB or RGBA (colour type ${ihdr.colorType})`);
  const bpp = ihdr.colorType === 6 ? 4 : 3;
  const stride = ihdr.width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(stride * ihdr.height);
  for (let y = 0; y < ihdr.height; y++) {
    const f = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[y * stride + x - bpp] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
      let v = line[x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      out[y * stride + x] = v & 255;
    }
  }
  return {
    ...ihdr,
    px: (x, y) => { const i = y * stride + x * bpp; return [out[i], out[i + 1], out[i + 2], bpp === 4 ? out[i + 3] : 255]; },
    all: () => { const s = new Set(); for (let i = 0; i < out.length; i += bpp) s.add([...out.subarray(i, i + bpp)].join(",")); return s; },
  };
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const GROUND = [...hex("#1c1d1f"), 255];
const DOT = [...hex("#F58FB8"), 255];
const WHITE = [255, 255, 255, 255];

test("icon: the one source is the drawing that Pedro chose, letter for letter", () => {
  const sha = createHash("sha256").update(readFileSync(join(ROOT, "tools/icon.svg"))).digest("hex");
  assert.equal(sha, "279060d5819905b34838a9eae1940c7ee45b605076a9eaaf2423c87b4d72ef95");
});

/** Where a point of the drawing (96 units) is, in a picture of `size` px: the square form, and the round form on `part` of it. */
const inSquare = (size) => (x, y) => [x, y].map((v) => Math.floor((v * size) / 96));
const inRound = (size, part = 1) => (x, y) => [0.8 * (x - 48) + 48, 0.8 * (y - 57) + 48].map((v) => Math.floor(size * ((1 - part) / 2 + (v / 96) * part)));
const IN_ADAPTIVE = 88 / 108; // the same value in all apps of the family

/** The stem of the "r", the last stem of the "m" and the circle have their colours; `ground` shows above, in the "a" and below. */
function drawing(img, at, { letters = WHITE, dot = DOT, ground }, what) {
  assert.deepEqual(img.px(...at(12.5, 52)), letters, `${what}: the r`);
  assert.deepEqual(img.px(...at(71.6, 52)), letters, `${what}: the m`);
  assert.deepEqual(img.px(...at(15.5, 78)), dot, `${what}: the circle`);
  for (const p of [[48, 30], [48, 68], [80.5, 78], [22, 52]]) assert.deepEqual(img.px(...at(...p)), ground, `${what}: nothing at ${p}`);
}

const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

for (const [name, scale] of Object.entries(DENSITIES)) {
  test(`icon ${name}: the four files at their sizes, the letters and the circle in their places`, () => {
    const dir = join(RES, `mipmap-${name}`);
    const big = Math.round(108 * scale);
    const small = Math.round(48 * scale);
    const read = (f, size) => {
      const i = png(join(dir, f));
      assert.deepEqual([i.width, i.height], [size, size], `${name}/${f}`);
      return i;
    };
    adaptiveLayers(read("ic_launcher_foreground.png", big), read("ic_launcher_monochrome.png", big), big, name);
    const square = read("ic_launcher.png", small);
    drawing(square, inSquare(small), { ground: GROUND }, `${name} square`);
    assert.deepEqual(square.px(0, 0), GROUND, "the square form fills its corners");
    const round = read("ic_launcher_round.png", small);
    drawing(round, inRound(small), { ground: GROUND }, `${name} round`);
    assert.equal(round.px(0, 0)[3], 0, "the round form is a disc");
    assert.deepEqual(round.px(small / 2, 1), GROUND, "the disc goes to the edge");
  });
}

/** Foreground and monochrome: no ground, the same shape, and each point inside the 66 dp circle that every launcher shows. */
function adaptiveLayers(fg, mono, size, what) {
  const at = inRound(size, IN_ADAPTIVE);
  const clear = (i) => ({ ...i, px: (x, y) => (i.px(x, y)[3] ? i.px(x, y) : [0, 0, 0, 0]) });
  drawing(clear(fg), at, { ground: [0, 0, 0, 0] }, `${what} foreground`);
  drawing(clear(mono), at, { dot: WHITE, ground: [0, 0, 0, 0] }, `${what} monochrome`);
  let far = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = fg.px(x, y)[3];
    assert.equal(mono.px(x, y)[3], a, `${what}: one shape in both layers (${x}, ${y})`);
    if (a) far = Math.max(far, Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2));
  }
  assert.ok(far <= (33 / 108) * size, `${what}: inside the safe circle (${far} px of ${(33 / 108) * size})`);
}

test("icon: the adaptive XML has background, foreground and monochrome; the background is the ground of the drawing", () => {
  for (const f of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
    const x = readFileSync(join(RES, "mipmap-anydpi-v26", f), "utf8");
    assert.match(x, /<background android:drawable="@color\/ic_launcher_background"\/>/);
    assert.match(x, /<foreground android:drawable="@mipmap\/ic_launcher_foreground"\/>/);
    assert.match(x, /<monochrome android:drawable="@mipmap\/ic_launcher_monochrome"\/>/);
  }
  assert.match(readFileSync(join(RES, "values/ic_launcher_background.xml"), "utf8"), />#1c1d1f</);
});

test("kit: icon-512 is 512x512, 32-bit, full-bleed (opaque corners), under 1 MB, the square form", () => {
  const f = join(KIT, "icon-512.png");
  assert.ok(statSync(f).size < 1024 * 1024);
  const i = png(f);
  assert.deepEqual([i.width, i.height], [512, 512]);
  assert.equal(i.colorType, 6, "RGBA, 32-bit");
  for (const c of [[0, 0], [511, 0], [0, 511], [511, 511]]) assert.deepEqual(i.px(...c), GROUND, `corner ${c}: no pre-rounded corner`);
  drawing(i, inSquare(512), { ground: GROUND }, "icon-512");
});

test("kit: the 1024 foreground and monochrome masters", () => {
  const [fg, mono] = ["foreground", "monochrome"].map((n) => png(join(KIT, `icon-${n}-1024.png`)));
  for (const i of [fg, mono]) assert.deepEqual([i.width, i.height], [1024, 1024]);
  adaptiveLayers(fg, mono, 1024, "1024");
});

test("kit: the banner is 1024x500, 24-bit (no alpha), the letters and one circle on the ground", () => {
  const g = png(join(KIT, "feature-graphic-1024x500.png"));
  assert.deepEqual([g.width, g.height], [1024, 500]);
  assert.equal(g.colorType, 2, "RGB, no alpha");
  const at = (x, y) => [Math.floor(72 + 6.3889 * (x - 10)), Math.floor(285 + 6.3889 * (y - 58))];
  assert.deepEqual(g.px(...at(12.5, 52)), WHITE, "the r");
  assert.deepEqual(g.px(...at(71.6, 52)), WHITE, "the m");
  assert.deepEqual(g.px(106, 400), DOT);
  assert.deepEqual(g.px(74, 400), DOT, "its left edge is under the r");
  for (const p of [[0, 0], [1023, 499], [70, 400], [142, 400], [900, 250]]) assert.deepEqual(g.px(...p), GROUND, `nothing at ${p}`);
});

test("kit: 2 to 8 phone screenshots, each 1080x1920 PNG without alpha, under 8 MB", () => {
  const dir = join(KIT, "screenshots");
  const shots = readdirSync(dir).filter((f) => f.endsWith(".png"));
  assert.ok(shots.length >= 2 && shots.length <= 8, `${shots.length} screenshots`);
  assert.deepEqual(readdirSync(dir).filter((f) => !f.endsWith(".png")), [], "nothing else in screenshots/");
  for (const f of shots) {
    const s = png(join(dir, f));
    assert.equal(s.width, 1080, f);
    assert.equal(s.height, 1920, f);
    assert.equal(s.colorType, 2, `${f}: no alpha`);
    assert.ok(statSync(join(dir, f)).size < 8 * 1024 * 1024, f);
    // Google's limits for the sides and the shape, and the frame of the family (STORE).
    assert.ok(Math.min(s.width, s.height) >= 320 && Math.max(s.width, s.height) <= 3840 && Math.max(s.width, s.height) <= 2 * Math.min(s.width, s.height), f);
    for (const p of [[0, 0], [1079, 1919], [81, 321], [998, 1838], [79, 1000], [1000, 1000], [500, 319], [500, 1840], [150, 240]]) assert.deepEqual(s.px(...p), GROUND, `${f}: ground at ${p}`);
    for (const p of [[114, 240], [82, 240], [146, 240], [114, 208], [114, 272]]) assert.deepEqual(s.px(...p), DOT, `${f}: the circle at ${p}`);
    // The caption: one white line on the baseline 160, from x 80, with nothing under it or beside it. (A "p" may go below the line.)
    const white = [];
    for (let y = 0; y < 206; y++) for (let x = 0; x < 1080; x++) if (s.px(x, y).join() === WHITE.join()) white.push([x, y]);
    const [xs, ys] = [0, 1].map((i) => white.map((w) => w[i]));
    const range = (v) => v.reduce(([lo, hi], n) => [Math.min(lo, n), Math.max(hi, n)], [Infinity, -Infinity]);
    const [[left, right], [top, foot]] = [range(xs), range(ys)];
    assert.ok(white.length > 5000 && left >= 80 && left <= 92 && right <= 1000 && top >= 95 && foot >= 158 && foot <= 182, `${f}: the caption (${left}-${right}, ${top}-${foot}, ${white.length})`);
    for (const p of [[500, 322], [82, 1000], [997, 1000], [500, 1837]]) assert.notDeepEqual(s.px(...p), GROUND, `${f}: the app at ${p}`);
  }
});

test("kit: a caption is at most four words, and they stand in the texts of the listing", () => {
  const toml = readFileSync(join(ROOT, "media.toml"), "utf8");
  const captions = [...toml.matchAll(/^caption = "(.+)"$/gm)].map((m) => m[1]);
  assert.equal(captions.length, readdirSync(join(KIT, "screenshots")).length);
  const fields = [...readFileSync(join(KIT, "listing.md"), "utf8").matchAll(/```text\n([\s\S]*?)\n```/g)].map((m) => m[1]);
  assert.equal(fields.length, 3, "name, short and full description");
  const listing = fields.join("\n").toLowerCase(); // a caption begins with a capital letter also when the listing does not
  for (const c of captions) {
    assert.ok(c.split(" ").length <= 4, c);
    assert.ok(listing.includes(c.toLowerCase()), `"${c}" is not in kit/play/listing.md`);
  }
});

const codePoints = (s) => [...s].length;

test("kit: the listing's lengths are within Play's limits and the stated counts are the real ones", () => {
  const s = readFileSync(join(KIT, "listing.md"), "utf8");
  const field = (h) => {
    const m = s.match(new RegExp(`## ${h}\\n\\n\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``));
    assert.ok(m, h);
    return m[1];
  };
  const name = field("App name");
  const short = field("Short description");
  const full = field("Full description");
  assert.ok(codePoints(name) <= 30, `name ${codePoints(name)}`);
  assert.ok(codePoints(short) <= 80, `short ${codePoints(short)}`);
  assert.ok(codePoints(full) <= 4000, `full ${codePoints(full)}`);
  assert.ok(codePoints(name) > 0 && codePoints(short) > 0 && codePoints(full) > 0);
  assert.match(s, new RegExp(`- App name: ${codePoints(name)} of 30`));
  assert.match(s, new RegExp(`- Short description: ${codePoints(short)} of 80`));
  assert.match(s, new RegExp(`- Full description: ${codePoints(full)} of 4000`));
  // What the row asks the full description to say.
  assert.match(full, /needs the network/);
  assert.match(full, /your own Anthropic API key/);
  assert.match(s, /## Category\n\nProductivity/);
  assert.ok(s.includes("- Email: `pedro.canario.92@gmail.com`"));
  assert.doesNotMatch(s, /to be added/);
  assert.doesNotMatch(name + short + full, /\b(best|#1|free|sale)\b/i, "no ranking or price claims");
});

test("fastlane: the store listing (what a release reads) is kit/play/: the same words, the same pictures", () => {
  const dir = join(ROOT, "fastlane/metadata/android/en-GB");
  const s = readFileSync(join(KIT, "listing.md"), "utf8");
  for (const [h, f] of [["App name", "title"], ["Short description", "short_description"], ["Full description", "full_description"]]) {
    const words = s.match(new RegExp(`## ${h}\\n\\n\`\`\`text\\n([\\s\\S]*?)\\n\`\`\``))[1];
    assert.equal(readFileSync(join(dir, `${f}.txt`), "utf8"), `${words}\n`, `${f}.txt: copy it from kit/play/listing.md`);
  }
  const shots = readdirSync(join(KIT, "screenshots"));
  assert.deepEqual(readdirSync(join(dir, "images/phoneScreenshots")), shots);
  for (const [from, to] of [["icon-512.png", "icon.png"], ["feature-graphic-1024x500.png", "featureGraphic.png"],
    ...shots.map((f) => [`screenshots/${f}`, `phoneScreenshots/${f}`])]) {
    assert.ok(readFileSync(join(KIT, from)).equals(readFileSync(join(dir, "images", to))), `images/${to}: copy it from kit/play/${from}`);
  }
});

test("kit: the release notes are 500 characters at most, and the stated count is the real one", () => {
  const s = readFileSync(join(KIT, "release-notes.md"), "utf8");
  const m = s.match(/<en-GB>\n([\s\S]*?)\n<\/en-GB>/);
  assert.ok(m);
  assert.ok(codePoints(m[1]) <= 500, `${codePoints(m[1])}`);
  assert.match(s, new RegExp(`: ${codePoints(m[1])} of 500`));
});

test("kit: every file the row lists is there", () => {
  for (const f of ["icon-512.png", "icon-foreground-1024.png", "icon-monochrome-1024.png", "feature-graphic-1024x500.png",
    "listing.md", "release-notes.md", "privacy-policy.md", "data-safety.md", "content-rating.md", "checklist.md"]) {
    assert.ok(existsSync(join(KIT, f)), f);
  }
});

test("privacy: www/privacy.html is what tools/make_privacy.js writes from kit/play/privacy-policy.md", () => {
  assert.equal(readFileSync(PAGE, "utf8"), render(readFileSync(SOURCE, "utf8")), "run: node tools/make_privacy.js");
});

test("privacy: the policy names the one network call, the key on the phone, uninstall, and has the contact address", () => {
  const s = readFileSync(SOURCE, "utf8");
  const api = readFileSync(join(ROOT, "www/js/rules.js"), "utf8").match(/export const API_URL = "([^"]+)"/)[1];
  assert.ok(s.includes(api), "the API URL in rules.js");
  for (const words of ["no account, no server, no sync, no analytics", "stored on your phone only", "Uninstall ram", "SpeechRecognizer",
    "android.permission.INTERNET", "android.permission.RECORD_AUDIO", "Contact: pedro.canario.92@gmail.com"]) {
    assert.ok(s.includes(words), words);
  }
  // Review should-fix 1: the retries as the code does them (8.5), not "at most three attempts in all".
  assert.doesNotMatch(s, /at most three attempts in all/);
  assert.ok(s.includes("after three failed attempts") && s.includes("with no limit, until the key is corrected"));
  // Review minor 6: no internal task text on the public page.
  assert.doesNotMatch(s, /task H\d|Pedro/);
});

test("privacy: Settings links to the page that Pages serves, as a whole address, and the APK keeps no such address inside", () => {
  const a = readFileSync(join(ROOT, "www/index.html"), "utf8").match(/<dialog [^>]*id="settings"[\s\S]*?<\/dialog>/)[0].match(/<a [^>]*>Privacy policy<\/a>/g);
  assert.equal(a?.length, 1, "one link in Settings");
  const url = a[0].match(/href="([^"]+)"/)[1];
  assert.equal(url, "https://apcanario.github.io/ram/privacy.html");
  assert.ok(readFileSync(join(KIT, "listing.md"), "utf8").includes(`- Privacy policy URL: ${url} `), "the same address as in the listing");
  // Capacitor gives an address of another host to the phone's browser, unless the config keeps that host in the app.
  assert.doesNotMatch(readFileSync(join(ROOT, "capacitor.config.ts"), "utf8"), /allowNavigation|hostname|server\s*:/);
});

test("privacy: the code has exactly one network call, the parse in haiku.js; no other way out", () => {
  const dir = join(ROOT, "www/js");
  const hits = [];
  for (const f of readdirSync(dir)) {
    const src = readFileSync(join(dir, f), "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const re of [/\bfetch\s*\(/g, /\bfetchFn\s*\(/g, /XMLHttpRequest/g, /WebSocket/g, /sendBeacon/g, /EventSource/g, /\bimportScripts\b/g, /navigator\.share/g]) {
      for (const _ of src.matchAll(re)) hits.push(`${f} ${re.source}`);
    }
  }
  // filing.js's default fetchFn wraps globalThis.fetch; haiku.js makes the one call through it.
  assert.deepEqual(hits.sort(), ["filing.js \\bfetch\\s*\\(", "haiku.js \\bfetchFn\\s*\\("]);
  const html = readdirSync(join(ROOT, "www")).filter((f) => f.endsWith(".html"));
  for (const f of html) assert.doesNotMatch(readFileSync(join(ROOT, "www", f), "utf8"), /<script[^>]+src="https?:|<link[^>]+href="https?:/, f);
});

// PL-9: release.yml alone makes the bundle for Google Play. The file is a copy from apcanario/toolkit: a red case here after
// `copier update` means that the toolkit changed a guard rail, so read what changed.
const WORKFLOWS = join(ROOT, ".github/workflows");
const SIGNING = ["ANDROID_KEYSTORE_B64", "ANDROID_KEYSTORE_PASSWORD", "ANDROID_KEY_ALIAS", "ANDROID_KEY_PASSWORD"];
/** The jobs of a workflow: {name: its text}, by the two spaces before each name. */
const jobs = (y) => Object.fromEntries(y.slice(y.indexOf("\njobs:\n") + 7).split(/\n(?=  [\w-]+:\n)/).filter((t) => /^\s*[\w-]+:\n/.test(t)).map((t) => [t.match(/[\w-]+/)[0], t]));

test("the bundle for Play: one workflow makes it, release.yml, so its versionCode only rises", () => {
  const all = readdirSync(WORKFLOWS).map((f) => [f, readFileSync(join(WORKFLOWS, f), "utf8")]);
  assert.deepEqual(all.filter(([, y]) => /bundleRelease|\.aab\b/.test(y)).map(([f]) => f), ["release.yml"], "one workflow makes a bundle");
  assert.deepEqual(all.filter(([, y]) => /ANDROID_KEY|secrets: inherit|toJSON\(secrets\)/.test(y)).map(([f]) => f), ["release.yml"], "one workflow reads the upload key");
  const build = jobs(all.find(([f]) => f === "release.yml")[1])["release-build"];
  const plan = jobs(all.find(([f]) => f === "release.yml")[1])["release-plan"];
  assert.match(plan, /\n {6}code: \$\{\{ steps\.plan\.outputs\.code \}\}\n/);
  assert.match(plan, /python3 scripts\/release\/release\.py plan \| tee -a "\$GITHUB_OUTPUT"/, "release.py makes it from the version");
  const base = Number(readFileSync(join(ROOT, ".agent/profile.toml"), "utf8").match(/^code_base = (\d+)/m)?.[1]);
  assert.ok(base >= 1000, "a lower code_base would give a versionCode that Play has seen");
  assert.match(build, /CODE: \$\{\{ needs\.release-plan\.outputs\.code \}\}/, "the versionCode comes from the version");
  assert.match(build, /GITHUB_RUN_NUMBER="\$CODE" \.\/gradlew bundleRelease/, "build.gradle reads it as GITHUB_RUN_NUMBER");
});

test("the bundle for Play: signed from the four secrets, skipped without them, an artifact never a file of the release, no keystore left", () => {
  const y = readFileSync(join(WORKFLOWS, "release.yml"), "utf8");
  const job = jobs(y);
  const sign = job["release-sign"];
  for (const s of SIGNING) {
    assert.match(sign, new RegExp(`secrets\\.${s}\\b`), s);
    for (const [name, text] of Object.entries(job)) if (name !== "release-sign") assert.ok(!text.includes(s), `${name} does not read ${s}`);
  }
  // Without the four, each step after the first one is skipped, and the run stays green.
  assert.match(sign, /if \[ -z "\$ANDROID_DIR" \]; then\n\s+echo "signing=no"[^\n]*\n\s+elif \[ -n "\$KS" \] && \[ -n "\$KS_PASS" \] && \[ -n "\$ALIAS" \] && \[ -n "\$KEY_PASS" \]; then\n\s+echo "signing=yes"/);
  assert.equal(sign.match(/signing=yes/g).length, 1);
  const steps = sign.slice(sign.indexOf("    steps:\n")).split(/\n(?=      - )/).slice(1);
  assert.match(steps[0], /id: key\n/);
  assert.equal(steps.length, 5);
  for (const step of steps.slice(1)) assert.match(step, /\n {8}if: steps\.key\.outputs\.signing == 'yes'\n/, step.split("\n")[0]);
  // The job with the key runs no code of the repo and has no token; the workflow can only read.
  for (const [name, text] of Object.entries(job)) {
    if (name === "release-publish") assert.deepEqual(text.match(/[\w-]+: write\b/g), ["contents: write"], name);
    else assert.doesNotMatch(text, /: write\b|write-all/, `${name} cannot write`);
  }
  assert.doesNotMatch(sign, /actions\/checkout|npm |gradlew|scripts\//);
  assert.match(sign, /\n {4}permissions: \{\}\n/);
  assert.match(y, /^permissions:\n\s+contents: read/m);
  // The keystore is in the runner's temp directory, and goes when the step ends, also after an error.
  assert.match(sign, /KEYSTORE="\$RUNNER_TEMP\/upload\.keystore"\n\s+trap 'rm -f "\$KEYSTORE"' EXIT\n\s+printf '%s' "\$KS" \| base64 -d > "\$KEYSTORE"/);
  assert.match(sign, /-storepass:env KS_PASS -keypass:env KEY_PASS/, "passwords from the environment, never on the command line");
  assert.doesNotMatch(y, /(echo|cat|tee) [^\n]*\$\{?(KS|KS_PASS|KEY_PASS|ALIAS)\b/, "no secret echoed");
  assert.doesNotMatch(sign, /-(store|key)pass[ =]/);
  assert.equal(sign.match(/printf/g).length, 1, "printf writes the keystore, and nothing else");
  assert.match(sign, /jarsigner -verify "app-\$VERSION\.aab" \| grep -q "jar verified"\n/, "an unsigned bundle is red");
  assert.doesNotMatch(sign, /\|\| true|continue-on-error|set \+e/, "no error is swallowed");
  // A workflow artifact, never a file of the public release.
  assert.match(sign, /actions\/upload-artifact@[0-9a-f]{40} # v\d/);
  assert.match(sign, /name: release-aab\n\s+path: app-\$\{\{ needs\.release-plan\.outputs\.version \}\}\.aab\n\s+if-no-files-found: error/);
  assert.doesNotMatch(job["release-publish"], /\.aab|download-artifact/);
  assert.doesNotMatch(y, /gh release upload/);
  assert.doesNotMatch(y, /softprops|action-gh-release/);
  // The debug APK workflow has no part in it: still no signing secret there.
  assert.doesNotMatch(readFileSync(join(WORKFLOWS, "apk.yml"), "utf8"), /secrets\.ANDROID_/);
});

// What must never be under kit/ or docs/: a key-shaped string, the bare prefix in kit/, the fake keys the tests use,
// or an apiKey field holding a value. Built in parts so this file does not match itself.
const KEY_SHAPE = new RegExp("sk-" + "ant-[A-Za-z0-9_-]{16,}");
const PREFIX = "sk-" + "ant-";
const FAKE = new RegExp("test-" + "key-(not-real|from-backup|smuggled)");
const API_KEY_VALUE = new RegExp(`"?api${"Key"}"?\\s*[:=]\\s*"[^"\\s]+"`);

function filesUnder(dir) {
  const out = [];
  (function walk(d) {
    for (const n of readdirSync(d)) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else out.push(p);
    }
  })(dir);
  return out;
}

test("no key under kit/ or docs/: no key-shaped string, no apiKey value; in kit/ not even the prefix or a test key", () => {
  const hits = [];
  for (const f of [...filesUnder(join(ROOT, "kit")), ...filesUnder(join(ROOT, "docs"))]) {
    const s = readFileSync(f, "latin1");
    const r = relative(ROOT, f);
    if (KEY_SHAPE.test(s)) hits.push(`${r}: key-shaped`);
    if (API_KEY_VALUE.test(s)) hits.push(`${r}: apiKey value`);
    if (r.startsWith("kit/") && (s.includes(PREFIX) || FAKE.test(s))) hits.push(`${r}: prefix or test key`);
  }
  assert.deepEqual(hits, []);
});
