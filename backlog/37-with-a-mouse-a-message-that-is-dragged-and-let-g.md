---
id: 37-with-a-mouse-a-message-that-is-dragged-and-let-g
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: a mouse that lets go outside of the message leaves it in its place, and the first click on Undo counts; a case and a planted fault
claim:
closed: 2026-12-24
---

# With a mouse, a message that is dragged and let go outside of itself follows the mouse, and the first click on its Undo misses (web preview, there before RAM-5)

Done 24 Dec 2026: a mouse that is let go anywhere lets the message go too. It stands in its place again and stays. The case is "mouse: a message that is let go outside of itself" in `test/parts/parts.mjs`; it was red before.
