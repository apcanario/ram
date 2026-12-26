---
id: 47-the-plant-run-of-the-front-proof-stops-one-plant
type: code
size: XS
state: doing
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: `npm run front -- plant` runs to its end with every plant found
claim: sprint/PL-12 2026-12-26T19:35:11Z
---

# The plant run of the front proof stops: one plant looks for an old line of app.css

- (RA-2, 26 Dec 2026) `npm run front -- plant` ends with "the plant in css/app.css changes nothing". PL-8 put `a.textbtn:focus-visible` into the rule of `www/css/app.css`, line 155, and the plant "the ring of the keys is gone" in `test/front/plants.mjs` still looks for the old rule. Repair: write the new selector into that plant, in both of its strings. Tried on a copy, with the record of RA-2: 27 found, 0 not found. The check `npm run front` is not affected.
