// The look as one text, for the tests: www/css/tokens.css, then www/css/app.css with each token's value in place of its name.
import { readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../www/css/${f}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

/** {name: value} of the token file, each value with the names in it resolved. */
export function tokens() {
  const all = Object.fromEntries([...read("tokens.css").matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
  for (const k of Object.keys(all)) all[k] = resolve(all[k], all);
  return all;
}

function resolve(css, all) {
  const next = css.replace(/var\(--([\w-]+)\)/g, (m, k) => all[k] ?? m); // a name that is no token (--c) stays
  return next === css ? css : resolve(next, all);
}

export const css = () => read("tokens.css") + resolve(read("app.css"), tokens()).replace(/\b0px\b/g, "0");
