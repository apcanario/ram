# Changelog

Newest first. Each entry: date, row, what changed, review findings and what was done about each, models that ran.

## 6 Dec 2026 · S1 fix · APK run red

- The first APK run failed at `npx cap sync android`: Capacitor needs TypeScript installed to read `capacitor.config.ts`. Added `typescript` as a dev dependency (package.json, package-lock.json). Pages run was green.
- Model: Sonnet 5.5 (run chat), no agents.

## 6 Dec 2026 · S1 · Shell, data, look, APK shell

Run chat Sonnet 5.5; builder a fresh Opus 5.5 agent; reviewer a fresh Opus 5.5 agent. Builder's notes: `docs/archive/2026-12-06-S1-build.md`; the prompt that ran: `docs/archive/2026-12-06-prompt-S1.md`.

- **Built.** `www/` (plain HTML, CSS, ES modules): the tab shell Today · Plan · Parked with their empty states (Today a static equal 2×2 placeholder in four hues until S4; Plan's board inert until S3; Parked "Nothing parked." and the Settings text button at its foot); the Settings sheet of section 10 (key field only in the APK, baseline list, personal and family chips, Copy backup without the key, Paste backup with one confirm that keeps the key, version); the look of section 11 with Anton and Newsreader bundled from `@fontsource` 5.3.1, Latin and Latin Extended, OFL texts beside them.
- **Data.** `www/js/store.js` and `www/js/rules.js`: IndexedDB `ram` v1 with meta, settings, slotTypes, days, tasks exactly as section 5, seeded from section 3; one upgrade step per version (`UPGRADE_STEPS`) and one data step per version for backups (`DATA_STEPS`), both tested with invented v2 and v3 steps; local date keys; the cap only in `rules.addItem`, reached by every entry point through `Store.addItem`.
- **Checks.** `npm run check`: 24 node tests (cap from typing, chip and pulled task; date keys in three time zones and across DST; export without the key; import round trip keeping the key; a key inside a pasted backup dropped; migration; repo scans for key-shaped strings, keystores other than `android/app/debug.keystore`, release signing, manifest permissions, network loads, the CSS palette). `npm run smoke`: 42 Playwright cases at 360×740 with `tools/seed-demo.json` (invented names, parked tasks in every slot type), including the S1 phone check scripted (copy, rename, reload, paste, old name back); writes `portfolio/shots/{today,plan,parked,settings}.png`.
- **Pages.** `.github/workflows/pages.yml` publishes `www/` (grv's, without the build step).
- **APK shell.** Capacitor 8.6.3 as grv: `capacitor.config.ts`, `android/` (portrait, `allowBackup="false"`, INTERNET only, FileProvider removed, cream splash, light theme), a new committed debug keystore and signing as grv's G6 E2, versionCode from the run number; `.github/workflows/apk.yml` (grv's, Java 21 and SDK steps, plus `npm run check` and the build number stamped into Settings) publishing `ram-debug.apk` to the prerelease `latest`; `docs/INSTALL.md`; an original icon (`tools/make_icon.py`: four hue tiles in black rules on cream). No speech, shortcut or microphone.
- **Decided.** The key scan matches `sk-ant-` followed by a key-length run, not the bare prefix the spec itself prints. Clipboard fallbacks for the WebView (paste box with Restore; `execCommand` copy). Parked with tasks before S2 says they are listed from the next update instead of building S2's groups early. Chrome draws "Ō" from the Latin face by decomposition, so the smoke test checks which face drew the glyph (CDP) and loads the Latin Extended faces on their own.
- **Not done here.** Gradle did not run in the agent's workspace (no Android SDK); the workflow builds the APK. Playwright's Chromium could not be downloaded; smoke ran on the installed Chrome. The portfolio check's one error (ram not yet a source in apcanario/portfolio) predates S1.
- **Review** (`docs/archive/2026-12-06-S1-review.md`): 0 error, 3 should-fix, 6 minor; verdict fix. All nine applied by the builder (continued), so no second review round:
  - should-fix 1, `putDay` wrote a day past the cap: `rules.dayError` (at most 4 slots, no type twice, at most 3 items, section 5's shape) and `putDay` refuses what it rejects; store test.
  - should-fix 2, a pasted backup could rename or recolour a slot type: names and hues now always come from section 3; only the chips come from the backup; tested.
  - should-fix 3, real names in `portfolio/notes.md` (from commit 600754c, not S1): the line now says "four real names". They remain in git history; Pedro's call.
  - minor 4, looser validation: a type twice, items and titles over 80, an unparsable `createdAt` and a date twice are refused (13 spoiled-backup cases tested); a 0-slot day stays valid, with the reason in a comment (the trip default is 4 open positions).
  - minor 5, chips on any type: refused outside personal and family and for a chip id not in that type's list; tested.
  - minor 6, row buttons could not shrink: `.row .btn.fit` may shrink to 45 % of the row; a smoke case shows a long label ending at 12 px with an ellipsis.
  - minor 7, the 3 px focus ring: now 2 px.
  - minor 8 and 9, records written before the review and "No code has run": this bullet, the Done line and `case.toml`'s evidence finished after the fixes.
  - After the fixes: `npm run check` 27 pass; `npm run smoke` 43 pass.
- Models: Claude Sonnet 5.5 (run chat), Claude Opus 5.5 (builder), Claude Opus 5.5 (reviewer).

## 6 Dec 2026 · R0 · Pedro's answers

Same Fable chat, after the review was delivered. No agents, no code.

- Pedro on the mic (Question 2): "Yes, mic button tap to start and tap to stop." SPEC 8.1 and 8.2: tap to start, tap to stop; a pause does not end listening (the module restarts Android's recogniser and joins the pieces); a 60 s safety stop, added by the review so a forgotten sheet does not listen on. This replaces the review's "stops on silence".
- Pedro on tasks with no slot: "Tasks that don't get a section go to a 'un filtered parked tasks' section." SPEC 8.4, 8.5, 9 and the task states: an `unplaced` task is saved at once into an "Unfiltered" group at the end of the Parked tab and is moved from there with "Move to". The "Couldn't place this" toast with its dropdown is kept as a shortcut; it no longer waits for a pick and no longer returns on the next open. Retries that fail go to Unfiltered silently. Decided by the review, open to veto: keeping the toast at all.
- Pedro on Question 5: "what key?". Task H2 in BACKLOG now says what the key is and where it comes from.
- BACKLOG S2: bullets and phone check follow the two changes.
- docs/REVIEW-R0.md: a closing section with his answers (the archive copy of the review as delivered is untouched). SPEC before these answers: `docs/archive/2026-12-06-spec-r0.md`.
- portfolio/notes.md: one line. docs/NEXT.md: unchanged, S1 builds neither capture nor Parked's content.
- What went wrong: commit 104cd25 carries this entry's title but only the archive copy of the spec. The script that made the edits stopped on a quoting error and the commit ran anyway; caught on reading the output, and the edits landed in the next commit. Nothing was forced.
- Models: Claude Fable 5.2 (this chat). No agents.

## 6 Dec 2026 · R0 · Plan review

One Fable chat, alone: no agents, no code, no builds. Verdict: go with changes. Findings, ranked, with sources: `docs/REVIEW-R0.md` (archive copy `docs/archive/2026-12-06-review-r0.md`).

Checked against live documentation: Android WebView and Capacitor speech support, Trusted Web Activity requirements, on-device Web Speech on Android, Android static shortcuts, the Claude API's browser (CORS) rules, headers, structured outputs and the Haiku 5.5 id and price. Read `apcanario/groovebox` (de0c8d4) to see what "same wrap as grv" is: Capacitor 8.6.3.

Changed, file by file:

- **docs/SPEC.md**, rewritten in numbered sections (the design chat's version is `docs/archive/2026-12-06-spec-pre-r0.md`):
  - [blocker B1] Platform: the wrapper is named, Capacitor as on grv; speech is Android's recogniser through a native plugin, not `webkitSpeechRecognition`, which the WebView does not have; the Capture shortcut is an Android static shortcut; no service worker. A Trusted Web Activity was considered and rejected (asset links at the origin root, second pipeline, storage and key in Chrome under an origin shared with the other Pages sites).
  - [blocker B2] The backup never contains the API key; an import never overwrites it.
  - [gap] Plan reaches today (was: never before tomorrow); Today's empty state with "Plan today".
  - [gap] Saving: every change written at once; "Save day" stamps and goes to Today.
  - [gap] Swap and remove: pulled tasks back to Parked, other items to a per-day stash. Default chips on a day with items.
  - [gap] Task states: `pending` and `unplaced` added; `pulled` returns to `parked` when removed or when its day passes unticked.
  - [gap] The date rollover; history steps to the nearest earlier day; per-day baseline snapshot.
  - [gap] Capture: the capture sheet, the full Haiku system prompt, schema and validation (the model no longer returns the transcript), the error table, retries, the no-key case, persistence of "Couldn't place this".
  - [gap, proposal for Pedro's veto] Toast "Parked in {slot} · Undo" (was "Parked · Undo"); a Parked row opens to show why, due, transcript and "Move to".
  - [gap] Mic bar: tap, label "Park something" (the mockup said "Hold to park something").
  - [gap] The web preview has no key field. Settings contents and where it opens from. Empty states. Text limits and shrink-to-fit floor. Fonts from `@fontsource` with Latin Extended.
  - [gap] Data: `schemaVersion`, migration mechanism, UUIDs, `rules.js` as the one home of the cap.
  - [contradiction] No `items` store; `inkInverted` removed; `slots[1..4]`; ticked text 50 %; disabled is 35 % ink, not grey; at 3 of 3 the parked row behaves as mockup 4; a chat's ideas go to BACKLOG Ideas.
  - [new] Section 12, Checks: `npm run check` and `npm run smoke`, with the cap and the no-parked-anywhere rule tested by machine. Section 13 lists every difference from the approved mockups.
- **docs/BACKLOG.md** (previous version `docs/archive/2026-12-06-backlog-pre-r0.md`):
  - [blocker B3] Rows reordered so each can be tested when it closes: S1 also builds the APK shell; S2 is capture and the Parked tab; S3 is Plan; S4 is Today and history. Still four.
  - Each row now has "Done when" (what agents prove) and "Phone check" (Pedro, 3 to 5 minutes, exact steps).
  - New section "For Pedro": H1 Pages source, H2 the key, H3 one full day of use (was S4's done-when), H4 the case study's words.
  - Two Ideas added (due-day surfacing; a 04:00 day start). R0 to Done.
- **docs/PROCESS.md**:
  - "A session" rewritten: the run chat reads only CLAUDE.md, PROCESS and the row; builder and reviewer briefs; agents write notes, review and records to files and return ten lines; one review, the builder continued for fixes, the reviewer continued once only after an error, no third round.
  - New section "Checks and the phone": the scripted gate, no key or live API call for agents, the `Notes:` line.
  - Record rule: unchanged; added what a build session archives and the file names.
  - Portfolio run rule: the builder does it; `git fetch --depth=50` before reading commit times; `[role].stack` and `task-states.json` named; screenshots come from the smoke run.
  - Hard rules: no key in tests, logs or exports; invented names in anything committed.
- **docs/prompts/S1.md** and **docs/NEXT.md**: the S1 prompt rewritten for the new row (the design chat's version is `docs/archive/2026-12-06-prompt-s1-design.md`; the R0 prompt that ran is `docs/archive/2026-12-06-prompt-r0.md`): groovebox cloned read-only as the model for the wrap, full builder and reviewer briefs, the `Notes:` line, the reply format.
- **portfolio/notes.md**: one line, the biggest finding.

Not changed, and why: `portfolio/case.md`, `case.toml` and the archived spec page (by instruction; `case.toml`'s stack line and `ia.json`'s source line are corrected by S1 under the run rule); `CLAUDE.md` (still a true summary); nothing on the locked list.

Decided: Capacitor over a Trusted Web Activity. Rejected: a fifth row for an APK-and-speech spike (the APK shell rides in S1 instead); a service worker; on-device speech (not on Android); stripping `due` because nothing acts on it (it is shown when he looks).

Open for Pedro, five questions with recommended answers: `docs/REVIEW-R0.md`. He vetoes; the spec already carries the recommended answers.

- Models: Claude Fable 5.2 (this chat). No agents.

## 6 Dec 2026 · S0 · Design, process

- Added row R0, a plan review on Fable with no agents, before any code; its prompt is docs/NEXT.md. The S1 prompt moved to docs/prompts/S1.md; R0 revises it and copies the final version back to NEXT.md.
- Record rule added at Pedro's request to CLAUDE.md, PROCESS.md and every prompt: every session and every repo change gets a changelog entry in the same commit; every artifact a chat produces is saved dated under docs/archive/; nothing lives only in a chat.
- Archive renamed to the dated convention: docs/archive/2026-12-06-spec-page.html (the approved spec page, final state of the design chat).
- Models: Claude Opus 5.5 (design chat).

## 6 Dec 2026 · S0 · Design, review pass

- Real names removed from everything public: SPEC's personal chip is now "partner" (renamed on the phone), the archived spec page and the eight mockup shots use invented names. Real names are typed into the installed app only.
- Capture: English only. A voice note Haiku cannot place now raises a "Couldn't place this" toast with a slot dropdown instead of defaulting to personal (SPEC, BACKLOG S2).
- Pedro confirmed the slot defaults and the 6 s Undo; his `why` words and the approved quote edit are recorded in portfolio/notes.md. Case-study verdicts and final text wait for the end of the build.
- Models: Claude Opus 5.5 (design chat).

## 6 Dec 2026 · S0 · Design

One design chat in claude.ai (mobile), 13:31 to about 14:30, Claude Opus 5.5. No code.

- Started from a screenshot of an Instagram "Winter Arc Challenge" reel (ten habit rules). Pedro wrote his own list of seven, then reshaped it in conversation into the RAM slots system: a health baseline, up to four slots picked each evening for tomorrow, and anything else parked under its slot.
- Decided to build an app, outside Claude, with voice capture parsed by Claude Haiku 5.5. Estimated cost about $0.14 a month at 20 captures a day; estimated build two weekends.
- Spec page published as a claude.ai artifact and revised 14 times in the chat; the approved version is `docs/archive/2026-12-06-spec-page.html`, the spec text `docs/SPEC.md`.
- Calls Pedro made after seeing mockups (full list and quotes in `portfolio/notes.md`): style from rstr's pseudo-Swiss poster mode; week strip removed ("very overwhelming"); slot colours reassigned four times, black text only; at most 3 items per slot; equal tiles; no progress counters; no parked counts anywhere; days with a single slot allowed.
- Repo created by Pedro. This commit adds README, CLAUDE.md, PROCESS, SPEC, BACKLOG (S1 to S4), NEXT (S1 prompt), the archived spec page, and `portfolio/` to the portfolio contract.
- Review: none. This row produced no code; the spec's first test is S1.
- Models: Claude Opus 5.5 (design chat). The case study folder was written in the same chat, not by a separate Fable chat as the portfolio's case prompt asks.
