# Next prompt

Task H3 (one full day of use), follow-up chat. S5 (full export) is built. Use ram on the phone from one evening to the next first. Then paste the block below into a new Claude Code chat on **Sonnet 5.5**, writing after `Notes:` what the day was like and anything that failed in the S1 to S5 phone checks, in your own words. If Pedro has added a row to the Queue of docs/BACKLOG.md, that row's prompt replaces this one.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Task H3 of docs/BACKLOG.md ("For Pedro"): one full day of use, the follow-up chat.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and task H3 in docs/BACKLOG.md. Copy docs/NEXT.md to docs/archive/YYYY-MM-DD-prompt-H3.md (YYYY-MM-DD is today's date in every file name of this prompt) before anything else.

If the Notes: line above is empty, stop and ask Pedro what the day was like; do nothing else.

Otherwise:
1. Sort the Notes: line into (a) what the day was like and (b) failures: anything that does not do what docs/SPEC.md says, or a phone check of S1 to S5 (docs/BACKLOG.md, Done) that failed. Quote Pedro's words; do not paraphrase them.
2. Failures are fixed first, as a build row (PROCESS.md "A session", steps 3 to 6): add a row "F1 · Fixes from the first day" to the Queue of docs/BACKLOG.md with one bullet per failure, Done when (check and smoke pass with a new case per failure; the review's findings are applied) and a phone check that repeats each failed step. Then launch one fresh Opus 5.5 builder and one fresh Opus 5.5 reviewer on it, with the briefs of docs/archive/2026-12-06-prompt-S4.md (builder and reviewer), naming F1 and the SPEC sections each failure touches. A wish that is not in SPEC is not a failure: it goes to "Ideas" in docs/BACKLOG.md, one line, unbuilt.
3. The day itself (you, the run chat; no agent needed when there were no failures):
   - portfolio/notes.md: one dated line with what the day was like, Pedro's words quoted;
   - portfolio/case.toml: status to "live", updated, [outcome] (result, evidence, not_measured, next) from his words only, and a timeline line with the real commit time (git fetch --depth=50 first);
   - docs/BACKLOG.md: H3 marked done in "For Pedro" with the date;
   - S4's open call (SPEC 6.2: a default Plan wrote and nobody touched is not a plan): if Pedro's notes veto it, it is a failure for F1; if they do not mention it, ask him in the reply, do not change it.
   - python3 tools/check.py <path to ram's portfolio/> from the portfolio clone (one known error while ram is not a [[source]] in sources.toml, task H4).
4. docs/CHANGELOG.md entry; docs/NEXT.md: the next prompt in this format (F1's follow-up if F1 ran, or the case-study review of task H4).
5. Commit, fetch, rebase and push (never force); report the Pages and APK runs if you can see them.

Carried from S4, for whoever builds next (docs/archive/2026-12-06-S4-build.md, docs/archive/2026-12-06-S4-review.md):
- Today counts a day as planned only when it has a slot and is not an untouched default (rules.isPlanned); history's "‹" stops only on planned days (rules.previousDay). Marked in SPEC 6.2, 7.1 and 7.4 as S4's call for Pedro to veto.
- The rollover (store.rollover, store.showToday) runs on open, on foreground and at local midnight (dateCheck in www/js/app.js); a released task's unticked item leaves its past day, so history never shows a parked title.
- The baseline snapshot is retaken only when a date is shown as today for the first time (the meta row "shown", SPEC 5); after that Settings never rewrites it.
- At a date change an open slot sheet or picker writes what was typed and closes; the store itself has no past-date guard (its tests use fixed December 2026 dates).
- Smoke cases for Today use Playwright's clock (newPage({clockAt})); Plan's cases still use the real date.

Carried from S5 (docs/archive/2026-12-06-S5-build.md, docs/archive/2026-12-06-S5-review.md):
- Settings has "Copy export": readable Markdown plus a CSV of every item, built by rules.exportText from one read-only store transaction (store.exportText), never handed the settings row, so no apiKey. It cannot be pasted back; Copy backup and Paste backup are unchanged.
- Open calls for Pedro's veto: only rules.isPlanned days are exported (a default with only baseline ticks is left out); "Parked" lists every task with a slot (parked, pulled, done), unplaced and pending under "Unplaced captures"; when the clipboard fails both ways the export is shown in a read-only box in Settings (review minor 3). If his notes veto one, it is a failure for F1; if they do not mention them, ask him in the reply, do not change them.
- The S5 phone check is in docs/BACKLOG.md, Done; a failure there is a failure for F1 like any other.

Reply with:
- what the day was like, in Pedro's words, in two lines;
- what F1 fixed (or "no failures");
- the review counts, if F1 ran;
- the "For Pedro" tasks still open;
- the next prompt in a code block.
```
