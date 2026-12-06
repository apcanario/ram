# Next prompt

Row S5 (full export), added by Pedro. Paste the block below into a new Claude Code chat on **Sonnet 5.5**. The H3 follow-up prompt is saved as docs/archive/2026-12-06-prompt-H3-draft.md and runs after your day of use.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio (shallow, push access).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Row S5 of docs/BACKLOG.md: Full export.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and row S5 in docs/BACKLOG.md, then follow "A session" in PROCESS.md step by step. Do not read docs/SPEC.md in full, the source or any diff yourself: the agents do. Copy docs/NEXT.md to docs/archive/YYYY-MM-DD-prompt-S5.md (YYYY-MM-DD is today's date in every file name of this prompt) before anything else. If the Notes: line above is not empty, its failures are fixed first.

Builder: one fresh Opus 5.5 agent. Brief, unchanged:
  Build row S5 of docs/BACKLOG.md in the ram clone. Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md (all of it; you build the export of section 10 on the data of section 5), docs/archive/2026-12-06-S4-build.md and portfolio/notes.md first. Fix anything in the Notes: line of the prompt first.
  - The export text is built by a pure function in www/js/rules.js from the store's data (read-only; no state move); Settings gets "Copy export" next to "Copy backup", with the same clipboard fallback box. No apiKey in the output, ever.
  - Add SPEC 10 wording for it (copy docs/SPEC.md to docs/archive/YYYY-MM-DD-spec-pre-S5.md first).
  - npm run check and npm run smoke add the cases of the row. No case is removed. Run both until they pass.
  - Write your notes to docs/archive/YYYY-MM-DD-S5-build.md. After the review's fixes, write the records of PROCESS.md step 6: changelog entry, S5 to Done in docs/BACKLOG.md, portfolio/ by the run rule (notes.md line, case.toml timeline with the real commit time after git fetch --depth=50, python3 tools/check.py from the portfolio clone), and the next prompt in docs/NEXT.md: the H3 follow-up (docs/archive/2026-12-06-prompt-H3-draft.md, updated for S5), or the next row if Pedro has added one.
  Return at most ten lines.

Reviewer: one fresh Opus 5.5 agent that has seen nothing of the build. Brief, unchanged:
  Review row S5 of docs/BACKLOG.md in the ram clone against its "Done when", docs/SPEC.md and docs/PROCESS.md. Run npm run check and npm run smoke first. Then check, by reading and by running: the export lists every planned day, item, chip, parked task, capture and baseline entry with done or not done; no apiKey or key-shaped string in the output or the repo; the export changes no data and nothing appears on Today, Plan, Parked, the focus view or a past day; no real name in the repo. Write docs/archive/YYYY-MM-DD-S5-review.md: findings marked error, should-fix or minor, each with file and line. Return the counts and pass or fix.

Then PROCESS.md steps 5 to 8: continue the builder agent to apply the findings; continue the reviewer once, only if there was an error; then commit, fetch, rebase and push (never force); report the APK run.

Reply with:
- what was built, in three lines;
- the review counts;
- the S5 phone check, copied from docs/BACKLOG.md;
- the "For Pedro" tasks still open;
- the next prompt in a code block.
```
