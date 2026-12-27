// npm run check: the download link (docs/INSTALL.md). The step "Publish release latest" of apk.yml, run as it stands there, in a
// temporary folder, with a stand-in for `gh` and `curl`. It touches no network and no release, and needs only Node and bash.
// After apcanario/rdr tests/latest.test.mjs (its row RD-8), which follows apcanario/groovebox tools/test_release_check.py.
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

const APK = "ram-debug.apk", INSTALL = "https://github.com/apcanario/ram/blob/main/docs/INSTALL.md";
const [OLD, NEW, OTHER] = ["a", "b", "c"].map((c) => c.repeat(40));

/** The step: the lines under its `run: |`, less their indent. */
function readStep() {
  const lines = readFileSync(new URL("../.github/workflows/apk.yml", import.meta.url), "utf8").split("\n");
  const at = lines.indexOf("      - name: Publish release latest"), run = lines.indexOf("        run: |", at);
  assert.ok(at >= 0 && run > at && !lines.slice(at + 1, run).some((l) => l.startsWith("      - ")), "apk.yml has the step \"Publish release latest\"");
  const rest = lines.slice(run + 1), end = rest.findIndex((l) => l.trim() && !l.startsWith(" ".repeat(10)));
  const step = rest.slice(0, end < 0 ? undefined : end).map((l) => l.slice(10)).join("\n");
  assert.match(step, /gh release/);
  return step;
}

// The stand-in: one JSON file is GitHub. Each call of the API holds the lock alone, so two runs at once mix. `late`: GitHub
// works on a deleted tag after its answer, and a release that has lost its tag becomes a draft. That is a model of what
// groovebox met on 26 Dec 2026, not a proof of it. `create` makes its draft and adds the file in one call; at GitHub these are two.
const STAND_IN = String.raw`#!/usr/bin/env node
const fs = require('fs'), path = require('path'), { STATE, FAULT, APK } = process.env, A = process.argv.slice(2);
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const call = fn => {
  sleep(10);
  for (;;) try { fs.mkdirSync(STATE + '.lock'); break; } catch (e) { if (e.code !== 'EEXIST') throw e; sleep(2); }
  try { const s = JSON.parse(fs.readFileSync(STATE, 'utf8')), out = fn(s); fs.writeFileSync(STATE, JSON.stringify(s)); return out; } finally { fs.rmdirSync(STATE + '.lock'); }
};
const die = (m, code = 1) => { console.error(m); process.exit(code); }, unknown = () => die('stand-in: unknown call ' + A.join(' '), 99);
const opt = n => (A.includes(n) ? A[A.indexOf(n) + 1] : undefined), field = n => A.find(a => a.startsWith(n + '='))?.slice(n.length + 1);
const published = s => s.releases.find(r => !r.draft && s.tag), byId = (s, i) => s.releases.find(r => r.id === i), drop = (s, i) => { s.releases = s.releases.filter(r => r.id !== i); };
const publish = (s, i) => { const r = byId(s, i), p = published(s); if (!r || (p && p.id !== i)) return false; if (!FAULT.startsWith('draft')) r.draft = false; s.tag ??= r.target; return true; };
const body = () => fs.readFileSync(APK, 'utf8');

if (path.basename(process.argv[1]) === 'curl') {
  if (A.at(-1) !== 'https://github.com/o/r/releases/download/latest/' + APK || !A.some(a => /^-\w*f/.test(a))) unknown();
  process.exit(FAULT === 'draft, but a cache still answers' || (call(s => published(s)?.files[APK]) && FAULT !== '404') ? 0 : 22);
}
if (A[0] === 'api') {
  const to = A.find(a => a.startsWith('repos/')), how = opt('-X');
  if (to === 'repos/o/r/git/refs/tags/latest' && how === 'PATCH' && field('force') === 'true') call(s => s.tag && (s.tag = field('sha'))) || die('gh: Reference does not exist (HTTP 422)');
  else if (to === 'repos/o/r/git/refs' && how === 'POST' && field('ref') === 'refs/tags/latest') call(s => !s.tag && (s.tag = field('sha'))) || die('gh: Reference already exists (HTTP 422)');
  else if (to === 'repos/o/r/releases/tags/latest' && !how && opt('--jq') === '.draft') { const r = call(published); console.log(r ? 'false' : '{"message":"Not Found"}'); r || die('gh: Not Found (HTTP 404)'); }
  else unknown();
  process.exit(0);
}
if (A[0] !== 'release' || A[2] !== 'latest') unknown();
const release = call(s => published(s) ?? s.releases[0]), i = release?.id;
if (A[1] === 'create') {
  if (A[3] !== APK) unknown();
  if (call(published)) die('a release with the same tag name already exists: latest');
  const id = call(s => { s.releases.push({ id: ++s.next, draft: true, prerelease: A.includes('--prerelease'), files: FAULT === 'upload' ? {} : { [APK]: body() }, notes: opt('--notes'), target: opt('--target') }); return s.next; });
  if (FAULT === 'upload' || !call(s => publish(s, id))) { call(s => drop(s, id)); die('HTTP 422'); }
} else if (!release) die('release not found');
else if (A[1] === 'delete') call(s => { drop(s, i); if (A.includes('--cleanup-tag') && s.tag) { s.tag = null; s.late = true; } });
else if (A[1] === 'upload') {
  if (A[3] !== APK) unknown();
  if (release.files[APK]) { if (!A.includes('--clobber')) die('asset under the same name already exists'); call(s => { const f = byId(s, i)?.files; return f?.[APK] && delete f[APK]; }) || die('HTTP 404: the old file is gone'); }
  if (FAULT === 'upload' || !call(s => { const f = byId(s, i)?.files; return f && !f[APK] && (f[APK] = body()); })) die('HTTP 422: upload');
} else if (A[1] === 'edit') {
  call(s => { const r = byId(s, i); return r && Object.assign(r, { notes: opt('--notes'), prerelease: A.includes('--prerelease') }); }) || die('HTTP 404');
  if (A.includes('--draft=false') && !call(s => publish(s, i))) die('HTTP 422: already_exists');
} else if (A[1] !== 'view') unknown();
`;

const root = mkdtempSync(join(tmpdir(), "ram-latest-")), bin = join(root, "bin");
after(() => rmSync(root, { recursive: true, force: true }));
mkdirSync(bin);
for (const name of ["gh", "curl"]) { writeFileSync(join(bin, name), STAND_IN); chmodSync(join(bin, name), 0o755); }
writeFileSync(join(root, "step.sh"), readStep());

let made = 0;
/** One GitHub with these releases and this tag. @param {object[]} [releases] @param {string | null} [tag] */
function github(releases = [], tag = null) {
  const dir = join(root, String(++made)), STATE = join(dir, "state.json");
  mkdirSync(dir);
  writeFileSync(STATE, JSON.stringify({ tag, late: false, next: 1, releases: releases.map((r) => ({ id: 1, prerelease: true, notes: OLD, target: OLD, files: { [APK]: "apk of old" }, ...r })) }));
  return {
    // as the runner starts it: bash -e
    step: (sha = NEW, FAULT = "") => new Promise((done) => {
      const cwd = join(dir, sha[0]);
      mkdirSync(cwd, { recursive: true });
      writeFileSync(join(cwd, APK), `apk of ${sha}`);
      const env = { ...process.env, PATH: bin + delimiter + process.env.PATH, GITHUB_SHA: sha, GITHUB_REPOSITORY: "o/r", STATE, FAULT, APK };
      const p = spawn("bash", ["-e", join(root, "step.sh")], { cwd, timeout: 60000, env });
      let said = "";
      for (const s of [p.stdout, p.stderr]) s.on("data", (d) => { said += d; });
      p.on("error", (e) => done({ code: -1, said: String(e) }));
      p.on("close", (code) => done({ code, said }));
    }),
    // GitHub after the run, with its late work done
    now() { const s = JSON.parse(readFileSync(STATE, "utf8")); if (s.late) for (const r of s.releases) r.draft = true; return s; },
  };
}
const there = () => github([{ draft: false }], OLD);

/** The run is green, and the download stands: one release, no draft, the tag and the file of this commit. */
function stands(hub, { code, said }, sha = NEW, id = 0) {
  assert.equal(code, 0, `the step ends with ${code}: ${said.trim()}`);
  const s = hub.now(), [r] = s.releases;
  assert.deepEqual([s.releases.length, s.tag], [1, sha], "one release, and the tag at this commit");
  assert.equal(r.draft, false, "the release is a draft: the download gives 404");
  assert.deepEqual([r.prerelease, r.files], [true, { [APK]: `apk of ${sha}` }]);
  assert.ok(r.notes.includes(sha) && r.notes.includes(INSTALL), r.notes);
  if (id) assert.equal(r.id, id, "a new release was made: the old one was deleted");
}

test("the release latest: the step of apk.yml keeps the download", { concurrency: true }, async (t) => {
  const all = [], it = (name, fn) => all.push(t.test(name, fn));

  it("no release yet", async () => { const hub = github(); stands(hub, await hub.step()); });
  it("a tag without a release", async () => { const hub = github([], OLD); stands(hub, await hub.step()); });
  it("a release there: it stays, its tag moves, its file is replaced", async () => { const hub = there(); stands(hub, await hub.step(), NEW, 1); });
  for (const tag of [OLD, null]) it(`a draft there, ${tag ? "with" : "without"} its tag`, async () => { const hub = github([{ draft: true }], tag); stands(hub, await hub.step()); });

  it("a failed upload is red, and the next run repairs it", async () => {
    const hub = there(), { code, said } = await hub.step(NEW, "upload");
    assert.notEqual(code, 0);
    assert.doesNotMatch(said, /stand-in:/);
    stands(hub, await hub.step(OTHER), OTHER);
  });

  for (const fault of ["draft", "draft, but a cache still answers", "404"]) it(`red at the end: ${fault}`, async () => {
    const { code, said } = await github([{ draft: true, files: {} }], OLD).step(NEW, fault);
    assert.notEqual(code, 0);
    assert.match(said, /::error::/);
  });

  // `concurrency` keeps two runs apart. Without it one may go red, but a download must stand at the end. Each turn the second one starts a little later.
  for (const [what, start] of [["a release there", there], ["no release yet", github]]) for (const ms of [0, 40, 90, 150]) it(`two runs at once, ${what}, the second after ${ms} ms`, async () => {
    const hub = start(), runs = await Promise.all([hub.step(NEW), new Promise((r) => setTimeout(r, ms)).then(() => hub.step(OTHER))]), s = hub.now();
    const told = `${runs.map((r) => `${r.code} ${r.said.trim()}`).join(" | ")}: ${JSON.stringify(s)}`;
    assert.ok(runs.some((r) => r.code === 0), told);
    assert.ok(s.releases.length === 1 && !s.releases[0].draft && s.releases[0].files[APK], told);
  });

  await Promise.all(all);
});
