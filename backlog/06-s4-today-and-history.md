---
id: 06-s4-today-and-history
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

### S4 · Today and history · 6 Dec 2026
The Today board with equal tiles for 1 to 4 slots and the empty state with "Plan today"; crossing out; baseline chips with the day's snapshot; the focus view; the date rollover on open, foreground and midnight, returning unticked pulled tasks to Parked; history one planned day back at a time, read-only but for ticks. Decided, for Pedro's veto: a default that Plan wrote and nobody touched is not a plan (SPEC 6.2). Check 92 and smoke pass. Review: 0 error, 2 should-fix, 4 minor; both should-fix and minors 1 and 2 applied, minors 3 and 4 recorded. Phone check and the APK run still to report. `docs/archive/2026-12-06-S4-build.md`.
**Phone check (5 min):** plan today with 3 slots, tick two items and a baseline chip, open a slot's focus view and tick there: the board agrees; force-stop and reopen: all still ticked; "‹" shows nothing earlier on day one (or yesterday if it exists) and "Today" returns.
