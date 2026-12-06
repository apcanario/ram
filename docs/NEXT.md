# Next prompt

Paste the block below into a new Claude Code chat on **Fable**. No build agents.

```
Clone apcanario/ram (shallow, push access).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Row R0 of docs/BACKLOG.md: plan review before any code. You are on Fable, alone: no agents, no code, no builds.
You are the fresh eye on a plan written in one design chat (Claude Opus 5.5, 6 Dec 2026). Pedro approved its product
decisions; your job is to make sure four build sessions (thin Sonnet 5.5 main chat, fresh Opus 5.5 builder, fresh
Opus 5.5 reviewer) can execute it without guessing, at the lowest agent cost that keeps quality.

Read, in full: CLAUDE.md, docs/PROCESS.md, docs/SPEC.md, docs/BACKLOG.md, docs/prompts/S1.md,
docs/archive/2026-12-06-spec-page.html (the approved spec page with mockups), docs/CHANGELOG.md, portfolio/notes.md.

Locked (Pedro's calls; flag a problem with one, never change it): up to 4 slots a day, 1 allowed; max 3 items per slot;
health baseline; equal tiles; one day on screen only, no week/calendar/counts; parked tasks never deleted and never
surfaced unasked; voice capture outside Claude via Haiku 5.5, English only, "Couldn't place this" toast with a slot
dropdown; Undo 6 s; the look (cream, black ink only, the seven hues, Anton + Newsreader); invented names in anything
public; phone-only development; the API key never in a chat, prompt or file.

Review for:
1. Feasibility on Android, checked against current documentation (search; do not answer from memory):
   - Web Speech API inside the planned APK wrapper. Name the wrapper the rows should use (TWA, Capacitor, WebView)
     and whether speech recognition, the manifest "Capture" shortcut and IndexedDB persistence work in it.
   - Direct browser calls to the Anthropic Messages API (CORS header, key on device): current rules and risks.
   - Offline: fonts bundled, the pending-capture queue.
   If something will not work, propose the smallest change that keeps the locked decisions.
2. Gaps a builder would have to guess: undefined behaviour, edge cases (midnight, a day planned then edited, swapping a
   slot that has items, pulling a parked task into a full slot, a parked task whose slot type is not on the board),
   data migrations, empty states, the Haiku prompt and JSON contract, error states.
3. Contradictions between SPEC, BACKLOG, the S1 prompt and the mockups in the archived page.
4. Row sizing and cost: is each row one builder plus one reviewer's worth of work? Split or merge rows where it lowers
   cost or risk. Is every "Done when" testable by Pedro on his phone in minutes? Is the review gate in PROCESS enough,
   or does a row need a scripted check (e.g. the 3-item cap on every entry point, no parked count on any screen)?
5. Process: does every row keep docs/ and portfolio/ current as PROCESS.md says, without bloating the run chat?

Then, in this repo:
- Apply the fixes directly to docs/SPEC.md, docs/BACKLOG.md, docs/PROCESS.md and docs/prompts/S1.md. Mark each
  change in the changelog entry. Do not edit portfolio/case.md, case.toml or the archived page.
- Write docs/REVIEW-R0.md: findings ranked by severity (blocker, gap, nit), each with what you changed or why not,
  and a short list of questions only Pedro can answer (at most five, each with your recommended answer).
- docs/CHANGELOG.md entry (models that ran: Fable), R0 to Done in BACKLOG, one line in portfolio/notes.md naming the
  biggest finding.
- Copy the final S1 prompt into docs/NEXT.md (replace this one) and print it at the end of your reply.
Fetch and rebase before pushing. Never force. Reply with: verdict (go / go with changes / stop), the blockers, the
questions for Pedro, then the S1 prompt.
```
