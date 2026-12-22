---
id: 03-s1-shell-data-look-apk-shell
type: code
size:
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when:
claim:
---

### S1 · Shell, data, look, APK shell · 6 Dec 2026
The tab shell, the IndexedDB store with the cap in one place, Settings with a key-free backup, the look with bundled fonts, Pages and the Capacitor APK shell; check (27) and smoke (43) pass. Review: 0 error, 3 should-fix, 6 minor, all applied. Phone check and H1 (Pages source) still with Pedro. `docs/archive/2026-12-06-S1-build.md`.
**Phone check (3 min):** the Pages link opens in the new look with no sideways scroll; `ram-debug.apk` from the release `latest` installs and opens the same; add a baseline item in Settings, close the app from recents, reopen: it is still there; tap Copy backup, rename the item, tap Paste backup and confirm: the old name is back.
