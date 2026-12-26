# PL-9 is done (2026-12-26): one signed bundle for Google Play

This section stands above the others and replaces none of them: the board's next item is still H3, below.

- **State.** Item 28 is done: `release.yml` alone makes the signed bundle. H7 and H9 (items 16 and 18) say so, and still wait for "rlx first".
- **Next step, at the first release after H7** (place: cloud; model: the builder's of `docs/PROCESS.md`): look at its run of `release`. `release-sign` is green and the artifact `release-aab` is there: H7's values are right. If it is red, Pedro corrects the secret, and all jobs of that run go again. It is also the first `bundleRelease` on record.
- **A guarded line, for a change with the label `guard-change`:** in `.agent/profile.toml`, line 28, the comment of `code_base` names `aab.yml`, which is gone.

# PL-7 and PL-8 are done (2026-12-26): ram for Google Play

This section stands above the others and replaces none of them: the board's next item is still H3, below.

- **State.** Items 17 and 22 are done: the contact address is in the listing and in the policy, and Settings links to the policy. 18 still waits for 15 and 16, and for "rlx first".
- **Next step, one row after the merge** (place: cloud; model: the builder's of `docs/PROCESS.md`): make the record of the front again from the commit of `main` that has the link (`npm run front -- write <commit>`), and empty `test/front/known.json` and delete `test/front/record/meant.txt`, if it is there.
- **For Pedro, with the next APK, 1 minute:** Settings, at the foot, tap "Privacy policy": the phone's browser opens the page; go back, and ram is as you left it.
- **Two lines of the policy to decide on** (`kit/play/privacy-policy.md`; nobody changed them): "What is stored" does not name the words that are typed and not stored yet (`draft` in `meta`, since RAM-9); and "Changes" promises a new effective date, while the contact address came in under the date of 6 December.

# RAM-7b is done (2026-12-25): what the next session of the restructure takes

This section stands above Pedro's prompt and does not replace it: the board's next item is still H3, below.

- **State.** Items 43, 46 and 11 are done; 16 and 18 wait, for Pedro said "rlx first". `www/lib/` and `www/engines/` are those of `main` of `apcanario/toolkit` at `391e8a9`. The record of the front is of `3c0ca6f`, and `known.json` is empty.
- **Next step, when the restructure run says so** (place: cloud; model: the builder's of `docs/PROCESS.md`): nothing waits for the library. Item 44 (a chance red, cause not known) can go when its case stays green on GitHub.
- **To take the library again:** `python3 <toolkit>/ui/take.py --into www/lib`, `python3 <toolkit>/ui/take.py --engines --into www/engines`, the commit in `test/engines/lock.json` (with the engine's test, when that changed). A new file of the library goes into the list at the end of `www/index.html`. When `core.js` changes: the next number behind `core.js?v=`, two places in `www/index.html`, and the hash in `test/storage.test.js`, which is red until then.
- **A new name in `rules.js` or `store.js`** that another file needs at its start is read with `import * as`, or an old file in a cache stops the app; the cases "old files: …" say so.
- **A guarded line, for a change with the label `guard-change`:** in `.agent/gate.toml`, `[unit.map]`, `"docs/plans/ram-1/engines/**" = ["test/storage.test.js"]` starts nothing any more and can go.
- **For Pedro, before the next APK goes on the phone:** make one "Copy backup". After it: look if your days, parked notes and categories are all there; open each sheet one time, type a word in a slot and tap Done, hold an item, delete one and tap Undo, swipe a message away and tap a tab at once, add two labels in Settings with quick taps on Add (when the list grows under your finger, that tap does nothing and the word stays in the field: tap again), type half a note in the capture sheet, close ram from the list of open apps, open it and look if the half note is there, step back in Today with "‹" and return, and say if anything feels different.

# Next prompt

Task H3 (one full day of use), follow-up chat. S5 (full export), S6 (app icon and Play Store kit) and S7 (capture fix, categories and editing) are built. Use ram on the phone from one evening to the next first. Then paste the block below into a new Claude Code chat on **Sonnet 5.5**, writing after `Notes:` what the day was like and anything that failed in the S1 to S7 phone checks, in your own words. If Pedro has added a row to the Queue of docs/BACKLOG.md, that row's prompt replaces this one.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Task H3 of docs/BACKLOG.md ("For Pedro"): one full day of use, the follow-up chat.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and task H3 in docs/BACKLOG.md. Copy docs/NEXT.md to docs/archive/YYYY-MM-DD-prompt-H3.md (YYYY-MM-DD is today's date in every file name of this prompt) before anything else.
The backlog is now one file per row in backlog/; docs/BACKLOG.md is generated (docs/PROCESS.md, "The backlog"). Where this prompt says to add a row or mark one done in docs/BACKLOG.md, do it in backlog/ with .agent/board.py, then run its view.

If the Notes: line above is empty, stop and ask Pedro what the day was like; do nothing else.

Otherwise:
1. Sort the Notes: line into (a) what the day was like and (b) failures: anything that does not do what docs/SPEC.md says, or a phone check of S1 to S7 (docs/BACKLOG.md, Done) that failed. Quote Pedro's words; do not paraphrase them.
2. Failures are fixed first, as a build row (PROCESS.md "A session", steps 3 to 6): add a row "F1 · Fixes from the first day" to the Queue of docs/BACKLOG.md with one bullet per failure, Done when (check and smoke pass with a new case per failure; the review's findings are applied) and a phone check that repeats each failed step. Then launch one fresh Opus 5.5 builder and one fresh Opus 5.5 reviewer on it, with the briefs of docs/archive/2026-12-06-prompt-S4.md (builder and reviewer), naming F1 and the SPEC sections each failure touches. A wish that is not in SPEC is not a failure: it goes to "Ideas" in docs/BACKLOG.md, one line, unbuilt.
3. The day itself (you, the run chat; no agent needed when there were no failures):
   - portfolio/notes.md: one dated line with what the day was like, Pedro's words quoted;
   - portfolio/case.toml: status to "live", updated, [outcome] (result, evidence, not_measured, next) from his words only, and a timeline line with the real commit time (git fetch --depth=50 first);
   - docs/BACKLOG.md: H3 marked done in "For Pedro" with the date;
   - S4's open call (SPEC 6.2: a default Plan wrote and nobody touched is not a plan): if Pedro's notes veto it, it is a failure for F1; if they do not mention it, ask him in the reply, do not change it.
   - python3 tools/check.py <path to ram's portfolio/> from the portfolio clone (ram is a source of the portfolio since 6 Dec 2026).
4. docs/CHANGELOG.md entry; docs/NEXT.md: the next prompt in this format (F1's follow-up if F1 ran, or the case-study review of task H4).
5. Commit, push your branch (never force, never to main) and open a pull request to main; the checks `gate` and `guard` must be green (docs/PROCESS.md, "The guard"). After the merge, report the Pages and APK runs if you can see them.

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

Carried from S6 (docs/archive/2026-12-06-S6-build.md, docs/archive/2026-12-06-S6-review.md):
- The icon is drawn by tools/make_icon.py (2x2 grid, bottom-right tile empty and cream; in the themed icon the empty tile is transparent). It also renders kit/play/'s icon masters and feature graphic. The S6 phone check (launcher icon, themed icon, the app as before) is in docs/BACKLOG.md, Done; a failure there is a failure for F1.
- kit/play/ is the Play Store kit. Its screenshots, and portfolio/shots/, come from the shared media kit (media.toml and tools/media/; commands at the top of media.toml; media.lock holds their hashes) and must not be hand-edited; smoke drives the same Play screens; www/privacy.html is written by npm run privacy from kit/play/privacy-policy.md, and check fails if they differ. An F1 change to what the app sends, stores or asks for must update privacy-policy.md and data-safety.md in the same commit; a change to a screen in the shots retakes them.
- .github/workflows/release.yml alone makes the signed AAB (since PL-9), on a release and only when Pedro has added the four secrets (H7); otherwise the release is made with no signed bundle. apk.yml is unchanged. No agent creates or handles a keystore, password or key.
- Before Pedro installs a Play build on his phone: Copy backup first. The Play build cannot install over the debug APK (a different signature), and uninstalling the debug APK deletes all of ram's data; Paste backup after installing.
- Open for Pedro's veto, not failures unless his notes say so: the Settings screenshot keeps the key row's "Paste" and "Clear" cut to "P…" and "C…" by SPEC 11's shrink-then-ellipsis rule (review minor 5); the screenshots show the default baseline labels (minor 9); there is no privacy-policy link inside the app, which Play asks for (an Ideas line and H8).
- Seen while building S6, not yet a failure: at 360x640 css px (short phones), Today with three slots of three items cuts the third item off its tile. If Pedro's phone shows it, it is a failure for F1 (SPEC 11: text never overflows).

Carried from S7 (docs/archive/2026-12-06-S7-build.md, docs/archive/2026-12-06-S7-review.md):
- The request as it was: Authorization Bearer, anthropic-version 2026-10-21, the CORS header, claude-haiku-5-5, max_tokens 300, output_config.format json_schema with the slot as {type: ["string","null"], enum: [...ids, null]}. As it is (pinned by test/fixtures/s7-request.json): the same, plus thinking {type: "disabled"} (Haiku 5.5 thinks by default and thinking counts toward max_tokens), and the slot as a plain {enum: [...live ids, null]}. No live call was made by any agent. The docs name one cause no code fixes: a key scoped to the whole organisation gets 400 invalid_request_error unless each request names a workspace; ram sends none, so its key must be scoped to one workspace (SPEC 8.7; an optional workspace field is an Idea).
- The error line: a note sent to Unfiltered by the silent path (any 4xx but 401, 403, 429) keeps {kind: "http", status, type, message}; after 3 failed attempts {kind: "tries"}. Parked's opened row shows "Not filed: 400 · invalid_request_error · <message>" or "Not filed: 3 tries, no reply"; backup and export carry it; nowhere else. Never a header or the key. If the S7 phone check shows such a line, quote it in the Notes: line: it says what the API refused.
- The prompt: built from the live categories ("- id, Name: description." plus " Fixed items: …"); personal reads "partner, home, pets, shopping, errands, meals, chores, admin, inbox"; titles are imperative ("Buy cat food").
- Categories: schemaVersion 2 (v1 databases and backups migrate with nothing lost). Settings › Categories adds, renames, recolours (the seven hues, repeats allowed), describes, reorders and deletes (confirm sheet, Undo 6 s, the last one cannot go). A deleted category stays in the store marked deleted: its parked tasks go to Unfiltered, today and later days drop its slot, past days keep it with its name and hue snapshotted. Every category can have fixed items (chips); family keeps "+ person".
- Edit and delete: a 500 ms long-press on any item (Today, the focus view, a past day, the slot sheet) or any note in Parked opens Edit and Delete; Parked's opened row has both as text buttons. Delete has no confirm and a 6 s Undo (so does a baseline label or fixed item removed in Settings) (store.undo puts back what the delete changed unless it was changed since). Rule 5 is now "Nothing is deleted without Pedro's action; every delete has Undo for 6 s."
- Open for Pedro's veto (SPEC marks each "S7 default"): thinking turned off; the prompt's line format and " Fixed items:" in place of "People:"; the entry form per category (chips when it has fixed items, Big 3 for work without them, else free text); the error line shows the message and stays after a move; a new category's hue starts as pistachio and its description may be empty; a saved day's only slot goes when its category is deleted; Undo skips a record changed since; "water" kept in the shots' invented baseline; editing a chip item changes that day only. If his notes veto one, it is a failure for F1.

Reply with:
- what the day was like, in Pedro's words, in two lines;
- what F1 fixed (or "no failures");
- the review counts, if F1 ran;
- the "For Pedro" tasks still open;
- the next prompt in a code block.
```

Carried from 11 Dec 2026 (portfolio row T3f, docs/archive/2026-12-11-t3f-portfolio-rewrite.md): `portfolio/` is in the portfolio's new shape. `case.md` places six shots (today, crossed, plan, capture, parked, settings-categories; since F2 named `<screen>-case.png`) and the portfolio's coverage fails on any other file in `portfolio/shots/`. Since F2 only the media kit writes there (`media.toml`); `npm run smoke` writes its own screenshots to `.gate/shots/`. `[outcome]` now has `result`, `use`, `learned`, `next`; `use` and `why` are Pedro's words and are never reworded by a chat.

Carried from restructure lane 2, 22 Dec 2026 (docs/CHANGELOG.md): the next step is still H3, after the pull request of branch `restructure/lane2` is merged (place: cloud, model: Sonnet 5.6 as the block above says). The values of the look come from `design/tokens.json` since step G4 (below). Items 23 to 26, the lean findings, are done.

Carried from restructure H3, 22 Dec 2026 (docs/CHANGELOG.md; it is not item H3 of the backlog): board items 23 to 26 are done on branch `restructure/H3`. The next step is still item H3, after that pull request is merged (place: cloud, model: Sonnet 5.6). The source and version of the bundled fonts are in `docs/SPEC.md` section 11; the two `@fontsource` packages are no longer dependencies.

Carried from restructure P12, 22 Dec 2026 (docs/CHANGELOG.md): the next step is still item H3, after the pull request of branch `restructure/P12` is merged (place: cloud, model: as the block above says). A release now has one path: `python3 scripts/release/release.py open --bump minor` opens its pull request, and only when Pedro asks. What a user notices goes in one line under `[Unreleased]` in `docs/CHANGELOG.md`. The store listing is in two places, `kit/play/` and `fastlane/metadata/android/en-GB/`, and `npm run check` compares them: change both. No file under `www/js/` may log to the console; the one line `release: page ready` is in `www/index.html`. Items 27 and 29 are done; 28 (in `inbox`: two workflows can sign a bundle) is to settle before H9.

Carried from restructure G4, 22 Dec 2026 (docs/CHANGELOG.md): the next step is still item H3, after the pull request of branch `restructure/G4` is merged (place: cloud, model: as the block above says). A value of the look (colour, type size, spacing, line, time) changes in `design/tokens.json`; then `npm run tokens` writes `www/css/tokens.css`, and both go into one commit. `npm run check` fails when they differ. No colour and no new custom property goes into `www/css/app.css`; the names and what each means are in `design/tokens-report.md`. A new page links `css/tokens.css` before `css/app.css`. The seven hues are also in `www/js/rules.js`, and a test compares them. Do not edit `tools/tokens.mjs`: it is a copy from the toolkit. Open for Pedro, no failure: the pairs of nearly equal values in `design/tokens-report.md`.

Carried from restructure CL, 23 Dec 2026: the pull requests named above are all merged, so nothing blocks item H3 except the day of use (place: cloud, model: as the block above says). The guard is at toolkit v0.28.1.
