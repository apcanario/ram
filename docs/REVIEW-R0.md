# R0 · Plan review

6 Dec 2026, Fable, alone: no agents, no code. Read: CLAUDE.md, PROCESS, SPEC, BACKLOG, the S1 prompt, the archived spec page, CHANGELOG, portfolio/ (notes, case, diagrams), and `apcanario/groovebox` for what "same wrap as grv" means. Feasibility was checked against live documentation on the day; sources at the end.

**Verdict: go with changes.** The product decisions hold. The plan as written would have shipped an APK that cannot hear, and a backup that copies the API key to the clipboard. Both are fixed in the spec. The rows are reordered so that each can be tested when it closes.

Nothing locked was changed. Three locked decisions have a problem worth Pedro's eye: Questions 1, 2 and 4.

## Blockers

**B1. The planned APK has no speech recognition.**
SPEC said "Web Speech API (webkitSpeechRecognition)" and "APK (same wrap as grv)". grv's wrap is Capacitor 8.6.3, which runs the app in the Android System WebView. That WebView has no working Web Speech API: `webkitSpeechRecognition` is missing or returns nothing. Capture would have worked in Chrome on Pages through S2 and S3 and died on install in S4, the last hour of the build.
*Changed:* SPEC 2 and 8.2. The wrapper is named: **Capacitor**, same pipeline as grv. Speech goes through Android's own recogniser by a native plugin (`@capacitor-community/speech-recognition`, plus `RECORD_AUDIO` and a `<queries>` entry for the recognition service, without which Android 11+ returns nothing and no error). The web preview keeps `webkitSpeechRecognition` behind the same small interface.
*Why not a Trusted Web Activity,* where the Web Speech API and the manifest shortcut work as designed: it needs `assetlinks.json` at the root of apcanario.github.io (a new user-site repo; a project page cannot serve it), a second build pipeline, and a service worker for offline; and its storage is Chrome's, under an origin shared with Academy, grv, rstr and rlx, so the key would sit where any script on those pages can read it and "clear browsing data" would wipe the days. Capacitor's storage is private to the app and the pipeline is already proven on Pedro's phone.
*What works in the chosen wrapper:* speech, through the plugin (needs the network in practice; English en-GB). The "Capture" shortcut, as an Android static shortcut instead of a web-manifest one (the web manifest's `shortcuts` are ignored by a Capacitor APK). IndexedDB, app-private, kept across updates installed over the old APK, lost on uninstall (hence the backup). Offline, by construction: every file is in the APK.

**B2. The backup would have carried the API key.**
`settings{apiKey}` lived in the same store that "JSON export (copy)" serialised. One Copy backup pasted into a chat for debugging and the locked rule "the key never in a chat" is broken by the app itself.
*Changed:* SPEC 1.6 and 5: an export never contains the key, an import never overwrites it, and `npm run check` tests both.

**B3. Three of four rows could not be tested when they closed.**
- S2's done-when was "10 dictations land under the right slot", but the Parked tab, the only place to see where one landed, was S4.
- S3's was "last Friday opens as it ended", but history draws Today's board (S4) and no past day exists before the app has been used.
- S4's was "used for one full day, evening to evening": a row that cannot close in its session.
- And capture could only be proven in the APK, which was the last step of the last row.
*Changed:* BACKLOG. S1 now also builds the APK shell (a copy of grv's, no speech), so every later row is checked in the real app. S2 is capture **and** the Parked tab. S3 is Plan alone. S4 is Today **and** history. The full day of use is task H3 for Pedro, not a gate. Still four rows.

## Gaps (a builder would have guessed)

| # | Gap | What the spec now says |
|---|---|---|
| G1 | Today could not be planned or edited: Plan never went before tomorrow. First install in the morning, or a night not planned, left an empty app. | Plan's "‹" reaches today, never earlier; Today's empty state has "Plan today" (6.1, 7.1). Question 3. |
| G2 | "Save day": what if the app is closed without it? | Every change is written at once; Save stamps the day and goes to Today (6.2). |
| G3 | Swapping a slot that has items. | Pulled tasks go back to Parked; typed items and chips go to a per-day stash and return if the type is put back. No confirm, nothing lost (6.4). |
| G4 | A pulled task: what happens when its item is removed, or the day passes unticked? `pulled` had no way back. | Back to Parked with its original age (5, task states). Unticked typed items are not carried over. |
| G5 | Midnight with the app open; planning after midnight. | "Today" is recomputed on foreground and at midnight (7.3). After midnight, "‹" on Plan reaches the new today. A 04:00 day start is in Ideas. |
| G6 | The Haiku prompt and contract were one line. | Full system prompt, schema, app-side validation, and what counts as "could not place" (8.3). The model no longer echoes the transcript (cost, and it could alter it). |
| G7 | Error states: no key, bad key, timeout, rate limit, refusal, malformed JSON, a pending task that never parses. | The table in 8.5. Nothing waits unseen forever: after 3 failures or a hard error it asks for its slot. No key at all: it asks at once. |
| G8 | Where do `why`, `due` and the transcript ever appear? How is a misfile fixed after 6 s? Nowhere, and it could not be. | **Proposal:** the toast names the slot; a Parked row opens to show them with "Move to" (8.4, 9). Question 4. |
| G9 | "Couldn't place this" stays until picked: and if the app is closed? Several at once? | Persisted as `unplaced`; returns on next open; one at a time, oldest first (8.4). |
| G10 | The capture screen itself was not drawn or described. | Capture sheet: Listening, live transcript, Stop, Cancel, Type instead (8.1). |
| G11 | Data: no schema version, no migration, ids, text limits; baseline ticks keyed by label, so renaming "meds" would rewrite history. | `schemaVersion`, migration mechanism from S1, UUIDs, limits, a per-day baseline snapshot (5, 7.4). |
| G12 | History through unplanned days; forward step. | "‹" goes to the nearest earlier day that exists; "Today" returns; no forward step (7.4). |
| G13 | Empty states: Today with no day, Parked with nothing, a slot with nothing parked, a slot with no items. | Each has its line (7.1, 9, 6.3). |
| G14 | The default chips on a day that already has items. | Re-applies the default; shared types keep their items; the rest are swapped out by G3's rule (4). |
| G15 | Where Settings opens from. | A text button at the foot of Parked (9). |
| G16 | A parked task whose slot type is on no board. | It waits. Parked has no "pull"; a task reaches a day only through its slot's sheet (9). |
| G17 | Long text on a 2×2 tile at 360 px. | Shrink to 12 px, then ellipsis; full text in the focus view; 80-character limit (11, 5). |
| G18 | Fonts: "SHŌMEN" needs Latin Extended; "bundled" did not say from where. | `@fontsource` packages, woff2 in the repo with licences, Latin Extended included, smoke test checks the rendered face (11). |
| G19 | The public Pages preview and the key. | No key field on the web preview; captures there ask for their slot (8.6). Question 5. |
| G20 | The first microphone prompt, a phone with no recogniser, speech offline. | One line in the sheet and the typed field (8.2). |

## Contradictions fixed

| Where | What | Resolution |
|---|---|---|
| BACKLOG S1, S1 prompt vs SPEC Data | a store called `items`; SPEC embeds items in days | no `items` store |
| SPEC Data vs Look | `inkInverted` field; "no inverted text" | field removed |
| SPEC Data vs Layers | `slots[4]`; "1 to 4 per day" | `slots[1..4]` |
| SPEC Screens vs Look | ticked text "~50%" and "~55%" | 50 % |
| SPEC slot sheet vs Look | "greyed" chips; "no grey" | 35 % opacity ink |
| SPEC vs mockup 4 | at 3 of 3: parked "+ add" shows "full" (SPEC) or the whole row is dimmed (mockup) | both, as the mockup: the row does not open; if already open, "full" |
| SPEC vs CLAUDE.md | a new idea goes "into ram under apps" or to BACKLOG Ideas | Pedro's into ram, a chat's into Ideas |
| SPEC vs mockup | "mic bar" and a shortcut that opens listening; mockup label "Hold to park something" | tap; label "Park something" (Question 2) |
| ia.json | cites `docs/archive/spec-v1.html`, renamed before the first push | left for S1 under the run rule (R0 was told not to redraw the case; the prompt carries it) |
| case.toml `stack` | "Web Speech API" | not edited here by instruction; S1 updates it under the run rule |

## Row sizing and cost

- Four rows kept. Each is one builder and one reviewer. S1 grew (APK shell) but that part is a copy of grv's known-good files; S4 shrank.
- **Scripted checks added** (SPEC 12): `npm run check` (unit tests of the rules, never a live API call) and `npm run smoke` (Playwright at 360×740 with a demo seed that has parked tasks in every slot type). The two rules most likely to regress are tested by machine in every row from the one that builds them: the 3-item cap through each entry point, and no parked title or count on Today, the Plan board, the picker or a collapsed sheet. Also: no key in an export, no key-shaped string in the repo.
- **Review gate tightened to cap cost** (PROCESS, "A session"): one review; the builder agent is continued to fix (no new agent); the reviewer is continued once only if there was an error; no third round. The design's "fix every finding and re-review" had no bound.
- **Done-whens split in two**: "Done when" is what agents can prove; "Phone check" is 3 to 5 minutes for Pedro with exact steps (S2's ten sentences are written down in the row's build). Failures come back in a `Notes:` line of the next prompt, as on grv.
- No agent can hold the key or a phone. So the real Haiku call and real speech are first exercised in S2's phone check. That is the largest remaining risk in the plan and it now lands in row 2 of 4 instead of at the end.

## Process

- The run chat was told to read SPEC and notes itself and to "keep the records". Now: it reads CLAUDE.md, PROCESS and the row; agents read the rest and write the records, reviews and notes straight to files; each returns ten lines. That is where a thin chat stays thin.
- The record rule is unchanged (Pedro's words). Added beside it: what a build session archives and under which names.
- "Timeline lines with real times from the commit log" cannot work from a shallow clone: `git fetch --depth=50` first.
- Every prompt now carries an empty `Notes:` line and the open "For Pedro" tasks.

## Nits

- The committed debug keystore (grv decision D11) is public: anyone could build an APK that Android accepts as an update. It needs the phone in hand. Kept, as on grv.
- Done text at 50 % opacity falls below AA contrast on some hues. Accepted: it is the "done" signal.
- The plugin's stated peer is Capacitor 7 or later; the S2 builder confirms it against the Capacitor version in use, with an own small plugin as the fallback (grv did this for Take).
- `anthropic-version` and the auth header have moved since the header was introduced (the docs now lead with `Authorization: Bearer` and version `2026-10-21`); S2 reads them from the live docs rather than from this file.
- README's status line ("build not started") goes stale at S1 and the run rule does not name README; the S1 builder updates it.

## Questions for Pedro

He vetoes; the recommended answer is what the spec now says and what gets built unless he says otherwise.

1. **A parked task with a deadline never comes back on its own.** "Tomás needs the roster by Thursday" is parked under coaching and Thursday passes in silence unless you went looking. That is the locked rule working as written.
   *Recommended:* keep it for v1. The due date shows in the row when you look, nothing more. Judge it after the first week (H3); surfacing on the due day is in Ideas.
2. **The mic bar: hold or tap?** The mockup says "Hold to park something"; the app shortcut cannot be held.
   *Recommended:* tap for both, stops on silence, label "Park something".
3. **Planning and editing today.** *Recommended:* yes: Plan's "‹" reaches today, never earlier, and an unplanned Today offers "Plan today".
4. **Misfiled captures.** *Recommended:* the toast says "Parked in Coaching · Undo", and a Parked row opens to show why, due and the transcript with "Move to". Without these a task filed under the wrong slot is, by design, never seen again.
5. **The key.** *Recommended:* a key used only by ram, with a low monthly limit, typed only into the installed app; the public Pages preview has no key field. If your Console organisation has zero data retention switched on, browser calls are refused and this needs another answer before S2.

## Sources (6 Dec 2026)

- Android WebView and Capacitor without Web Speech; the native plugin; the `<queries>` entry: github.com/DDancingDeath/happa/pull/267, github.com/Sarrdai/NoteDown/pull/8, github.com/RushB-fr/freekiosk/pull/313, github.com/alx-uta/wallpanel-android/issues/36.
- TWA and Digital Asset Links at the origin root on GitHub Pages: developer.chrome.com/docs/android/trusted-web-activity, github.com/theitush/yajna/issues/23, npmjs.com/package/@bubblewrap/cli.
- On-device Web Speech (`processLocally`, Chrome 139) is not on Android: blink-dev "Intent to Ship: Web Speech API: On-Device Recognition Quality"; developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition.
- Android static shortcuts: developer.android.com/guide/topics/ui/shortcuts/creating-shortcuts.
- Browser calls to the Claude API, the header, the ZDR and CMEK block: platform.claude.com/docs/en/manage-claude/authentication; SDK browser note: platform.claude.com/docs/en/cli-sdks-libraries/sdks/typescript.
- Headers and version: platform.claude.com/docs/en/api/overview. Structured outputs: platform.claude.com/docs/en/build-with-claude/structured-outputs. Model id and price: platform.claude.com/docs/en/about-claude/models/overview.
- grv's wrap: `apcanario/groovebox` at de0c8d4 (`capacitor.config.ts`, `.github/workflows/apk.yml`, `docs/INSTALL.md`, `docs/G6-notes.md`).

## Pedro's answers (6 Dec 2026, 14:53, same chat)

- **Question 2:** "Yes, mic button tap to start and tap to stop." Built as: tap to start, tap to stop; a pause does not end it; a 60 s safety stop (the review's addition). SPEC 8.1, 8.2.
- **On unplaced tasks** (not one of the five; it replaces part of the locked "Couldn't place this" behaviour, by his call): "Tasks that don't get a section go to a 'un filtered parked tasks' section." Built as: an "Unfiltered" group at the end of the Parked tab; the toast with the dropdown stays as a shortcut and no longer waits or returns. SPEC 8.4, 8.5, 9. The review's reading, open to his veto: the toast is kept.
- **Question 5:** he asked "what key?". Answered in the chat and written into task H2: the Anthropic API key that lets the app call Haiku.
- Questions 1, 3 and 4: no veto; the recommended answers stand.
