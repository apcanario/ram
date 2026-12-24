// The proof that a change of the front end changes nothing that a person sees or feels.
//   node test/front/front.mjs                 the check: looks and behaviour against the record
//   node test/front/front.mjs plant           planted faults: each one must be found
//   node test/front/front.mjs twice           two runs of the same app: 0 differences
//   node test/front/front.mjs write <commit>  make the record again, from a commit of main (never to make a red check green)
//   node test/front/front.mjs meant           write record/meant.txt: the cases that a change of this row makes different, as they are now. Each line that
//                                             differs from the record needs a rule in known.json (`cases`) with its reason, or the command and the check fail
//   --only a,b  states or cases whose name begins with a or b    --screens p390,desk    --shots <dir>  keep every picture; those of the record in <dir>/record
// From apcanario/rdr tests/front/front.mjs, commit db0bd61 (first in apcanario/esc), without the long runs of the sound, and with the tree of a screen reader.
// The record was made with one version of Chromium. What another version draws or says differently is made again there from the commit of the record.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { gunzipSync, gzipSync, inflateSync } from 'node:zlib';
import { browser, HERE, open, pool, ROOT, serve } from './app.mjs';
import { PICTURES, STATES } from './states.mjs';
import { behaviour } from './cases.mjs';
import { PLANTS } from './plants.mjs';

const args = process.argv.slice(2), opt = k => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const only = opt('--only')?.split(','), screens = opt('--screens')?.split(','), shots = opt('--shots'), [command = 'check', from] = args;
const LOOKS = join(HERE, 'record/looks.json.gz'), WORDS = join(HERE, 'record/behaviour.txt'), WORKERS = 2 * availableParallelism();
const known = JSON.parse(readFileSync(join(HERE, 'known.json'), 'utf8')); // { names: { old: selector }, looks: [{ states, where, what, why }] }, each a whole regular expression
// cases: [{ cases, lines, why }]: in these cases a line of the record may go, or a new one come, when all of it fits `lines`. What the case is now is in record/meant.txt, letter for letter.
const RULES = known.looks.map(r => { if (Object.keys(r).sort().join() !== 'states,what,where,why' || Object.values(r).some(v => typeof v !== 'string' || !v)) throw new Error(`known.json: a rule needs states, where, what and why: ${JSON.stringify(r)}`);
  const [s, w, x] = [r.states, r.where, r.what].map(v => new RegExp(`^(?:${v})$`)); return (id, k, p) => s.test(id) && w.test(k) && x.test(p); });
const MEANT = join(HERE, 'record/meant.txt');
const LINES = (known.cases ?? []).map(r => { if (Object.keys(r).sort().join() !== 'cases,lines,why' || Object.values(r).some(v => typeof v !== 'string' || !v)) throw new Error(`known.json: a rule of cases needs cases, lines and why: ${JSON.stringify(r)}`);
  const [c, l] = [r.cases, r.lines].map(v => new RegExp(`^(?:${v})$`)); return (name, line) => c.test(name) && (line === undefined || l.test(line.trim())); });
const NEAR = 2; // of 255: other rounding when a layer is put together in another order. Nobody sees it
const sha = b => createHash('sha256').update(b).digest('hex').slice(0, 16), wanted = n => !only || only.some(o => n.startsWith(o));
// The pixels of a PNG of the browser (8 bits, RGB or RGBA), without the alpha: the same picture can come as the one or the other.
function pixels(png) {
  const w = png.readUInt32BE(16), h = png.readUInt32BE(20), n = png[25] === 6 ? 4 : 3, row = w * n, parts = [], out = Buffer.alloc(w * h * 3);
  for (let i = 8; i < png.length; i += 12 + png.readUInt32BE(i)) if (png.toString('latin1', i + 4, i + 8) === 'IDAT') parts.push(png.subarray(i + 8, i + 8 + png.readUInt32BE(i)));
  const raw = inflateSync(Buffer.concat(parts)); let up = Buffer.alloc(row);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (row + 1)], line = raw.subarray(y * (row + 1) + 1, (y + 1) * (row + 1));
    for (let x = 0; x < row; x++) { const a = x < n ? 0 : line[x - n], b = up[x], c = x < n ? 0 : up[x - n], p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      line[x] += f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : f === 4 ? (pa <= pb && pa <= pc ? a : pb <= pc ? b : c) : 0; }
    for (let x = 0, o = y * w * 3; x < row; x += n) { out[o++] = line[x]; out[o++] = line[x + 1]; out[o++] = line[x + 2]; }
    up = line;
  }
  return out;
}
const JOBS = Object.entries(STATES).flatMap(([screen, states]) => Object.entries(states).map(([name, s]) => ({ screen, name, id: `${screen} ${name}`, ...(typeof s === 'function' ? { go: s } : s) })));

/** One state of the app: { looks: { place: { tag, box, text, style: { property: value } } }, picture } */
async function shoot(b, url, job, small = false, dir = shots, was = null) {
  const a = await open(b, url, job.screen, { ...job, names: known.names });
  try {
    await job.go(a); await a.run(0);
    const bad = [...a.loaded, ...await a.log()].filter(l => l[0] === 'error'); if (bad.length && !job.id.endsWith(' no-database')) throw new Error(`${job.id}: ${bad.map(l => l[1])}`);
    const { list, values, styles, out, head } = await a.look(), rows = styles.map(s => Object.fromEntries(s.split(',').map((v, i) => [list[i], values[v]])));
    for (const o of Object.values(out)) o.style = rows[o.style];
    out.html.text = head; out.tree = { tag: 'tree', box: '', text: await a.tree(), style: {} };
    if (small && !PICTURES.includes(job.id)) return { looks: out };
    const png = await a.picture(); // time stands, so nothing moves in it
    if (dir) { mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, `${job.screen}-${job.name}.png`), png); }
    const px = pixels(png), picture = sha(px);
    return { looks: out, picture, ...was && was[job.id]?.picture !== picture && { px } }; // the pixels stay for a picture that is not the one of the record
  } finally { await a.close(); }
}
async function looks(url, jobs, b, small, dir, was) { const got = await pool(jobs, WORKERS, j => shoot(b, url, j, small, dir, was)); return Object.fromEntries(jobs.map((j, i) => [j.id, got[i]])); }

// ---- the record: values, properties and styles are numbered one time; the same style in 300 states is one row ----
function pack(all, chromium, app) {
  const values = new Map(), styles = new Map(), props = new Map(), at = (m, v) => { if (!m.has(v)) m.set(v, m.size); return m.get(v); }, states = {};
  for (const [id, { looks: l, picture }] of Object.entries(all)) states[id] = { picture, l: Object.entries(l).map(([k, o]) => [at(values, k), at(values, o.tag), at(values, o.box), at(values, o.text),
    at(styles, JSON.stringify([at(props, Object.keys(o.style).join()), ...Object.values(o.style).map(v => at(values, v))]))]) };
  return gzipSync(JSON.stringify({ chromium, app, props: [...props.keys()], values: [...values.keys()], styles: [...styles.keys()].map(s => JSON.parse(s)), states }), { level: 9 });
}
function unpack(gz) {
  const { app, props, values, styles, states } = JSON.parse(gunzipSync(gz)), names = props.map(p => p.split(','));
  const rows = styles.map(([p, ...v]) => Object.fromEntries(v.map((x, i) => [names[p][i], values[x]])));
  return { app, was: Object.fromEntries(Object.entries(states).map(([id, { picture, l }]) => [id, { picture, looks: Object.fromEntries(l.map(([k, t, b, x, s]) => [values[k], { tag: values[t], box: values[b], text: values[x], style: rows[s] }])) }])) };
}

// ---- the comparison: [state, place, what, was, now] ----
/** The tree of a screen reader with each sheet and message as a block of its own, in one order: a message in a sheet is told as one beside it. */
function lift(tree) {
  const out = []; let up = 0;
  for (const l of tree.split('\n')) { const at = l.search(/\S/); if (at === 0) { out.push(l); up = 0; } else if (at === 2) { up = /^- (dialog|status)/.test(l.slice(2)) && out.at(-1).startsWith('- dialog') ? 2 : 0; if (up) { out.splice(-1, 0, l.slice(2)); up = 3; } else out[out.length - 1] += `\n${l}`; } else if (up) out[out.length - 2] += `\n${l.slice(2)}`; else out[out.length - 1] += `\n${l}`; }
  return out.sort().join('\n');
}
function differ(was, now) {
  const out = [];
  for (const id of Object.keys(now)) {
    if (!was[id]) { out.push([id, '-', 'state', 'not in the record', '']); continue; }
    const a = was[id].looks, b = now[id].looks;
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      if (!a[k] || !b[k]) { out.push([id, k, 'place', a[k] ? 'there' : 'none', b[k] ? 'there' : 'none']); continue; }
      if (k === 'tree' && lift(a[k].text) === lift(b[k].text)) continue;
      for (const f of ['tag', 'box', 'text']) if (a[k][f] !== b[k][f]) out.push([id, k, f, a[k][f], b[k][f]]);
      if (a[k].style !== b[k].style) for (const p of new Set([...Object.keys(a[k].style), ...Object.keys(b[k].style)])) if (a[k].style[p] !== b[k].style[p]) out.push([id, k, p, a[k].style[p] ?? 'none', b[k].style[p] ?? 'none']);
    }
  }
  return out.filter(([id, k, p]) => !RULES.some(r => r(id, k, p)));
}
const cut = v => (String(v).length > 60 ? String(v).slice(0, 57) + '...' : v);
const tell = (d, n = +(process.env.TELL ?? 25)) => { const by = new Map(); for (const [id, k, w, a, b] of d) { const key = `${k} ${w}: ${cut(a)} -> ${cut(b)}`; by.set(key, [...(by.get(key) ?? []), id]); }
  return [...by].slice(0, n).map(([k, ids]) => `  ${k}   (${ids.length} states: ${ids.slice(0, 3).join(', ')}${ids.length > 3 ? ', ...' : ''})`).join('\n') + (by.size > n ? `\n  and ${by.size - n} more` : ''); };
const blocks = t => Object.fromEntries(t.split(/\n(?=## )/).map(c => [c.split('\n')[0], c.trimEnd()]));
/** The cases that differ, by name; then their lines, was and now, as far as they fit. */
function lines(was, now, room = 80) {
  const p = blocks(was), q = blocks(now), names = [...new Set([...Object.keys(p), ...Object.keys(q)])].filter(k => p[k] !== q[k]), out = [];
  for (const k of names) { const m = (p[k] ?? '').split('\n'), n = (q[k] ?? '').split('\n'), gone = m.filter(l => !n.includes(l)), come = n.filter(l => !m.includes(l));
    out.push(`  ${k}`, ...(gone.length + come.length ? [...gone.map(l => `  was ${l}`), ...come.map(l => `  now ${l}`)] : ['  the same lines in another order'])); }
  return out.length > room ? [`  ${names.length} cases: ${names.map(k => k.slice(3)).join(' | ')}`, ...out.slice(0, room), `  and ${out.length - room} lines more`] : out;
}

/** The lines of a case that have gone and come, and that no rule of known.json names. */
function unnamed(was, now) {
  const p = blocks(was), q = blocks(now), out = [];
  for (const k of Object.keys(q)) { if (p[k] === q[k]) continue;
    const m = (p[k] ?? '').split('\n'), n = q[k].split('\n'), bad = [...m.filter(l => !n.includes(l)).map(l => ['was', l]), ...n.filter(l => !m.includes(l)).map(l => ['now', l])].filter(([, l]) => !LINES.some(r => r(k.slice(3), l)));
    if (!bad.length && !LINES.some(r => r(k.slice(3)))) bad.push(['now', 'the same lines in another order']);
    if (bad.length) out.push(`  ${k}`, ...bad.map(([w, l]) => `  ${w} ${l}`)); }
  return out;
}
/** The record with the cases of meant.txt in the place of the old ones. */
const withMeant = text => { const m = existsSync(MEANT) ? blocks(readFileSync(MEANT, 'utf8')) : {}, all = blocks(text); return Object.keys(all).map(k => m[k] ?? all[k]).join('\n\n'); };

// ---- the commands ----
const jobs = JOBS.filter(j => wanted(j.name) && (!screens || screens.includes(j.screen))), t0 = Date.now(), secs = () => Math.round((Date.now() - t0) / 1000);
const cases = text => text.split(/^## /m).length - 1, said = async url => behaviour(b, url, WORKERS, known.names, only);
const b = await browser();
let bad = 0;
const fail = text => { bad++; console.log(`DIFFERENT ${text}`); };
try {
  if (command === 'write') {
    if (!from || only || screens) throw new Error('write <commit>: the whole record, from a commit of main');
    const app = execFileSync('git', ['rev-parse', `${from}^{commit}`], { cwd: ROOT }).toString().trim(), s = await serve(`git:${app}`); mkdirSync(join(HERE, 'record'), { recursive: true });
    const got = await looks(s.url, jobs, b), t = secs(); writeFileSync(LOOKS, pack(got, b.version(), app)); writeFileSync(WORDS, await said(s.url)); s.close();
    console.log(`the record: ${jobs.length} states in ${t} s, the behaviour in ${secs() - t} s, from ${app}`);
  } else if (command === 'twice') {
    const s = await serve(from), one = await looks(s.url, jobs, b), two = await looks(s.url, jobs, b), x = await said(s.url), y = await said(s.url); s.close();
    const d = differ(one, two), p = jobs.filter(j => one[j.id].picture !== two[j.id].picture); console.log(`${jobs.length} states and ${cases(x)} cases twice: ${d.length} differences of style, ${p.length} pictures; behaviour ${x === y ? 'equal' : 'DIFFERENT'}; ${secs()} s`);
    if (d.length) console.log(tell(d)); if (p.length) console.log(p.map(j => j.id).join(', ')); if (x !== y) console.log(lines(x, y).join('\n')); bad = d.length + p.length + (x === y ? 0 : 1);
  } else if (command === 'plant') {
    const { was } = unpack(readFileSync(LOOKS)), words = withMeant(readFileSync(WORDS, 'utf8')); let n = 0;
    await pool(PLANTS.filter(p => wanted(p.name)), 4, async ({ name, files, see, feel }) => {
      const s = await serve(ROOT, files), js = see ? JOBS.filter(j => see.includes(j.id)) : [], of = feel ? pick(words, feel) : ''; let found;
      if (see ? js.length !== see.length : !cases(of)) throw new Error(`${name}: no such state or case`);
      try {
        if (see) { const got = await looks(s.url, js, b); found = tell(differ(was, got), 1) || (js.some(j => was[j.id].picture !== got[j.id].picture) ? '  only the picture' : ''); }
        else found = lines(of, await behaviour(b, s.url, WORKERS, known.names, feel)).slice(1, 3).join('\n');
      } catch (e) { found = `  it cannot go on: ${e.message.split('\n')[0]}`; }
      s.close(); if (found) { n++; console.log(`found: ${name}\n${found.replace(/^(.{200}).*$/gm, '$1...')}`); } else fail(`NOT FOUND: ${name}`);
    });
    console.log(`${n} found, ${bad} not found; ${secs()} s`);
  } else if (command === 'meant') {
    if (only || screens) throw new Error('meant: all cases');
    const s = await serve(from), was = readFileSync(WORDS, 'utf8'), now = await said(s.url), p = blocks(was), q = blocks(now), k = Object.keys(q).filter(n => p[n] !== q[n]); s.close();
    const left = unnamed(was, now); if (left.length) fail(`lines that no rule of known.json names\n${left.join('\n')}`);
    else { writeFileSync(MEANT, `${k.map(n => q[n]).join('\n\n')}\n`); console.log(`record/meant.txt: ${k.length} cases\n${lines(was, now, 400).join('\n')}`); }
  } else if (command === 'check') {
    const s = await serve(from), { was, app } = unpack(readFileSync(LOOKS)), small = process.env.GATE_TIER === 'small', got = await looks(s.url, jobs, b, small, shots, was), t = secs();
    const lost = Object.keys(was).filter(id => !JOBS.some(j => j.id === id)); if (lost.length) fail(`${lost.length} states of the record are not in states.mjs: ${lost.join(', ')}`);
    const record = readFileSync(WORDS, 'utf8'), left = existsSync(MEANT) ? unnamed(record, readFileSync(MEANT, 'utf8')) : []; if (left.length) fail(`meant.txt has lines that no rule of known.json names\n${left.join('\n')}`);
    const w = pick(withMeant(record), only), now = await said(s.url); s.close();
    // Another machine can draw other edge pixels, and another Chromium can say a value in other words. Then the app of the record, from its commit, is opened here too, and the two are compared.
    const drawn = jobs.filter(j => got[j.id].picture), d = differ(was, got), off = new Set(d.map(x => x[0])), again = jobs.filter(j => off.has(j.id) || (got[j.id].picture && was[j.id]?.picture !== got[j.id].picture)), o = again.length || w.trim() !== now.trim() ? await serve(`git:${app}`) : null;
    if (again.length) { const old = await looks(o.url, again, b, small, shots && join(shots, 'record'), {}), e = differ(old, Object.fromEntries(again.map(j => [j.id, got[j.id]])));
      if (e.length) fail(`${new Set(e.map(x => x[0])).size} of ${jobs.length} states, ${e.length} values\n${tell(e)}`);
      const far = j => old[j.id].px.reduce((m, v, i) => Math.max(m, Math.abs(v - got[j.id].px[i])), 0), q = again.filter(j => got[j.id].picture && old[j.id].picture !== got[j.id].picture && (old[j.id].px.length !== got[j.id].px?.length || far(j) > NEAR) && !RULES.some(r => r(j.id, '-', 'picture'))); if (q.length) fail(`${q.length} pictures: ${q.slice(0, 12).map(j => j.id).join(', ')}`); }
    if (w.trim() !== now.trim()) { const old = await said(o.url), other = b.version() !== JSON.parse(gunzipSync(readFileSync(LOOKS))).chromium;
      // the same browser: the text is that of the record, and of meant.txt. Another one: what differs from the app of the record, here, is named by a rule
      const text = (other ? unnamed(old, now) : lines(w, now)).join('\n'); if (text) fail(`behaviour\n${text}`); }
    if (b.version() === JSON.parse(gunzipSync(readFileSync(LOOKS))).chromium && d.length && !bad) fail(`the app of the record gives other values than the record\n${tell(d)}`);
    o?.close();
    if (!jobs.length && !cases(now)) fail('nothing was compared: no state and no case has this name');
    console.log(`${bad ? 'DIFFERENT' : 'EQUAL'}: ${jobs.length} states (${t} s), ${drawn.length} pictures${again.length ? `, ${again.length} states opened again from ${app.slice(0, 7)}` : ' as in the record'}, ${cases(now)} cases of behaviour; ${secs()} s; Chromium ${b.version()}`);
  } else throw new Error(`no command ${command}`);
} finally { await b.close(); }
process.exitCode = bad ? 1 : 0;
function pick(text, names) { return names ? text.split(/\n(?=## )/).filter(c => names.some(n => c.startsWith(`## ${n}`))).join('\n') : text; }
