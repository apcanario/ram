---
id: 34-take-www-parts-away-since-ram-5-its-six-files-on
type: code
size:
state: inbox
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when:
claim:
---

# Take www/parts/ away: since RAM-5 its six files only send old scripts of a cache to www/lib/, for the ten minutes after the deploy

Old scripts (`js/app.js`, `js/fit.js`) import from `../parts/`. GitHub Pages lets a browser keep a file for ten minutes, each file with its own age. Any time after RAM-5 is live: delete `www/parts/`, its test in `test/lib.test.js`, the list `old` in `test/storage.test.js`, the two cases "old files: … still find www/parts/" in `test/parts/parts.mjs` and the planted fault in `test/parts/full.mjs`.
