# Changelog

Newest first. Each entry: date, row, what changed, review findings and what was done about each, models that ran.

## 6 Dec 2026 · S0 · Design, process

- Added row R0, a plan review on Fable with no agents, before any code; its prompt is docs/NEXT.md. The S1 prompt moved to docs/prompts/S1.md; R0 revises it and copies the final version back to NEXT.md.
- Record rule added at Pedro's request to CLAUDE.md, PROCESS.md and every prompt: every session and every repo change gets a changelog entry in the same commit; every artifact a chat produces is saved dated under docs/archive/; nothing lives only in a chat.
- Archive renamed to the dated convention: docs/archive/2026-12-06-spec-page.html (the approved spec page, final state of the design chat).
- Models: Claude Opus 5.5 (design chat).

## 6 Dec 2026 · S0 · Design, review pass

- Real names removed from everything public: SPEC's personal chip is now "partner" (renamed on the phone), the archived spec page and the eight mockup shots use invented names. Real names are typed into the installed app only.
- Capture: English only. A voice note Haiku cannot place now raises a "Couldn't place this" toast with a slot dropdown instead of defaulting to personal (SPEC, BACKLOG S2).
- Pedro confirmed the slot defaults and the 6 s Undo; his `why` words and the approved quote edit are recorded in portfolio/notes.md. Case-study verdicts and final text wait for the end of the build.
- Models: Claude Opus 5.5 (design chat).

## 6 Dec 2026 · S0 · Design

One design chat in claude.ai (mobile), 13:31 to about 14:30, Claude Opus 5.5. No code.

- Started from a screenshot of an Instagram "Winter Arc Challenge" reel (ten habit rules). Pedro wrote his own list of seven, then reshaped it in conversation into the RAM slots system: a health baseline, up to four slots picked each evening for tomorrow, and anything else parked under its slot.
- Decided to build an app, outside Claude, with voice capture parsed by Claude Haiku 5.5. Estimated cost about $0.14 a month at 20 captures a day; estimated build two weekends.
- Spec page published as a claude.ai artifact and revised 14 times in the chat; the approved version is `docs/archive/2026-12-06-spec-page.html`, the spec text `docs/SPEC.md`.
- Calls Pedro made after seeing mockups (full list and quotes in `portfolio/notes.md`): style from rstr's pseudo-Swiss poster mode; week strip removed ("very overwhelming"); slot colours reassigned four times, black text only; at most 3 items per slot; equal tiles; no progress counters; no parked counts anywhere; days with a single slot allowed.
- Repo created by Pedro. This commit adds README, CLAUDE.md, PROCESS, SPEC, BACKLOG (S1 to S4), NEXT (S1 prompt), the archived spec page, and `portfolio/` to the portfolio contract.
- Review: none. This row produced no code; the spec's first test is S1.
- Models: Claude Opus 5.5 (design chat). The case study folder was written in the same chat, not by a separate Fable chat as the portfolio's case prompt asks.
