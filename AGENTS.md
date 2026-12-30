## How work runs here (router, from the vault system/pipeline/router.md)
1. Read `.agent/profile.toml`, then `docs/NEXT.md`. Pedro's `Notes:` line and carried items come first.
2. Before you start, say in one line where the task should run (`system/pipeline/places.md` in the vault). If it can run cheaper with the same quality, say so and give the line to paste there.
3. Class the request: type `code`, `text` or `data` (default: the profile's `type`); size `trivial`, `row`, `bundle` or `product`.
4. Say in one line which stages will run. The list is in the vault's `system/pipeline/manifest.toml`: the type's stages, less the ones its size drops.
5. Open a stage file (`system/pipeline/stages/<stage>.md` in the vault) only when that stage starts. Do not read them all.
6. Ask one question only when the type is unclear. Otherwise decide and write one `Ruling:` line.
7. No "done" without fresh output of the profile's commands. Agents never run `commands.full`.
8. End each session: write `docs/NEXT.md` in the hand-off shape of `stages/record.md`. Every hand-off names the next step, its place and its model.
9. All text for Pedro follows the Minto Pyramid Principle: the main point first, then at most three points that do not overlap, then the proof under each.

The process is defined in `apcanario/personal-assistant-vault`, `system/pipeline/`. This repo holds only what is special to it.

# ram — rules for every chat in this repo

Read `docs/PROCESS.md` before doing anything. It is the process file; this is its summary.

- **Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat.** This applies to design and review chats as much as build chats.
- The spec is `docs/SPEC.md`. Build what it says; nothing that is not on its "In" list.
- Work only from a row of the backlog: one file per row in `backlog/` (`python3 .agent/board.py next --agent` says which row; `docs/NEXT.md` says how, and its `Notes:` line comes first; when they differ the board wins and you say so in one line. An item that Pedro names or answers in this chat comes before the board: claim that item and do it. `claim` it, `view`, commit and push before the build; `docs/BACKLOG.md` is generated, never edit it; see `docs/PROCESS.md`, "The backlog"). One row per session. The next prompt is in `docs/NEXT.md`.
- Main chat: Sonnet 5.5, kept thin. Builder and reviewer: fresh Opus 5.5 agents each. The reviewer has not seen the build. Fix every review finding before closing the row.
- A row that changes anything stated in portfolio/ updates it in the same commit; a decision worth telling goes into portfolio/notes.md.
- Every session ends with: `docs/CHANGELOG.md` entry, backlog row closed (`board.py done`, then `view`), `portfolio/` updated, the next prompt written to `docs/NEXT.md` and printed.
- Never commit an API key. The Anthropic key is typed into the app's Settings on the phone, never into a chat, prompt or file.
- A new idea during a build is not built: it goes to `backlog/` as an `inbox` item (`python3 .agent/board.py add "<the idea>"`), one line.
- Release: `python3 scripts/release/release.py open --bump minor --dry-run` shows the next release; without `--dry-run` it opens its pull request, and Pedro's merge of that releases it. Open one only when Pedro asks. Settings: `[release]` in `.agent/profile.toml`. What a user notices gets one plain line under `[Unreleased]`, at the top of `docs/CHANGELOG.md`: the release notes are made from it.
