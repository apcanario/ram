# Next prompt

Row S4. Paste the block below into a new Claude Code chat on **Sonnet 5.5**. If the S3 phone check failed, write what failed after `Notes:` in your own words.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio and apcanario/groovebox (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Row S4 of docs/BACKLOG.md: Today and history.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and row S4 in docs/BACKLOG.md, then follow "A session" in PROCESS.md step by step. Do not read docs/SPEC.md in full, the source or any diff yourself: the agents do. Copy docs/NEXT.md to docs/archive/YYYY-MM-DD-prompt-S4.md (YYYY-MM-DD is today's date in every file name of this prompt) before anything else. If the Notes: line above is not empty, its failures are fixed first.

Carried from S3, for the builder (docs/archive/2026-12-06-S3-build.md, docs/archive/2026-12-06-S3-review.md):
- Open question, S4 decides it: opening a date in Plan writes that date's default day at once (section 4's "first time", 6.2's "at once"). Stepping "›" therefore leaves days with default slots, no items and savedAt null on every date passed. Decide against SPEC 7.1, 7.4 and 6.2 whether such a day shows as planned on Today and whether it counts for history's "‹". Write the decision in the changelog and tell Pedro in the reply.
- Reuse, do not rewrite: Plan's state moves are in www/js/store.js (planDay, _dayMove, setPreset, addSlot, swapSlot, removeSlot, removeItem, setItemText, saveDay, addPerson), and items still enter only through Store.addItem. Their rules are in www/js/rules.js: releaseTask is the pulled → parked move that the rollover needs; dayLabel and addDays are the date helpers.
- Plan opens on a given date with showTab("plan", {date}) in www/js/app.js: that is "Plan today".
- A crossed-out (done) task item is stashed, not released, when its slot leaves a day. A saved day keeps at least one slot (canRemoveSlot, canApplyPreset).
- app.js marks every render and the Settings draw with body[data-busy]; tools/smoke.js waits on it with settled().
- Typed words in a slot sheet are written on a 400 ms pause and when the app is put away (flushFields on visibilitychange, pagehide and appStateChange).
- The smoke run depends on the real date (Plan opens on tomorrow's default). Rollover and history cases use a fake clock.

Builder: one fresh Opus 5.5 agent. Give it this brief, unchanged:
  Build row S4 of docs/BACKLOG.md in the ram clone. Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md (all of it; you build section 7, and the pulled → parked move of section 5 at the date rollover), docs/archive/2026-12-06-S3-build.md and docs/archive/2026-12-06-S3-review.md (what S3 built and decided, and the open question above), and portfolio/notes.md first. Fix anything in the Notes: line of the prompt first.
  - Today board (7.1): the date in Anton with a small "‹" (history), the baseline chip row, and equal tiles that fill the board for the day's slots (1 = full board, 2 = two equal rows, 3 = three equal rows, 4 = 2×2), with no empty placeholders. Each tile shows the slot name with " ›", then its items; a slot with no items shows only its name. The mic bar stays above the tab bar. With no day planned for today: the cream board with "Nothing planned for today." and a black "Plan today" button (opens Plan on today); the baseline chips and the mic bar still work. S1's static placeholder goes.
  - Interaction (7.2): tapping an item draws a strikethrough (about 250 ms; none with reduced motion) and sets the text to 50 % opacity; tapping again undoes it. No confirm, no celebration, no sound, no counter anywhere on Today (rule 4). Ticking a pulled task item moves it pulled → done; unticking moves it back to pulled (section 5). Baseline chips fill black with cream text. Tapping a slot name opens the focus view: the slot full-screen in its hue, the name huge, the items as large rows with a square tick box, and "‹ Today". Its ticks are the same data as the board.
  - The day's baseline (7.4) is a snapshot taken when the day is first created or first shown as today. Editing the baseline in Settings never rewrites a past day.
  - The date changes (7.3): "today" is recomputed when the app comes to the foreground and at local midnight while it is open. Pulled tasks left unticked on a past day go back to parked (releaseTask), also on app open.
  - History (7.4): "‹" steps to the nearest earlier date that has a day, one at a time, and is hidden when there is none. A "Today" button returns. There is no list and no forward step. A past day is read-only except for ticks (items and baseline) and has no mic bar.
  - Every state move in store.js; every rule of section 7 in rules.js.
  - npm run check adds: the rollover and history rules with a fake clock (the nearest earlier day, the release of unticked pulled tasks, the snapshot), and tick and untick of a task item. npm run smoke adds: boards of 1, 2, 3 and 4 slots fill the screen with equal tiles; a tick survives a reload and shows in the focus view; with the clock moved a day, yesterday is one "‹" away and its pulled, unticked task is back in Parked; "Plan today" opens Plan on today; no counter and no parked title or count on Today, the focus view or a past day. No case is removed.
  - Run npm run check and npm run smoke until both pass (smoke falls back to the installed Chrome if Playwright's Chromium cannot be downloaded: tools/smoke.js).
  - Write your notes to docs/archive/YYYY-MM-DD-S4-build.md. Then, after the review's fixes, write the records of PROCESS.md step 6:
    - the docs/CHANGELOG.md entry;
    - S4 to Done in docs/BACKLOG.md;
    - portfolio/ by the run rule: case.toml updated and state; timeline lines with real commit times after git fetch --depth=50, S3's commit included; ia.json: Today, Slot focus and Past day to live; task-states.json against section 5. Every built screen's 720 px screenshot from the smoke run replaces its mockup in case.md's gallery, in gallery order (Today, Crossed out, Plan, Slot sheet, Slot picker, Capture, Parked); the mockup files stay;
    - one dated line in portfolio/notes.md;
    - python3 tools/check.py on portfolio/ from the portfolio clone;
    - the next prompt in docs/NEXT.md, in this prompt's format, for the follow-up chat of task H3 (one full day of use), or for the next row if Pedro has added one.
  Return at most ten lines.

Reviewer: one fresh Opus 5.5 agent that has seen nothing of the build. Brief, unchanged:
  Review row S4 of docs/BACKLOG.md in the ram clone against its "Done when", docs/SPEC.md sections 1, 5, 7, 11 and 12 and docs/PROCESS.md. Run npm run check and npm run smoke first. Then check, by reading and by running:
  - the tiles are equal for 1 to 4 slots, with no empty placeholders;
  - no counter, streak or "N of 3" on Today or the focus view (rule 4);
  - nothing about parked tasks on Today, the focus view or a past day (rule 2);
  - one day on screen, no list of past days and no forward step in history (rule 3);
  - ticks on the board and in the focus view are the same data and survive a reload;
  - a past day is read-only except for ticks and has no mic bar;
  - the baseline snapshot is never rewritten by a Settings edit;
  - the rollover on foreground and at midnight returns unticked pulled tasks to Parked and leaves ticked ones done;
  - how the builder answered the open question about the empty default days that Plan writes;
  - no key-shaped string or real name in the repo;
  - nothing from section 14 was built.
  Write docs/archive/YYYY-MM-DD-S4-review.md: findings marked error, should-fix or minor, each with file and line. Return the counts and pass or fix.

Then PROCESS.md steps 5 to 8: continue the builder agent to apply the findings; continue the reviewer once, only if there was an error; then commit, fetch, rebase and push (never force); report the APK run if you can see it (S4's Done when needs it green).

Reply with:
- what was built, in three lines;
- the review counts;
- the S4 phone check, copied from docs/BACKLOG.md;
- your answer to the open question about empty default days;
- the "For Pedro" tasks still open;
- the next prompt in a code block.
```
