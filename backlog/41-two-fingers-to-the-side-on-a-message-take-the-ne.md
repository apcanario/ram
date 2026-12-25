---
id: 41-two-fingers-to-the-side-on-a-message-take-the-ne
type: code
size: S
state: done
blocked_by: []
touches: www/lib/core.js, test/parts/parts.mjs
needs_pedro:
place:
model:
done_when: two fingers to the side on a message lose no tap; cases in npm run parts that are red on the core.js of main
claim:
closed: 2026-12-25
---

# Two fingers to the side on a message take the next tap away (new with RAM-7; one finger is right): noThrow with side leaves two fingers to the browser, but where touch-action is pan-y there is no pinch to protect. The repair belongs in core.js of apcanario/toolkit

25 Dec 2026 (RAM-8): `core.js` at `fd3a7d7` of the toolkit does not have it yet; only a comment is different there.

Done 25 Dec 2026 (RAM-11): `www/lib/` and `www/engines/` at `82ddcaf` of the toolkit. The cases are "finger: two fingers …" and "finger: a second finger …" in `test/parts/parts.mjs`. Right for two fingers that begin to the side. Those that begin diagonal, or a little up or down, still take the next tap: item 46. Two fingers up or down do too: the library leaves them to the browser.
