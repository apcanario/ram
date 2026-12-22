// Old app.css against tokens.css + app.css with the values put in: the same rules? Covers what no state shows. node static.mjs <old app.css>
import { readFileSync } from "node:fs"; import { resolve } from "node:path"; import { pathToFileURL } from "node:url";
const { css, tokens } = await import(pathToFileURL(resolve("tools/css.js"))), t = tokens();
const norm = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/:root \{[^}]*\}/g, "").replace(/\s+/g, " ").replace(/ ?([{};:,]) ?/g, "$1").replace(/}/g, "}\n").trim().split("\n");
const put = (s) => { const n = s.replace(/var\(--([\w-]+)\)/g, (m, k) => t[k] ?? m); return n === s ? s : put(n); };
const a = norm(put(readFileSync(process.argv[2], "utf8"))), b = norm(css()); const bad = a.map((x, i) => [x, b[i]]).filter(([x, y]) => x !== y);
console.log(`${a.length} rules before, ${b.length} after, ${bad.length} differ`); for (const [x, y] of bad) console.log(`- ${x}\n+ ${y}`);
process.exitCode = a.length === b.length && !bad.length ? 0 : 1;
