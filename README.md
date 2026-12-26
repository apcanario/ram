# ram

**Don't overfill your RAM slots.**

A personal Android app for one day at a time. Each evening I pick up to four focus slots for tomorrow (work, personal, family, sports, Shōmen, coaching, apps to start with; I can change them), each with at most three items. During the day, anything that doesn't fit gets said into the mic: Claude Haiku turns the voice note into a task and parks it under its slot, out of sight until I go looking.

- Spec: [docs/SPEC.md](docs/SPEC.md)
- Process: [docs/PROCESS.md](docs/PROCESS.md)
- Backlog and next prompt: [docs/BACKLOG.md](docs/BACKLOG.md), [docs/NEXT.md](docs/NEXT.md)
- Changelog: [docs/CHANGELOG.md](docs/CHANGELOG.md)
- The design chat's spec page, as approved: [docs/archive/2026-12-06-spec-page.html](docs/archive/2026-12-06-spec-page.html)
- Case study for the portfolio: [portfolio/](portfolio/)

- Install on Android: [docs/INSTALL.md](docs/INSTALL.md) (the debug APK from the release `latest`)
- Web preview: https://apcanario.github.io/ram/ (screens only; capture files in the installed app)
- Play Store kit: [kit/play/](kit/play/) (icon, feature graphic, screenshots, listing, privacy policy, Data safety and rating answers, checklist); privacy policy page: https://apcanario.github.io/ram/privacy.html

Stack: plain HTML, CSS and ES modules in `www/` (no framework, no bundler), data on the phone in IndexedDB, wrapped as a Capacitor Android APK built by GitHub Actions; the same `www/` is the web preview on GitHub Pages. Voice capture uses Android's own speech service through `@capacitor-community/speech-recognition` (the web preview uses the browser's, where it has one), and Claude Haiku 5.5 files each note. `npm run check` (unit tests and repo scans) and `npm run smoke` (Playwright at 360×740) are what `npm run gate` runs.

Status: the app icon is the word "ram" and one circle (ICON, 26 Dec 2026; one source, `tools/icon.svg`; `npm run store` makes it and all pictures of Google Play). S7 built (6 Dec 2026): categories that can be added, changed and deleted, edit and delete with Undo, and the reason shown on a note that was not filed. S6 before it: the Play Store kit in `kit/play/`, with a signed AAB from `release.yml`, on a release, that waits for the signing secrets (task H7). S5 before it: "Copy export" in Settings, everything in ram as readable Markdown with a CSV of every item, no API key. S4 before it: Today (equal tiles for 1 to 4 slots, ticks, the baseline chips with the day's snapshot, the focus view, "Plan today"), the date rollover that returns unticked pulled tasks to Parked, and history one day back at a time; on top of S3's Plan, S2's capture and Parked tab and S1's shell, store, Settings, look and APK. The full day of use (task H3) is done, and ram is live on the web; it is not on Google Play. Capture test sentences: [docs/CAPTURE-TESTS.md](docs/CAPTURE-TESTS.md).
