# Faults of today that the record of the data holds

Named, not repaired (2026-12-24, row RAM-1). A session that repairs one makes the record of its scenes again from the commit of `main` that has the repair.

| Fault | Scene |
|---|---|
| An open that is blocked by an older tab fails at once, but the browser goes on with it. When the old tab closes, the upgrade is done and a connection stays open that nobody has. It blocks the next version until the page closes. | `tabs: an older one is open during the upgrade` |
| A third tab that opens while that upgrade still waits gets no answer and no message until the old tab closes (seen by the fresh reader; no scene). | - |
| This tab does not let go when a later version of the app opens the database. The later one is blocked. | `tabs: this one is open and a later version comes` |
| A backup that has the same task twice is taken. The second row wins. | `import: old and new backups, and bad ones` |
| Some failures have only the words "transaction aborted": the reason of the browser is lost. | `cut: the import, by a fault in the code` |
| The words for a failed open are those of the browser. The app shows them as they are. | `open: a later version than the code knows` |

What holds today, and must hold: no scene leaves half a write. After each cut (a fault in the code, the browser ends the transaction, the process is killed, the disk is full) the database is as it was before.

The faults of the app itself have the word `FAULT` in `test/front/record/behaviour.txt`.
