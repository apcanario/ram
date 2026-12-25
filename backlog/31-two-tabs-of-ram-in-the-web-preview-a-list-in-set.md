---
id: 31-two-tabs-of-ram-in-the-web-preview-a-list-in-set
type: code
size: M
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: two tabs change the same list, or tick the same item, and nothing that one of them wrote is lost; cases that are red on main
claim:
closed: 2026-12-25
---

# Two tabs of ram in the web preview: a list in Settings is written whole, and a tick turns over what the other tab wrote; the later tab wins and says nothing (RAM-4 review, 14)

Done 25 Dec 2026 (RAM-9): SPEC 5, "Two tabs". The cases are "two tabs: …" in `test/parts/parts.mjs` and `test/s7.test.js`. What stays: when two tabs change the words of the same label or item, the later words stay.
