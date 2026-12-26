// Builds .media/app, the folder that `npm run store` and the media kit (apcanario/toolkit media/) serve: a copy of www/ as it is, plus one
// harness that seeds the database from the invented fixtures before the real app boots. Nothing in www/ changes.
// For the case shots: run `npm run media:build`, then the kit's shots.py and hashes.py with media.toml (the commands are at its top).
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../..", import.meta.url));
export const APP_DIR = `${ROOT}.media/app/`;
const TAG = '<script type="module" src="js/app.js?v=2"></script>';

export function buildMediaApp() {
  rmSync(APP_DIR, { recursive: true, force: true });
  mkdirSync(APP_DIR, { recursive: true });
  cpSync(`${ROOT}www`, APP_DIR, { recursive: true });
  for (const f of ["media/harness.js", "play-fixture.json", "seed-demo.json"]) cpSync(`${ROOT}tools/${f}`, `${APP_DIR}${f.split("/").pop()}`);
  const html = readFileSync(`${APP_DIR}index.html`, "utf8");
  if (!html.includes(TAG)) throw new Error("www/index.html: the app.js script tag is not as expected");
  writeFileSync(`${APP_DIR}index.html`, html.replace(TAG, '<script type="module" src="harness.js"></script>'));
  return APP_DIR;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(buildMediaApp());
