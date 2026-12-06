# Prompt · F1 · Capture fails on the phone

Row F1. Paste the block below into a new Claude Code chat on **Sonnet 5.5**. If the Claude Console's Logs show the failed request, paste its status and error message (never the key) after `Console:` in the block. H3's day of use comes after F1's phone check; docs/NEXT.md still holds the H3 prompt.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes: Pedro, 6 Dec 2026, first capture on the installed S6 APK with his key saved in Settings: "I said buying cat food and it saved unfiltered and didn't even correct to 'buy cat food'" · "No toast, just straight to list".
Console:

Row F1 of docs/BACKLOG.md: capture fails on the phone.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and row F1 in docs/BACKLOG.md, then follow "A session" in PROCESS.md step by step. Do not read docs/SPEC.md in full, the source or any diff yourself: the agents do. Copy docs/prompts/F1.md to docs/archive/YYYY-MM-DD-prompt-F1.md (YYYY-MM-DD is today's date in every file name of this prompt) before anything else. The Notes: line is the failure; it is fixed first and is the whole row.

What the run chat of 6 Dec found (reading only, nothing changed): no toast plus the transcript as title is SPEC 8.5's silent path, readOutcome's last branch in www/js/rules.js: the API answered with a status that is not 2xx, 401, 403, 429 or 5xx, so Haiku never read the note. Not the key (401/403 would toast "API key rejected"), not the network (it would toast "Saved · files when online"). anthropic-version 2026-10-21 is valid (platform.claude.com/docs/en/api/versioning, read 6 Dec 2026). Unconfirmed suspects: PARSE_SCHEMA's slot field (a type array ["string","null"] together with an enum holding null) under output_config.format; the Authorization: Bearer header; the model id claude-haiku-5-5. The Console: line, if filled, settles it.

Builder: one fresh Opus 5.5 agent. Brief, unchanged:
  Build row F1 of docs/BACKLOG.md in the ram clone. Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md (all of it; section 8 is capture), www/js/rules.js, www/js/haiku.js, www/js/filing.js, kit/play/privacy-policy.md, kit/play/data-safety.md and portfolio/notes.md first. The Notes: and Console: lines of the prompt are the failure.
  1. The request. Read the current Messages API, authentication and structured-outputs pages on platform.claude.com with WebSearch/WebFetch and check every part of parseRequest and parseHeaders against them: endpoint, auth header, anthropic-version, the CORS header, model id, max_tokens, output_config.format and every keyword of PARSE_SCHEMA. Fix what does not match; where a page is silent, choose the most widely documented form (for a nullable enum: "enum": [...ids, null] with no type array, or anyOf, whichever the page shows) and say so in the notes with the URL and the date read. No live call to the API: no agent has a key. Add a fixture test that pins the exact request body and headers to the documented shape, and recorded-reply fixtures for 200 placed, 200 slot null, 400 invalid_request_error and 404 not_found_error.
  2. Nothing fails unseen. SPEC 8.5 change (Pedro, 6 Dec 2026, vetoable): a note filed to Unfiltered by the silent path keeps the HTTP status and the API's error type and message (never a header, never the key) on the task as `error`; Parked's opened row (SPEC 9) shows it in one small line under the transcript, e.g. "Not filed: 400 · invalid_request_error". The silent path still shows no toast. The same goes for 3 failed attempts ("Not filed: 3 tries, no reply"). The task schema of SPEC 5 gains `error|null`; existing tasks read as null; Copy backup and Copy export carry it; nothing else shows it.
  3. The prompt (SPEC 8.3 change, Pedro, 6 Dec 2026, vetoable): personal becomes "partner, home, pets, shopping, errands, meals, chores, admin, inbox"; the title rule becomes "the task in at most 60 characters as an instruction starting with a verb in the imperative (Buy, Call, Book), otherwise in the speaker's words". Copy docs/SPEC.md to docs/archive/YYYY-MM-DD-spec-pre-F1.md first. systemPrompt stays word for word with the SPEC; its test follows.
  4. The store screenshots (S6 review minor 9 and the S6 run chat's finding): the play-shots fixture carries no task in the shomen slot (a real brand) and no real baseline labels: its baseline is invented ("water", "stretch", "read", "no screens"). Retake them with npm run play-shots; never hand-edit. The app's own default baseline is unchanged.
  5. If what the app sends changes, kit/play/privacy-policy.md, www/privacy.html (npm run privacy) and kit/play/data-safety.md follow in the same commit.
  - npm run check adds: the pinned request shape; each recorded reply's outcome; the error kept on a silently unplaced task and on a 3-tries task, never with a header or key; the new prompt text; no shomen task and no default baseline label in the play-shots fixture. npm run smoke adds: Parked's opened Unfiltered row shows the error line at 360 px with no overflow; the retaken shots pass S6's cases. No case is removed. Run both until they pass.
  - Write your notes to docs/archive/YYYY-MM-DD-F1-build.md. After the review's fixes, write the records of PROCESS.md step 6: changelog entry; F1 to Done in docs/BACKLOG.md; portfolio/ by the run rule (one dated notes.md line quoting Pedro's words of the Notes: line, a case.toml timeline line with the real commit time after git fetch --depth=50, python3 tools/check.py from the portfolio clone); docs/NEXT.md: the H3 follow-up prompt it holds now, unchanged except for a "Carried from F1" block (what the request was and is, the error line, the prompt change) and F1 added to the phone checks it lists.
  Return at most ten lines.

Reviewer: one fresh Opus 5.5 agent that has seen nothing of the build. Brief, unchanged:
  Review row F1 of docs/BACKLOG.md in the ram clone against its "Done when", docs/SPEC.md sections 5, 8 and 9 and docs/PROCESS.md. Run npm run check and npm run smoke first. Then check, by reading and by running: every part of the request (endpoint, headers, version, model id, output_config, every schema keyword) against the current platform.claude.com pages, read with WebFetch, each with its URL; the recorded-reply fixtures give the outcomes SPEC 8.4 and 8.5 name; the error line is kept and shown only in Parked's opened row, carries no header or key, and appears in backup and export; systemPrompt matches SPEC 8.3 word for word; the play-shots fixture holds no real brand, no real baseline label and no real name, and the shots are retaken, not edited; privacy-policy.md and data-safety.md still match what the code sends; no key or key-shaped string anywhere in the repo or its history of this session. Write docs/archive/YYYY-MM-DD-F1-review.md: findings marked error, should-fix or minor, each with file and line. Return the counts and pass or fix.

Then PROCESS.md steps 5 to 8: continue the builder agent to apply the findings; continue the reviewer once, only if there was an error; then commit, fetch, rebase and push (never force); report the APK and Pages runs.

Reply with:
- what was wrong with the request and what was fixed, in three lines;
- the review counts;
- the F1 phone check, copied from docs/BACKLOG.md;
- the "For Pedro" tasks still open;
- the next prompt (docs/NEXT.md, H3) in a code block.
```
