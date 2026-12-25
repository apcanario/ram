---
id: 42-a-message-that-comes-in-under-a-finger-takes-the
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: a tap that has begun beside a message still lands where it began when the message comes in or goes; a case in npm run parts that is red on the app.js of main
claim:
closed: 2026-12-25
---

# A message that comes in under a finger takes the tap that has begun there: the mic bar of Today hears nothing (there before RAM-8)

Measured with real touches in Chromium (RAM-8): the finger is down on the mic bar of Today, a message comes in over that place, the finger goes up. 12 of 12 taps landed on the message, 6 of them on its select. The library repaired the same in its `toast.js` (the note lets a finger that is down beside it through until its click). ram has a message of its own in `www/js/app.js` (`showToast`, `swipeable`) and does not use that file, so the repair is ram's.

Done 25 Dec 2026 (RAM-9): `tapsBeside` in `www/js/app.js`. While a finger is down beside the message, the tap goes through it, and the mic bar stays where it is until the tap is over: the way of the library alone was not enough, for in ram the bar moves up when a message comes in. The same when a message goes. The cases are "under: …" in `test/parts/parts.mjs`.
