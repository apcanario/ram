# Backlog

One row per session, in order. The next row's prompt is in `docs/NEXT.md`. A closed row moves to Done with its commit.

Each row has two tests. **Done when** is what the agents prove before the row closes (`npm run check`, `npm run smoke`, the review). **Phone check** is what Pedro does on his phone afterwards, in minutes; what fails goes into the `Notes:` line of the next prompt and is fixed first in that session (`docs/PROCESS.md`).

## Queue

### S1 · Shell, data, look, APK shell
`docs/SPEC.md` sections 2, 3, 5, 10, 11, 12.
- `www/`: plain HTML, CSS and ES modules. The Look exactly (tokens, Anton + Newsreader bundled with Latin Extended, tile rules, shrink-to-fit).
- `store.js` and `rules.js`: the IndexedDB database of section 5 (meta, settings, slotTypes, days, tasks), seeded from section 3, the migration mechanism, local date keys, the cap in `addItem`.
- Tab shell Today · Plan · Parked with their empty states; Today shows a static equal 2×2 placeholder in four slot hues until S4.
- Settings sheet: API key (APK only), baseline list, baked-in chips, Copy backup (no key in it), Paste backup (one confirm).
- `npm run check` and `npm run smoke` with the demo seed (section 12).
- Pages: `.github/workflows/pages.yml` publishes `www/`.
- APK shell: Capacitor, modelled on `apcanario/groovebox` (`capacitor.config.ts`, `android/`, `apk.yml` to the release `latest`, committed debug keystore, `docs/INSTALL.md`). App id `com.apcanario.ram`, name "ram", portrait, cream background, an original icon. No speech, no shortcut yet.

**Done when:** check and smoke pass; the Pages run and the APK run are green (or, if the chat cannot see the runs, it says so); the review's findings are applied.
**Phone check (3 min):** the Pages link opens in the new look with no sideways scroll; `ram-debug.apk` from the release `latest` installs and opens the same; add a baseline item in Settings, close the app from recents, reopen: it is still there; tap Copy backup, rename the item, tap Paste backup and confirm: the old name is back.
**For Pedro before the run:** in the repo's Settings → Pages, set Source to "GitHub Actions" (one tap; an agent cannot).

### S2 · Capture and Parked
`docs/SPEC.md` sections 8 and 9, and the task states of section 5.
- `speech.js` with both back ends; the native plugin, `RECORD_AUDIO` and the `<queries>` entry in the APK.
- The "Capture" app shortcut opening the capture sheet, cold and warm.
- Capture sheet (tap to start, tap to stop, 60 s safety stop), mic bar on Today, "Type instead".
- The Haiku call exactly as section 8.3 (prompt, schema, validation), with the request shape checked against the live docs that day.
- Filing, the two toasts, Undo, pending and its retries, the error table of 8.5, the web preview rule of 8.6.
- Parked tab: groups, the "Unfiltered" group for tasks with no slot, newest 5, "+N older", row opening with "Move to", Settings link.
- `docs/CAPTURE-TESTS.md`: 10 sentences with invented names and the slot each should land in, 1 that fits no slot, 1 to say in airplane mode.
- Check: fixtures for the parse and every error row; smoke: capture by the typed field with a mocked response lands under the right group; nothing parked shows on Today.

**Done when:** check and smoke pass; the APK run is green; the review's findings are applied.
**Phone check (5 min):** paste the key in Settings; read the 10 sentences of `docs/CAPTURE-TESTS.md` from the Capture shortcut, one tap on Stop after each: at least 9 are under the right slot in Parked; pause mid-sentence once: it keeps listening; the eleventh says "Couldn't place this": ignore it, find it under Unfiltered in Parked and move it to a slot; the twelfth, in airplane mode, says "Saved · files when online" and is filed after the network is back and the app reopened; Undo within 6 s removes one; nothing was added to Today.

### S3 · Plan
`docs/SPEC.md` sections 4 and 6.
- The Plan board, the date stepper (today to any day ahead, one at a time), defaults and the three chips, saving.
- Slot sheet in its three forms (free text, Big 3, chips), "N of 3", everything the sheet does at 3 of 3, "+ person".
- "Look in parked ›", pulling a task, returning one.
- Slot picker, swap, stash, remove.
- Check: every rule of section 6 in `rules.js` tests. Smoke: the cap through each of the three entry points; no parked title or count on the board, the picker or a collapsed sheet with the demo seed's parked tasks present; a swap and swap-back restores the items.

**Done when:** check and smoke pass; the review's findings are applied.
**Phone check (5 min):** prepare a full weekday in under 3 minutes; step to next Wednesday and plan it without any day in between being listed; a fourth item cannot be added by typing, by a chip or from parked; swap a slot that has items and swap it back: the items return; open Parked: a pulled task is gone from there, and back after it is removed from the day.

### S4 · Today and history
`docs/SPEC.md` section 7.
- The Today board for 1 to 4 slots, the empty state with "Plan today", crossing out, baseline chips with the day's snapshot, the focus view.
- The date rollover (foreground and midnight) and the return of unticked pulled tasks to Parked.
- History: "‹" to the nearest earlier day, read-only but for ticks, "Today" back.
- Portfolio: every screen's 720 px screenshot replaces its mockup in the gallery order; `ia.json` states brought up to date.
- Check: rollover and history rules with a fake clock. Smoke: boards of 1, 2, 3 and 4 slots fill the screen with equal tiles; a tick survives a reload and shows in the focus view; with the clock moved a day, yesterday is one "‹" away and its pulled, unticked task is back in Parked.

**Done when:** check and smoke pass; the APK run is green; the review's findings are applied.
**Phone check (5 min):** plan today with 3 slots, tick two items and a baseline chip, open a slot's focus view and tick there: the board agrees; force-stop and reopen: all still ticked; "‹" shows nothing earlier on day one (or yesterday if it exists) and "Today" returns.

## For Pedro

Tasks no agent can do. Each stays listed in every delivery until Pedro says it is done.

- **H1. Pages source.** Repo Settings → Pages → Source: GitHub Actions. Before S1.
- **H2. The key.** ram sends each transcript to Claude Haiku through Anthropic's API, and the API only answers a request that carries an API key: a long password that says whose account pays. It is made in the Claude Console (the developer side, billed by use, separate from the Claude app subscription): one key used only by ram, with a low monthly spend limit, pasted once into the installed app's Settings and nowhere else. Before the S2 phone check.
- **H3. One full day.** After S4: use ram from one evening to the next. What it was like goes into the `Notes:` line of a follow-up chat, which records it in `portfolio/notes.md` and sets `status` to `live`. This was S4's done-when in the design; R0 moved it here so a row never waits a day to close.
- **H4. The case study's words.** `why` in `docs/NARRATIVE.md` of apcanario/portfolio, and the review of the final text and verdicts at the end of the build (portfolio/notes.md, 14:32).

## Ideas

New ideas from build chats land here as one line each. They are not built in v1.

- (R0) Surface a parked task on the day it is due. Conflicts with "never surfaced unasked"; Pedro's call after a week of use (`docs/REVIEW-R0.md`, Question 1).
- (R0) A day that starts at 04:00 instead of midnight, for planning after midnight.

## Done

### R0 · Plan review · 6 Dec 2026
Fable, alone. Verdict: go with changes. One blocker (the APK wrap has no Web Speech API) and one near-blocker (the backup would have copied the API key) fixed in the spec; rows reordered; checks added. `docs/REVIEW-R0.md`.

### S0 · Design · 6 Dec 2026
The system, the spec, mockups, process and portfolio folder, from one design chat. See `docs/CHANGELOG.md`.
