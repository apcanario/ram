# Process

How ram is built, so every session runs the same way and the development record can be read later for the portfolio.

## The record rule

Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat.

- A chat that touches nothing in the repo still leaves its record: if Pedro brings its output here, the next chat archives it.
- `docs/archive/` names: `YYYY-MM-DD-<what>.<ext>` (e.g. `2026-12-06-spec-page.html`). Superseded versions stay; nothing in the archive is edited or deleted.
- The changelog entry is part of the commit it describes, never a later commit.

## Roles

| Role | Model | Job |
|---|---|---|
| Pedro | | Writes the briefs, makes every call, tests on his phone. |
| Design chat | Claude in claude.ai | Spec and mockups. Touches the repo only when Pedro says so. |
| Plan review | Fable, alone | Reviews the plan before code (row R0) and again if the plan changes a lot. No agents, no code. |
| Run chat | Sonnet 5.5 | Reads the row, launches agents, keeps the records. Thin. |
| Builder | Opus 5.5, fresh agent | Builds the row. |
| Reviewer | Opus 5.5, fresh agent | Checks the row's "Done when" and the spec without having seen the build. |

## A session

1. Read `CLAUDE.md`, this file, `docs/SPEC.md`, `docs/BACKLOG.md` and `portfolio/notes.md`.
2. Take the row named in the prompt. Nothing else.
3. Builder builds; reviewer reviews; every finding is fixed and re-reviewed before the row closes.
4. Records, all in the same commit as the work:
   - `docs/CHANGELOG.md`: date, row, what was built, the reviewer's findings and what was done about each, the models that actually ran.
   - `docs/BACKLOG.md`: the row moves to Done with the commit.
   - `portfolio/`: run rule below.
   - `docs/NEXT.md`: the next row's paste-ready prompt, also printed at the end of the reply. Every prompt written here carries the RULE line of the record rule right after its clone line, so the rule travels with every future session.
5. Fetch and rebase before pushing. Never force.

## Portfolio run rule

A row that changes anything stated in portfolio/ updates it in the same commit; a decision worth telling goes into portfolio/notes.md.

In practice, at the end of each row:

- `portfolio/case.toml`: `updated`, `[role].state`, `status` (to `live` once the APK is installed and used for a day), `[links].live` once Pages serves the app, new `[[timeline]]` lines with real times from the commit log, `[outcome]` when something was learned from use.
- `portfolio/diagrams/ia.json`: a screen moves from `planned` to `live` when it ships; a cut screen is marked `cut`, never deleted.
- `portfolio/shots/`: once a screen is built, capture it at 720 px wide (phone) and replace the matching `m-*` mockup in `case.md`'s gallery; keep the mockup file.
- `portfolio/notes.md`: one dated line for anything worth telling: a call Pedro made, something cut, something that went wrong and who caught it, a review finding that mattered. Quote Pedro's words where he gave them.
- Do not rewrite `case.md`'s story or `why`. The design chat turns notes into the story; `why` comes only from `docs/NARRATIVE.md` in apcanario/portfolio, written by Pedro.
- The contract is `docs/CONTRACT.md` in apcanario/portfolio. If that repo is cloned, run `python3 tools/check.py <path to this portfolio/>` there before pushing.

## Hard rules

- Build only what `docs/SPEC.md` lists as In. Ideas go to BACKLOG "Ideas", one line, unbuilt.
- No API key in the repo, a prompt or a chat.
- Mobile-first, 360 px and up. Light only.
