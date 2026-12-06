# Prompt · S7 · Categories and editing

Row S7. Runs after F1 (F1's phone check first), before H3's day of use. Paste the block below into a new Claude Code chat on **Sonnet 5.5**. Anything F1's phone check failed goes after `Notes:`.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Row S7 of docs/BACKLOG.md: categories and editing.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and row S7 in docs/BACKLOG.md, then follow "A session" in PROCESS.md step by step. Do not read docs/SPEC.md in full, the source or any diff yourself: the agents do. Copy docs/prompts/S7.md to docs/archive/YYYY-MM-DD-prompt-S7.md (YYYY-MM-DD is today's date in every file name of this prompt) before anything else. If the Notes: line above is not empty, its failures are fixed first.

Pedro's words, 6 Dec 2026: "i want to be able to delete notes and add baked in options to genres other than personal. I need to create categories, fixed items in the categories, and be able to delete them, and delete or edit any item, parked or otherwise". This reverses three design decisions: SPEC 1 rule 5 ("Never deleted"), SPEC 3 ("The seven slot types are fixed in v1") and "new slot types" in SPEC 14. Pedro makes every call; the defaults below were set by the run chat of 6 Dec and are his to veto.

Builder: one fresh Opus 5.5 agent. Brief, unchanged:
  Build row S7 of docs/BACKLOG.md in the ram clone. Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md (all of it), docs/archive/ for the F1 build and review notes, and portfolio/notes.md first. Fix anything in the Notes: line of the prompt first.
  0. The spec first. Copy docs/SPEC.md to docs/archive/YYYY-MM-DD-spec-pre-S7.md. Then write the changes below into SPEC (sections 1, 3, 5, 6, 7, 8.3, 8.4, 9, 10, 11, 14), each marked "(S7, Pedro, 6 Dec 2026)". Where SPEC must decide something this brief leaves open, choose the plainest option, mark it "(S7 default, Pedro may veto)" and list it in the notes. Then build.
  1. Categories (the slot types). Settings gains a "Categories" list: add (name up to 24 characters, a hue picked from the seven SPEC 11 slot hues, repeats allowed, a one-line description of at most 80 characters that goes into Haiku's prompt), rename, recolour, edit the description, reorder, delete. The seven seeded categories become ordinary rows: each can be renamed, recoloured or deleted like a new one. At least one category always remains. A new category's items are entered as SPEC 3's free-text form plus its fixed items (2 below). Ids of new categories are generated, stable, never reused.
     - Delete: a confirm sheet naming what happens ("Its parked tasks go to Unfiltered. Past days keep it."), then: its parked tasks become unplaced (Unfiltered); today and future days drop its slot by SPEC 6.4's swap rules; past days keep the slot as it was, name and hue snapshotted on the day so history still renders. Undo toast for 6 s.
     - Haiku: systemPrompt and PARSE_SCHEMA are built from the live categories (id, name, description); the slot enum is their ids plus null. Validation (8.3) accepts only live ids. The Defaults of SPEC 4 skip a deleted category.
  2. Fixed items for every category. The baked-in chips of SPEC 3 (now called "fixed items" in the UI) can be added, renamed, removed and reordered for any category in Settings, under that category's row, not only personal and family. Family's named-people rule stays. A category with fixed items shows them as chips in its slot sheet, as personal does now.
  3. Delete and edit any item. Long-press (500 ms) on any item opens a small sheet with "Edit" and "Delete": a parked or unfiltered task in Parked (its opened row also gets both as text buttons), an item on Today or the focus view, an item in a slot sheet, a past day's item. Edit changes the text in place (same 80-character limit; a task's title). Delete removes it, with an Undo toast for 6 s; a deleted pulled task is gone from its day and from Parked. No confirm dialog for an item. Baseline chips are edited in Settings only. Rule 5 becomes: "Nothing is deleted without Pedro's action; every delete has Undo for 6 s." Rules 2 and 4 hold: no counter, no parked title on Today, the Plan board, the picker or a collapsed slot sheet.
  4. Backup and export: schemaVersion 2 with a migration from 1 (every v1 database and every v1 backup opens unchanged); Copy export lists the categories with their descriptions and fixed items, and deleted ones as deleted. The privacy policy (kit/play/privacy-policy.md, www/privacy.html via npm run privacy) and data-safety.md follow what is now sent (category descriptions and every category's fixed items). The play-shots fixture keeps invented content only; retake the shots if a shown screen changed.
  - Every state move in store.js; every rule in rules.js.
  - npm run check adds: the v1 → v2 migration on a v1 fixture; add, rename, recolour, reorder and delete a category, with its parked tasks to Unfiltered, past days keeping their snapshot, the last category undeletable; fixed items on a new category; the prompt and schema built from live categories, a deleted id rejected; edit and delete of a parked, unfiltered, pulled and day item, each with Undo; no apiKey in backup or export. npm run smoke adds: Settings' category list at 360 px with no overflow; long-press opens Edit/Delete on Today, the focus view, the slot sheet and Parked; a new category with fixed items appears in the picker and its sheet; a deleted category's past day still renders in its hue; rules 2 and 4 on every screen. No case is removed. Run both until they pass.
  - Write your notes to docs/archive/YYYY-MM-DD-S7-build.md. After the review's fixes, write the records of PROCESS.md step 6: changelog entry; S7 to Done in docs/BACKLOG.md; portfolio/ by the run rule (notes.md line quoting Pedro's words above, case.toml timeline with the real commit time after git fetch --depth=50, ia.json and task-states.json if a screen or state changed, python3 tools/check.py from the portfolio clone); docs/NEXT.md: the H3 follow-up prompt it holds now, unchanged except for a "Carried from S7" block and S7 added to the phone checks it lists.
  Return at most ten lines.

Reviewer: one fresh Opus 5.5 agent that has seen nothing of the build. Brief, unchanged:
  Review row S7 of docs/BACKLOG.md in the ram clone against its "Done when", docs/SPEC.md (as changed by S7; docs/archive/YYYY-MM-DD-spec-pre-S7.md is before) and docs/PROCESS.md. Run npm run check and npm run smoke first. Then check, by reading and by running: every S7 change in SPEC is marked and every "S7 default" is listed in the build notes; a v1 database and a v1 backup open under schemaVersion 2 with nothing lost; deleting a category sends its parked tasks to Unfiltered, keeps past days rendering, and cannot remove the last one; Haiku's prompt and schema follow the live categories; fixed items work for every category; long-press Edit/Delete reaches every item the row names, each delete has Undo, and nothing is deleted without a user action; rules 2 and 4 still hold everywhere; the privacy policy and data safety still match what the code sends; no key or key-shaped string in the repo or its history of this session; invented names only. Write docs/archive/YYYY-MM-DD-S7-review.md: findings marked error, should-fix or minor, each with file and line. Return the counts and pass or fix.

Then PROCESS.md steps 5 to 8: continue the builder agent to apply the findings; continue the reviewer once, only if there was an error; then commit, fetch, rebase and push (never force); report the APK and Pages runs.

Reply with:
- what was built, in three lines;
- the "S7 default" calls for Pedro's veto, one line each;
- the review counts;
- the S7 phone check, copied from docs/BACKLOG.md;
- the "For Pedro" tasks still open;
- the next prompt (docs/NEXT.md, H3) in a code block.
```
