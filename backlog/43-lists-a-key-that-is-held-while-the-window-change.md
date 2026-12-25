---
id: 43-lists-a-key-that-is-held-while-the-window-change
type: code
size: S
state: done
blocked_by: []
touches: www/lib, test/parts/parts.mjs
needs_pedro:
place:
model:
done_when: a click with no finger and no key counts after a held key lost its window, and a held Enter on × removes one label; a case in npm run parts that is red before
claim:
closed: 2026-12-25
---

# Lists: a key that is held while the window changes, and whose keyup never comes, makes the next click from code or a screen reader do nothing; edit-list.js of the toolkit could forget the key at blur of the window

25 Dec 2026 (RAM-9): measured in Chromium. Nothing of it is ram's own: ram's buttons beside the lists (the order of the categories) work while the key is stuck. ram changes nothing, for `www/lib/` is not edited here, and an invented `keyup` from ram would hide the fault for one app only.

For the toolkit, `ui/lib/edit-list.js`:

- **Seen:** the focus is in the field of a new label. Enter goes down, the window loses the focus, the `keyup` never comes. `key` stays `field`'s (an empty name), so `began !== null && began !== controlOf(button)` is true for each click with `detail` 0. "Move up" by a click from code does nothing; after one `keyup` of Enter it works.
- **Who has it:** a click from code or from a screen reader. A finger or a mouse is not touched: `pointerdown` forgets the key.
- **A way to repair it:** forget the key when the window loses the focus or the page is hidden (`blur` of the window, `visibilitychange`): `key = null`.
- **A test:** key down on the field, `blur` of the window, `button.click()`: `partchange` comes. And the case that is there now must stay: a held Enter on × removes one row.
- **Then in ram:** `python3 <toolkit>/ui/take.py --into www/lib`.

Done 25 Dec 2026 (RAM-7b): the library forgets the key when the window loses the focus, and it hears the way up of a key outside of the list too (`edit-list.js` at `391e8a9`). The case is "lists: a key that is held while the window loses the focus …" in `test/parts/parts.mjs`.
