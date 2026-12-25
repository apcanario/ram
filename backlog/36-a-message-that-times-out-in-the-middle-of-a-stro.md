---
id: 36-a-message-that-times-out-in-the-middle-of-a-stro
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: a case in test/parts/parts.mjs is red on the old code and green now
claim:
closed: 2026-12-25
---

# A message that times out in the middle of a stroke: the next tap is lost (there before RAM-5; a second tap works)

Also when another message takes its place. The element that the finger is on leaves the page, so its `touchmove` does not reach the toast. With a finger that lies still, the browser gives the click to the button that is there now, for example the mic bar. Nothing is lost (`docs/archive/2026-12-24-RAM-5-review.md`, 5).

**It comes with item 35 (tried 24 Dec 2026, in a copy).** With the library's new `noThrow` the next tap counts, also when the message times out before or in the middle of the stroke. ram needs no code of its own; it needs a case for it in `test/parts/parts.mjs`.

Done 25 Dec 2026 (RAM-7): the library does it. Three cases in `test/parts/parts.mjs`, red on the code of `main`: before the stroke, in the middle of it, and when the next message takes the place.
