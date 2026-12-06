# ram — rules for every chat in this repo

Read `docs/PROCESS.md` before doing anything. It is the process file; this is its summary.

- **Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat.** This applies to design and review chats as much as build chats.
- The spec is `docs/SPEC.md`. Build what it says; nothing that is not on its "In" list.
- Work only from a row of `docs/BACKLOG.md`. One row per session. The next prompt is in `docs/NEXT.md`.
- Main chat: Sonnet 5.5, kept thin. Builder and reviewer: fresh Opus 5.5 agents each. The reviewer has not seen the build. Fix every review finding before closing the row.
- A row that changes anything stated in portfolio/ updates it in the same commit; a decision worth telling goes into portfolio/notes.md.
- Every session ends with: `docs/CHANGELOG.md` entry, BACKLOG row closed, `portfolio/` updated, the next prompt written to `docs/NEXT.md` and printed.
- Never commit an API key. The Anthropic key is typed into the app's Settings on the phone, never into a chat, prompt or file.
- A new idea during a build is not built: it goes to the "Ideas" section of `docs/BACKLOG.md`, one line.
