---
id: 45-two-fingers-on-a-message-can-put-it-away-with-no
type: code
size: S
state: inbox
blocked_by: []
touches: www/js/app.js, test/parts/parts.mjs
needs_pedro:
place:
model:
done_when: two fingers that only rest or go less than 80 px do not put a message away; a case in npm run parts that is red before
claim:
---

# Two fingers on a message can put it away with no stroke, and its Undo goes with it

There before RAM-11, measured in Chromium on `main` at `2f99dac` and after RAM-11, the same: two fingers 90 px apart that only tap a message put it away, 6 of 6. 60 px apart: 0 of 6; two fingers to the left put it away after 70 px, 6 of 6. A note is not lost, but the Undo of a deleted one is.

Cause, read in `swipeable()` of `www/js/app.js`: the second finger writes over `x0`, and the first one that goes up is measured from the place of the second. A way to repair it: follow the first `pointerId` alone.
