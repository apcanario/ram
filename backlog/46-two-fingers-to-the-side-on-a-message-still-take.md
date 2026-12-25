---
id: 46-two-fingers-to-the-side-on-a-message-still-take
type: code
size: S
state: done
blocked_by: []
touches: www/lib, www/js/app.js, test/parts/parts.mjs
needs_pedro:
place:
model:
done_when: 20 of 20 taps count after two fingers that go 1 to 5 px in another direction first and then to the side; cases in npm run parts that are red before
claim:
closed: 2026-12-25
---

# Two fingers to the side on a message still take the next tap when their first px is not mostly to the side; core.js of apcanario/toolkit

25 Dec 2026 (RAM-11), found by the reader and measured again: real touches in Chromium, `core.js` at `82ddcaf`. Both fingers go (1,-1), (0,-1) or (3,-4) px first and then 70 px to the side: 0 to 2 taps of 20 give a click, on the code from before too. A start of (1,0) or (3,-1) is right now, and so is one finger alone with any start.

- **Cause:** in `noThrow()` of `ui/lib/core.js`, `at.pair` needs `lead > 0` at the first px. When that move is let through, the browser asks no more.
- **For the toolkit:** hold the first px of two fingers until their way is known, or say why not: up and down is left to the browser there on purpose, although two fingers scroll nothing on `pan-y` alone in Chromium.
- **Then in ram:** `python3 <toolkit>/ui/take.py --into www/lib`, and a start of (1,-1) beside `SIDE` in `test/parts/parts.mjs`.

Done 25 Dec 2026 (RAM-7b): the library holds the first px of two fingers until their way is known (`strokes.js` at `391e8a9`). Four cases "finger: two fingers that go (…) first and then to the side" in `test/parts/parts.mjs`. Two fingers that go up or down still take the next tap: they scrolled nothing before and scroll nothing now.
