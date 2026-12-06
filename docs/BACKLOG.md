# Backlog

One row per session, in order. The next row's prompt is in `docs/NEXT.md`. A closed row moves to Done with its commit.

Each row has two tests. **Done when** is what the agents prove before the row closes (`npm run check`, `npm run smoke`, the review). **Phone check** is what Pedro does on his phone afterwards, in minutes; what fails goes into the `Notes:` line of the next prompt and is fixed first in that session (`docs/PROCESS.md`).

## Queue

### S6 · App icon and Play Store kit
`docs/SPEC.md` section 11 (the look). Added by Pedro, 6 Dec 2026: "build the full app icon and play store kit ... The icon should be the 4 squares, one of them empty and to be added." Prompt: `docs/prompts/S6.md` (copy `docs/archive/2026-12-06-prompt-S6-draft.md`). Queued behind H3's day of use; run when Pedro says so.
- Icon: the 2x2 grid with the bottom-right tile empty (cream, same rules), adaptive, monochrome and legacy, every density; the rejected variants archived.
- `kit/play/`: 512 icon, feature graphic 1024x500, phone screenshots from smoke fixtures, listing, release notes, privacy policy (also on Pages), Data safety and content-rating answers derived from the code, a Play Console checklist with cited rules, and a signed-AAB workflow that skips without secrets.

**Done when:** check and smoke pass with the icon, size and length cases; the APK run is green and the AAB job skips cleanly; the review's findings are applied.
**Phone check (3 min):** install the APK: the launcher icon shows three coloured tiles and one empty; the themed icon (Android 13) keeps the empty tile; the app still opens and works as before.

(S1 to S5 are built. Next is task H3, one full day of use, then a follow-up chat.)

## For Pedro

Tasks no agent can do. Each stays listed in every delivery until Pedro says it is done.

- **H1. Pages source.** Done 6 Dec 2026 (Pedro). Repo Settings → Pages → Source: GitHub Actions.
- **H2. The key.** ram sends each transcript to Claude Haiku through Anthropic's API, and the API only answers a request that carries an API key: a long password that says whose account pays. It is made in the Claude Console (the developer side, billed by use, separate from the Claude app subscription): one key used only by ram, with a low monthly spend limit, pasted once into the installed app's Settings and nowhere else. Before the S2 phone check.
- **H3. One full day.** Now (S4 and S5 are built): use ram from one evening to the next. What it was like goes into the `Notes:` line of a follow-up chat, which records it in `portfolio/notes.md` and sets `status` to `live`. This was S4's done-when in the design; R0 moved it here so a row never waits a day to close.
- **H4. The case study's words.** `why` in `docs/NARRATIVE.md` of apcanario/portfolio, and the review of the final text and verdicts at the end of the build (portfolio/notes.md, 14:32).
- **H5. Names in the archived S1 review.** `docs/archive/2026-12-06-S1-review.md` line 35 quotes four real first names (S3 review, minor 5). The archive is never edited, so only Pedro can decide whether to accept it or have a chat rewrite that file. The names are also in git history.

## Ideas

New ideas from build chats land here as one line each. They are not built in v1.

- (R0) Surface a parked task on the day it is due. Conflicts with "never surfaced unasked"; Pedro's call after a week of use (`docs/REVIEW-R0.md`, Question 1).
- (R0) A day that starts at 04:00 instead of midnight, for planning after midnight.

## Done

### S5 · Full export · 6 Dec 2026
Added by Pedro. Settings, "Copy export": everything in ram as readable Markdown (planned days newest first with every item done or not done, baseline chips and stash; every task with its state and dates; the captures; the baseline list) and a CSV of every item, with no API key and no state move. Check 98 and smoke pass. Review: 0 error, 0 should-fix, 5 minor; minors 1, 2, 4 and 5 applied, 3 (the fallback box) kept for Pedro's veto. Phone check and the APK run still to report. `docs/archive/2026-12-06-S5-build.md`.
**Phone check (3 min):** Settings, "Copy export", paste into a private note: every day you used shows its items with done or not done, parked tasks are listed, and no API key appears.

### S4 · Today and history · 6 Dec 2026
The Today board with equal tiles for 1 to 4 slots and the empty state with "Plan today"; crossing out; baseline chips with the day's snapshot; the focus view; the date rollover on open, foreground and midnight, returning unticked pulled tasks to Parked; history one planned day back at a time, read-only but for ticks. Decided, for Pedro's veto: a default that Plan wrote and nobody touched is not a plan (SPEC 6.2). Check 92 and smoke pass. Review: 0 error, 2 should-fix, 4 minor; both should-fix and minors 1 and 2 applied, minors 3 and 4 recorded. Phone check and the APK run still to report. `docs/archive/2026-12-06-S4-build.md`.
**Phone check (5 min):** plan today with 3 slots, tick two items and a baseline chip, open a slot's focus view and tick there: the board agrees; force-stop and reopen: all still ticked; "‹" shows nothing earlier on day one (or yesterday if it exists) and "Today" returns.

### S3 · Plan · 6 Dec 2026
The Plan board with the date stepper (today onwards, one day at a time), the section 4 defaults and chips, the slot sheet in its three forms with "Look in parked", the slot picker with swap, stash and remove, and Save day. Check 77 and smoke pass. Review: 0 error, 2 should-fix, 3 minor. Both should-fix and minor 4 applied; minor 3 recorded as a reading; minor 5 (names in the archived S1 review) left for Pedro. Phone check still with Pedro. `docs/archive/2026-12-06-S3-build.md`.
**Phone check (5 min):** prepare a full weekday in under 3 minutes; step to next Wednesday and plan it without any day in between being listed; a fourth item cannot be added by typing, by a chip or from parked; swap a slot that has items and swap it back: the items return; open Parked: a pulled task is gone from there, and back after it is removed from the day. Swap-back returns typed items and chips; a pulled task goes back to Parked when its slot is swapped away (6.4), so check it there.

### S2 · Capture and Parked · 6 Dec 2026
Speech in the APK and the web preview, the Capture shortcut, the capture sheet and mic bar, the Haiku parse with fixtures for every reply and error, filing with the toasts, Undo and retries, and the Parked tab with Unfiltered. Check 57 and smoke 125 pass. Review: 0 error, 2 should-fix, 4 minor, all applied. Phone check and H2 (the key) still with Pedro; the APK run is reported by the run chat after the push. `docs/archive/2026-12-06-S2-build.md`.
**Phone check (5 min):** paste the key in Settings; read the 10 sentences of `docs/CAPTURE-TESTS.md` from the Capture shortcut, one tap on Stop after each: at least 9 are under the right slot in Parked; pause mid-sentence once: it keeps listening; the eleventh says "Couldn't place this": ignore it, find it under Unfiltered in Parked and move it to a slot; the twelfth, in airplane mode, says "Saved · files when online" and is filed after the network is back and the app reopened; Undo within 6 s removes one; nothing was added to Today.

### S1 · Shell, data, look, APK shell · 6 Dec 2026
The tab shell, the IndexedDB store with the cap in one place, Settings with a key-free backup, the look with bundled fonts, Pages and the Capacitor APK shell; check (27) and smoke (43) pass. Review: 0 error, 3 should-fix, 6 minor, all applied. Phone check and H1 (Pages source) still with Pedro. `docs/archive/2026-12-06-S1-build.md`.
**Phone check (3 min):** the Pages link opens in the new look with no sideways scroll; `ram-debug.apk` from the release `latest` installs and opens the same; add a baseline item in Settings, close the app from recents, reopen: it is still there; tap Copy backup, rename the item, tap Paste backup and confirm: the old name is back.

### R0 · Plan review · 6 Dec 2026
Fable, alone. Verdict: go with changes. One blocker (the APK wrap has no Web Speech API) and one near-blocker (the backup would have copied the API key) fixed in the spec; rows reordered; checks added. `docs/REVIEW-R0.md`.

### S0 · Design · 6 Dec 2026
The system, the spec, mockups, process and portfolio folder, from one design chat. See `docs/CHANGELOG.md`.
