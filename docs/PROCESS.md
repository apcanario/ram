# Process

The general process (stages, hand-off shape) is in `apcanario/personal-assistant-vault`, `system/pipeline/`; the router is in `AGENTS.md`. This file holds what is special to ram. Close of a row: write `docs/NEXT.md`. Where the router says agents never run the full run, ram's rule below wins: the run chat runs one full `npm run check` and `npm run smoke` at the close of a row (about 42 s).

How ram is built, so every session runs the same way and the development record can be read later for the portfolio.

## The record rule

Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat.

- A chat that touches nothing in the repo still leaves its record: if Pedro brings its output here, the next chat archives it.
- `docs/archive/` names: `YYYY-MM-DD-<what>.<ext>` (e.g. `2026-12-06-spec-page.html`). Superseded versions stay; nothing in the archive is edited or deleted.
- The changelog entry is part of the commit it describes, never a later commit.
- What a build session archives, written straight to the archive by the agent that made it (never pasted through the run chat): the builder's notes `YYYY-MM-DD-<row>-build.md`, the review `YYYY-MM-DD-<row>-review.md`, and the prompt that ran `YYYY-MM-DD-prompt-<row>.md` (a copy of `docs/NEXT.md` taken before it is replaced). A file that is rewritten in place (`docs/SPEC.md`, an item file in `backlog/`) is copied to the archive first only when a session changes what it decides, not for a row moving to Done. `docs/BACKLOG.md` is generated and is not copied.

## The backlog

One file per item in `backlog/`. `docs/BACKLOG.md` is generated from those files: never edit it. After a change to an item, run `python3 .agent/board.py view`, then `python3 .agent/board.py check`, and commit both. If `docs/BACKLOG.md` conflicts in a merge, take either side and run `view` again.

- `.agent/board.py` is a copy, unchanged, of `board/board.py` from apcanario/toolkit, at the version in `.agent/guard.lock`. Do not edit it here: change it in the toolkit; the guard's `install.py` copies it (see The guard, below). The file format and the commands are in the toolkit's `board/README.md` (Python 3.11+).
- `board.py next --agent` says which item to work on; `board.py next` is Pedro's view. `docs/NEXT.md` says how, and Pedro's `Notes:` line comes first. When the two differ, the board wins: say so in one line. An item that Pedro names or answers in this chat comes before the board: claim that item and do it.
- Before a build: `claim <id>`, `view`, commit and push. Then `done <id>`, `view`. `add "<title>"` writes a new item.
- A task for Pedro has `needs_pedro` and a `## For Pedro` block: Device, App, Button, Paste, You see, Minutes. Every line must be enough with no other file open.

One row per session, in order. The next row's prompt is in `docs/NEXT.md`. A closed row moves to Done with its commit. (Now: `board.py done <id>`, and a line in the item's text says what was done.)

Each row has two tests. **Done when** is what the agents prove before the row closes (`npm run check`, `npm run smoke`, the review). **Phone check** is what Pedro does on his phone afterwards, in minutes; what fails goes into the `Notes:` line of the next prompt and is fixed first in that session (`docs/PROCESS.md`).

**For Pedro** (the items H1 and up). Tasks no agent can do. Each stays listed in every delivery until Pedro says it is done.

**Ideas** (state `inbox`). New ideas from build chats land here as one line each. They are not built in v1. (Now: `board.py add "<the idea>"`, no size.)

## Roles

| Role | Model | Job |
|---|---|---|
| Pedro | | Writes the briefs, makes every call, tests on his phone. He vetoes; he is not asked to confirm. |
| Design chat | Claude in claude.ai | Spec and mockups. Touches the repo only when Pedro says so. |
| Plan review | Fable, alone | Reviews the plan before code (row R0) and again if the plan changes a lot. No agents, no code. |
| Run chat | Sonnet 5.5 | Reads the row, launches agents, commits, pushes, prints the next prompt. Thin. |
| Builder | Opus 5.5, fresh agent | Builds the row, runs the checks, writes the records. |
| Reviewer | Opus 5.5, fresh agent | Checks the row against its "Done when" and the spec without having seen the build. |

## A session

1. The run chat reads `CLAUDE.md`, this file and the row's item file in `backlog/`. It does not read `docs/SPEC.md` in full, the source, a diff or an agent's working output: the agents do. It copies `docs/NEXT.md` to the archive (the prompt that ran).
2. It takes the row named in the prompt, and first any `Notes:` line under it (Pedro's phone-check failures from the row before): those are fixed before new work.
3. **Builder** (one fresh Opus 5.5 agent). Brief: the row's text, the paths of `docs/SPEC.md`, this file and `portfolio/notes.md`, and "build the row, run `npm run gate` until it passes, write your notes to the archive, then write the records of step 6". It returns at most ten lines: what was built, check and smoke results, anything it could not do.
4. **Reviewer** (one fresh Opus 5.5 agent that has seen none of the above). Brief: the row's text, the spec sections it names, the commit range or working tree, and "run `npm run gate` first; then review against Done when, the spec and rules 1 to 7 of its section 1; write the review to the archive as findings marked error, should-fix or minor, each with file and line". It returns the counts and the verdict (pass or fix).
5. **Fixes.** The builder agent is continued (not a new one) with the review file's path and applies every error and should-fix, and each minor unless it says why not in the review file. If the review had an error, the reviewer agent is continued once to confirm the fixes on the diff. No third round: what is still open goes to the next prompt's `Notes:` line and the changelog says so.
6. **Records**, written by the builder, in the same commit as the work:
   - `docs/CHANGELOG.md`: what a user notices in one line under `[Unreleased]`; then, under it, the entry: date, row, what was built, the review's counts and what was done about each error and should-fix, the models that actually ran.
   - `backlog/`: `board.py done <id>` on the row's item, one line in its text on what was done, then `board.py view`; "For Pedro" tasks still open stay listed.
   - `portfolio/`: run rule below.
   - `docs/NEXT.md`: the next row's paste-ready prompt in the same format as this one, with the clone line, the RULE line of the record rule right after it, an empty `Notes:` line for Pedro, and any correction this session found that the next row must know.
7. The run chat commits, pushes its branch and opens a pull request to `main` (no direct push to `main`). Never force. After the merge, if it can see the workflow runs, it waits for Pages and APK to finish and reports them; a red run is fixed in a follow-up commit with its own changelog line.
8. Its one reply: what was built in three lines, the review counts, the phone check copied from the row, the "For Pedro" tasks still open, then the next prompt in a code block.

## Checks and the phone

- **The gate (B3, 2026-12-21).** Builder, reviewer and fixer run `npm run gate` (`.agent/gate.py`, installed with the guard of apcanario/toolkit v0.14.0, see `.agent/guard.lock`; config `.agent/gate.toml`). It diffs against `origin/main`: a docs-only change runs nothing; a change to `www/`, `test/`, `tools/`, `kit/` or `package*.json` runs `npm run check` and each part of `[smoke]`: `smoke`, `data`, `front`, `parts` (each is `npm run <part>`) and `release`. Since RAM-3 they are parts of their own, so that the check `gate` can share them out over machines; before, `npm run smoke` ran the first four. A change of `docs/plans/ram-2/lib/` runs `test/parts.test.js`. Measured here: check 7 s, smoke 35 s, so a code row cost about 45 s then, and about 2 min since RAM-1. Because that is far under 10 minutes, **the run chat also runs `npm run check` and each part one time at the close of a row**, before the commit. `.github/workflows/full-nightly.yml` runs the same every night and opens one issue "Full run failed" on a red run. Quarantine rule: toolkit `workflows/quarantine.md`. The tier rule (`GATE_TIER`) changes nothing in ram: no test or smoke case loops over seeds. If one is added, it reads `GATE_TIER`.
- **Two proofs (row RAM-1, 2026-12-24)** are parts of the gate. `npm run data` (`test/data/`, about 8 s): a database of each old version, a cut-off write, two tabs, a full disk, a blocked open, and old and new code on one database. `npm run front` (`test/front/`, about 75 s alone): each screen, sheet and tab, and what a person does. Both compare with a record that the code of `main` made. A meant change of the app: look at what the proof says is different, and make the record again from the commit of `main` that has the change (`-- write <commit>`); until then name the difference in `test/front/known.json` with its reason. Never make a record to get a red check green. `-- plant` shows that the proof finds a fault.
- **The engine (same row).** `www/engines/` comes from `engines/` of `apcanario/toolkit` with its lock since RAM-8: never edit it, take it again with `python3 <toolkit>/ui/take.py --engines storage --into www/engines`. `test/storage.test.js` finds an edit, and runs the toolkit's own test of the engine on the copy that the app loads: `test/engines/` holds that test, its interface file and `each.mjs`, unchanged, with their commit and hashes in `lock.json`; copy the three again with the engine, or the test is red. The app's stores, names, versions and upgrade steps are in `www/js/store.js`.
- **Meant differences (row RAM-2, 2026-12-24).** `test/front/known.json` names what is different on purpose, with its reason: `looks` for a place, `cases` for the lines of a case. `npm run front -- meant` writes `test/front/record/meant.txt`, the cases as they are now; it refuses a line that no rule names, and the check compares letter for letter. When the row is on `main`, empty `known.json` and delete `meant.txt` (an empty file makes the check red), then make the whole record again from that commit. The proof of the data has the same since RAM-4: `test/data/known.json` (`scenes`, `lines`, `why`), `npm run data -- meant`, and `test/data/meant/`.
- **The behaviour library (same row).** `www/lib/` comes from `ui/lib/` of `apcanario/toolkit` with its lock: never edit it, take it again with `ui/take.py` (`test/lib.test.js` finds an edit). The five parts that ram gave to it (`edit-list`, `fit`, `grouped-list`, `long-press`, `tick-row`) come from there too since RAM-5; `docs/plans/ram-2/lib/` is how they were then, and `npm run parts` still takes their bare markup from it. An old `core.js` in a cache must not stop the app: when a part asks `core.js` for a name that is new in it, give `core.js` the next number in the import map of `www/index.html` and in the list at its end (`test/storage.test.js` holds them together, and is red when `core.js` changes and the number does not). `npm run parts` (about 50 s) tries the parts in a browser, each way to lose a word that was typed, and each method of the store that writes on a full disk (`test/parts/full.mjs`; `npm run parts -- plant` puts a fault into each).
- **`?v=` in `www/index.html` (same row).** A cache holds a page and its scripts for ten minutes. When a page and `app.js` or `app.css` no longer go together, give the address another number (`index.html`, `tools/media/build.mjs`, `test/tokens.test.js`).
- **The type check (RAM-1).** `test/types.test.js` runs TypeScript over `www/` (`tsconfig.check.json`) in `npm run check`.
- **The desktop (DT-3, 2026-12-27).** `npm run smoke` runs `test/desk/desk.mjs` too: the layout from 900 px up. A change that is meant for the desktop alone must leave `p390`, `dark` and `small` equal in `npm run front`.
- `npm run check` and `npm run smoke` (`docs/SPEC.md` section 12) are what the gate runs, and the checks the agents can prove. Rules that must hold everywhere (the 3-item cap, nothing about parked on any screen, no key in an export or the repo) are tested there, not left to a reviewer's eye. Each row adds cases; none is removed.
- **The guard (restructure step P6, 2026-12-22).** `scripts/guard/`, `.agent/gate.py`, `.agent/board.py`, `.github/workflows/gate.yml` and `guard.yml` are copies from apcanario/toolkit, at the version in `.agent/guard.lock` (`guard/README.md` there; `.agent/guard.lock` holds their hashes). Do not edit them here: change them in the toolkit and run its `guard/install.py` again. `main` takes pull requests: the check `gate` runs `sh scripts/guard/verify.sh` (docs, guard files, board, secrets, changed workflows, tests); the check `guard` is red when a pull request changes `.github/`, `.claude/`, `.agent/`, `scripts/guard/` or a gitleaks file without the label `guard-change`, and each new commit removes that label. Source changed without `docs/CHANGELOG.md` is a failure.
- **The release path (restructure step P12, 2026-12-22).** `scripts/release/` and `.github/workflows/release.yml` are copies from apcanario/toolkit (`release/README.md` there): change them there, not here. `release.py open` makes the pull request of a release; Pedro's merge of it builds, tags and publishes. The store listing that it reads is `fastlane/metadata/android/en-GB/`: the same words and pictures as `kit/play/`, and `npm run check` fails when they differ, so a change goes into both. The gate part `release` checks Play's lengths and picture sizes; the part `smoke` is `npm run smoke`. `www/index.html` logs `release: page ready` when the first screen is drawn: the emulator check of a release waits for it, and no other line may be logged.
- **The project template.** `.copier-answers.yml` says which version of the toolkit's template ram has (`template/README.md` there). `drift/` of the toolkit says when it is behind.
- No agent has the API key or a phone. Anything that needs either (speech, the real Haiku call, the installed APK) is tested against fixtures by the agents and by Pedro in the row's **Phone check**.
- A row closes when its **Done when** is met. Pedro runs the phone check when he can; what fails goes in the `Notes:` line of the next prompt, in his words, and is fixed first.

## Portfolio run rule

A row that changes anything stated in portfolio/ updates it in the same commit; a decision worth telling goes into portfolio/notes.md.

In practice, at the end of each row (the builder does this; the run chat does not):

- `portfolio/case.toml`: `updated`, `[role].state`, `[role].stack` when the stack changes, `status` (to `live` once the APK is installed and used for a day, task H3), `[links].live` once Pages serves the app, new `[[timeline]]` lines with real times from the commit log (a shallow clone has no log: run `git fetch --depth=50` first), `[outcome]` when something was learned from use.
- `portfolio/diagrams/ia.json`: a screen moves from `planned` to `live` when it ships; a cut screen is marked `cut`, never deleted. `task-states.json` follows `docs/SPEC.md` section 5 when a row builds a state.
- `portfolio/shots/`: once a screen is built, its 720 px shot from the shared media kit (a screen in `media.toml`, seeded in `tools/media/harness.js`; the commands are at the top of `media.toml`) is added and replaces the matching `m-*` mockup in `case.md`'s gallery; the mockup file stays.
- `portfolio/notes.md`: one dated line for anything worth telling: a call Pedro made, something cut, something that went wrong and who caught it, a review finding that mattered. Quote Pedro's words where he gave them.
- Do not rewrite `case.md`'s story or `why`. The design chat turns notes into the story; `why` comes only from `docs/NARRATIVE.md` in apcanario/portfolio, written by Pedro.
- The contract is `docs/CONTRACT.md` in apcanario/portfolio. If that repo is cloned, run `python3 tools/check.py <path to this portfolio/>` there before pushing.

## Hard rules

- Build only what `docs/SPEC.md` describes. An idea goes to `backlog/` as an `inbox` item (`board.py add`), one line, unbuilt.
- No API key in the repo, a prompt, a chat, a test, a log or an export. No live call to the Anthropic API from an agent.
- Invented names only in anything committed.
- Mobile-first, 360 px and up; from 900 px the desktop layout (`docs/SPEC.md`, section 11). Light only.
