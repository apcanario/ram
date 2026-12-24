---
id: 35-take-the-touchmove-line-out-of-swipeable-in-www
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

# Take the touchmove line out of swipeable() in www/js/app.js when noThrow of the library also holds a stroke that comes back to where it began

`noThrow` of `www/lib/core.js` measures each move from where the finger came down. A stroke that ends within 5 px of its start is not held in its last move, and the next tap is lost. The case is "finger: nor one that comes back to where it began" in `test/parts/parts.mjs`: it must stay green when the line is gone.
