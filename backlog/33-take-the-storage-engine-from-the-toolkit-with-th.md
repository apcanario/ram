---
id: 33-take-the-storage-engine-from-the-toolkit-with-th
type: code
size: M
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: www/engines/ is the toolkit's storage engine with the lock, the interface test runs against it in npm run check, and npm run data shows that old and new code read what the other wrote
claim:
closed: 2026-12-25
---

# Take the storage engine from the toolkit with the lock (www/engines/), when the toolkit has what RAM-4 changed in docs/plans/ram-1/engines/storage/

RAM-5 did not take it (24 Dec 2026): `engines/storage/` of `apcanario/toolkit` at `81103dd` is the engine as it was before RAM-4. To take it now would bring back three repaired faults. Four things of `docs/plans/ram-1/engines/storage/` are missing there:

1. `finished()`: only `onabort` ends a write, not `onerror`. The browser gives its reason (a full phone) only when the transaction is over.
2. `openDb()`: an open that was given up closes its connection when it comes after all. Without it, that connection blocks the next version.
3. `openDb()`: an open that stands behind the blocked upgrade of another tab fails after some seconds (`WAIT`, `idb.databases()`). Without it, ram waits for ever.
4. `run()`: it throws the reason of the browser (`tx.error`), not the error that came of it. The sentence about a full phone needs it.

With them go the sentences `does`, `db` and `run` of `storage.json`, one new test and three lines more in two old ones. The toolkit's own file has two tests and a fake that ram's has not: put the four things into the toolkit's files, do not copy ram's files over them. The names and the arguments stay, so `interface` stays 1.

Then in ram: `python3 <toolkit>/ui/take.py --engines storage --into www/engines`; `test/storage.test.js` compares with the lock and not with `docs/plans/ram-1/`; `npm run data` shows that old and new code read what the other wrote.

Done 25 Dec 2026 (RAM-8): the engine is from `fd3a7d7` of the toolkit, with the lock. The toolkit's own interface test runs on it in `test/engines/`.
