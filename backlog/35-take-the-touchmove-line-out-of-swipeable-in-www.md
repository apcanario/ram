---
id: 35-take-the-touchmove-line-out-of-swipeable-in-www
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: ram has no touchmove line of its own, core.js is that of main of the toolkit with the lock, and all cases "finger:" pass
claim:
closed: 2026-12-25
---

# Take the touchmove line out of swipeable() in www/js/app.js when noThrow of the library also holds a stroke that comes back to where it began

`noThrow` of `www/lib/core.js` measures each move from where the finger came down. A stroke that ends within 5 px of its start is not held in its last move, and the next tap is lost. The case is "finger: nor one that comes back to where it began" in `test/parts/parts.mjs`: it must stay green when the line is gone.

**Waits for the toolkit (tried 24 Dec 2026, in a copy).** The branch `restructure/LIB-SWIPE` of `apcanario/toolkit` has the repair: `noThrow(part, what, side)`. When it is on `main`: take the parts again, then write `core.noThrow?.(box, ".toast", true)` in `swipeable()`, and take out the `touchmove` line, `down`, `data-sideways` and the lines that measure the first 5 px. The planted faults of the toast in `test/parts/full.mjs` name these lines, so they change too. In the copy all the cases "finger: …" were green.

25 Dec 2026: `main` of the toolkit has `noThrow(part, what, side)` (seen at `5acf253`). Not begun: it waits for the word of the restructure run.

Done 25 Dec 2026 (RAM-7): the parts are from `da3b95a`, and ram's own line is gone. All cases "finger: …" are green.
