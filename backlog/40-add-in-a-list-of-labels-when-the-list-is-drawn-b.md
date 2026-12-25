---
id: 40-add-in-a-list-of-labels-when-the-list-is-drawn-b
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: a tap on Add never deletes the label that is drawn under the finger; a case in npm run parts that is red on the old edit-list.js
claim:
closed: 2026-12-25
---

# Add in a list of labels: when the list is drawn between the finger down and the finger up, the click lands on × of the new row and deletes that label (Undo shows; there before RAM-6)

Seen one time in 40 with a page four times slower and a write of 250 ms (RAM-6): `pointerdown` on Add, the list is drawn with a row more, `click` on × of that row. The way is in `www/lib/edit-list.js` (`click`): let a click count only for the button that the finger went down on. That is the library's, so it belongs in `apcanario/toolkit`.

Done 25 Dec 2026 (RAM-8): `edit-list.js` from `fd3a7d7` of the toolkit counts a press only for the control on which it began. The cases are "lists: Add, and the list is drawn under the finger" and "… the mouse" in `test/parts/parts.mjs`.
