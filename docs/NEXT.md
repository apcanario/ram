# Next prompt

Row S2. Paste the block below into a new Claude Code chat on **Sonnet 5.5**. Before its phone check: task H2, the API key (docs/BACKLOG.md, "For Pedro").

If the phone check of the row before failed, write what failed after `Notes:`.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio and apcanario/groovebox (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Row S2 of docs/BACKLOG.md: Capture and Parked.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and row S2 in docs/BACKLOG.md, then follow "A session" in PROCESS.md step by step. Do not read docs/SPEC.md in full, the source or any diff yourself: the agents do. Copy docs/NEXT.md to docs/archive/2026-12-DD-prompt-S2.md (today's date) before anything else. If the Notes: line above is not empty, its failures are fixed first.

Builder: one fresh Opus 5.5 agent. Give it this brief, unchanged:
  Build row S2 of docs/BACKLOG.md in the ram clone. Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md (all of it; you build sections 8 and 9 and the task states of section 5), docs/archive/2026-12-DD-S1-build.md (what S1 built and decided) and portfolio/notes.md first. Fix anything in the Notes: line of the prompt first.
  - www/js/speech.js: one interface (start, stop, onPartial, onFinal, onError), two back ends: the APK through @capacitor-community/speech-recognition (pin the version that matches Capacitor 8.6.3; if none does, a small own plugin as groovebox did for Take), reached through window.Capacitor.Plugins so www/ imports nothing; the web preview through webkitSpeechRecognition where present, otherwise the sheet opens on "Type instead". en-GB only. The recogniser is restarted after each silence and the pieces joined, so start to stop is one session.
  - android/: RECORD_AUDIO and the <queries> entry for android.speech.RecognitionService; the static "Capture" shortcut (res/xml/shortcuts.xml) read through @capacitor/app on cold start and when already open. Update test/repo.test.js's manifest case to exactly INTERNET and RECORD_AUDIO (change it, never remove it).
  - Capture sheet (8.1): tap to start, tap to stop, a pause keeps listening, 60 s safety stop, Cancel, "Type instead"; the mic bar "Park something" above the tab bar on Today (the S1 placeholder board stays until S4).
  - The Haiku call of 8.3 exactly (system prompt, schema, validation), with the auth header, anthropic-version and structured-output request shape read from the live docs at platform.claude.com on the day and recorded in the changelog. No live call from an agent, no key anywhere: fixtures only.
  - Filing (8.4), the two toasts and Undo (6 s), pending and its retries, every row of the error table (8.5), the web preview rule (8.6: no key field, captures saved as unplaced). Every state move in store.js; any rule in rules.js.
  - Parked tab (9): groups in section 3's order headed by their hue tiles, the "Unfiltered" group last, newest 5 and "+N older", a row opening in place with why, due, transcript and "Move to"; "Settings" stays at its foot. Replace S1's interim line "Parked tasks are listed here from the next update."
  - docs/CAPTURE-TESTS.md: 10 sentences with invented names and the slot each should land in, 1 that fits no slot, 1 to say in airplane mode.
  - npm run check adds: the parse validation and every error row against recorded fixture responses. npm run smoke adds: a typed capture with a mocked response lands under the right group in Parked; an unplaceable one lands in Unfiltered; nothing parked shows on Today (title or number) after captures. No case is removed.
  - Run npm run check and npm run smoke until both pass (smoke falls back to the installed Chrome if Playwright's Chromium cannot be downloaded: tools/smoke.js).
  - Write your notes to docs/archive/2026-12-DD-S2-build.md. Then, after the review's fixes, write the records of PROCESS.md step 6: docs/CHANGELOG.md entry, S2 to Done in docs/BACKLOG.md, portfolio/ by the run rule (case.toml updated and state; timeline lines with real commit times after git fetch --depth=50, S1's commit included; ia.json: Capture and Parked to live; task-states.json against section 5; the smoke run's 720 px screenshots of Parked and the capture sheet, the Parked one replacing m-parked-open.png in case.md's gallery), one dated line in portfolio/notes.md, python3 tools/check.py on portfolio/ from the portfolio clone, and the S3 prompt in docs/NEXT.md in this prompt's format (clone line, RULE line, an empty Notes: line, row S3, builder and reviewer briefs naming SPEC sections 4 and 6).
  Return at most ten lines.

Reviewer: one fresh Opus 5.5 agent that has seen nothing of the build. Brief, unchanged:
  Review row S2 of docs/BACKLOG.md in the ram clone against its "Done when", docs/SPEC.md sections 1, 5, 8, 9, 11 and 12 and docs/PROCESS.md. Run npm run check and npm run smoke first. Then check by reading and by running: the request of 8.3 field for field (model, max_tokens, timeout, headers, system prompt word for word, schema, validation) and that no request or header is ever logged; every row of the 8.5 error table has a fixture test; nothing parked is surfaced anywhere but the Parked tab and the two toasts (rule 2), including the mic bar and the capture sheet; Undo is the only deletion; unplaced tasks appear only in Unfiltered; the web preview has no key field and makes no API call; the manifest asks for INTERNET and RECORD_AUDIO only and carries the <queries> entry; the shortcut opens the capture sheet cold and warm; no key-shaped string or real name in the repo; nothing from section 14 was built. Write docs/archive/2026-12-DD-S2-review.md: findings marked error, should-fix or minor, each with file and line. Return the counts and pass or fix.

Then PROCESS.md steps 5 to 8: the builder agent is continued to apply the findings; the reviewer is continued once only if there was an error; commit, fetch, rebase, push, never force; report the APK run if you can see it.

Reply with: what was built in three lines, the review counts, the S2 phone check copied from docs/BACKLOG.md, the "For Pedro" tasks still open (H2 before the phone check: the API key), then the S3 prompt in a code block.
```
