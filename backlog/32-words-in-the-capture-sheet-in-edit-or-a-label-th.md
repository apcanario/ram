---
id: 32-words-in-the-capture-sheet-in-edit-or-a-label-th
type: code
size: M
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: words in the capture sheet, in Edit and in a label that is not added are there again after the app was ended; a database of the version before opens with nothing lost, and a cut-off write leaves the old data whole; cases that are red on main
claim:
closed: 2026-12-25
---

# Words in the capture sheet, in Edit, or a label that is not added yet are lost when the phone ends the app: keep them as a draft (needs a new row in the database; RAM-4 review, 15)

Done 25 Dec 2026 (RAM-9): SPEC 5, "Words that are not stored yet". One more row in `meta`, no new version of the database. The cases are "ended: …" in `test/parts/parts.mjs`: the page is killed and opened again.
