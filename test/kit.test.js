// npm run check, S6: the app icon at every density, the Play kit (kit/play/) at its exact sizes and lengths, the privacy
// page in step with its Markdown, the guard rails of the signed bundle for Play, and no key anywhere under kit/ or docs/.
// The PNGs are read here with a small decoder (zlib from Node, no dependency) and their pixels asserted.
import { test } from "node:test";
import assert from "node:assert/strict";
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
const CREAM = [...hex("#F1E9DA"), 255];
const INK = [...hex("#0b0b0b"), 255];
const WORK = [...hex("#B6DB3F"), 255];
const PERSONAL = [...hex("#FF8F80"), 255];
const FAMILY = [...hex("#A98BF0"), 255];
const MUSTARD = hex("#FFC233").join(",");
const CLEAR = [0, 0, 0, 0];
const WHITE = [255, 255, 255, 255];

/**
 * The centres of the four tiles and two points on the rules, for an icon `size` px whose art is `artFrac` of it, centred:
 * the art is a 2x2 grid of tiles in a frame, each tile about half the art.
 */
function points(size, artFrac) {
  const art = size * artFrac;
  const x0 = (size - art) / 2;
  const q = (f) => Math.floor(x0 + art * f);
  return {
    tl: [q(0.25), q(0.25)], tr: [q(0.75), q(0.25)], bl: [q(0.25), q(0.75)], br: [q(0.75), q(0.75)],
    middle: [q(0.5), q(0.5)], // where the rules cross
    frameEdge: [q(0.75), Math.floor(x0) + 1], // the top frame, above the top-right tile
    outside: [2, 2], // the corner, outside the art
  };
}

/**
 * Review minor 3: the widths of the ink runs along a row (or a column) through the top-left tile's centre. The grid
 * gives three: the frame, the middle rule, the frame; all one width, so the frame is as thick on every side.
 */
function inkRuns(img, at, vertical = false) {
  const runs = [];
  let n = 0;
  const len = vertical ? img.height : img.width;
  for (let i = 0; i < len; i++) {
    const [r, g, b, a] = vertical ? img.px(at, i) : img.px(i, at);
    if (r === 11 && g === 11 && b === 11 && a === 255) n++;
    else if (n) { runs.push(n); n = 0; }
  }
  if (n) runs.push(n);
  return runs;
}

function sameRules(img, artFrac, what) {
  const p = points(img.width, artFrac);
  for (const [at, vertical] of [[p.tl[1], false], [p.tl[0], true]]) {
    const r = inkRuns(img, at, vertical);
    assert.equal(r.length, 3, `${what}: frame, rule, frame (${r})`);
    assert.ok(r.every((w) => w === r[0]), `${what}: one rule width on every side (${r})`);
  }
}

const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

for (const [name, scale] of Object.entries(DENSITIES)) {
  test(`icon ${name}: the four files at their sizes, three hue tiles and the empty cream tile`, () => {
    const dir = join(RES, `mipmap-${name}`);
    const big = Math.round(108 * scale);
    const small = Math.round(48 * scale);
    for (const f of ["ic_launcher_foreground.png", "ic_launcher_monochrome.png", "ic_launcher.png", "ic_launcher_round.png"]) {
      assert.ok(existsSync(join(dir, f)), `${name}/${f}`);
    }
    // Adaptive foreground: transparent around the art; tiles in their hues, the bottom-right one cream; ink rules.
    const fg = png(join(dir, "ic_launcher_foreground.png"));
    assert.equal(fg.width, big);
    assert.equal(fg.height, big);
    const p = points(big, 44 / 108);
    assert.deepEqual(fg.px(...p.tl), WORK, "top-left: work");
    assert.deepEqual(fg.px(...p.tr), PERSONAL, "top-right: personal");
    assert.deepEqual(fg.px(...p.bl), FAMILY, "bottom-left: family");
    assert.deepEqual(fg.px(...p.br), CREAM, "bottom-right: empty, cream");
    assert.deepEqual(fg.px(...p.middle), INK, "the rules cross in ink");
    assert.deepEqual(fg.px(...p.frameEdge), INK, "the frame in ink");
    assert.deepEqual(fg.px(...p.outside), CLEAR, "transparent outside the art");
    sameRules(fg, 44 / 108, `${name} foreground`);
    assert.equal(inkRuns(fg, p.tl[1])[0], Math.max(1, Math.round(2 * scale)), `${name}: the rule is 2 dp`);
    // Only the five colours and transparency: no grey, no anti-aliasing, no mustard, nothing drawn in the empty tile.
    const allowed = new Set([CREAM, INK, WORK, PERSONAL, FAMILY, CLEAR].map((c) => c.join(",")));
    assert.deepEqual([...fg.all()].filter((c) => !allowed.has(c)), [], "only the palette");
    assert.ok(!fg.all().has(`${MUSTARD},255`), "the coaching mustard tile is gone");
    // Monochrome: the three tiles opaque, the empty tile and the rules transparent.
    const mono = png(join(dir, "ic_launcher_monochrome.png"));
    assert.equal(mono.width, big);
    for (const k of ["tl", "tr", "bl"]) assert.deepEqual(mono.px(...p[k]), WHITE, `monochrome ${k}: opaque`);
    assert.equal(mono.px(...p.br)[3], 0, "monochrome: the empty tile stays empty");
    assert.equal(mono.px(...p.middle)[3], 0, "monochrome: the rules are gaps");
    // Legacy 48 dp, square and round: the same grid on cream, the art at 44/66 of the icon.
    for (const f of ["ic_launcher.png", "ic_launcher_round.png"]) {
      const leg = png(join(dir, f));
      assert.equal(leg.width, small, f);
      const q = points(small, 44 / 66);
      assert.deepEqual(leg.px(...q.tl), WORK, `${f} top-left`);
      assert.deepEqual(leg.px(...q.tr), PERSONAL, `${f} top-right`);
      assert.deepEqual(leg.px(...q.bl), FAMILY, `${f} bottom-left`);
      assert.deepEqual(leg.px(...q.br), CREAM, `${f} bottom-right: empty`);
      assert.deepEqual(leg.px(...q.middle), INK, `${f} rules`);
      sameRules(leg, 44 / 66, `${name} ${f}`);
    }
  });
}

test("icon: the adaptive XML has background, foreground and monochrome; the background is cream", () => {
  for (const f of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
    const x = readFileSync(join(RES, "mipmap-anydpi-v26", f), "utf8");
    assert.match(x, /<background android:drawable="@color\/ic_launcher_background"\/>/);
    assert.match(x, /<foreground android:drawable="@mipmap\/ic_launcher_foreground"\/>/);
    assert.match(x, /<monochrome android:drawable="@mipmap\/ic_launcher_monochrome"\/>/);
  }
  assert.match(readFileSync(join(RES, "values/ic_launcher_background.xml"), "utf8"), /#F1E9DA/);
});

test("kit: icon-512 is 512x512, 32-bit, full-bleed (opaque corners), under 1 MB, the same grid", () => {
  const f = join(KIT, "icon-512.png");
  assert.ok(statSync(f).size < 1024 * 1024);
  const i = png(f);
  assert.equal(i.width, 512);
  assert.equal(i.height, 512);
  assert.equal(i.colorType, 6, "RGBA, 32-bit");
  for (const c of [[0, 0], [511, 0], [0, 511], [511, 511]]) assert.deepEqual(i.px(...c), CREAM, `corner ${c}: no pre-rounded corner`);
  const p = points(512, 44 / 66);
  assert.deepEqual(i.px(...p.tl), WORK);
  assert.deepEqual(i.px(...p.tr), PERSONAL);
  assert.deepEqual(i.px(...p.bl), FAMILY);
  assert.deepEqual(i.px(...p.br), CREAM);
  assert.deepEqual(i.px(...p.middle), INK);
  sameRules(i, 44 / 66, "icon-512");
});

test("kit: the 1024 foreground and monochrome masters", () => {
  const fg = png(join(KIT, "icon-foreground-1024.png"));
  const mono = png(join(KIT, "icon-monochrome-1024.png"));
  assert.equal(fg.width, 1024);
  assert.equal(fg.height, 1024);
  assert.equal(mono.width, 1024);
  assert.equal(mono.height, 1024);
  const p = points(1024, 44 / 108);
  assert.deepEqual(fg.px(...p.br), CREAM);
  assert.equal(mono.px(...p.br)[3], 0);
  assert.deepEqual(mono.px(...p.tl), WHITE);
  sameRules(fg, 44 / 108, "icon-foreground-1024");
});

test("kit: the feature graphic is 1024x500, 24-bit (no alpha), with the empty tile", () => {
  const g = png(join(KIT, "feature-graphic-1024x500.png"));
  assert.equal(g.width, 1024);
  assert.equal(g.height, 500);
  assert.equal(g.colorType, 2, "RGB, no alpha");
  // The grid: 300 px at (100, 100).
  assert.deepEqual(g.px(175, 175), WORK);
  assert.deepEqual(g.px(325, 175), PERSONAL);
  assert.deepEqual(g.px(175, 325), FAMILY);
  assert.deepEqual(g.px(325, 325), CREAM);
  assert.deepEqual(g.px(250, 250), INK);
  assert.deepEqual(g.px(5, 5), CREAM);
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

test("copyright: each published page says to machines that text and data mining is reserved (TDMRep)", () => {
  const html = readdirSync(join(ROOT, "www"), { recursive: true }).filter((f) => String(f).endsWith(".html"));
  assert.ok(html.length >= 2, "index.html and privacy.html");
  for (const f of html) {
    const head = readFileSync(join(ROOT, "www", String(f)), "utf8").split("</head>")[0];
    assert.equal(head.split('<meta name="tdm-reservation" content="1">').length, 2, `${f}: the tag, one time, in the head`);
  }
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
