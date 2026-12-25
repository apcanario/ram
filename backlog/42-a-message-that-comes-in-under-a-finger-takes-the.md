---
id: 42-a-message-that-comes-in-under-a-finger-takes-the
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

# A message that comes in under a finger takes the tap that has begun there: the mic bar of Today hears nothing (there before RAM-8)

Measured with real touches in Chromium (RAM-8): the finger is down on the mic bar of Today, a message comes in over that place, the finger goes up. 12 of 12 taps landed on the message, 6 of them on its select. The library repaired the same in its `toast.js` (the note lets a finger that is down beside it through until its click). ram has a message of its own in `www/js/app.js` (`showToast`, `swipeable`) and does not use that file, so the repair is ram's.
