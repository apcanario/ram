# Next prompt (row S6, Icon and Play Store kit)

Written 6 Dec 2026 at Pedro's request. Paste the block below into a new Claude Code chat on **Sonnet 5.5**. It is a queued row: run it when Pedro says so, not before H3's day of use.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio (shallow, push access).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Row S6 of docs/BACKLOG.md: App icon and Play Store kit.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and row S6 in docs/BACKLOG.md, then follow "A session" in PROCESS.md step by step. Do not read docs/SPEC.md in full, the source or any diff yourself: the agents do. Copy docs/NEXT.md to docs/archive/YYYY-MM-DD-prompt-S6.md (YYYY-MM-DD is today's date in every file name of this prompt) before anything else. If the Notes: line above is not empty, its failures are fixed first.

Builder: one fresh Opus 5.5 agent. Brief, unchanged:
  Build row S6 of docs/BACKLOG.md in the ram clone. Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md (all of it; section 11 is the look), tools/make_icon.py, capacitor.config.ts, .github/workflows/ and portfolio/notes.md first. Fix anything in the Notes: line of the prompt first.
  1. The icon. Change the existing icon (tools/make_icon.py, S1) so the four tiles stay in the 2x2 grid but ONE IS EMPTY: the bottom-right tile is the open slot, to be filled. Empty means the same tile size and the same 2 dp black rules and frame, filled with the cream ground, nothing inside: no plus, no outline-only variant, no grey, no dashes, no radius, no shadow, no text. The other three keep their hues (work, personal, family) and the coaching mustard tile is the one removed. It is the product's idea ("Don't overfill your RAM slots") in one picture. Fixed, nothing random. Keep the adaptive icon (108 dp, art inside the 66 dp safe circle), the monochrome themed icon (the empty tile stays empty in the mask), and the legacy icons, all densities. Save the rejected variants (a plus in the empty tile, a dashed tile) as PNGs under docs/archive/ with the reason in the build notes.
  2. The master art. Render once, from the same script, to kit/play/: icon-512.png (512x512, 32-bit PNG, full-bleed square with no pre-rounded corners, under 1 MB: Google applies the mask), icon-foreground-1024.png, icon-monochrome-1024.png.
  3. The Play kit, in kit/play/ (create it; it is part of the repo, nothing in it is secret):
     - feature-graphic-1024x500.png: the look of SPEC 11 (Anton, Newsreader, cream, ink rules, the slot hues), the empty tile as the one picture, the tagline "Don't overfill your RAM slots." No device frames, no stock imagery, no real names.
     - screenshots/: 2 to 8 phone screenshots, 1080x1920 (9:16), PNG, taken by tools/smoke.js from a fixture database with invented content (Today, Plan, a slot sheet, Parked, the focus view, Settings without a key). No API key, no real name, no counters beyond what the SPEC allows. Add a smoke mode or script (tools/play-shots.js) that produces them; do not hand-edit them.
     - listing.md: app name (30 characters at most), short description (80 at most), full description (4000 at most; plain, specific, no claim the app does not meet, mention that voice capture needs the network and the user's own Anthropic API key), category, tags, contact email placeholder, and the lengths counted in code, not by eye.
     - release-notes.md: first release notes, 500 characters at most.
     - privacy-policy.md and a page for it built into the Pages site (www or the Pages workflow, whichever serves it): what is stored (on the phone only, in the app's storage; no account, no server, no sync, no analytics), what leaves the phone (a voice transcript, sent to Anthropic's API with the user's own key typed in Settings; nothing else), that the key is stored on the phone only, how to delete everything (uninstall), contact placeholder. It must match the code: grep the source for every network call and list each one.
     - data-safety.md: the answers for Play Console's Data safety form, derived from the code (what is collected, shared, encrypted in transit, deletable), each answer with the file that proves it.
     - content-rating.md: the answers for the IARC questionnaire. All "no" unless the code says otherwise.
     - checklist.md: every field Play Console asks for before a first production release (app access, ads: none, target audience and content, news app, government app, financial features, health apps declaration, data safety, store listing, countries, pricing: free, target API level of the current rule, 64-bit, AAB not APK, Play App Signing, internal and closed testing track requirements for a new personal account: read the current Play Console Help pages with WebSearch/WebFetch and cite each rule with its URL and the date read; state what could not be confirmed).
  4. The AAB. Add a workflow (or a job in the existing APK workflow) that builds a release AAB (bundleRelease) signed from repository secrets (ANDROID_KEYSTORE_B64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD) and uploads it as a workflow artifact, never as a public release. Without the secrets the job must skip cleanly and the debug APK workflow must stay green and unchanged in behaviour. Check versionCode and versionName in android/app/build.gradle and say in the notes how each is raised per release. No keystore, password or key is created or written by an agent, anywhere.
  5. Checks. npm run check and npm run smoke add the cases of the row: the icon files exist at every density and the three hue tiles plus the empty cream tile are at the expected pixels (read the PNG, assert the colours); the 512 icon is 512x512 and under 1 MB; the feature graphic is 1024x500; each screenshot is 1080x1920; the listing lengths are within the limits; no file under kit/ or docs/ contains a key-shaped string (sk-ant-) or the apiKey value. No case is removed. Run both until they pass.
  - Write your notes to docs/archive/YYYY-MM-DD-S6-build.md. After the review's fixes, write the records of PROCESS.md step 6: changelog entry, S6 to Done in docs/BACKLOG.md (the "For Pedro" tasks below added), portfolio/ by the run rule (notes.md line, case.toml timeline with the real commit time after git fetch --depth=50, python3 tools/check.py from the portfolio clone, shots/ if the screenshots belong), SPEC section 11 updated to say the icon has one empty tile (copy docs/SPEC.md to docs/archive/YYYY-MM-DD-spec-pre-S6.md first), and docs/NEXT.md: the H3 follow-up prompt (docs/archive/ has its latest copy), unchanged except for what S6 adds.
  - Add these to "For Pedro" in docs/BACKLOG.md: H6 create the Play Console developer account (one-time registration fee, identity check by Google); H7 make the upload keystore on your own computer, keep it and its passwords out of every chat, and add the four secrets to the repo's Settings; H8 supply the contact email and the privacy policy URL once Pages serves it; H9 run the closed test the current rules require before production, with the testers Google asks for.
  Return at most ten lines.

Reviewer: one fresh Opus 5.5 agent that has seen nothing of the build. Brief, unchanged:
  Review row S6 of docs/BACKLOG.md in the ram clone against its "Done when", docs/SPEC.md section 11 and docs/PROCESS.md. Run npm run check and npm run smoke first. Then check, by reading and by running: the icon is the 2x2 grid with the bottom-right tile empty and cream, at every density, in the adaptive, monochrome and legacy forms, and the SPEC 11 rules hold (no text, radius, shadow or grey); kit/play/ holds every file the row lists at the exact sizes; every claim in privacy-policy.md and data-safety.md is true of the code (grep every network call, every storage use, every permission in android/app/src/main/AndroidManifest.xml); every Play rule in checklist.md carries a URL and a date, and anything unconfirmed is said to be unconfirmed; the AAB job skips without secrets and leaves the APK workflow green; no key, keystore, password or key-shaped string anywhere in the repo or its history of this session; no real name in the repo or the screenshots. Write docs/archive/YYYY-MM-DD-S6-review.md: findings marked error, should-fix or minor, each with file and line. Return the counts and pass or fix.

Then PROCESS.md steps 5 to 8: continue the builder agent to apply the findings; continue the reviewer once, only if there was an error; then commit, fetch, rebase and push (never force); report the APK and Pages runs, and whether the AAB job skipped.

Reply with:
- what was built, in three lines;
- the review counts;
- the S6 phone check, copied from docs/BACKLOG.md;
- the "For Pedro" tasks still open;
- the next prompt in a code block.
```
