# Next prompt

Row S1. Paste the block below into a new Claude Code chat on **Sonnet 5.5**. Before it runs: repo Settings → Pages → Source: GitHub Actions (task H1).

If the phone check of the row before failed, write what failed after `Notes:`.

```
Clone apcanario/ram (shallow, push access). Also clone apcanario/portfolio and apcanario/groovebox (shallow, read only).

RULE: Record everything: every session and every change to this repo gets a docs/CHANGELOG.md entry (what was done, decided, rejected and why, models that ran), and every artifact a chat produces (spec pages, mockups, plans, reviews, prompts) is saved dated under docs/archive/. Nothing lives only in a chat. Follow the record rule in docs/PROCESS.md; this session's changelog entry and archive files go in the same commit as its work.

Notes:

Row S1 of docs/BACKLOG.md: Shell, data, look, APK shell.

You are the run chat: Sonnet 5.5, thin. Read CLAUDE.md, docs/PROCESS.md and row S1 in docs/BACKLOG.md, then follow "A session" in PROCESS.md step by step. Do not read docs/SPEC.md in full, the source or any diff yourself: the agents do. Copy docs/NEXT.md to docs/archive/2026-12-DD-prompt-S1.md (today's date) before anything else.

Builder: one fresh Opus 5.5 agent. Give it this brief, unchanged:
  Build row S1 of docs/BACKLOG.md in the ram clone. Read CLAUDE.md, docs/PROCESS.md, docs/SPEC.md (all of it; you build sections 2, 3, 5, 10, 11, 12) and portfolio/notes.md first. docs/REVIEW-R0.md explains why the spec is as it is.
  - www/: plain HTML, CSS and ES modules, no framework, no bundler. The Look of section 11 exactly. Fonts from the @fontsource npm packages (Anton; Newsreader), copied as woff2 into www/fonts/ with their OFL licence text, Latin and Latin Extended: "SHŌMEN" and "Tomás" must render in the bundled faces.
  - www/js/rules.js (pure: no DOM, no IndexedDB) and www/js/store.js: the database of section 5 exactly (meta, settings, slotTypes, days, tasks; there is no "items" store and no inkInverted field), seeded from section 3, schemaVersion 1 with the migration mechanism, local date keys (never toISOString), the 3-item cap inside addItem.
  - Tab shell Today · Plan · Parked with the empty states the spec gives; Today shows a static equal 2x2 placeholder in four slot hues. "Settings" is a text button at the foot of Parked.
  - Settings sheet (section 10): API key field only when running inside Capacitor (window.Capacitor.isNativePlatform()), baseline list, baked-in chips for personal and family, Copy backup (never contains apiKey), Paste backup (validates, one confirm, replaces everything except apiKey), version.
  - package.json with dev-only dependencies. npm run check (node --test: the cap, date keys, export without the key, import round trip, migration, and a scan that fails on "sk-ant-" or any keystore but android/app/debug.keystore). npm run smoke (Playwright at 360x740 on www/ with tools/seed-demo.json, invented names only, parked tasks in every slot type: no horizontal overflow, the three tabs and Settings open, the bundled fonts are the ones rendered, no parked title on Today; writes 720 px screenshots to portfolio/shots/).
  - .github/workflows/pages.yml publishing www/ (model: groovebox's, without its build step).
  - APK shell with Capacitor, modelled on the groovebox clone: capacitor.config.ts (appId com.apcanario.ram, appName ram, webDir www, cream background #F1E9DA), android/ (portrait, allowBackup false, the committed debug keystore and signing as groovebox docs/G6-notes.md E2 describes, versionCode from the run number), .github/workflows/apk.yml building ram-debug.apk to the prerelease "latest" (copy groovebox's, Java 21 and SDK steps included), docs/INSTALL.md, an original icon in the look (black "RAM" in Anton on cream, or four hue tiles). No speech plugin, no shortcut, no microphone permission in this row.
  - README.md: the status line and the stack line brought up to date (Capacitor APK, native speech from S2).
  - Run npm run check and npm run smoke until both pass. Gradle does not need to run locally; the workflow builds the APK.
  - Write your notes to docs/archive/2026-12-DD-S1-build.md. Then, after the review's fixes, write the records of PROCESS.md step 6: docs/CHANGELOG.md entry, S1 to Done in docs/BACKLOG.md, portfolio/ by the run rule (case.toml updated, [role].state and [role].stack: the app is a Capacitor APK with Android's speech service, not the Web Speech API; [links].live; timeline lines with real commit times after git fetch --depth=50; ia.json: Settings to live, its "source" line corrected to docs/archive/2026-12-06-spec-page.html; the Today placeholder screenshot is not put in the gallery), one dated line in portfolio/notes.md, python3 tools/check.py on portfolio/ from the portfolio clone, and the S2 prompt in docs/NEXT.md in this prompt's format (clone line, RULE line, an empty Notes: line, row S2, builder and reviewer briefs naming SPEC sections 5, 8 and 9).
  Return at most ten lines.

Reviewer: one fresh Opus 5.5 agent that has seen nothing of the build. Brief, unchanged:
  Review row S1 of docs/BACKLOG.md in the ram clone against its "Done when", docs/SPEC.md sections 1, 2, 3, 5, 10, 11, 12 and docs/PROCESS.md. Run npm run check and npm run smoke first. Then check by reading and by running: the cap lives in one place; no apiKey in an export and none overwritten by an import; no key-shaped string, real name or non-debug keystore in the repo; the data model matches section 5 field for field; nothing from the spec's section 14 was built; the look (only black ink, no grey, no radius, no shadow, 2 px rules, 44 px targets, shrink-to-fit); apk.yml and pages.yml against groovebox's; the Android manifest asks for no permission but INTERNET. Write docs/archive/2026-12-DD-S1-review.md: findings marked error, should-fix or minor, each with file and line. Return the counts and pass or fix.

Then PROCESS.md steps 5 to 8: the builder agent is continued to apply the findings; the reviewer is continued once only if there was an error; commit, fetch, rebase, push, never force; report the Pages and APK runs if you can see them.

Reply with: what was built in three lines, the review counts, the S1 phone check copied from docs/BACKLOG.md, the "For Pedro" tasks still open (H1 before the phone check: repo Settings, Pages, Source "GitHub Actions"), then the S2 prompt in a code block.
```
