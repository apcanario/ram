---
id: 40-add-in-a-list-of-labels-when-the-list-is-drawn-b
type: code
size: S
state: doing
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: a tap on Add never deletes the label that is drawn under the finger; a case in npm run parts that is red on the old edit-list.js
claim: 28bf81b4-4d95-5d68-b803-8db685ce9e59 2026-12-25T06:39:36Z
---

# Add in a list of labels: when the list is drawn between the finger down and the finger up, the click lands on × of the new row and deletes that label (Undo shows; there before RAM-6)

Seen one time in 40 with a page four times slower and a write of 250 ms (RAM-6): `pointerdown` on Add, the list is drawn with a row more, `click` on × of that row. The way is in `www/lib/edit-list.js` (`click`): let a click count only for the button that the finger went down on. That is the library's, so it belongs in `apcanario/toolkit`.
