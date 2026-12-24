# Faults of today that the record of the data holds

Row RAM-1 named six (2026-12-24). Row RAM-4 repaired five of them on the same day. `known.json` names each scene that is different from the record, with its reason; `meant/` holds those scenes as they are now, letter for letter. When RAM-4 is on `main`: make the record again from that commit (`npm run data -- write <commit>`), empty `known.json` (`[]`) and delete `meant/`.

| Fault | Scene | Now |
|---|---|---|
| An open that is blocked by an older tab fails at once, but the browser goes on with it, and a connection stays open that nobody has. It blocks the next version. | `tabs: an older one is open during the upgrade` | repaired: that connection is closed |
| A third tab that opens while that upgrade still waits gets no answer and no message until the old tab closes. | `tabs: a third one waits behind the upgrade that an older one blocks` (new) | repaired: after about 4 seconds it says what the second tab says |
| This tab does not let go when a later version of the app opens the database. | `tabs: this one is open and a later version comes` | repaired: it lets go. A tab with the code from before RAM-4 still does not |
| A backup that has the same task twice is taken. The second row wins. | `import: old and new backups, and bad ones` | repaired: it is refused, and nothing changes |
| Some failures have only the words "transaction aborted": the reason of the browser is lost. | `cut: the import, by a fault in the code` | repaired. When the browser gives no reason, those words stay |
| The words for a failed open are those of the browser. The app shows them as they are. | `open: a later version than the code knows` | **not repaired:** it needs new words on the screen, and Pedro writes those. The question: `docs/archive/2026-12-24-RAM-4-review.md` |

What holds today, and must hold: no scene leaves half a write. After each cut (a fault in the code, the browser ends the transaction, the process is killed, the disk is full) the database is as it was before.

The fault of the app itself that is left has the word `FAULT` in `test/front/record/behaviour.txt`: it is the last one of this table.
