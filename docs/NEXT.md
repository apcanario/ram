# Next prompt

Row S3. Paste the block below into a new Claude Code chat on **Sonnet 5.5**. If the S2 phone check failed, write what failed after `Notes:` in your own words.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio and apcanario/groovebox (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Row S3 of docs/BACKLOG.md: Plan.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and row S3 in docs/BACKLOG.md, then follow "A session" in PROCESS.md step by step. Do not read docs/SPEC.md in full, the source or any diff yourself: the agents do. Copy docs/NEXT.md to docs/archive/YYYY-MM-DD-prompt-S3.md (YYYY-MM-DD is today's date in every file name of this prompt) before anything else. If the Notes: line above is not empty, its failures are fixed first.

Carried from S2, for the builder (docs/archive/2026-12-06-S2-build.md): if the Notes: line says every spoken note landed in Unfiltered, suspect the parse schema first (www/js/rules.js PARSE_SCHEMA, never sent to the API by an agent) and check the reply's 400 message against the Structured outputs docs of the day. The store already has the task moves S3 needs to reuse, not rewrite: Store.addItem (a kind: task item pulls a parked task in the same transaction), moveTo, and the status index; rules.parkedGroups and ageLabel serve "Look in parked" (parked tasks of that slot only, never unplaced ones). app.js marks a render in flight with body[data-busy]; tools/smoke.js waits on it with settled(). A toast shrinks the views by its height (makeRoom), so nothing under it is covered.

Builder: one fresh Opus 5.5 agent. Give it this brief, unchanged:
  Build row S3 of docs/BACKLOG.md in the ram clone. Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md (all of it; you build sections 4 and 6, and the pulled and parked moves of section 5 that Plan makes), docs/archive/2026-12-06-S2-build.md (what S2 built and decided) and portfolio/notes.md first. Fix anything in the Notes: line of the prompt first.
  - Plan board (6.1): opens on tomorrow, the date in Anton with "today", "tomorrow" or nothing under it, "‹" and "›" one day at a time, never before today; the chips Weekday / Weekend / Trip and the defaults of section 4 applied the first time an unplanned date is opened, re-applied by a chip as section 4 says; four equal positions, a set slot as a hue tile with its name, "N of 3" and "swap", an open one as "+ Slot · optional"; "Save day" enabled from one slot. Nothing about parked tasks on the board.
  - Saving (6.2): every change written at once; "Save day" stamps savedAt and switches to Today. Every state move in store.js; every rule of section 6 in rules.js.
  - Slot sheet (6.3) in its three forms (free text, Big 3, baked-in chips with "Also" and "+ person"), the section header with "N of 3", everything the sheet does at 3 of 3, and "Look in parked ›" (collapsed on each open, no count, this slot type's parked tasks newest first, 5 and "+N older", "+ add", "Nothing parked here."). Removing a task item returns it to parked.
  - Slot picker and swap (6.4): the 2-column grid of the seven hue tiles, types already on the day struck through, Cancel; "+ Slot" and "swap"; pulled tasks back to parked and other items to day.stash on swap or remove, returned if the type comes back the same day; "Remove slot" as 6.4 says. No confirm.
  - npm run check adds: every rule of section 6 in rules.js tests (defaults, chip re-apply, swap, stash and return, remove, the date floor). npm run smoke adds: the cap through each of the three entry points in the UI; no parked title or count on the board, the picker or a collapsed slot sheet with the demo seed's parked tasks present; a swap and swap-back restores the items; pulling a parked task removes it from the Parked tab and removing it brings it back. No case is removed.
  - Run npm run check and npm run smoke until both pass (smoke falls back to the installed Chrome if Playwright's Chromium cannot be downloaded: tools/smoke.js).
  - Write your notes to docs/archive/YYYY-MM-DD-S3-build.md. Then, after the review's fixes, write the records of PROCESS.md step 6: docs/CHANGELOG.md entry, S3 to Done in docs/BACKLOG.md, portfolio/ by the run rule (case.toml updated and state; timeline lines with real commit times after git fetch --depth=50, S2's commit included; ia.json: Plan, Slot sheet and Slot picker to live; task-states.json against section 5; the smoke run's 720 px screenshots of Plan, the slot sheet and the picker, replacing m-plan.png, m-slot.png and m-picker.png in case.md's gallery), one dated line in portfolio/notes.md, python3 tools/check.py on portfolio/ from the portfolio clone, and the S4 prompt in docs/NEXT.md in this prompt's format (clone line, RULE line, an empty Notes: line, row S4, builder and reviewer briefs naming SPEC section 7).
  Return at most ten lines.

Reviewer: one fresh Opus 5.5 agent that has seen nothing of the build. Brief, unchanged:
  Review row S3 of docs/BACKLOG.md in the ram clone against its "Done when", docs/SPEC.md sections 1, 4, 5, 6, 11 and 12 and docs/PROCESS.md. Run npm run check and npm run smoke first. Then check by reading and by running: the cap holds through typing, a chip and a pulled task, and through every way a whole day is written (swap, stash return, chip re-apply); nothing about parked tasks on the Plan board, the picker or a collapsed slot sheet (rule 2), and "Look in parked" lists only that slot type's parked tasks, never unplaced ones; Plan never goes before today and shows no week, list or count of planned days (rule 3); swap and remove lose nothing and need no confirm; the defaults and chips follow section 4; every change is written at once and "Save day" goes to Today; no key-shaped string or real name in the repo; nothing from section 14 was built. Write docs/archive/YYYY-MM-DD-S3-review.md: findings marked error, should-fix or minor, each with file and line. Return the counts and pass or fix.

Then PROCESS.md steps 5 to 8: the builder agent is continued to apply the findings; the reviewer is continued once only if there was an error; commit, fetch, rebase, push, never force; report the APK run if you can see it.

Reply with: what was built in three lines, the review counts, the S3 phone check copied from docs/BACKLOG.md, the "For Pedro" tasks still open, then the S4 prompt in a code block.
```
