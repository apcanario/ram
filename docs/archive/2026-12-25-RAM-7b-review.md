# RAM-7b: the review (2026-12-25)

One fresh reader that did not build it. It read `origin/main..91e4b32`, ran the checks, and tried the app of `main` and the new one side by side in Chromium.

**Verdict:** good to merge. No typed word, tick or list is lost.

**Error:** none.

**Should-fix:** none.

**Minor**
1. `docs/CHANGELOG.md`, line "Two fingers to the side on a message, with any start": it says 0 or 1 of 20 taps gave a click on `main`. The new cases on the code of `main` gave me 0, 0, 1 and 2 of 20. `backlog/46` says "0 to 2". Write "0 to 2 of 20".
2. `test/storage.test.js`, line 60 and after: the test holds the two places of `core.js?v=` together. Nothing fails when a later `core.js` has a new name and the number stays 2, and then the fault that this row repairs is back. Today only the rule in `docs/PROCESS.md` and `docs/NEXT.md` says it. A test could keep the hash of `core.js` beside the number. Seen by reading the test.
3. `backlog/17-h8-contact-and-privacy-url.md`: it is work for Google Play too, and it still asks Pedro now, after "rlx first". `backlog/16` and `backlog/18` wait. The changelog speaks only of 16 and 18, so it is not false. Say in one line why 17 still asks, or ask Pedro; do not decide it from his two words.

**Tried, and it held**
- **One `core.js`.** Under `/ram/`, as on the site, each file gets `lib/core.js?v=2`, one time. The page of the media kit, built in a copy, loads it one time too. `privacy.html` has no script.
- **Old and new files mixed:** new page with an old `app.js`, `sheet.js`, `edit-list.js`, `tabs.js` or `fit.js`; new page and `core.js` with all other files old; old page with all other files new. Each starts with no error. With an old `app.js` the repair of the swipe is off until the cache ends, for the old code asks `core.js` for it.
- **The one that fails is the one that the changelog names:** old page and old `core.js` from the cache, new `sheet.js`. ram does not start (`isSeen`). With a real cache of ten minutes, one reload repaired it. When the whole old app is in the cache, it starts.
- **The new listeners.** I sent `pageshow` (both kinds), `blur` of the window, a `reset` of a form and the way up of Enter, space and Meta: on Today, right after a tick, on Plan and Parked, in Settings, with half a word in the field for a new label, and with a name typed and not left. Words, focus, ticks and lists stay as they were, on both codes. The name is still written when it is left, and the tick is there after a reload. The way to `privacy.html` and back works. ram has no form, so `reset` never comes by itself.
- **The changed expectation in `parts.mjs` ("up: …") is honest.** Measured on a page made tall, 8 strokes for each way: two fingers up or down scroll 0 px on both codes; one finger scrolls about 140 to 155 px on both, and nothing of it is held. The case for one finger is not changed. The new line still fails when anything after the first step is held.
- **The new cases:** all five are red on the code of `main`. The planted faults: all 11 that this row touches are found. No case is gone or skipped; the one of an old `core.js` tests the new way.
- **The type check** is not weaker in a way that counts. Without `reset.d.ts` there is exactly one error, `core.js` line 101. The file changes only the type of the target of `reset` at the document.
- **Checks:** `check` 189 pass; `smoke` all pass; `parts` all 155 pass; `data` EQUAL (31 scenes, 17 with both codes); `front` EQUAL (318 states and pictures, 64 cases), `known.json` empty.
- **The records:** the weight is right (85,527 and 85,728 bytes with gzip). Pedro's words are quoted as given, with the question. No private repo is new by name, no session id. The model names in the diff are those of the old prompt, copied to the archive as it was.
- **The bytes:** each script and style of `www/lib/` and `www/engines/` is equal to the toolkit at `391e8a9`, and `take.py --check` finds no other file changed. Nothing changed under `.agent/`, `.github/`, `.claude/`, `scripts/guard/` or `scripts/release/`.

**Not checked by the reader:** a real phone, the APK, a real screen reader, a browser with no import maps, Safari, Firefox; the pictures of the media kit (its scene `play` starts with no error); the 1,440 taps of item 44; the time 21:49 of Pedro's answers.
