# ram

**Don't overfill your RAM slots.**

A personal Android app for one day at a time. Each evening I pick up to four focus slots for tomorrow (work, personal, family, sports, Shōmen, coaching, apps), each with at most three items. During the day, anything that doesn't fit gets said into the mic: Claude Haiku turns the voice note into a task and parks it under its slot, out of sight until I go looking.

- Spec: [docs/SPEC.md](docs/SPEC.md)
- Process: [docs/PROCESS.md](docs/PROCESS.md)
- Backlog and next prompt: [docs/BACKLOG.md](docs/BACKLOG.md), [docs/NEXT.md](docs/NEXT.md)
- Changelog: [docs/CHANGELOG.md](docs/CHANGELOG.md)
- The design chat's spec page, as approved: [docs/archive/2026-12-06-spec-page.html](docs/archive/2026-12-06-spec-page.html)
- Case study for the portfolio: [portfolio/](portfolio/)

- Install on Android: [docs/INSTALL.md](docs/INSTALL.md) (the debug APK from the release `latest`)
- Web preview: https://apcanario.github.io/ram/ (screens only; capture files in the installed app)

Stack: plain HTML, CSS and ES modules in `www/` (no framework, no bundler), data on the phone in IndexedDB, wrapped as a Capacitor Android APK built by GitHub Actions; the same `www/` is the web preview on GitHub Pages. Voice capture uses Android's own speech service through a native plugin, from S2, and Claude Haiku 5.5 files each note. `npm run check` (unit tests and repo scans) and `npm run smoke` (Playwright at 360×740) are the gate.

Status: S1 built (6 Dec 2026): the tab shell Today · Plan · Parked with its empty states, the data store, Settings with backup, the look, the APK shell. Next: S2, capture and the Parked tab.
