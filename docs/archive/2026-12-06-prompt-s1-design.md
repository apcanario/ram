# S1 prompt

Written in the design chat, 6 Dec 2026. R0 may revise it; the version in docs/NEXT.md after R0 is the one to run.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Row S1 of docs/BACKLOG.md: Shell, data, style.

Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md, docs/BACKLOG.md and portfolio/notes.md first, and follow PROCESS.md exactly.
Thin main chat on Sonnet 5.5; a fresh Opus 5.5 agent builds, a second fresh Opus 5.5 agent reviews without having seen the build; fix every finding and re-review before closing.

Build S1 as the row states:
- Static web app, no framework unless it earns its place; deploy to GitHub Pages from this repo.
- The Look section of docs/SPEC.md exactly: cream ground, black ink only, the seven slot hues, Anton + Newsreader bundled for offline, 2px black rules, light only, 44px targets.
- IndexedDB store: settings, slotTypes, days, items, tasks, seeded from the spec. Days keyed by local date (YYYY-MM-DD, never toISOString).
- Tab shell Today · Plan · Parked, empty states only; Today shows a static equal 2x2 placeholder in the slot hues.
- Settings sheet: API key field (stored on the device only), baseline list, baked-in lists.
- JSON export (copy to clipboard) and import (paste).
Done when: opens on the phone via Pages in the new look, data survives a reload, export -> import round-trips.

End of session, in the same commit as the work (PROCESS.md, "A session" step 4):
- docs/CHANGELOG.md entry with the review findings and the models that actually ran.
- S1 moved to Done in docs/BACKLOG.md.
- portfolio/: updated by the run rule (updated date, [role].state, [links].live once Pages serves the app, timeline lines with real times from the commit log, ia.json screens built move to live, a 720px screenshot of the built Today screen added beside the mockup), one dated line in portfolio/notes.md for anything worth telling. Run python3 tools/check.py on portfolio/ from the portfolio clone.
- The S2 prompt written to docs/NEXT.md in this same format, and printed at the end of your reply.
Fetch and rebase before pushing. Never force.
```
