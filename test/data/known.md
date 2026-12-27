# The faults that the record of the data held

Row RAM-1 named six (2026-12-24). Row RAM-4 repaired all six on the same day, and the record was made again from `603567c` after that, and from `12faccd` in row RA-14. When a later row changes a scene on purpose: `known.json` names it with its reason, and `meant/` holds the scene as it is then (`docs/PROCESS.md`, "Meant differences").

| Fault | Scene | Now |
|---|---|---|
| An open that is blocked by an older tab fails at once, but the browser goes on with it, and a connection stays open that nobody has. It blocks the next version. | `tabs: an older one is open during the upgrade` | repaired: that connection is closed |
| A third tab that opens while that upgrade still waits gets no answer and no message until the old tab closes. | `tabs: a third one waits behind the upgrade that an older one blocks` (new) | repaired: after about 4 seconds it says what the second tab says |
| This tab does not let go when a later version of the app opens the database. | `tabs: this one is open and a later version comes` | repaired: it lets go. A tab with the code from before RAM-4 still does not |
| A backup that has the same task twice is taken. The second row wins. | `import: old and new backups, and bad ones` | repaired: it is refused, and nothing changes |
| Some failures have only the words "transaction aborted": the reason of the browser is lost. | `cut: the import, by a fault in the code` | repaired. When the browser gives no reason, those words stay |
| The words for a failed open are those of the browser. The app shows them as they are. | `open: a later version than the code knows` | repaired in the app: one sentence for each reason, in the words of Pedro (SPEC 5). The store still gives the reason of the browser, so the scene is as before |

What holds today, and must hold: no scene leaves half a write. After each cut (a fault in the code, the browser ends the transaction, the process is killed, the disk is full) the database is as it was before.
