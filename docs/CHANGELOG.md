# Changelog

Newest first. Each entry: date, row, what changed, review findings and what was done about each, models that ran. `[Unreleased]` holds what a user notices; a release takes its notes from there.

## [Unreleased]

First release. Plan each day in up to four slots of three things, cross things off on Today, and park everything else by voice. Parked notes are filed under their slot by Claude Haiku with your own Anthropic API key, and stay out of sight until you look. ram keeps everything on the phone; only a note's text, with the date and your chip labels, goes to Anthropic to be filed. When the phone is full, ram says that a note or a change isn't saved, until it is saved. Undo brings an item back also when the day has changed since; when its slot is full by then, it is in Parked, and ram says so. When ram cannot open its data, it says why and what to do. A quick swipe on a message no longer takes the next tap away, also with two fingers that go to the side, and also when the message goes while the finger is on it. Two fingers that only rest on a message no longer put it away. In Settings, a second tap on Add no longer deletes the label that was just added. A tap counts also when a message comes in under the finger. When the phone closes ram while you type a note, an edit or a new label, the words are there when you open it again. Two open tabs of the web preview no longer overwrite each other's lists and ticks. Settings has a link to the privacy policy. In Settings, "Paste", "Clear" and "Add" show the whole word. A new user starts with the daily list "plants", "tidy up", "read" and "post"; who has ram already keeps their own list. On a wide window ram has a desktop layout: the tabs at the left, the plan beside its slot and the parked notes, and a way by mouse and by keys to all that a finger does.

- Project template updated to v0.27.0-799-g29442dac.

## 1 Jan 2027 · the records brought up to the truth

Records only; no file of the app. One worker session, no reader.

- **Closed:** item 44: the case is green in 28 runs on GitHub since RAM-11.
- **Put right:** item 13 names the approved lines of PF9b and what is left; item 58 has its place in the code and a `done_when`. `docs/NEXT.md` has the next step of today.

## 30 Dec 2026 · MP-1: the Minto Pyramid Principle

MP-1 · 2026-12-30 · 13:35 to 13:36 UTC · 1 min

`AGENTS.md` has one rule more: all text for Pedro follows the Minto Pyramid Principle.

## 27 Dec 2026 · DT-3: the desktop layout, 900 px and up

DT-3 · 2026-12-27 · 20:57 to 21:36 UTC · 39 min

Pedro: "add desktop layouts for each app to the plan"; "The ux is the same always, the ui adapts". Asked by the conductor of his product pipeline. One cloud worker chat, and one fresh reader agent.

- **Layout** (the last block of `www/css/app.css`, `docs/SPEC.md` section 11): a rail with the tabs at the left and a message at its foot; the slot sheet, the picker and the capture sheet in the right half, with the page whole beside them; Parked in columns; Settings with the names at the left; the focus view in two halves. One margin of 24 px, no words under 14 px.
- **Mouse and keys** (`www/js/app.js`, from 900 px only): the right button opens Edit and Delete; a click beside a sheet closes it and does its own work; the arrows go up and down in the rail; a note is typed and parked with Enter, also out of the listening; Escape puts a message away.
- **Rulings:** the ground stays cream, for SPEC 11 says light only and Pedro said "Ram is not kuro". Parked notes stand beside the plan only after "Look in parked", for rule 2 of the spec is above all others.
- **Rejected:** one key that opens the capture sheet from everywhere: nothing on the screen would say it, and Shift and Tab, then Enter, does it.
- **Below 900 px nothing differs.** The record of the front is made again from `18b4c06`, a commit of this branch and not yet of `main`, as the brief of the row allows. Old record (`35cf8fd`) against new: `p390` 104 states, `dark` 82, `small` 6: 0 values and 0 pictures differ. Only `desk` (1280 px) differs, in its 126 states and in 7 cases, all of the keys and the mouse.
- **The proof of the front was not still on the desktop.** One state (`desk past-3`) differed by chance: Chromium finds out on its own timer what is under a mouse that stands still while the page changes, and from this row on a button under the mouse has a line. 17 of 60 runs differed. `look()` in `test/front/app.mjs` moves the mouse to where it is before it reads: 0 of 120, and `npm run front -- twice` is equal.
- **Tests:** `test/desk/desk.mjs`, in `npm run smoke`: 390 cases at 900, 1024, 1440 and 1920 px. No test is taken away or made weaker.
- **Pictures,** before and after: `docs/archive/2026-12-27-DT-3/`. The review: `docs/archive/2026-12-27-DT-3-review.md`, 1 error, 3 should-fix, 4 minor; at the confirmation 2 should-fix, 2 minor; all applied.
- **Models:** one model for worker and reader; its name is in the attribution line of the commits.

## 27 Dec 2026 · PV-15: the record of the front is made again, and `known.json` is empty

PV-15 · 2026-12-27 · 20:13 to 20:25 UTC · 12 min

Asked by the conductor of Pedro's product pipeline. One cloud worker chat, and one fresh reader agent. Nothing in the app changes: no file of `www/`, no test case.

- **Why:** the one rule of `test/front/known.json` (PV-4) let the text of `html` differ in all 318 states. The proof holds the title, the language and the named `meta` tags as one text there, so it did not see another change of them.
- **Proof before the record was written,** with `known.json` empty and the old record (of `12faccd`): `main` was DIFFERENT in one value of each of the 318 states, the text of `html`; the same `main` without the line `<meta name="tdm-reservation" content="1">` was EQUAL: 318 states, 318 pictures, 64 cases. So the tag is the only difference.
- **The record is new,** from `35cf8fd`, the commit of `main` that has PV-4, with the same Chromium as before (159.0.8154.112). Old and new record, value by value: in each of the 318 states the text of `html` has ` | tdm-reservation 1` more; no other value and no picture differs, and `behaviour.txt` is the same, byte for byte.
- **`known.json` names nothing.** `front` is EQUAL with no rule, and it sees a change of a named `meta` tag again: with `content="0"` in that tag it is DIFFERENT.
- **Checks here:** `check` 225 pass; `smoke`, `parts` (155) and `release` green; `data` EQUAL, 31 scenes; `front` EQUAL, 318 states, 318 pictures, 64 cases; the planted faults of the front are all found (27).
- **Review:** 0 error, 0 should-fix, 1 minor, applied: these records say what the proof sees of the head. `docs/archive/2026-12-27-PV-15-review.md`.
- **Models:** one model for worker and reader; its name is in the attribution line of the commits.

## 27 Dec 2026 · PV-4: the promise and the copyright on the privacy page

PV-4 · 2026-12-27 · 19:26 to 19:51 UTC · 25 min

Asked by the conductor of Pedro's product pipeline; Pedro's yes to the words and to the two answers below is reported by the conductor. One cloud worker chat, and two fresh reader agents. How the app works does not change.

- **The privacy page:** Pedro's promise that he never gathers data and never uses the app to train AI, under "In short"; the approved sentences under "Changes"; a new part "Copyright"; and in line 3 "revised 27 December 2026". The part on Anthropic's API is as before. Source: `kit/play/privacy-policy.md`; `npm run privacy` writes `www/privacy.html`.
- **A signal for machines:** `<meta name="tdm-reservation" content="1">` (TDMRep) in the head of `www/index.html` and `www/privacy.html`, the two pages that this repo publishes. A new case in `test/kit.test.js` is red when a page in `www/` does not have it.
- **The check before the words:** the promise agrees with the code. No account, no analytics, no crash report and no server of the developer. The app's code sends one request, to Anthropic's API, with the user's own key (`www/js/haiku.js`, line 20). The code cannot prove a promise about training or about other apps.
- **The row stopped two times, and Pedro answered:** the words "(revised the same day: ...)" would be false with a new date, so they went; and `www/lib/LICENSE` and `www/engines/LICENSE` are MIT, in his name. They stay MIT, and the text says "Parts that come with their own licence keep it". So the ban on AI training does not bind those two folders.
- **Ruling:** the page has no heading "What I collect", so the promise stands under "In short", which says what the app does not collect. The conductor agreed.
- **The record of the front:** `front` was red first, because it holds the head of the page as text, and the tag is in it. `test/front/known.json` now names that one place, the text of `html`, in all 318 states. No picture and none of the 64 cases differs. The head is one text, so until the record is made again this proof does not see another change of the head.
- **Checks here:** `check` 225 pass; `smoke`, `parts` (155) and `release` green; `data` EQUAL, 31 scenes; `front` EQUAL, 318 states, 318 pictures, 64 cases, with the named difference. The second reader saw the diff before `known.json` changed.
- **Review:** 0 error, 1 should-fix, applied (this entry said that the page did not change); 2 minor, not applied, because the words are approved word for word. `docs/archive/2026-12-27-PV-4-review.md`.
- **Models:** one model for worker and readers; its name is in the attribution line of the commits.

## 27 Dec 2026 · RA-14: the download link, the store checks and the records (item 56)

RA-14 · 2026-12-27 · 11:20 to 11:32 UTC · 12 min

Asked by Conductor 16 of Pedro's product pipeline. One cloud worker chat, and one fresh reader agent. The lines in `.github/` are guarded and are a proposal; authorization reported by Conductor 16. Nothing in the app changes: no file of `www/`, no store text, no picture.

- **The download.** The step "Publish release latest" of `apk.yml` deleted the release and its tag and made both again. Now the release stays: its tag moves, its file is replaced, and the step is red when the download does not answer 200 or the release is a draft. The lines are those of apcanario/rdr (pull request 36), which follows apcanario/groovebox (45). That the delete made the draft there is likely, not proved; the release of ram was no draft on 27 December.
- **The store checks.** `apk.yml` and `pages.yml` ignore `fastlane/**`: a merge of the listing alone builds no APK and deploys no page. `gate.py plan` for such a change starts `test/kit.test.js` and the listing check, and no browser part; for a change of the app it starts everything, as before.
- **Found, not changed (guarded):** `test/repo.test.js` reads the title of the listing too, and `[unit.map]` of `.agent/gate.toml` does not start it. `test/kit.test.js` is red already when `fastlane/` alone changes a word, so nothing gets through. The line is in `docs/NEXT.md`.
- **Test:** `test/latest.test.js`, in `npm run check`: it takes the step out of `apk.yml` as it stands and runs it with a stand-in for `gh` and `curl`, in 17 cases. With the old lines 11 are red each time, and up to 4 more by timing (two runs at once, no release yet). It needs only Node and bash, and takes about 2 s.
- **Both records are new,** from `12faccd`, the commit of `main` that has RA-13. Before that both proofs were EQUAL with only the named differences. Old and new record of the front: 3 of 318 states (`empty`, on three screens) and 1 of 64 cases ("start: no database yet") differ, in the four chips, their widths and what is stored for them. Of the data: 2 of 31 scenes, in the four labels. All of it is the change of RA-13 from the old four words. The new text is letter for letter that of the meant files.
- **Both `known.json` are empty,** and `test/front/record/meant.txt` and `test/data/meant/` are gone. Both proofs are EQUAL with nothing named.
- **Left:** while the new file goes up, or after an upload that fails, the release has no file, because `--clobber` deletes the old one first. The run is then red, and the next one repairs it.
- **Not proved:** the step at GitHub itself. Only a real run of `apk.yml` shows it; the merge of this row starts one, and one of `pages.yml`.
- **Checks here:** `check` 224 pass; `smoke`, `parts` (155) and `release` green; `data` EQUAL, 31 scenes; `front` EQUAL, 318 states, 318 pictures, 64 cases; the planted faults of both proofs are all found (25 and 27).
- **Review:** 0 error, 1 should-fix, 1 minor, both applied: the number of red cases above, and the commit of the record in `test/data/known.md`. `docs/archive/2026-12-27-RA-14-review.md`.
- **Models:** one model for worker and reader; its name is in the attribution line of the commits. Prompt: `docs/archive/2026-12-27-prompt-RA-14.md`.

## 27 Dec 2026 · RA-13: the list for new users (item 55)

RA-13 · 2026-12-27 · 10:48 to 11:11 UTC · 23 min

Asked by the conductor of Pedro's product pipeline. Pedro said yes on 27 December, 10:46 UTC, to these words. One cloud worker chat, and one fresh reader agent. "The old four words" are the default list until today; the records do not repeat them, because this repo is public.

- **Changed in the app:** one line, `BASELINE` in `www/js/rules.js`. A new database starts with "plants", "tidy up", "read", "post".
- **Who has ram already keeps everything. No migration, and none is needed:** a phone stores the words, not "default". `BASELINE` is read only by `seed()`, and `seed()` only by the step that makes a new database.
- **Proof, `test/new-user.test.js` (14 cases, all words of the old phone are invented):** schema 1 and 2, each with a list that was never touched, a changed one and an empty one. Labels, ids, ticks and past days are the same after an update, after a restore on the same phone, and after an import on a new phone; the next days show the phone's own list. A phone whose settings row is gone gets no new list. With a planted fault (the upgrade writes the new list; an import gives the new list) 3 and 6 cases are red.
- **Proof with the true old code, one time, not in the repo:** the store of `dacfd89` made the database, showed and ticked three days, and wrote a backup; the code of this row read it. The same six kinds of phone: all the same.
- **The record of the data says it too:** all scenes that begin with an old database are EQUAL to the record, letter for letter. Only the two scenes with no database before differ, in four labels (`test/data/known.json`, `test/data/meant/`).
- **The record of the front:** only the state `empty` (three screens) and the case "start: no database yet" differ, named in `test/front/known.json` and `test/front/record/meant.txt`: the words of the four chips and their widths.
- **Tests that changed, and why:** `rules`, `store`, `today`, `export` and `smoke` said the old four words as the default or as example data, and say the new ones. `tools/seed-demo.json` has the new words, because it is demo data; its ids stay. The import scene of the data proof gives that seed the first words back while it runs, out of `v1-new.json`, so its record holds and it still proves the import of an old backup.
- **The two checks of the pictures (RA-9, PL-12)** refused each label of the default list. That is not true any more: the default is the four words of the pictures. Now they refuse the four words of the first default list, read from `test/data/fixtures/v1-new.json`, and they demand that the chips on Today are the four neutral words. `smoke` looks at all twelve pictures and their fields, before at six. With one old word in the store data 12 lines are red.
- **Texts:** `docs/SPEC.md` section 3; two answers of `kit/play/` (`checklist.md`, `content-rating.md`) named old labels as the default of today.
- **`portfolio/notes.md` line 7 and `portfolio/ledger.jsonl`:** the parts with an old word are gone. The quote of Pedro in the notes is now two quotes, and no word was put in. Four rows of the ledger are gone, those that quoted these parts; no other row changed. No rule in this repo says that the ledger is append-only, and rows about private matters were left out when it was made (entry of 22 December, step E6). No page quotes these four rows. The row with the other two words of that sentence stays: it holds no old word, and it is true at the commit that it names.
- **Ruling:** the old `docs/SPEC.md` is not copied to `docs/archive/`, against the habit of `docs/PROCESS.md`, because the copy would repeat the old four words. It is in the git history — cost if wrong: one file.
- **Where an old word still stands:** `test/data/fixtures/v1-new.json` (what the first version truly wrote; the proof needs it), the records in `test/data/record/` and `test/front/record/`, older entries here, `docs/archive/`, item 50 (and its copy in `docs/BACKLOG.md`), `docs/REVIEW-R0.md`, and `docs/prompts/S7.md`. One of the four is also an ordinary word: it stays where it is about a garden or in an invented list of a test.
- **A later step, not done here:** both records are made again from the commit of `main` that has this row; then both `known.json` are empty, and `meant.txt` and `test/data/meant/` go.
- **Picture:** `docs/archive/2026-12-27-RA-13-today-new-user.png`, Today on the first start, 390 px, from the app with an empty database. Pedro has not seen it yet.
- **Checks here:** `check` 206 pass; `smoke`, `parts` (155) and `release` green; `data` EQUAL, 31 scenes; `front` EQUAL, 318 states, 318 pictures, 64 cases, with the named differences; the planted faults of both proofs are all found (25 and 27).
- **Review:** 0 error, 1 should-fix, 3 minor. Applied: the should-fix (one sentence less in `portfolio/notes.md`) and two minor in the records. Not applied: one minor, the ledger row that stays, with its reason above. `docs/archive/2026-12-27-RA-13-review.md`.
- **Models:** one model for worker and reader; its name is in the attribution line of the commits. Prompt: `docs/archive/2026-12-27-prompt-RA-13.md`.

## 27 Dec 2026 · RA-9: neutral words in the pictures of the portfolio page (item 50)

RA-9 · 2026-12-27 · 09:26 to 09:41 UTC · 15 min

Asked by the conductor of Pedro's product pipeline. One cloud worker chat, and one fresh reader agent. Nothing in the app changes: no file of `www/`, no icon, no store picture.

- **Three of the six case shots are new:** `today` and `crossed` have the chips "plants", "tidy up", "read" and "post", the baseline of the store pictures since PL-12: one set of words for one app. In `settings-categories` the first fixed item of the invented category Garden is "mow"; it was one of the health words of item 50. The description of Garden stays.
- **Pedro has not seen the new words yet.** He looks at the pictures before the merge.
- **How:** the case scenes of `tools/media/harness.js` take the baseline of `tools/play-fixture.json` when they load `tools/seed-demo.json`. Rejected: a change of the seed file, because `smoke`, two unit tests and the proof of the data read it. `media.toml` taps "tidy up" in `crossed`, the second chip as before.
- **Only the words changed.** On the base commit the kit gave all 12 pictures again, byte for byte. After the change `plan`, `capture`, `parked` and the six store pictures are still the same bytes; the three new ones differ only in the row of chips, or in that one word. The chips have other widths, because they fit their words.
- **New check in `npm run smoke`:** it drives the six case screens too, and none may show a label of the app's own default baseline, also not in a field. It was red on four screens before the change.
- **Checks here:** `check`, `smoke`, `data` (31 scenes) and `front` (318 states, 318 pictures, 64 cases) green. No record changed. `media.lock` agrees with the files.
- **A later step, not done here:** the repo of the portfolio has its own copy of these pictures.
- **Pictures:** `docs/archive/2026-12-27-RA-9-shots.png`. The prompt, without the words: `docs/archive/2026-12-27-prompt-RA-9.md`.
- **Review:** 0 error, 0 should-fix, 2 minor. Applied: two messages of `smoke` name the case shots too. Not applied: "watering" stays in the description of Garden, because it speaks of plants. `docs/archive/2026-12-27-RA-9-review.md`.
- **Models:** one model for worker and reader; its name is in the attribution line of the commits.

## 27 Dec 2026 · RA-8: the record of the front is made again, and `known.json` is empty (item 54)

RA-8 · 2026-12-27 · 06:04 to 06:16 UTC · 12 min

Asked by the conductor of Pedro's product pipeline. One cloud worker chat, and one fresh reader agent. Nothing in the app changes: no file of `www/`, no icon, no picture.

- **The web shortcut says "ram" already.** The preview has no web manifest, no meta tag for a name, and no script that sets the title, so a shortcut takes its name from the title of the page, `ram`. Nothing changed.
- **Front record:** made again with `npm run front -- write 3c732f0` (before: `8810945`), in the same version of Chromium. `test/front/known.json` is empty.
- **Old record against new, before it was accepted:** 8197 differences in 49 of the 318 states, all in Settings, 49 pictures among them. The six rules of RA-49 name each one; none is left over. The 64 cases of behaviour are the same bytes.
- **Cause and commit:** one line of `www/css/app.css`, `.row .field { flex: 1 1 0 }`, from `642c6c1` (RA-49, item 49). It is the only commit between the two records that touches `www/`: `www/` of `8810945` equals that before `642c6c1`, and `www/` of `3c732f0` equals that after it. So each difference comes from this line:
  - the basis of each field in a row: `auto` to `0px`. For most fields that is all;
  - "Paste", "Clear" and "Add": their word 12 px to 18 px, and the button wider (Add 47 to 59 px, Paste 50 to 72 px);
  - the field beside such a button: narrower by the same room (the field to add a label 313 to 302 px, the key 254 to 210 px).
- **KS-NAME, ICON, STORE and ICON-2** left no difference: none of them touched `www/`.
- **Checks here:** `npm run front` EQUAL without a rule (318 states, 318 pictures, 64 cases); `npm run front -- plant` 27 found, 0 not found; `npm run check` 192 pass; `smoke`, `data`, `parts` and `release` green.
- **Not proved here:** a shortcut on a real phone.
- **Review:** 0 error, 0 should-fix, 2 minor, both about the records, both applied. The reader made the record again and got the same bytes. `docs/archive/2026-12-27-RA-8-review.md`.
- **Models:** one model for worker and reader; its name is in the attribution line of the commits.

## 26 Dec 2026 · ICON-2: ram keeps its own icon and name (items 51, 52, 53)

ICON-2 · 2026-12-26 · 23:08 to 23:26 UTC · 18 min

Pedro: "Ram is not kuro". ram stands alone, so what KS-NAME, ICON and STORE did on this evening is taken back. Their entries below stay as history.

- **As before (`3f96442`):** the icon of the grid with the empty slot and all its files, `docs/SPEC.md` section 11, the banner and the six store pictures, `media.toml`, `media.lock`, the script of the icon, the tests of the pictures, the listing and its title ("ram: one-day planner"), both APK labels and `appName`. `npm run store`, `tools/icon.svg` and the package `@fontsource/dm-sans` are gone.
- **What stays of the evening:** the records, and the test of the installed name in `test/repo.test.js`, which now holds "ram" and refuses "ks" and "kuro" in the release notes, the listing, the install guide and the README. Its two lines for the sentence "The name under the icon is …" went with that sentence.
- **Not changed at any time:** `www/`.
- **Review:** 0 error, 2 should-fix, 3 minor, all about the records, all applied. The reader compared the tree with `3f96442`: only the records and that one test differ. `docs/archive/2026-12-26-ICON-2-review.md`.

## 26 Dec 2026 · STORE: the pictures of Google Play in the look of the family (item 53)

STORE · 2026-12-26 · 22:44 to 23:01 UTC · 17 min

Asked by Pedro: "redo all of the Play Store icon sets and showcase images for all of the apps, take new screenshots, update the everything that's needed to match the fonts and colors". The same worker chat, pull request and reader as ICON; the time is that of both.

- **One command:** `npm run store` draws the icon and the banner, takes the six screens from the app as it is, frames them, copies them to `fastlane/` and writes `media.lock`. Two runs give the same bytes. It needs no other repo; the case shots still come from the media kit (`media.toml` says both).
- **Frame,** the same in all apps of the family: ground #1c1d1f, the caption in DM Sans 800, one circle, the app at 920x1520. `@fontsource/dm-sans` 6.0.0 is a new development package, for the script only; nothing of it goes into the app.
- **Order and captions,** best first: Today "Up to four slots", Plan "Plan tomorrow", Parked "Park the rest", the focus view "Three things each", a slot sheet "A sheet per slot", Settings "A daily baseline". Each one stands word for word in the texts of the listing (two begin there with a small letter), and a test holds that. The files have new numbers.
- **Example data:** one parked task named an app like one of Pedro's; it is now "Fix the date in the recipe app".
- **Banner:** the letters and one circle, 1024x500, no alpha.
- **Listing:** the words are unchanged; none names the old icon or look. "Seven fixed types" is not true since S7; it is not about the name or the look, so it waits for Pedro. **Tablets:** no pictures, for the kit had none.
- **Tests:** sizes, sides, shape and frame of each picture; smoke also proves that no item on Today is cut. The first try, at 400x660, cut two; the pictures are taken at 460x760.
- **One old check is narrower:** the ground of the icon is no longer the cream of the page, so `test/tokens.test.js` does not compare it; `test/kit.test.js` holds it as #1c1d1f.
- **Portfolio:** the six case shots show no icon and no store picture, so they stay.
- **Sheet:** `docs/archive/2026-12-26-STORE/pictures-before-after.png`.
- **Review:** 0 error, 2 should-fix, 4 minor. Applied: a test of the caption in each picture (before, a picture without one was green), and the four minors, all of text and of the caption test. Not applied: the sentence of the listing, above; this row may change only the name and the look there. `docs/archive/2026-12-26-ICON-STORE-review.md`.

## 26 Dec 2026 · ICON: the app icon is the word and one circle (item 52)

ICON · 2026-12-26 · 22:44 to 23:01 UTC · 17 min

Asked by Pedro: "I wanted a plain font with the circles. Go back to the first ones you drew. Those are the ones." One cloud worker chat, and one fresh reader agent that did not build it.

- **One source:** `tools/icon.svg`, the drawing as Pedro chose it; a test holds its hash. `npm run icon` (`tools/make_icon.py`) draws every file from it, in the sizes that were there: 20 launcher files, the background colour, the 512 icon, the two 1024 masters and the banner.
- **Square form:** the 512 icon and the old square launcher files. **Round form** (0.8, centred): the adaptive foreground, the themed icon and the old round files. In the adaptive layer the 96 units take 88 of the 108 dp, as in all apps of the family.
- **Not changed:** the look inside the page, the package name, the addresses, the database. The page has no icon file (`href="data:,"`), and it got none. The launch screen and the microphone of the shortcut "Capture" are not the icon of the app: they stay cream.
- **Gone:** the grid of four tiles, and the two variants that S6 rejected (`--rejected`); their pictures are in the archive.
- **Test:** `test/kit.test.js`, red before and green after: each file in its size, the letters and the circle in their places and colours, one shape in both layers, all of it inside the circle that every launcher shows.
- **Found on the way:** the fill of the picture library made the letters a little too thick, because it also fills what an edge only touches. The script now fills row by row; it agrees with the browser's own drawing of the same source.
- **The name, in the same pull request:** Pedro: "And it's all lowercase. It's always been lowercase." The installed name and the store title now say "ks ram": both APK labels, `appName`, `fastlane/`, `kit/play/listing.md`, `docs/INSTALL.md` and the release notes. One constant in `test/repo.test.js` holds all these places. "ks" stands nowhere else: not in the icon, the banner, a picture or a screen of the app. This part came after the review; the test was red before and green after.
- **Sheet:** `docs/archive/2026-12-26-ICON/icon-before-after.png`. Not proved here: a real phone.

## 26 Dec 2026 · KS-NAME: installed, the app is "KS RAM" (item 51)

KS-NAME · 2026-12-26 · 22:03 to 22:09 UTC · 6 min

Asked by Pedro: "All app names now carry KS before the name when installed standalone". KS stands for Kuro Suite. One cloud worker chat, and one fresh reader agent that did not build it.

- **Changed:** both labels in `strings.xml` (`app_name`, and `title_activity_main`, which is the one under the icon), `appName` in `capacitor.config.ts`, and the store title, now "KS RAM: one-day planner" (23 of 30 characters), in `fastlane/` and in `kit/play/listing.md`. `docs/INSTALL.md` says the new name.
- **Not changed:** the package name, the address of the shortcut, the database, the file names, the icons, the name inside the page, and the other texts of the listing.
- **Test:** one new case in `test/repo.test.js`, red before and green after. It holds the name in each place, and also what makes it the same app.
- **The web preview stays "ram".** It has no web manifest and no meta tag for a name, so a shortcut to it takes its name from the title of the tab. The record of the front proof holds the title and each named meta tag, and that record is made again in RA-8. **Ruling:** left for RA-8 — cost if wrong: one line.
- **Not proved here:** no APK was built and no phone was used. `npx cap sync android` on a copy keeps both labels and writes "KS RAM" into the config.
- **Review:** 0 error, 0 should-fix, 3 minor. Two are applied, both of text. The third stays: it asked for the name of the model here, and this row may put none in a file. The reader planted five faults, and the new test is red on each. `docs/archive/2026-12-26-KS-NAME-review.md`.
- **Models:** one model for worker and reader; its name is in the attribution line of the commits.

## 26 Dec 2026 · RA-49: Paste, Clear and Add are whole words in Settings (item 49)

RA-49 · 2026-12-26 · 20:10 to 20:29 UTC · 19 min

Asked by the conductor of Pedro's product pipeline. One cloud worker chat, and one fresh reader agent that did not build it.

- **Cause:** in a row of Settings the field asked for 100 % of the width, so the button beside it lost room. Its word got smaller, the button got narrower with it, and at 12 px the word was still cut. Tested one at a time at 414 px: the field begins at 0 (whole, 18 px); no limit of 45 % on the button (still cut); the words fitted again after the fonts (still cut).
- **Repair:** one value in `www/css/app.css`: `.row .field` begins at 0 and takes what the buttons leave. The buttons keep their kind, their size of word (18 px) and their padding. The field of the key and the fields to add a label are narrower by that room; no other row changes its size.
- **Test:** `wholeWords()` in `tools/smoke.js`: installed app and web preview, 360, 375, 393, 414 and 430 px, text at 1, 1.3 and 2 times. Red before (30 cases), green after. The larger text is played: each `--text-` size is multiplied. A real phone with larger text was not tried.
- **Pictures:** all twelve were made again with the media kit at the commit that `media.toml` names. `6-settings-play.png` (and its copy in `fastlane/`) and the case shot `settings-categories-case.png` are new; the other ten are the same bytes.
- **Front proof:** the meant differences are named in `test/front/known.json`, by place and by property. They are all in Settings; the 64 cases of behaviour are equal. After the merge: make the record again from that commit of `main`, and empty the file.
- **Left as it is:** at 2 times the text and 360 px, the field of the key is about 100 px wide, so its "Not set" is cut there. The key itself shows as dots.
- **No limit changed.** Sheet: `docs/archive/2026-12-26-RA-49/old-new.png`.
- **Review:** 0 error, 0 should-fix, 2 minor, both of text and both applied (`docs/NEXT.md`, `portfolio/notes.md`). The reader put the old value back: the same 30 cases are red. `docs/archive/2026-12-26-RA-49-review.md`.
- **Models:** one model for worker and reader; its name is in the attribution line of the commits.

## 26 Dec 2026 · PL-12: the pictures for Google Play, made again (items 47 and 48)

PL-12 · 2026-12-26 · 19:34 to 19:53 UTC · 19 min

Asked by the conductor of Pedro's product pipeline. One cloud worker chat, and one fresh reader agent that did not build it. Nothing in the app changes.

- **The look in the pictures was not old.** The media kit made all six again from the app of today, with the old example data: each one is the same as before, pixel for pixel. So are the six case shots. Control: a line of 3 px in place of 2 gives another picture. Nine files of the live site (page, styles, main scripts) equal `www/`.
- **Changed: the example baseline,** in `tools/play-fixture.json`. "water", "stretch", "read", "no screens" are now "plants", "tidy up", "read", "post". The old words were about health, and "water" is also a default of the app. In the same file, "Send the federation the team roster" is now "Book the hall for the spring workshop", and two descriptions that no picture shows name no karate: the old words followed Pedro's own coaching. So `1-today-play.png`, `5-parked-play.png` and `6-settings-play.png` are new, in `kit/play/` and `fastlane/`, with their three lines in `media.lock`. The other three are the same bytes. The icon, the feature graphic and the text of the listing are unchanged.
- **Test:** the fixture test in `test/s7.test.js` holds the new four words, and now refuses every default label of the app; before, "water" was allowed.
- **The data proof has its own input:** it read the backup in `tools/play-fixture.json`, so the new words made it red (labels in four places, no behaviour). The old file, byte for byte, is now `test/data/fixtures/backup.json`, and the proof reads that. Its record, its scenes and its rules are unchanged.
- **Item 47:** the plant "the ring of the keys is gone" names the selector that PL-8 wrote. `npm run front -- plant` stopped before; now 27 found, 0 not found.
- **Decided:** the case shots stay. They show "meds" and "water", but this row is the store's: item 50.
- **A fault of the app that a picture shows:** in Settings, "Paste", "Clear" and "Add" are cut to "P…", "C…" and "A…". Not repaired here: item 49.
- **The kit** was read from apcanario/toolkit at the commit that `media.toml` names; nothing was written there. No limit changed.
- **Sheet:** `docs/archive/2026-12-26-PL-12/old-new.png`.
- **Review:** 0 error, 2 should-fix, 2 minor. Both should-fix are applied (this line, and the sentence in picture 5), and minor 1 (item 49 names the case shot too). Minor 2 stays, as it is not new and looks meant: on Today the date almost touches the chips. The pictures were made again after the review, by the same commands. `docs/archive/2026-12-26-PL-12-review.md`.
- **Models:** Opus 5.6 (worker and reader).

## 26 Dec 2026 · RA-2: Pedro's answers go into the records, and ram is live on the web (items 12, 13 and 15)

RA-2 · 2026-12-26 · 19:10 to 19:26 UTC · 16 min

Asked by the conductor of Pedro's product pipeline. One cloud worker chat, and one fresh reader agent for the front record. Nothing in the app changes.

- **Item 12 (H3), closed.** Pedro on the full day, 22 December: "I think it works wonderfully". Its weak side: "it's one more step in the process. It's one more app". Both stand in the row and in `portfolio/notes.md`. He named no failure, so there is no row of fixes.
- **Status:** `portfolio/case.toml` goes from `building` to `live`, for the web. The store is not live. No sentence of the case changes.
- **Item 15 (H6), closed:** the account is verified, with no app in it yet. The answer does not name the trader status or "Create app". **Ruling:** the row closes, as the conductor asked, and that part stays open as one line in H9 (item 18), where the account is first used — cost if wrong: one line.
- **Item 13 (H4), stays open.** His yes of 24 December ("Good", "Right on", "Good") covers three texts. The row also asks for the captions, the decisions and the changes. `case.toml` says that he approved more lines, named in row PF9b of apcanario/portfolio, which this session cannot read; so this repo shows no answer on them, and the question is now only that.
- **Front record:** made again from `8810945`, the commit of `main` with the privacy link, as PL-8 left it to do. `known.json` is empty and `meant.txt` is gone. Before that: exactly the 11 cases of `meant.txt` changed in `behaviour.txt`, each equal letter for letter. After it: `npm run front` EQUAL in two runs (318 states, 318 pictures, 64 cases).
- **Found, not repaired:** `npm run front -- plant` stops, on `main` too, because one plant looks for a line of `app.css` that PL-8 changed. This row may change no code, so it is item 47. With that line right, on a copy: 27 found, 0 not found.
- **Not run:** `tools/check.py` of the portfolio; that repo is not in this session.
- **Review:** 0 error, 3 should-fix, 4 minor. The reader made the record again and got the same two files, byte for byte. The should-fix are applied (what is known about H4, the ruling on H6, the prompt in `docs/NEXT.md`), and minors 4 and 5. Minor 6 stays: an inbox item gets its done-when when it is sized. Minor 7 needs nothing: the two EQUAL runs were made here before the review, and the gate made a third. `docs/archive/2026-12-26-RA-2-review.md`.
- **Models:** Opus 5.6 (worker and reader).

## 26 Dec 2026 · PL-9: one signed bundle for Google Play, from `release.yml` alone (item 28)

PL-9 · 2026-12-26 · 18:49 to 19:03 UTC · 14 min

Asked by the conductor of Pedro's product pipeline. One cloud worker chat, and two fresh reader agents that did not build it. Nothing in the app changes.

- **Removed:** `.github/workflows/aab.yml`. Pedro allowed this change of a guarded file on 26 December. It gave each bundle its run number as versionCode (34 by now); `release.yml` gives 3000 for 0.2.0, and Google Play takes only a higher number than the last one. `apk.yml` and `release.yml` are unchanged.
- **Tests:** the case of `aab.yml` in `test/kit.test.js` is now two cases for `release.yml`, with each thing it protected: the four secrets, no bundle without them, an artifact and never a file of the release, the keystore deleted, no password on a command line or in a log, read-only rights. New: one workflow alone makes a bundle and reads the upload key, the versionCode comes from the version, the job with the key runs no code of the repo, and an unsigned bundle is red. 22 planted faults, all found; one of them puts `aab.yml` back. No limit changed.
- **Texts:** `kit/play/checklist.md`, H7 (item 16), H9 (item 18), `docs/SPEC.md` section 14, `README.md` and `docs/NEXT.md` name `release.yml`. H7 has no "Run workflow" any more. H9 says where the bundle is.
- **`release.yml`, read line by line:** it makes a signed bundle for a first upload by hand. The merge of a release pull request builds it with no key, another job signs it and checks the signature, and the run keeps `release-aab` for 30 days. With a secret missing, the release is made with no bundle; with a wrong value, `release-sign` is red and nothing is published. The unsigned bundle is kept for one day: later than that, run all jobs again, not only the failed ones.
- **Proved here:** `release.py plan` gives 3000 for 0.2.0, and the build line stamps it and syncs `www/` into `android/`. The exact text of the signing step ran on a stand-in file with a throwaway key: right secrets sign it; a wrong password, a wrong alias and an unsigned file end red; no keystore stays and no password is in the log.
- **Not proved; only a real release can:** the four real secrets, the whole run on GitHub, and that Google Play takes the file. `bundleRelease` has no run on record in this repo either (all 34 runs of `aab.yml` skipped it): it was tried here two times, and Maven Central refused the downloads (429).
- **Cost of the change:** no workflow can be started by hand to try the four secrets before a release. `aab.yml` also ran `npm run check` before it built; `release.yml` does not, so the checks of the release pull request must be green before its merge.
- **Left:** a comment in `.agent/profile.toml` (line 28, `code_base`) names `aab.yml`. This row may not change `.agent/`.
- **Review:** 0 error, 5 should-fix, 5 minor, all applied: three holes in the new tests, and which run has the bundle. `docs/archive/2026-12-26-PL-9-review.md`. A second fresh reader read the final diff: 0 error, 1 should-fix, 1 minor, both of text (`docs/NEXT.md`, H7), both applied.
- **Models:** Opus 5.6 (worker and readers).

## 26 Dec 2026 · PL-7, PL-8: the contact address and the privacy link, for Google Play (H8; items 17 and 22)

PL-7, PL-8 · 2026-12-26 · 17:36 to 17:49 UTC · 13 min

Asked by the conductor of Pedro's product pipeline. One cloud worker chat, and one fresh reader agent that did not build it.

- **PL-7.** The public support address that H8 names stands in `kit/play/listing.md` and `kit/play/privacy-policy.md` in place of "Contact: to be added."; `npm run privacy` made `www/privacy.html` again. The `fastlane/` listing has no contact line. No other sentence of the two changed. The checklist for Play Console says where the address and the link are; its boxes stay open for the day of the submission.
- **PL-8.** Settings, under the version: one link, "Privacy policy", to https://apcanario.github.io/ram/privacy.html. It has the look of the text buttons that Settings has. SPEC 10 says so.
- **Decided:** the whole address, also in the APK, and not the copy of the page inside the app: it is the page that Google reads, and the newest one. On the web it opens a new tab, so Settings stays open. In the APK, Capacitor gives an address of another host to the phone's browser (`Bridge.launchIntent`, read in 8.6.3).
- **Rejected:** a section "Privacy" of its own, and a plugin for a browser inside the app: more than one link needs.
- **Tests:** `npm run check` holds the address equal to the one of the listing, and the config free of a setting that would keep it in the app. `npm run smoke`, as web and as APK: one link, 44 px, a tap and Enter open it, Tab comes to it and shows it, Settings stays open.
- **Meant difference:** Settings alone, 49 of 318 states and 11 of 64 cases: the link, its block 44 px higher, and the rest of the sheet moved by the scroll. `test/front/known.json` names it, and `record/meant.txt` holds the cases. Picture: `docs/archive/2026-12-26-PL-8/settings-390.png`.
- **Not proved:** the tap in a real APK. It is in `docs/NEXT.md` for Pedro's phone.
- **Seen and not changed:** two lines of the policy, in `docs/NEXT.md`.
- **Review:** 0 error, 2 should-fix, 3 minor. Both should-fix are applied (narrower rules in `known.json`; the old SPEC is in the archive), and minors 1 and 2. Minor 3 stays: `app.css` keeps `?v=2`, for with the old file from a cache, ten minutes at most, the link works and is only less high. `docs/archive/2026-12-26-PL-8-review.md`.
- **Models:** Opus 5.6 (worker and reader).

## 25 Dec 2026 · RAM-7b: the newest parts of the library, two fingers with any start, and a held key (restructure row; items 46, 43, 11, 16, 18)

Asked by the restructure run's conductor, on the branch of RAM-7, whose first pull request is merged; so this entry has a "b". One cloud worker chat, and one fresh reader agent that did not build it. No word, no look and no stored data changes.

- **The library** is taken again from `main` of `apcanario/toolkit` at `391e8a9`, with the locks. New code for ram is in `core.js`, `edit-list.js`, `sheet.js` and the new file `strokes.js`. The storage engine and `lib.css` are the same bytes.
- **`noThrow()` has moved** from `core.js` to `strokes.js`, and `www/js/app.js` takes it from there. The old line, `core.noThrow?.()`, would not have stopped ram: the repair of the swipe would have gone, and nothing would have said it. `entry()` has moved too; ram does not use it.
- **Two fingers to the side on a message, with any start** (item 46). When their first px went up, down or diagonal, the next tap was lost. Real touches in Chromium, four starts, 20 taps each: 0 to 2 of 20 gave a click on `main`, all 20 do now.
- **A held key in Lists** (item 43). A key was down when the window lost the focus, and its way up never came: the next click of a screen reader did nothing. It counts now. A held Enter on × removes one label, as before.
- **An old `core.js` in a cache would have stopped the web preview,** for ten minutes after the deploy: the new `sheet.js` asks it for a name that it does not have (`isSeen`). `index.html` now gives `core.js` a new address for each file that imports it (an import map, `?v=2`). **What stays:** when the page itself also comes out of the cache, it has no such map; then ram can fail to start, and one reload repairs it. A browser with no import maps is as before. The APK has no such cache.
- **A meant difference, which nobody can see:** when two fingers go up or down on a message, their first px is now held until the way is known. Measured, 10 strokes for each of four ways: two fingers scroll the page by 0 px, on `main` and now; one finger scrolls it as before, and nothing of it is held. The case that asked for no held px at all asks now that only the first step may be held.
- **The look and the data:** `npm run front` is EQUAL (318 states with their pictures, 64 cases), with no exception named, so there is no old and new picture to show. `npm run data` is EQUAL (31 scenes, 17 with the old and the new code on one database, both ways, invented data): notes that an older version saved open as before.
- **The type check** reads the library too, and found one line in `core.js`: a `reset` event has no form there, for TypeScript. `test/types/reset.d.ts` says that it has one, which is what the browser does. No file and no error is taken out of the check.
- **The weight:** one more request (`strokes.js`), and all scripts with the page are 85.5 → 85.7 KB with gzip.
- **Tests:** five cases are new in `npm run parts`, all red on the code of `main`; the case of an old `core.js` is written again for the new way. Two planted faults are new, and those of `noThrow` name their new file. All 11 that this row touches are found.
- **The chance red** "finger: a quick stroke on the toast …" (item 44): 24 runs with the test from before RAM-11 and 24 from after it, side by side, 1,440 taps: none lost. So its cause is still not known, and the item stays open.
- **Pedro's answers, on cards, 21:49 UTC.** "Do your voice notes in ram land in the right place?": "Yes, they are sorted". Item 11 is done. "Does an app go on Google Play now?": "rlx first". Items 16 and 18 wait for that and ask him nothing until then. Item 17 (contact and privacy link) still asks him: his answer was not taken for it.
- **Not repaired, there before:** two fingers up or down on a message still take the next tap away (0 to 2 of 10 give a click, on `main` and now).
- **An open drawer,** which the toolkit names for its apps, does not concern ram: it has no drawer.
- **Review** (one fresh reader, `docs/archive/2026-12-25-RAM-7b-review.md`): no error, no should-fix, three minor. Repaired: a number here, and a test now ties the number behind `core.js?v=` to the bytes of the file. The third, item 17 above, is a question for Pedro.
- **Not verified:** a real phone, a screen reader in use, Safari, Firefox, a browser with no import maps.

## 25 Dec 2026 · RAM-11: two fingers on a message (restructure row; items 41, 45)

Asked by the restructure run's conductor. One cloud worker chat, and one fresh reader agent that did not build it. No word, no look and no stored data changes.

- **The library** is taken again from `main` of `apcanario/toolkit` at `82ddcaf`, with the locks. For ram one file of code is new, `core.js`. Three guides have more words, which the app never loads. The other parts, `lib.css` and the storage engine are the same bytes as before.
- **The lost tap is gone for two fingers that begin to the side, and only for them.** Two fingers that go to the side on a message took the next tap on any button. Real touches in Chromium, 20 taps in each case: none to one of them gave a click on `main`, and all 20 do now. The cases: two fingers to the one side and to the other, two that begin a little tilted, two that come back, a second finger that joins a stroke, and two on the sentence of a full phone, in Settings.
- **Two fingers that rest on a message do not put it away** (item 45). The second finger was measured from the place of the other one, so two fingers 90 px apart put a message away with no stroke, and the Undo of a deleted note was gone. `swipeable()` in `www/js/app.js` follows the finger that came first now. Two fingers that go more than 80 px still put it away, and one finger does what it did.
- **An instrument of the tests was wrong, and is repaired.** `glass` in `test/parts/parts.mjs` stopped each click that it counted before ram heard it. A message lets touches through until the tap beside it is over, so from the second round on, the strokes of the "finger: …" cases began on the page behind the message. In the app the click arrives, so a person does not have this. The click is counted after the app now, and the cases check that each stroke begins on the message. With two test runs at once, 13 of 960 taps after two fingers were lost before that, and 0 of 960 after it. It can also be the cause of the chance red of `backlog/44`; that one was not seen here, so the item stays open. The numbers of this entry are of the repaired instrument.
- **The look:** the update of the library also changed the size of the controls in some of its looks. ram takes no look of the library, and `lib.css` did not change. `npm run front` is EQUAL (318 states with their pictures, 64 cases), `known.json` stays empty, and no record is made again. So there is no old and new picture to show.
- **The data:** `npm run data` is EQUAL (31 scenes, 17 of them with the old and the new code on one database, both ways, invented data).
- **The weight:** `core.js` is 13,592 → 13,098 bytes (5,080 → 5,058 with gzip). No page has one more request, and none is heavier.
- **Tests:** seven cases are new in `npm run parts`; all seven are red on the code of `main` (two of them because the message goes away there, item 45). Three new planted faults, all found; two cases find the first one. Two old planted faults named a line of `core.js` that is written in another way now: the fault is the same, on the new line. The engine's own test did not change; its lock names the new commit.
- **Not repaired, there before:**
  - two fingers to the side whose first px is not mostly to the side, as (1,-1) or (3,-4): 0 to 2 of 20 taps give a click, on `main` and now. The repair of the library asks for a start to the side. It belongs there (`backlog/46`). How often a hand begins so is not known;
  - two fingers up or down on a message still take the next tap (20 of 20 on `main`, 20 of 20 now); the library leaves that way to the browser on purpose;
  - the planted fault "a stroke that comes back takes the next tap away" is found only in some runs: 5 of 8 on `main`, 6 of 8 now.
- **For ten minutes after the deploy** a cache can hold the old `core.js`: two fingers then behave as before. Nothing else is different.
- **Item 43** waits for the next library: `edit-list.js` is the same.
- **Review** (one fresh reader, `docs/archive/2026-12-25-RAM-11-review.md`): no error, one should-fix, three minor. The should-fix: these records said that the tap of two fingers was repaired, with no word of the start that is not. They say it now. Two minor are repaired; the third, two planted faults that are one, is written above. It looked again after item 45: no error, one should-fix (a lost tap was reported as a wrong start of the stroke) and two minor on words here; all repaired.
- **Not verified:** a real phone, Safari, Firefox.

## 25 Dec 2026 · RAM-10: the record of the front is made again (restructure row)

Asked by the restructure run's conductor. One cloud worker chat, no other agent: no code of the app changes, and a person notices nothing.

- **Why:** RAM-9 is on `main`, so its one meant difference belongs in the record and no more in a list of exceptions (`docs/PROCESS.md`, "Meant differences").
- **What:** `test/front/known.json` is empty, `test/front/record/meant.txt` is deleted, and the record is made from `3c0ca6f`, the commit of `main` with RAM-9.
- **`meant.txt` was read first.** Against the old record it had four lines more, in two cases, and none less: the row of words that are not stored yet comes, and goes ("capture: typed, and no place for it", "settings: a category, new"). RAM-9 meant all four. The new record has both cases letter for letter.
- **Nothing else moved in the record:** the other 62 cases and all 318 states, with their pictures, are the same as before.
- **One planted fault was out of date, and is repaired:** "words are lost when the app is put away" looked for a line of `app.js` that RAM-9 had changed. `npm run front -- plant` stopped there with an error, and called the faults after it "found" only because its browser was closed. The fault is the same, on the line as it is now (`test/front/plants.mjs`). The planted faults are not part of the check of a pull request, so nobody was told.
- **Proved:** `npm run front` EQUAL in two runs, with no state opened again; the 27 planted faults are found, each by a difference of its own; the app from before RAM-9 (`b959491`) is DIFFERENT now, in those lines.
- **A chance red on GitHub, cause unknown** (`backlog/44`): "finger: a quick stroke on the toast does not take the next tap away" lost 1 of 30 taps in the first run of the gate at `4807fed`. The re-run was green, and 2,400 taps here lost none. The app and that test are equal to `main`.
- **Not verified:** a real phone, Safari, Firefox. No fresh reader: the record is compared by a script, and no code is there to read.

## 25 Dec 2026 · RAM-9: a tap under a message, words that the phone ended, and two tabs (restructure row; items 42, 32, 31, 43)

Asked by the restructure run's conductor. One cloud worker chat, and one fresh reader agent that did not build it. No new word and no new look. Each case below was red on the code of `main` first.

- **A message under a finger** (item 42). The finger is down on the mic bar, a message comes in there, the finger goes up: the tap landed on the message, also on its select. Now it is the bar's. The way of the library's `toast.js` (the message lets the tap through) is in it, and was not enough: in ram the bar moves up when a message comes in, so the finger was over nothing. The page now moves when the tap is over. The same for a message that times out, and for a mouse.
- **Words that are not stored yet** (item 32): a note in the capture sheet, typed or heard; an open Edit; a label or a category in Settings that is not added. They are written 0.4 s after a letter at the latest, and at once when the app goes to the back. The tests kill the page and open it again.
  - **How they come back:** the note is in its sheet, the Edit of an item is open, a label is in its field.
  - **Ruling:** the Edit of a parked note does not open by itself; its words wait in its Edit — rule 2, a parked title is shown to nobody who did not ask — cost if wrong: one line.
  - **Ruling:** a new category counts too, although the item does not name it — the same fault in the same block — cost if wrong: one line.
  - **The data:** one more row in `meta`, no new version of the database, in no backup and no export. A note is written to that row with its id before it is stored, and one whose id is stored does not come back: it is there one time, whenever the phone ends the app. Old and new code read each other's database: `npm run data` EQUAL (31 scenes), and the code of `main` was tried on a database with such a row: it passes over it, and the words come back after that. A write that is cut off leaves the old row and the notes as they were.
  - **A full disk** keeps the words from before and says nothing: the newer words are on the screen, and there is no sentence for it.
- **Two tabs** (item 31). A list of labels was written whole, and a tick turned over what was there. Now a list takes what each tab changed, and a tick writes what the person saw. A new name counts more than a removal by a tab that did not see it. **What stays:** when both change the words of the same label or item, the later words stay; one line can hold one of them.
- **A held key in Lists** (item 43): measured, and nothing of it is ram's own. What the library needs is written in `backlog/43`, which stays open.
- **Old files in a cache** (ten minutes after the deploy, web preview only): an old `rules.js` or `store.js` beside the new files does not stop the app; two cases.
- **Tests:** 24 new cases in `npm run parts` that a finger or a kill of the page drives, 5 in `npm run check`, planted faults for each part. **Changed in the instruments:** a full disk that lets the first write pass (`__skip`) and a write that is cut (`__cut`) do not count the row of these words, or the case would hang on how fast the machine types; `still.js` writes the row without its random name. `test/front/known.json` names one meant difference, that row in two cases; no screen and no picture differs.
- **Review** (one fresh reader, `docs/archive/2026-12-25-RAM-9-review.md`): one error, two should-fix, four minor. The error: a note that was parked right after its last letter, with the app put to the back in the same moment, was stored and came back in the sheet too. It, the two should-fix and three minor are repaired; the fourth minor is on `main` too.
- **After the first run on GitHub:** nine cases were red there and green here. A page that is killed can hold its lock for some time after the new page has opened, and ram asked for the lock one time only: the words then came at the next start and not at this one. Shown here with an old page that dies 1.8 s late. Now ram waits up to 5 s for the end of such a page, and does not stop the start for it. A page that lives says so and keeps its words. One case and three planted faults. The test that kills a page waits until its lock is free, and no more for a fixed time. The reader has not seen this part.
- **Seen, there before:** the planted fault "a stroke that comes back takes the next tap away" is sometimes not found, for it loses no tap in some runs: 2 of 8 with the code of `main`, 2 of 8 here. The planted faults are not part of the check of a pull request.
- **Not verified:** a real phone (also what Android does with the timers of an app at the back), Safari, Firefox.

## 25 Dec 2026 · RAM-8: the storage engine and the list of labels come from the library (restructure row; items 33, 40)

Asked by the restructure run's conductor. One cloud worker chat, and one fresh reader agent that did not build it. No word, no look and no stored data changes.

- **Source:** `apcanario/toolkit` at `fd3a7d7`, taken with its `ui/take.py`. That commit is not on `main` of the toolkit yet; it comes there with its pull request 96, so ram's merge waits for that one.
- **The storage engine** (item 33) is in `www/engines/` with the lock. It has the four repairs that ram made in its own copy. Against that copy one line of code is different, for the type check of the toolkit, and two comments; the line does the same.
- **No data is lost, and this is how it is known** (`npm run data`, Chromium, invented data):
  - 31 scenes are equal to the record. In 17 of them one code writes and the other reads, both ways: the new one, and the one of the record (`603567c`). They hold databases of version 1 and 2, also odd ones, and each method of the store.
  - The same with the code of `main` as it is today (`b959491`) in the place of the record, in a copy of the repo: its record is the same, and the 31 scenes are equal.
  - A write that is cut off leaves the old data whole: a fault in the code, the browser ends it, the browser is killed, the disk is full, in a write, an import and an upgrade. 25 planted faults, all found.
- **The list of labels** (item 40): the list was drawn between the finger down and the finger up, and the tap on Add landed on × of the new row, so that label was deleted. A press counts now only for the control on which it began. So a tap on Add under which the list grows does nothing: the next word stays in the field, and one more tap adds it. One new case with a finger is red on the code of `main`; the same with a mouse was green there too. One planted fault, found.
- **The sheets** (`sheet.js`): three repairs for old browsers (Chrome before 105, Safari before 17.4). In a new browser nothing is different. `core.js`: one comment.
- **`toast.js` of the library is not taken:** ram has a message of its own and loads no such file. The fault that was repaired there is in ram's message too: it takes the tap of a finger that is down where it comes in. It was there before, and the repair is one of ram's own code, so it is `backlog/42`, not this row.
- **Two fingers on a message** (item 41): the library does not have that repair yet.
- **Tests:** ram keeps the engine's own test. `docs/plans/ram-1/engines/` moves to `test/engines/`, with the newer test of the toolkit (18 cases, before 15), and it runs on the file that the app loads. **Ruling:** the patch that the toolkit wrote for ram (`docs/plans/en6/ram.patch`) deletes that test here; ram does not — no test goes away — cost if wrong: three files to copy with each new engine, and a test is red when they are forgotten. The test "the copy is its source" is now "as it came": it compares with the lock, as for `www/lib/`.
- **The front:** EQUAL (318 states, 64 cases). `known.json` stays empty and no record is made again.
- **Not changed, for it is guarded:** the line of `docs/plans/ram-1/engines/` in `.agent/gate.toml` starts nothing any more.
- **Not verified:** a real phone, and Safari.
- **Review** (one fresh reader, `docs/archive/2026-12-25-RAM-8-review.md`): no error, no should-fix, four minor. Three are repaired; the fourth, a held key whose end never comes, belongs in the library (`backlog/43`).

## 25 Dec 2026 · RAM-7: the repaired `core.js`, and a message that goes under the finger (restructure row; items 35, 36)

Asked by the restructure run's conductor. One cloud worker chat, and one fresh reader agent that did not build it. No word, no look and no stored data changes.

- **The library** is taken again from `apcanario/toolkit` at `da3b95a`, with the lock. New for ram is `noThrow(part, what, side)` in `core.js`. The rest of the update (one rule of CSS for a search field, words in five contracts and guides, a shared piece for form fields) does nothing in ram.
- **`swipeable()`** calls `noThrow(box, ".toast", true)`. ram's own `touchmove` line, `data-sideways` and the lines that measured the first 5 px are gone (item 35).
- **Three taps that were lost, and count now.** Real touches in Chromium, taps with no click, `main` → now:
  - a quick stroke to the side that begins a little up or down: 14 and 11 of 20 → 0. Nobody had seen this one;
  - a message that times out under the finger, before or in the middle of the stroke: 10 and 9 of 10 → 0 (item 36);
  - a message that gives its place to the next one in the middle of the stroke: 7 of 10 → 0 (item 36).
- **Meant differences:** those taps. The proof of the front is EQUAL (318 states, 64 cases): `known.json` stays empty and no record is made again.
- **Not meant, and worse than before: two fingers to the side on a message** take the next tap away: 0 of 20 taps on `main`, 20 of 20 now. The same when a second finger joins the stroke. A second tap works and nothing is lost. The library leaves two fingers to the browser on purpose, for a pinch; the repair belongs there (`backlog/41`).
- **For ten minutes after the deploy** a cache can hold the old `core.js` beside the new `app.js`. A stroke up or down that begins on a message then does not reach the browser, and a stroke that comes back loses the next tap, until the cache is over. The app starts and nothing is lost. **Ruling:** no code for it — ten minutes, on one band of the screen, in the web preview only — cost if wrong: an address of its own for `core.js`.
- **Tests:** six cases are new in `npm run parts`. Five are red on the code of `main`; the sixth, a stroke that begins with a tremble, was green there too. Three planted faults of the toast named lines that are gone, so they are written again, a fourth is now a fault of `core.js`, and two are new.
- **Review** (one fresh reader, `docs/archive/2026-12-25-RAM-7-review.md`): no error, one should-fix, two minor. The should-fix is the two fingers: written here and in `backlog/41`, not repaired, for `www/lib/` is not edited in ram. The two minor are repaired.

## 25 Dec 2026 · RAM-6: faster, `www/parts/` gone, and tests that were red on some days (restructure row; items 34, 38, 39)

Asked by the restructure run's conductor for the night. One cloud worker chat, and one fresh reader agent that did not build it. No word, no look and no stored data changes.

- **Today with a long history.** "‹" asks for the nearest earlier day with a plan, and Today asks at each drawing. It read every stored day for that. It reads back from the date and stops there now. A year of full days: 54 → 6 ms for the question, 88 → 31 ms for a whole drawing. After 30 days with no plan it reads the whole list, as before (a year with no plan at all: 38 → 46 ms).
- **First load.** `app.js` needs 18 more scripts, and the browser found them in three steps, one after the other. A few lines at the end of `index.html` ask for all of them at once (`modulepreload`). To the first use, with 60 ms for each answer: 475 → 409 ms; on a slow line (1.6 Mbit/s, 150 ms): 1392 → 1148 ms. The first paint comes when it came before. With no way to go, as in the APK: no clear difference. Requests 25 and 124 KB, as before.
- **Ruling:** the lines stand at the end of the page and not as links in its head — as links they are faster on a quick line (422 ms), but on a slow one the first paint comes later (604 → 772 ms), and a person sees that — cost if wrong: about 30 ms on a quick line.
- **Not changed, because it is fast:** a tap on an item is on the screen after about 10 ms, Plan after 20 ms. The check of a pull request took 2.6 and 3.1 min in its last two runs; the target is 5.
- **`www/parts/` is gone** (item 34). The site has had the new files since 24 Dec, 21:52 UTC, and a cache holds a file for ten minutes (`max-age=600`, looked up). The tests of the six files went with them: one in `test/lib.test.js`, two cases in `test/parts/parts.mjs`, one planted fault in `test/parts/full.mjs`.
- **Tests that hung on the day of the week, repaired** (item 38). On a Friday and a Saturday tomorrow is a weekend day, and seven cases of Plan in `npm run smoke` and one in `npm run parts` were red: no pull request could be merged. The cases of Plan have the clock of a Monday now, as those of Today have. New: Saturday has Personal alone, and the chip Weekday keeps it in its place. Another case found its planted fault only on a Thursday ("the board shows one day and writes another"); it reads the date before the tap now. Tried on each of the seven days.
- **A test that could fail by chance:** "lists: … on a slow disk" waited a fixed time before one more tap on Add. It holds the write now, taps, and lets go. It fails when the library does not hold a second tap back.
- **Found, not repaired:** that same chance is a fault of the app. The list is drawn while a finger is on Add, and the click lands on × of the new row: that label is deleted (Undo shows). `backlog/40`: the repair changes what a finger does.
- **Review** (one fresh reader, `docs/archive/2026-12-25-RAM-6-review.md`): no error, two should-fix, two minor, all repaired: the first paint (above); the new test of the history did not see if a deleted category was forgotten; a wrong number here; a loop in smoke with no end.
- **Prepared, not begun:** items 35 and 36, and item 33 after them (`docs/NEXT.md`).

## 24 Dec 2026 · RAM-5, after the merge: a message that a mouse lets go (restructure row, item 37)

- **Web preview, with a mouse:** a message that was dragged and let go outside of itself followed the mouse, and the first click on its Undo missed. It stands in its place now, and the first click counts. One case, red before, and one planted fault. No word and no look changes.
- **Items 35 and 36 wait for the library.** Its next `noThrow` does both; tried in a copy of ram, all cases green. ram takes files only from `main` of the toolkit, and to write the same here now would be work for the bin. What to do then stands in the two items.
- No separate reviewer: one line of code.

## 24 Dec 2026 · RAM-5: the parts come from the library with the lock (restructure row)

- **Record of the front:** made again from `58906a9` (`main` with RAM-4 whole). `known.json` is empty and `meant.txt` is gone: the check reads an empty `meant.txt` as a difference, so the file goes away and is not only emptied (`docs/PROCESS.md`).
- **Parts:** `edit-list`, `fit`, `grouped-list`, `long-press`, `pager`, `sheet`, `tabs` and `tick-row` are in `www/lib/`, from `apcanario/toolkit` at `81103dd`, with their contracts and guides (38 KB that the app never loads). The code in `www/parts/` is gone, with the test that compared it; six files of one line stay there for old scripts (below).
- **One meant change of behaviour:** words that were up to half a pixel too wide for their place were cut with three dots; they get 1 px smaller now (`fit.js`). No picture of the 318 states changes by it. The reader found one real word: "Copy export", at 320 and 393 px wide.
- **The toast, the one thing in ram that follows a finger:** a quick stroke on it to the side took the next tap away, on any button of the page. Measured with real touches in Chromium: with 12 ms between two touches 25 to 30 of 30 taps were lost, on the page and in a sheet; now 0 (`noThrow` of `core.js`). A stroke up or down stays with the browser, as before. One line of ram's own does it for a stroke that comes back to where it began, which `noThrow` lets go; until that is repaired in the library the line covers the call too, so no test sees if the call alone is gone (`backlog/35`).
- **A note was lost although Undo was tapped, repaired (there before this row):** when a message timed out under a finger, the toast still held that finger. The next tap on Undo was then taken for a swipe, and the deleted note was gone. The toast lets go now when its message goes; the next message also no longer stands beside its place.
- **Old files in a cache:** a script from before, held for ten minutes, asks for `www/parts/` and would not start without it. Six files of one line there send it to `www/lib/`; they go later (`backlog/34`). A `core.js` from before, which has no `noThrow`, does not stop the app.
- **Proofs:** eleven cases are new in `npm run parts` and eight planted faults; the whole plant run finds 91 of 91.
- **Review** (one fresh reader, `docs/archive/2026-12-24-RAM-5-review.md`): two errors, two should-fix, three minor. All are repaired but one minor, which was there before (`backlog/36`). It looked at the repairs again: they hold; two planted faults could no longer be found and were changed, and one more old minor went to `backlog/37`. It did random walks, old and new files in a cache, and 100 pairs of touches: no other loss.
- **Test changed:** "each script and style of www/ is reached from a page" allowed no other file. It now asks for exactly the six files of `www/parts/` beside them, until `backlog/34`.
- **Ruling:** `www/parts/` stays as six lines, against the plan "it goes" — an app that does not start is worse than six lines — cost if wrong: one commit.
- **The storage engine is not taken.** The toolkit has it as it was before RAM-4: `backlog/33-take-the-storage-engine-from-the-toolkit-with-th.md` says what is missing there. `www/engines/storage.js` is not changed.
- **A test that could fail by chance:** "an Undo of a place is not offered when the note has moved since" looked at the sentence while the write was still on its way. With a write of 4 to 50 ms it fails on the code of `main` too. It now waits until the sentence goes by itself, which is what ram promises.

## 24 Dec 2026 · RAM-4, third part: a failed open says what to do; a label comes back to a changed list (restructure row)

Pedro's answers to questions 1 and 3 of `docs/archive/2026-12-24-RAM-4-review.md`, passed on by the restructure run's conductor. One cloud worker chat, no separate reviewer.

- **Both records** are made again from `603567c` (`main` with the first two parts), and the lists of meant differences were emptied first.
- **A failed open** has one sentence for each reason, word for word as Pedro chose them: another tab, an old page, any other (SPEC 5). The words of the browser are kept in the attribute `data-why`, not on the screen.
- **Undo of a label** brings it back also when the list has changed since, in its place; the other change stays. The same label is not there two times. SPEC 10 said "unless it has changed since". No new words.
- **Tests changed.** One line of `test/s7.test.js` held the old rule of the label, and holds the new one now.
- **Proofs.** Four cases are new (one for each reason, one for the label) and four planted faults, all found. `npm run front`: the one state and the one case of the failed open are meant (`test/front/known.json`).
- **All eight named faults are repaired.** No question of RAM-4 is open.

## 24 Dec 2026 · RAM-4, second part: an Undo with no place loses nothing (restructure row)

Pedro's answer to question 2 of `docs/archive/2026-12-24-RAM-4-review.md`, passed on by the restructure run's conductor. One cloud worker chat, no separate reviewer.

- **Undo with no place.** The slot is full again, or has left the day: typed words and chips go to Unfiltered, a note goes to parked under its category, also a ticked one (it is to do again). It is one write, so a full disk leaves neither half.
- **The toast says it,** 6 seconds: "The slot is full. It's in Parked.", "The slot is gone. It's in Parked.", and "It's in Parked." for a chip that is there again and had words of its own.
- **Tests changed.** Two lines of `test/s7.test.js` held that such an Undo gives nothing back; they hold the new rule now.
- **Proofs.** One test and two cases are new, and three planted faults, all found.
- **Stored data.** No new field: the words become a note as one that is typed in the capture sheet of the web preview. Old code reads it.
- **Open.** Questions 1 and 3 wait for Pedro.
- **Ruling:** a note goes under its category and not to Unfiltered — SPEC 5 sends a note that leaves its day there — cost if wrong: one line.

## 24 Dec 2026 · A full check runs all five test groups (no app change)

- `.agent/profile.toml`: `commands.full` has `data`, `front` and `parts` too. Pedro approved the line.

## 24 Dec 2026 · RAM-4: the named faults are repaired (restructure row, not a row of this backlog)

Asked by the restructure run's conductor. One cloud worker chat, and one fresh reader agent that did not build it. Prompt: `docs/archive/2026-12-24-prompt-RAM-4.md`.

- **First,** the record of `npm run front` is made again from `184c77c` (`main` with RAM-3); `known.json` and `meant.txt` were emptied.
- **Data, five faults repaired** (`test/data/known.md` has the table). An open that was given up closes its connection; a third tab that waits gets the message of the second one; a tab lets go when a later version of ram opens the database; a backup with the same task twice is refused ("a task twice", as "a date twice" before); the reason of the browser is kept.
- **Undo** brings a deleted item back to a day that has changed since, among what is there now (SPEC 5). A pulled task that finds no place goes to parked; before, it could be hidden on a day until the next morning.
- **The sentence of a full phone** goes when each change that was refused is stored after all, and stays when only another one is. A note that is stored and cannot be filed says "Saved · files when online" (the toast of 8.5) and no longer "This change isn't saved." The web preview stores and files a note in one write, because it never sends one again.
- **Review** (a fresh agent planned three days by touch and tried to lose a word): 16 findings, five of them made by this row. Repaired: 1 to 6, 9, 10, 12, 13, and a part of 11 and 16. What a person can notice: the toast stands above Edit and Delete (its Undo lay on Delete, and a tap took a new note away); words that a full disk refused stay in a field when their slot has filled since; Save in Edit also works when midnight came. The table: `docs/archive/2026-12-24-RAM-4-review.md`.
- **Not repaired:** the words of a failed open, and an Undo that finds no place or a changed list and says nothing. They need new words or a new rule: three questions for Pedro, in the same file.
- **Stored data.** No version, store, field or upgrade step changed. Old and new code read each other's databases, both ways (17 scenes of `npm run data`).
- **Proofs.** The proof of the data can name a meant difference now (`test/data/known.json`, `meant/`), as the one of the front does. Each repair has a planted fault that its case finds; the cases of the named faults were also run on the code of `184c77c`, and were red. `npm run check` 178 pass; `smoke` 501 checks; `data` 31 scenes, 25 planted faults; `front` 318 states and pictures as before, 64 cases of which one is meant, 27 planted faults (one of them had found no place since RAM-3, repaired); `parts` 95 cases, 76 planted faults.
- **Board.** No open item fits: 19 to 22 need a decision of Pedro, 28 is a change of `.github/`. Two new ones in the inbox: 31 (two tabs) and 32 (words that are not parked yet, when the phone ends the app).
- **Ruling:** the sentence goes by itself although RAM-3 let it stay until it is put away — after the save it is false — cost if wrong: one line.
- **Ruling:** the toast above Edit and Delete follows the rule that a toast covers nothing (8.4) — cost if wrong: one expression.
- **Ruling:** the Undo that brings the item back is no new behaviour but SPEC 5 ("puts back exactly what the delete removed") — cost if wrong: one function.

## 24 Dec 2026 · RAM-3: the app says when the phone is full; the gate's parts; the case text (restructure row; board item 30)

Asked by the restructure run's conductor; Pedro said yes to each point on 24 December. One cloud worker chat, and one fresh reader agent that did not build it.

- **A refused write is said.** A note: "Your phone is full. This note isn't saved.", with its words in the sheet. A tick, a move or an edit: "Your phone is full. This change isn't saved." In the toast, as an alert for a screen reader, until it is put away (a tap, a swipe, Escape). `store.js` reports each refused write, so no place can forget it. SPEC 8.4.
- **Repaired beside it,** because the sentence would be false or a word lost: a full disk makes the browser close the database, and no write worked until a new start (it is opened again now); the app did not start on a new day with a full disk; a refused Undo was gone; a refused "Move to" stayed on the screen; a key that was not cleared went from its field; a refused step in Plan left another date than the board shows.
- **Gate.** `data`, `front` and `parts` are parts of `[smoke]`, and `npm run smoke` is `tools/smoke.js` alone. A change of `docs/plans/ram-1/engines/` starts `test/storage.test.js`, one of `docs/plans/ram-2/lib/` starts `test/parts.test.js`; before, each started nothing. No test is lost: the gate and the nightly run start each part.
- **Case.** `next` of `[outcome]` is out of `portfolio/case.toml`: no app store on the site for now. No other line of the case names one. The line `AI I` went from `portfolio/proposed/facts-allow.txt` (removed) to `portfolio/facts-allow.txt`, with Pedro's leave: the portfolio's `tools/check.py` has 0 errors for this folder.
- **Not done.** `commands.full` in `.agent/profile.toml` still says `npm run check && npm run smoke`, which is now less than the full run; the row had no leave to change it.
- **Proofs.** `npm run data`: 30 scenes equal. `npm run front`: 318 states and 64 cases equal, but for the new sentence (`test/front/known.json`). `npm run parts`: 74 cases, 46 of them new: one for each of the 32 methods of the store that write, and the ways of the sentence. 54 planted faults, all found (`npm run parts -- plant`). Also tried by hand on a small disk that was really full.
- **Review** (a fresh agent that tried to lose a word): 10 findings, 8 repaired. The table, and what stays: `docs/archive/2026-12-24-RAM-3-review.md`.
- **Ruling:** each error of the browser at a write counts as a full phone, also a database that cannot be opened again; an error of ram's own code does not. Cost if wrong: a wrong reason in a rare case, but the words "isn't saved" are true.
- **Ruling:** the sentence stays also when the same words are stored later, because it stays until it is put away; only a note that is stored takes its own away. Cost if wrong: one tap.
- **Ruling:** a write that nobody asked for is said one time a day. Cost if wrong: one line.

## 24 Dec 2026 · RAM-2: ram runs on the behaviour library (restructure row, not a row of this backlog)

Asked by the restructure run's conductor. One cloud worker chat, and one fresh reader agent that did not build it. Prompt: `docs/archive/2026-12-24-prompt-RAM-2.md`. The app looks as before, so `[Unreleased]` has no new line.

- **Rows that stay.** `www/js/dom.js`: a new drawing goes over the old one, and an element that stays keeps its focus and its letters. One drawing at a time; one write of a field after the other.
- **The library** (`www/lib/`, from `apcanario/toolkit` `10a9068`, with its lock and a test): `sheet` for slot, focus, picker, capture and Settings; `tabs`, with the second tap on the chosen tab as before; `pager` for Plan's stepper.
- **Repaired, each a fault that the record of RAM-1 names:** Tab left an open sheet; the page under a sheet was told to a screen reader; the focus was lost when a sheet closed; Escape did not close capture; the arrows did nothing on the tabs; the step to the next field lost the first letters; a change of a list lost the focus; no key opened Edit and Delete. In part: a write that the disk refuses. The tick goes back and the words stay on the screen; no word says why yet (backlog item 30).
- **Five parts of ram for the library** (`docs/plans/ram-2/lib/`, a plain copy in `www/parts/`): `edit-list`, `tick-row`, `grouped-list`, `long-press`, `fit`. What stays in ram, and why: `docs/plans/ram-2/parts.md`.
- **Proofs.** `npm run front`: 318 states and pictures equal; what is different on purpose has its reason in `test/front/known.json`, and the changed cases are in `record/meant.txt`. `npm run data`: 30 scenes equal. `npm run parts` is new: 28 cases, of the parts and of words that are typed. 26 planted faults, all found.
- **Review** (a fresh agent that tried to lose a word): 11 findings, all repaired, and three older losses with them. The table: `docs/archive/2026-12-24-RAM-2-review.md`.
- **Tests changed.** The page may have `lib.css` first and `?v=` in an address. The proof reads `aria-disabled` as off, leaves out the marks that join an element to the library, and compares a message in a sheet with one beside it. None removed.
- **Case folder.** `portfolio/case.toml` and `case.md` are those of `docs/plans/pf9b/ram/` in `apcanario/portfolio`, byte for byte. The one new line for `portfolio/facts-allow.txt` is in `portfolio/proposed/facts-allow.txt`: that file is Pedro's to write.
- **Ruling:** Escape closes capture only when no word is in it and it does not listen. Cost if wrong: one more tap on Cancel.
- **Ruling:** a sheet whose words the disk refuses stays open one time; a second close with the same words, a second or more later, lets them go. Cost if wrong: words lost at the second close.
- **Ruling:** `closedby="none"`: the way back of the phone does what it did. Cost if wrong: one attribute.
- **Ruling:** the step back on Today is no pager: its button goes away at the end. Cost if wrong: a small part more.

## 24 Dec 2026 · RAM-1: the proofs, the type check, the engine `storage` (restructure row, not a row of this backlog)

Asked by the restructure run's conductor. One cloud worker chat, and one fresh reviewer agent that did not build it. Prompt: `docs/archive/2026-12-24-prompt-RAM-1.md`. A user notices nothing, so `[Unreleased]` has no new line.

- **Proof of the data** (`test/data/`, `npm run data`), made from the code of `main` before any change: 30 scenes in Chromium. Six databases of version 1 and 2 (those of version 1 written by the code of S1 and S5), each opened, exported byte for byte and used; import; a write cut off by a fault, by the browser and by a kill of the process; two tabs; a full disk; a blocked open; a large database; calls at the same time. 17 scenes run also with old and new code on one database, both ways. 21 planted faults, all found.
- **Proof of the app** (`test/front/`, `npm run front`): 318 states (390 px light and dark, 1280 px, a few at 360 px) with picture, words, boxes, computed styles and the tree of a screen reader; 64 cases of what a person does, with each write into the database. 21 planted faults, all found. Shape from `apcanario/esc` and `apcanario/rdr`.
- **Type check** (`tsconfig.check.json`, TypeScript 7.1.2): 63 errors, now 0, none ignored. As code only two date subtractions changed (`getTime()`); the rest is comments for the check.
- **Engine.** `docs/plans/ram-1/engines/storage/`, green with the toolkit's `engines/check.mjs`; the copy is `www/engines/storage.js`. `www/js/store.js` keeps its database, stores, index, versions and steps. Against the plan: `upgrade` also gets the transaction (step 2 rewrites rows), `idb` can be given (tests), the result also has `db` and `close`, and `done(req)` is exported.
- **Tests.** `test/storage.test.js` (the copy equals its source; no file of `www/` is left out; the shapes of groovebox and rstr), `test/types.test.js`, `test/data.test.js`. None removed or loosened.
- **Review** (a fresh agent that tried to lose data): none lost and no difference in the results of 90,000 random calls on old and new code, 14 chains of old and new on one database, 36 openings by two tabs, 92 reloads in the middle of an import or an upgrade. What it found, and what was done:
  - Hole in the proofs: they had no large database and no calls at the same time, so 11 faults that it planted were not found. Two scenes, three tests of the engine and six planted faults were added.
  - Three promises of the engine were not exact: the counter of an autoIncrement store does not come with a copy; what is written before a wait for something else stays; the names of the stores were compared as one joined text. The first two are now in `storage.json`, the third is repaired.
  - Not repaired: a page that gets the new `store.js` and no `engines/storage.js` does not start and says nothing. A deploy brings both, and the APK holds both; a test finds a file that is left out.
- **Map** of the parts for the next sessions: `docs/plans/ram-1/map.md`.
- **Ruling:** both proofs run at the end of `npm run smoke`, because the gate has no part for them yet. Cost if wrong: about 80 s for each gate.
- **Ruling:** faults of today are named in the records and not repaired. Cost if wrong: they stay one session longer.
- **Ruling:** `exportAll` and `importAll` are in the engine though ram does not use them: its backup leaves out the key and keeps it at a restore. Cost if wrong: 25 lines.

## 23 Dec 2026 · Guard updates and project template (not rows of this backlog)

Pull requests 19, 21, 22 and 23, merged 23 Dec 2026, made by the toolkit's scripts. No change of the app.

- **Guard.** v0.27.0, v0.28.0, v0.28.1. v0.28.0 lets the check `gate` run its tests on several machines; v0.28.1 stops a slow download of the browser packages and tries another server. No check dropped.
- **Template.** The newest version of the project template, with the toolkit's newest `full-nightly.yml`.
- **Deploy.** The merges of 19 and 21 started Pages, the APK and the AAB workflow (all green); 22 and 23 started none.

## 23 Dec 2026 · The record brought up to date (restructure row CL, not a row of this backlog)

Asked by Pedro through the restructure run's conductor session. One cloud worker chat (Claude Sonnet 5.6), no agents, no separate reviewer. Prompt: `docs/archive/2026-12-23-prompt-CL.md`.

- **Done.** The entry above; a note after four lines of older entries that were no longer true; `README.md` (status, the categories, the gate command); `docs/NEXT.md` (what is merged and done); `docs/PROCESS.md` (the guard's and the board's version); `portfolio/notes.md` (22 and 23 Dec).
- **Board.** Item 27 closed: pull request 21 brought the workflow that it asks for. A scheduled run of that workflow is not yet seen.
- **Not changed.** The app, the tests, `portfolio/` except `notes.md`. No line for `[Unreleased]`: a user notices nothing.
- **Ruling:** `docs/PROCESS.md` corrected although the prompt's list does not name it, because two version statements were false. Cost if wrong: two lines.

## 22 Dec 2026 · Restructure G4: the CSS values come from design/tokens.json (board item 29)

Asked by the restructure run's conductor session. One cloud worker chat (Claude Opus 5.6), no agents, no separate reviewer. Prompt: `docs/archive/2026-12-22-prompt-G4.md`. Nothing visible changes.

- **One source.** `npm run tokens` writes `www/css/tokens.css` from `design/tokens.json`; both pages link it before `app.css`. `tools/tokens.mjs` is the toolkit's `tokens/check.mjs`, byte for byte (`7fe836b`).
- **Names.** 13 became 48, in ram's own words. `cream` and `ink` stay as the two colours; the rules use their roles `ground`, `text`, `line`, `fill`, `on-fill`. New: 13 type sizes, 8 spacings, lines, corner, tap sizes, `done`, two times. `design/tokens-report.md` has the names, what stays hard-coded and why, and the nearly equal values for Pedro.
- **Proof.** 60 states at two widths: main equals main, main equals the branch, a planted 1 px is found. All 204 rules are the same with the values put in. Frames of the strikethrough and of the sheet: the same. `docs/archive/2026-12-22-g4-tokens/`.
- **Tests added** (`test/tokens.test.js`): the built file is right; each page has the link; `app.css` holds no colour and no token; the hues in `rules.js`, `theme-color` and the APK's ground are the tokens. The look test and the strikethrough case of smoke now read both CSS files with the values put in (`tools/css.js`); what they ask is unchanged. `npm run check` 141 pass, `npm run smoke` all passed.
- **Gate.** A change of `design/tokens.json` alone runs `test/tokens.test.js` (one line in `.agent/gate.toml`; it ran nothing before).
- **Not changed: the guard.** `.agent/guard.lock` does not name `tools/tokens.mjs` until the guard's next update. (It does since 23 Dec 2026, pull request 19.)
- **Ruling:** `cream` and `ink` get roles above them — a change of the ground must not change the words on a black button — cost if wrong: five names.
- **Ruling:** the hues keep the names of the categories that start with them, though a category can take another hue — the data and SPEC 3 use them — cost if wrong: seven names.
- **Ruling:** `--c` is not a token — the app sets it from the data on each tile — cost if wrong: none to the app.
- **Ruling:** line heights stay in the rules — they belong to a face at a size — cost if wrong: about five names.
- **Ruling:** `app.css` has no `@import` of the token file as a second way in — the preview has no service worker, and a cached page expires before the CSS that it loaded — cost if wrong: one line.
- **Ruling:** `portfolio/` unchanged — nothing that it states changed — cost if wrong: one line.
- **Deploy.** The merge starts Pages, the APK and the AAB workflow once.

## 22 Dec 2026 · Restructure P12: the shared pipeline, second part (not a row of this backlog)

Asked by the restructure run's conductor session. One cloud worker chat (Claude Opus 5.6), no agents, no separate reviewer. Prompt: `docs/archive/2026-12-22-prompt-P12.md`. Source: apcanario/toolkit v0.26.1 (`7fe836b`).

- **Template.** `.copier-answers.yml` (web and Android), `design/README.md`, `docs/decisions/README.md`, `marketing/product.md` (empty: Pedro's words). `template/adopt.py` ran in a scratch clone only, because it also runs the guard's installer.
- **Release path.** `scripts/release/` and `release.yml`, copied byte for byte. `[release]` in `.agent/profile.toml`; `code_base = 1000` (the highest run so far: 26 of `apk.yml`, 14 of `aab.yml`; nothing is on Play yet). A release writes the version into `package.json` and `www/js/version.js`, and its build stamps the build number in Settings as `apk.yml` does. The dry run gives 0.2.0, versionCode 3000. No release was opened.
- **versionName** is `package.json`'s version alone. It held the run number ("0.1.0+26"), which `release.py` refuses, because the store would show it. Android still sees an update by the versionCode.
- **The one change of the app.** `www/index.html` logs `release: page ready` once, when `body[data-ready]` becomes 1. `diff -r` of `www/` and of the synced Android assets, before and after: that line only.
- **Store listing.** `fastlane/metadata/android/en-GB/`: the three texts of `kit/play/listing.md`, the icon, the feature graphic and the six screenshots, unchanged. `kit/play/` stays.
- **Gate.** New part `release` (Play's lengths and picture sizes). Each file that was in no list now has one. A docs-only change still runs nothing.
- **Deploy filter.** Seven more lines in `aab.yml`, `apk.yml` and `pages.yml`: an update of the guard, the template, the release path or the board starts no deploy. The pins and the checkouts were right already; each pin was compared with its tag.
- **Tests added.** `fastlane/` equals `kit/play/`; the pages log one constant line and no other; `versionName` holds no run number; smoke reads the line at each load. None removed or loosened. `npm run check` 136 pass, `npm run smoke` all passed.
- **Board.** Items 27 (the nightly run's copy is behind), 28 (two workflows can sign a bundle), 29 (the CSS values from the token file). H3 is not touched.
- **Not changed: the guard.** It stays at toolkit 0.23.0 until Pedro's one update for all repos. `tools/tokens.mjs` and `.gitleaks.toml` come with it. (Updated since: 23 Dec 2026, pull requests 19, 22 and 23.)
- **Ruling:** the line is in `index.html`, not in `app.js` where the ready mark is set — `test/repo.test.js` allows no console call under `www/js/`, and a test is not loosened — cost if wrong: one line to move.
- **Ruling:** the listing's locale is `en-GB` — the release notes and the app's own language say so — cost if wrong: one folder name.
- **Ruling:** the listing is in two places with a test that compares them, not moved — `kit/play/` has its own tests, media kit and checklist — cost if wrong: 580 KB and one test.
- **Ruling:** `[Unreleased]` starts with the first release's text from `kit/play/release-notes.md` — the first release needs notes, and those were written for it — cost if wrong: one paragraph.
- **Ruling:** the token step is on the board, not in `[on_purpose]` — `drift/` reads only `nightly` and `deploy` there, and the step is still to do — cost if wrong: one item.
- **Ruling:** items 27 to 29 are `inbox` — a ready item would come before H3 — cost if wrong: three lines.
- **Ruling:** `portfolio/` unchanged — nothing that it states changed — cost if wrong: one line.
- **Deploy.** The merge starts Pages, the APK and the AAB workflow once.

## 22 Dec 2026 · H5: names out of the archived S1 review

Asked by Pedro on 22 Dec 2026, in the conductor session of the restructure run: remove the four real first names. One line of `docs/archive/2026-12-06-S1-review.md`, the one exception to "the archive is never edited". They were in no other file. The git history keeps them. No file under `www/` or `android/` changed. Models: Claude Opus 5.6, no agents.

## 22 Dec 2026 · Restructure P6: the guard is proved on GitHub and updated (not a row of this backlog)

Asked by the restructure run's conductor session, which did it on Pedro's laptop, with his approval of each command. No file under `www/` or `android/` changed.

- **Pilot of the guard.** `gate` works (89 s for code, 5 s for docs). `guard` did not run at first: GitHub blocks `pull_request_target` in public repos by default since 2 Dec 2026. `guard/ruleset.sh` of apcanario/toolkit allows it for that one file; test pull request 14 proved it (`guard` and `gate` green), then the ruleset `guard-main` was set: no direct push to `main`, both checks required.
- **Update.** `guard/install.py` of toolkit 0.23.0 (`832440b`): `gate.yml`, `guard.yml`, `guard.py`, `gate.py`, the lock. New: a warning over 10 minutes of `gate`, a failure over 20; an edit of a pull request removes the label `guard-change`.
- **Copied from the toolkit.** `full-nightly.yml` (actions pinned by commit) and `dependabot.yml` (no major versions).
- **Test.** The AAB test takes any major version of `upload-artifact`, still pinned by commit.

## 22 Dec 2026 · Restructure H3: lean rows, board items 23 to 26 (not item H3 of this backlog)

Asked by the restructure run's conductor session. One cloud worker chat (Claude Sonnet 5.6). Prompt: `docs/archive/2026-12-22-prompt-restructure-H3.md`.

- **23, `@fontsource/anton`.** Claim true: no code, test, tool, kit file or workflow imports it; `www/fonts/anton-*.woff2` are byte-equal to the package's files. Removed with `npm uninstall`. `package.json` 29 → 28 lines, `package-lock.json` 1694 → 1683. The source and version (5.3.1) stay in `docs/SPEC.md` section 11; OFL text stays. Tests of the behaviour: `test/repo.test.js` "the bundled fonts and their licences are there", and the font cases of `npm run smoke`.
- **24, `@fontsource/newsreader`.** Claim true, same checks as 23. Removed with `npm uninstall`. `package.json` 28 → 27 lines, `package-lock.json` 1683 → 1672. Version 5.3.1 is in SPEC section 11 (written in 23's commit). Same tests as 23.
- **25, `CHIP_TYPES`.** Claim true: only the definition named it (also checked: the four imports of the whole module, no computed access). Deleted with its two-line comment, which was wrong (no test and no v1 data step used it). `www/js/rules.js` 1214 → 1211 lines. No test covered the constant; none is needed. The chip rows come from each category's fixed items, covered by `test/s7.test.js` "S7 B2".
- **26, `PARSE_SCHEMA`.** Claim true: `parseRequest` calls `parseSchema(slotTypes)` itself. Deleted with its comment and one blank line. `www/js/rules.js` 1211 → 1208 lines. No test imported it. The schema is covered by `test/s7.test.js` "S7 A1" (the whole request body, pinned) and "S7 B1" (`parseSchema` follows the categories).
- **Proof of what ships.** `diff -r` of `www/` and of the synced android assets, before and after: only `js/rules.js`, only deleted lines. `npm run check` 134 pass, `npm run smoke` all passed, `sh scripts/guard/verify.sh` OK.
- **Review.** One fresh Claude Opus agent: 0 errors, 1 should-fix (this record), 1 minor (a count), both fixed. `docs/archive/2026-12-22-restructure-H3-review.md`.
- **Ruling:** the items were `inbox` with no size; each got `size: S`, `done_when` and `ready` before `claim` and `done` — `board.py` closes no inbox item — cost if wrong: four lines each.
- **Ruling:** claim and done are in the item's one commit, with no separate claim push — one commit per item was asked — cost if wrong: none to the app.
- **Ruling:** this chat built, with no separate builder agent — four deletions — cost if wrong: one agent run.
- **Ruling:** `portfolio/` unchanged — nothing that it states changed — cost if wrong: one line.

## 22 Dec 2026 · Restructure lane 2: router text, token file, lean report (not a row of this backlog; H2 in the line below is the restructure run's step, not item H2)

Asked by the restructure run's conductor session. One cloud worker chat (Claude Sonnet 5.6), no agents, no separate reviewer. No file under `www/` or `android/` changed.

- **Router.** The router part of `AGENTS.md` is now byte-equal to the one in apcanario/rdr (rule 3 gains `product`). ram's own rules below it are byte-equal to before.
- **Tokens.** `design/tokens.json` and `design/tokens-report.md`, from `www/css/app.css` with the toolkit's `tokens/extract.py`. `--check` passes. Nine text pairs, all over 4.5:1 (lowest `ink` on `shomen`, 5.62). Under 4.5:1 and outside the file: ticked items (opacity .5, 2.60 to 3.54) and disabled or placeholder text (.35, 1.92 to 2.28). Nothing reads the file yet. Page: `docs/archive/2026-12-22-lane2-token-showcase.html`.
- **Workflows.** `design/**` in `paths-ignore` of `aab.yml`, `apk.yml`, `pages.yml`, and in `[gate] docs`. These are guarded paths: the pull request needs the label `guard-change`.
- **Lean report.** `docs/lean-report.md`: 27 findings, 84 of 9306 lines, 11 duplicate blocks, 2 unused dependencies. `code_lines = 9772`. Items 23 to 26.
- **Ruling:** the thirteen token names are in the `semantic` tier with their CSS names unchanged — the CSS comments say each role — cost if wrong: a few lines of JSON.
- **Ruling:** items 23 to 26 are `inbox`, not `ready` — a ready item would come before H3 in `board.py next --agent` — cost if wrong: four lines.
- **Ruling:** no item for duplicates of the toolkit — the copies are installed on purpose (report, "Checked by hand") — cost if wrong: one line.
- **Ruling:** `portfolio/` unchanged — nothing that it states changed — cost if wrong: one line.
- Prompt: `docs/archive/2026-12-22-prompt-restructure-lane2.md`.

## 22 Dec 2026 · First refresh of the case from its record (restructure step E6, not a row of this backlog)

Asked by the restructure run's conductor session. One cloud worker chat, four fresh agents. No app file changed, no text on the page changed.

- **Done.** `portfolio/ledger.jsonl`: 1,060 rows of this repo's own record, built by apcanario/toolkit `narrative/ledger.py` at `a3b7bc5`; `last_read` in `portfolio/case.toml` is `665328e`.
- **Left out of the ledger.** 108 of 1,168 rows, because the ledger is published with the case: private matters, accounts and keys, and lines about names. The places are in the report of the step.
- **Decided.** `portfolio/facts-allow.txt` holds six items that were on the page before this run, by the conductor's ruling for this first run. Two of them are the figure "53 min": it is the time from 13:31 to 14:24 in `portfolio/notes.md`, and no row states the sum. Pedro can delete any line.
- **Found.** The verifier found statements on the page that the record contradicts, for example "every finding is fixed" and "counts of parked tasks on any screen". Eleven new texts wait for Pedro in `portfolio/proposed/2026-12-22.md`; none is applied. `why` and `use` are not touched.
- **Checks.** Fact gate `PASS`; the portfolio's `tools/check.py`: 0 errors, 0 warnings; the site built with the new folder is the same as before, byte for byte; `sh scripts/guard/verify.sh` OK.
- **Models.** The worker, two fresh verifiers and two fresh readers, all Opus 5.6. Record: `docs/archive/2026-12-22-E6-case-refresh.md`. `docs/NEXT.md` stays: the next step is still H3.
- **Not set.** `reviewed`: it is the day Pedro approves the text.

## 22 Dec 2026 · One set of guardrails (restructure step P6, not a row of this backlog)

Asked by the restructure run's conductor session. One cloud worker chat (Opus 5.6), no agents, no separate reviewer. No file under `www/` or `android/` changed.

- **Done.** The guard of apcanario/toolkit 0.14.0 (`d1bdc38`), installed with its `guard/install.py`: the checks `gate` and `guard`, `scripts/guard/`, the session hooks and deny rules in `.claude/settings.json` (in place of `print-next.sh`), Dependabot for the actions, `.agent/guard.lock`. `tools/gate.py` is now `.agent/gate.py`.
- **Workflows.** `aab.yml`, `apk.yml`, `pages.yml`: each action pinned by commit (each commit compared with its tag on GitHub); the checkout keeps no token (no later step uses git with it: the APK release step has its own `GH_TOKEN`); a change under `scripts/guard/` starts no deploy. `aab.yml`: the job `gate` reports as `signing`, because `gate` is now the required check. `pages.yml`: only the job `deploy` has `pages: write` and `id-token: write`. Signing steps and secrets not touched. `test/kit.test.js` expects the pinned upload action.
- **Decided.** `gate.toml` names the real unit command, not `npm run check`: a script alias in `package.json` is not guarded. A session now ends with a pull request, not a push to `main` (`docs/PROCESS.md`, `docs/NEXT.md`): the ruleset that goes with the guard stops direct pushes.
- **Left out.** `full-nightly.yml` is not pinned: a change to it brings about 25 findings into this pull request.
- **Open.** The new pins and permissions of the three deploy workflows are proved only by their first run on `main`. The ruleset is Pedro's step.
- Record: `docs/archive/2026-12-22-prompt-P6.md`.

## 22 Dec 2026 · Board fixes after the review (restructure step P5, not a row of this backlog)

Claude Sonnet 5.6 in a cloud session; a fresh review of the board had said "fix". No app code changed.

- **Done.** `.agent/board.py` copied again from apcanario/toolkit. H2 to H9: H2 tests the present key before a new one; H3 has a full paste line; H4 names the why, the captions and the verdicts with links; H6 asks only for the four open checks; H7 reuses the upload key of 20 Dec, one command; H8 gives the support email and says that Play requires the in-app link; H9 is blocked by H6, H7 and H8 and has its actions. Minutes say "about". `backlog/README.md` holds the old intro. `AGENTS.md` and `docs/PROCESS.md`: the board says which item, `docs/NEXT.md` says how.
- **Second read.** `.agent/board.py` copied again. An item that Pedro names comes before the board. H9 gets the test live before the debug APK goes. H2, H6, H7 and H9 end with the line that reports them done. H4 names what to read.
- **Not checked.** The screens and button names in the actions; whether `pedro-upload` is also the key's alias.

## 22 Dec 2026 · What waits for Pedro, written into the backlog (restructure step P5, follow-up)

Asked through the restructure conductor. One cloud worker chat.

- **Done.** `needs_pedro` and the "For Pedro" block on H2 to H8 (`backlog/11` to `17`); those that were `inbox` are now `waiting`, size S, with a `done_when` taken from their own text, so that the board shows them. Row texts unchanged. `docs/BACKLOG.md` regenerated.
- **Left empty.** H9 (`backlog/18`): the repo does not say who the 12 testers are, or the Play Console and upload steps of a closed test.
- **Estimates.** The "Minutes" lines are this chat's estimates; the repo states none for these tasks.

## 22 Dec 2026 · Backlog converted to the board (restructure step P5, not a row of this backlog)

Asked by the restructure run's conductor session, on Pedro's restructure plan. Claude Sonnet 5.6 in a C-cloud session, no agents, no separate reviewer. No app code changed.

- **Done.** 22 item files in `backlog/` (9 closed build rows, H1 to H9, 4 ideas), each row's text word for word. `docs/BACKLOG.md` is now generated by `board.py view`. `.agent/board.py`: an unchanged copy from apcanario/toolkit `b5efe14`. The backlog lines of `AGENTS.md`, `docs/PROCESS.md`, `.agent/profile.toml`; one line added to the H3 prompt in `docs/NEXT.md`. The old file's intro lines are in `docs/PROCESS.md`, "The backlog".
- **Decided.** `board.py` sits in `.agent/`, not `tools/` as the gate does: a file under `tools/` starts a deploy. H1 and the closed rows are `done`; H3 is `ready` (size S, model sonnet, its done-when from its own text); H2, H4 to H9 state no done-when, so they are `inbox`; no item has `needs_pedro`, because the repo states the full actions for none. H9 is blocked by H8 ("decide before H9"). The Queue note is in H3's file.
- **Open.** Pull request 3 (restructure/F2) changes one line of the S6 row in `docs/BACKLOG.md`: after this merge that change belongs in `backlog/08-s6-app-icon-and-play-store-kit.md`, then `board.py view`. (Done in pull request 3, merged 22 Dec 2026.)
- **Checked.** Compare script: 22 rows before, each in exactly one of 22 files; `board.py check` no failure; skills lock OK; `npm run check` 134 pass (after `npm ci`); `npm run gate` "nothing".
- Records: `docs/archive/2026-12-22-prompt-P5.md`, `-backlog-pre-board.md`, `-P5-compare.py`.

## 22 Dec 2026 · Shots from the shared media kit (restructure step F2, not a row of this backlog)

Asked through the restructure conductor. One cloud worker chat, no sub-agents, no fresh review. Full report: `docs/archive/2026-12-22-F2-media-kit.md`.

- **Done.** `media.toml`, `media.lock` (36 files), `tools/media/` (build and harness). Six Play shots and six case shots now come from the kit; `tools/play-shots.js` and `npm run play-shots` are gone; `npm run media:build` is new. `tools/smoke.js` drives the Play screens from `media.toml` and writes its own screenshots to `.gate/shots/`. Four unplaced files in `portfolio/shots/` removed.
- **Not changed.** `www/`, `android/`, the icons.
- **Rejected.** The kit's `icons.py`: a path bug makes it generate nothing and exit 0, and `@capacitor/assets` run by hand gives different pixels.
- **Checks.** `npm run check` 134 pass; `npm run smoke` 500 ok, all passed; two kit runs give the same `media.lock`.

## 21 Dec 2026 · Process pilot adopted (restructure step D1, not a row of this backlog)

Asked by Pedro through the vault's restructure plan (apcanario/personal-assistant-vault, `system/restructure/steps/D.md`, step D1). Claude Sonnet 5.5 in a C-cloud session; one Sonnet subagent for the throw-away check. No app code changed.

- **Done.** `.agent/profile.toml` (type code; check, gate, full; paths; no skills), `AGENTS.md` (router text word for word, the pointer line, then ram's old `CLAUDE.md` rules unchanged), `CLAUDE.md` is now `@AGENTS.md`, `.claude/settings.json` + `.claude/hooks/print-next.sh` (SessionStart prints `docs/NEXT.md`), `.agent/skills.lock` (empty: ram lists no skill), `.agent/check_skills_lock.py`, two lines at the top of `docs/PROCESS.md`. `docs/NEXT.md` kept as it was (the H3 prompt).
- **No deploy.** Every changed file is under `paths-ignore` (`**/*.md`, `.agent/**`, `.claude/**`); `git diff --stat` shows no file under `www/`, `test/`, `tools/`, `kit/`, `android/`.
- **Decided.** No CI job for the lock check: a new file under `.github/` is not in `paths-ignore`, so adding it would deploy. The script sits in `.agent/` and a job waits for a row that may deploy. The script checks presence only, because the lock holds hashes of the vault sources and the copies are transformed; content drift is the vault's weekly check. ram's rule that the run chat runs one full check and smoke stays, and PROCESS.md says it wins over router rule 7.
- **Pilot.** A fresh subagent named the right next step (the H3 follow-up) but took the stages answer from `PROCESS.md`, not from the router or manifest, and did not open the vault. Gap: a one-repo session has no vault, so the stage files are out of reach.
- Report: `system/restructure/reports/D1.md` in the vault.

## 21 Dec 2026 · Lean gate adopted (restructure step B3, not a row of this backlog)

Asked by Pedro through the vault's restructure plan (apcanario/personal-assistant-vault, `system/restructure/steps/B.md`, step B3). Claude Sonnet 5.5 in a C-cloud session, no agents, no separate reviewer. No app code changed: `www/` is byte-identical.

- **Done.** `tools/gate.py` (vendored from apcanario/toolkit v0.3.0, main `2d9e851`), `.agent/gate.toml`, `npm run gate`, `.gate/` in `.gitignore`. `docs/PROCESS.md`: builder, reviewer and fixer run `npm run gate`; the run chat still runs one full `check` and `smoke` at the close of a row. `paths-ignore` (docs, portfolio, `.agent`, `.agents`, `.claude`, `**/*.md`) in `pages.yml`, `apk.yml`, `aab.yml`. New `.github/workflows/full-nightly.yml` (the toolkit's template, unchanged): nightly full check and smoke, one issue "Full run failed".
- **Measured here (4 cores, Chromium present).** `npm run check` 7.1 s (134 tests); `npm run smoke` 34.6 s; both together about 42 s. So no "related" tier: any change to `www/`, `test/`, `tools/`, `kit/` or `package*.json` runs both (gate kind "force": 41.1 s measured with one line added to `www/js/version.js`, then reverted); a docs-only change runs nothing (0.06 s, exit 0, `"kind": "nothing"`).
- **Tier rule.** Nothing converted: no test and no smoke case loops over seeds or cases (the loops in `tools/smoke.js` and `test/` are UI steps and fixtures of 6 to 10), and no share check exists. `unit.slow` is empty. A future seeded check must read `GATE_TIER`.
- **Decided.** Keep a full `check` and `smoke` at the close of a row, because together they take under 10 minutes (the brief's condition). Vendor `gate.py` rather than call a toolkit checkout, so a builder in a one-repo session still has it; the nightly uses the toolkit checkout at `v0.3.0`.
- **Rejected.** A "related" test mapping (no gain at 7 s). Editing `docs/SPEC.md` section 12: it still names `check` and `smoke`, which the gate runs.
- **This merge deploys once** (workflow files changed are not in `paths-ignore`). The pull request stays open for Pedro. (Merged since: pull request 1, 21 Dec 2026.)
- **Not verified.** That a docs-only push to `main` starts no Pages or APK run (needs the merge first; check `gh run list --limit 3` after the next docs-only push). `full-nightly.yml` has not run on GitHub; it is parsed (PyYAML) only. `actionlint` not installed.
- Report: `system/restructure/reports/B3.md` in the vault; build note: `docs/archive/2026-12-21-B3-build.md`.

## 11 Dec 2026 · Portfolio folder rewritten to the new shape (portfolio row T3f)

Asked by Pedro in the Learning Project ("Let's do the rest of the projects before going back and reviewing"); row T3f of apcanario/portfolio, not a row of this backlog. Fable 5.2, one design chat, no agents, no separate reviewer. No app code changed.

- **Done.** `portfolio/` rewritten to the portfolio's new shape and tone (its `docs/CONTRACT.md`, `docs/TONE.md` at b1034be): `why` is Pedro's passage and `[outcome].use` his line, both dictated 11 Dec and cleaned of voice-to-text noise (his words as received are in `portfolio/notes.md`); four calls (three key), three changes of course, result, learned, next; `case.md` 125 words; six built screens (no new capture). The loop's caption no longer says the build has not run.
- **Decided.** `status` stays "building" and tasks H3 and H4 stay open: his words say he uses it, but the day report and the `live` status belong to H3's follow-up chat.
- **Rejected.** Keeping the eight decisions with verdicts, "Where it went wrong", the timeline, the three other diagrams and the eight mockups (no place in the new shape; all in `docs/archive/2026-12-11-portfolio-before-t3f/`). Changing `tools/smoke.js` so it stops writing every screen into `portfolio/shots/` (app tooling, not this row; noted in `docs/NEXT.md`).
- **Checks.** Portfolio `tools/check.py` on the folder: 0 errors, 0 warnings. `npm run check` passed. No smoke (it would rewrite the shots; no file it tests changed).
- Report: `docs/archive/2026-12-11-t3f-portfolio-rewrite.md`.
- **Follow-up, same chat.** `why` opens "I built it because I wanted" (his own first words) so it does not open as rstr's passage does; the portfolio's check over all seven folders then gives ram no warning.

## 6 Dec 2026 · Portfolio: every shot placed

Asked by Pedro in the portfolio chat ("Fix the layout to allow the grid to expand"; ram added as the portfolio's sixth source, row A5 there). Claude Opus 5.5 in the Learning Project, no agents; pushed after Pedro confirmed the S7 session was finished. No app code changed.

- **Done.** `portfolio/case.md` places the eleven shots it never named (three built screens of S7: Settings, Categories, the unfiltered note with its error; the eight mockups of the approved spec page), so the portfolio's `coverage.py` reports none missing. Captions are short and factual, one sentence each, in the existing style; Pedro reviews them with the rest of the text at the end of the build (task H4).
- **Not changed.** `why` stays the placeholder; the portfolio now shows no passage for it (its row A5) until Pedro's passage is in its `docs/NARRATIVE.md`.

## 6 Dec 2026 · S7 · Capture fix, categories and editing

Row added by Pedro, F1 merged into it ("I want f1 and s7 running together in one session. Combine them"). Run chat Sonnet 5.5; builder a fresh Opus 5.5 agent; reviewer a fresh Opus 5.5 agent. Builder's notes: `docs/archive/2026-12-06-S7-build.md`; review: `docs/archive/2026-12-06-S7-review.md`; the prompt that ran: `docs/archive/2026-12-06-prompt-S7.md`; the spec before this row: `docs/archive/2026-12-06-spec-pre-S7.md`. Notes: line (a failure, fixed first): Pedro, first capture on the S6 APK with his key, "I said buying cat food and it saved unfiltered and didn't even correct to 'buy cat food'" · "No toast, just straight to list". The Console: line was empty.

- **The request (A1),** read against platform.claude.com on 6 Dec 2026 (api/overview, manage-claude/authentication, manage-claude/api-keys, build-with-claude/structured-outputs, build-with-claude/thinking, models/overview, api/migration-2026-10-21; each in the build notes). Matched and kept: the endpoint, `Authorization: Bearer`, `anthropic-version: 2026-10-21`, the CORS header, `claude-haiku-5-5`, `max_tokens` 300, `output_config.format` json_schema, the object, required, additionalProperties and the type arrays of who, why and due. Changed: `thinking: {type: "disabled"}` added (Haiku 5.5 thinks by default and thinking counts toward max_tokens; S7 default); the slot is now `{enum: [...live ids, null]}` (the page lists enum with nulls; it never shows a type array beside an enum). Found, not fixable in code: an organisation-scoped key gets 400 `invalid_request_error` without an `anthropic-workspace-id` header, which ram does not send; SPEC 8.7 now says the key must be scoped to one workspace, and an optional field went to Ideas. Pinned by `test/fixtures/s7-request.json`; recorded replies in `test/fixtures/s7-replies.json` (200 placed, 200 slot null, 400, 404). No live call.
- **Nothing fails unseen (A2).** A silently unplaced note keeps `error` (status, the API's error type and message, cut to 200 characters, the key and key-shaped strings cut out; never a header); 3 failed tries keep `{kind: "tries"}`. Parked's opened row shows "Not filed: …" under the transcript; backup and export carry it.
- **The prompt (A3).** Built from the live categories; personal's seeded description gains pets, shopping and errands; the title rule asks for the imperative.
- **Categories and editing (B).** schemaVersion 2 with a migration of the database and of backups (descriptions, order, deleted; a task's error). Settings › Categories replaces "Baked in": add, rename, recolour, describe, reorder, delete (confirm sheet, Undo 6 s, the last one stays; parked tasks to Unfiltered, today and later days drop the slot, past days keep a snapshot of name and hue). Fixed items for every category. Long-press (500 ms) Edit/Delete with a 6 s Undo on Today, the focus view, past days, the slot sheet and Parked; Parked's opened row has Edit and Delete. Rule 5 is now "Nothing is deleted without Pedro's action; every delete has Undo for 6 s."
- **Kit (C).** The privacy policy (and `www/privacy.html`) and Data safety name the categories' names, descriptions and fixed items, the headers, and the kept error. `tools/play-fixture.json` (no Shōmen task; baseline water, stretch, read, no screens) feeds `npm run play-shots`; shots 1, 5 and 6 retaken, none hand-edited.
- **Spec.** Sections 1, 3 to 12, 14 and 15 changed, each marked "(S7, Pedro, 6 Dec 2026)" or "(S7 default, Pedro may veto)".
- **Decided, for Pedro's veto (the nine "S7 default" calls):** thinking off; the prompt's line format and " Fixed items:" in place of "People:"; the entry form per category (chips with fixed items, Big 3 for work without, else free text); the error line shows the message and stays after a move; a new category's hue starts as pistachio, its description may be empty; a saved day's only slot goes with its category; Undo skips a record changed since; "water" kept in the shots' baseline as the brief listed it; editing a chip item changes that day only. Rejected: a workspace-ID field (not in the row; to Ideas); an x-api-key switch (the docs and the browser SDK use Bearer since 2026-10-21, and a CORS refusal would have shown "Saved · files when online", not the silent path).
- **Checks.** `npm run check`: 134 pass (116 kept, 14 assertions updated to S7's behaviour with the case kept; new `test/s7.test.js`, 18 cases with the two review fixes). `npm run smoke`: all passed, three runs in a row, with S7 cases (error line, categories, long-press Edit/Delete with Undo on four screens, a new category with fixed items in the picker and sheet, a deleted category's past day in its hue, rules 2 and 4) and the retaken shots through S6's cases. Two harness races fixed (S1's rename reload, S7's fixed-item entry); no case removed.
- **Review:** 0 error, 3 should-fix, 5 minor; verdict fix. The request matched the live docs on every point. Applied (the builder, continued; `Fixes` appended to the review): should-fix 1, a baseline label or fixed item removed in Settings had no Undo (rule 5): `store.undoLabels` and a "Deleted · Undo" toast; should-fix 2, the play-shots fixture still held the Shōmen category: now an invented "Studio", the test checks the whole file, shots retaken; should-fix 3, a task pulled on a not-yet-rolled-over past day stayed parked under its deleted category and showed nowhere: `rules.orphanToUnfiltered` at the rollover, a past-day untick and a paste, and Unfiltered lists such a task as a last guard. Minors 4 to 8 applied: builder choices in SPEC 8.3 marked as S7 defaults, unmarked S7 lines marked, a smoke long-press on a past day, category ids in the privacy wording, these records. No second review round (no error).
- **Portfolio.** `notes.md` two lines (Pedro's words of the Notes: line and of part B); `case.toml` state, outcome, a timeline line at 20:20 (UTC, Lisbon's time in December; taken just before the commit); `ia.json` (Parked, Settings, the picker; "Edit or delete" added, live); `task-states.json` (deleted, and a category deleted: parked → Unfiltered); shots `parked-error.png` and `settings-categories.png` added, `parked.png` and `settings.png` re-rendered. `tools/check.py` from the portfolio clone on a copy named `ram`: one error, the known one (task H4).
- **Not done:** the phone check; the APK run (the run chat reports it after the push).
- **Models that ran:** run chat Sonnet 5.5; builder Opus 5.5 (fresh, continued for the fixes and records); reviewer Opus 5.5 (fresh).

## 6 Dec 2026 · F1 merged into S7

Pedro: "I want f1 and s7 running together in one session. Combine them". His call against PROCESS's one row per session. Row F1 removed from the Queue; row S7 now holds the capture fix (part A, done first, its Notes: line carried), categories and editing (part B) and the kit (part C: privacy, Data safety, the retaken screenshots). One builder, one reviewer. A3's personal description becomes the seeded description of the personal category under B1. `docs/prompts/F1.md` deleted (its draft stays in `docs/archive/2026-12-06-prompt-F1-draft.md`); `docs/prompts/S7.md` rewritten, copied to `docs/archive/2026-12-06-prompt-S7-combined.md`. Run chat Opus 5.5; no agents.

## 6 Dec 2026 · S7 queued · Categories and editing

Pedro, same chat: "i want to be able to delete notes and add baked in options to genres other than personal. I need to create categories, fixed items in the categories, and be able to delete them, and delete or edit any item, parked or otherwise". Not added to F1 (one row per session; F1 is the capture fix). It reverses SPEC 1 rule 5 ("Never deleted"), SPEC 3's fixed seven types and SPEC 14's "new slot types"; Pedro's call. Defaults set by the run chat, for his veto: new categories take one of the seven SPEC 11 hues (repeats allowed) and a one-line description for Haiku; deleting a category sends its parked tasks to Unfiltered and keeps past days as they were; long-press Edit/Delete on any item with a 6 s Undo and no confirm; rule 5 becomes "nothing is deleted without Pedro's action; every delete has Undo". No Fable plan review (PROCESS lists one for a plan that changes a lot): the builder writes the SPEC changes first, marked, and the reviewer checks them; Pedro vetoes. Added: row S7 in the Queue, `docs/prompts/S7.md` (copied to `docs/archive/2026-12-06-prompt-S7-draft.md`). Run chat Opus 5.5; no agents.

## 6 Dec 2026 · F1 queued · Capture fails on the phone

After the S6 push, in the same chat: the debug APK (release `latest`, built from accb6a1), the 512 icon, the feature graphic and a contact sheet of the six store screenshots were sent to Pedro. He saved his key and captured "buying cat food": no toast, filed to Unfiltered as "Buying cat food". Read by the run chat, nothing changed in code: that is SPEC 8.5's silent path (a status other than 2xx, 401, 403, 429 or 5xx), so the request is refused before Haiku reads it. anthropic-version 2026-10-21 confirmed valid (platform.claude.com/docs/en/api/versioning, read 6 Dec 2026); unconfirmed suspects: the nullable slot enum in PARSE_SCHEMA, the Bearer header, the model id. Found while showing the kit, missed by the S6 review: the Parked screenshot shows a Shōmen task (a real brand) and the shots show the real default baseline; the shots are not to be uploaded until F1 retakes them. Decided with Pedro (vetoable): F1 runs before H3's day of use; it also keeps and shows the error of a silently unfiled note, and changes SPEC 8.3 (pets, shopping, errands under personal; imperative titles). Added: row F1 in the Queue, `docs/prompts/F1.md` (copied to `docs/archive/2026-12-06-prompt-F1-draft.md`). docs/NEXT.md still holds the H3 prompt. Run chat Opus 5.5; no agents.

## 6 Dec 2026 · S6 · App icon and Play Store kit

Row added by Pedro: "build the full app icon and play store kit ... The icon should be the 4 squares, one of them empty and to be added." Run chat Opus 5.5 (not Sonnet 5.5 as the prompt says); builder a fresh Opus 5.5 agent; reviewer a fresh Opus 5.5 agent. Builder's notes: `docs/archive/2026-12-06-S6-build.md`; review, with the builder's Fixes appended: `docs/archive/2026-12-06-S6-review.md`; the prompt that ran: `docs/archive/2026-12-06-prompt-S6.md`; the spec before this row: `docs/archive/2026-12-06-spec-pre-S6.md`. The prompt's `Notes:` line was empty.

- **Icon (`tools/make_icon.py`).** The 2x2 grid with the bottom-right tile empty: same size, same 2 dp rules and frame, cream, nothing inside; work, personal and family keep their hues, the coaching tile is gone. Adaptive foreground (art inside the 66 dp safe circle), monochrome (three tiles opaque, the empty tile and rules transparent), legacy square and round, mdpi to xxxhdpi. The geometry is snapped to whole pixels so the frame and rules are one width on every side (review minor 3). Rejected and archived: a plus in the empty tile (reads as "add one more") and a dashed tile (breaks the rules the other three keep), `docs/archive/2026-12-06-S6-icon-rejected-{plus,dashed}.png`.
- **Play kit (`kit/play/`).** `icon-512.png` (full-bleed, Google masks it), `icon-foreground-1024.png`, `icon-monochrome-1024.png`, `feature-graphic-1024x500.png` (the grid and the tagline in Anton and Newsreader), six 1080x1920 screenshots from `tools/play-shots.js` (`npm run play-shots`; a fixture of invented content, a fake clock, the app as the APK with no key; byte-identical run to run), `listing.md` ("ram: one-day planner", 20/30, 77/80, 2494/4000, counted in code), `release-notes.md` (376/500), `privacy-policy.md` (and `www/privacy.html`, written from it by `tools/make_privacy.js` and served by Pages), `data-safety.md`, `content-rating.md`, `checklist.md` (every Play rule with its URL and read date; nine points marked not confirmed).
- **AAB (`.github/workflows/aab.yml`).** A gate job checks the four secrets; without them the build job is skipped and the run is green. With them: `bundleRelease`, signed by `jarsigner` with the upload key decoded to the runner's temp directory and removed after, uploaded as a workflow artifact, never a release. `apk.yml` and `android/app/build.gradle` unchanged (no release signingConfig, so S1's check stands). versionCode is the AAB workflow's run number; versionName is package.json's version plus it (raise `version` by hand per release). No keystore, password or key was created by an agent.
- **Spec.** Section 11 says the icon has one empty tile; section 14 no longer lists the Play Store as out of v1 and says why; section 15 and the header name S6.
- **Decided.** The privacy policy and Data safety follow the code, not the brief's "a transcript, nothing else": today's date, the slot descriptions and the Personal and Family chip labels (which can be real names) go with each note (SPEC 8.7). Data safety: "Collected: yes" (Other user-generated content), "Shared: no" under the user-initiated exception, both marked for Pedro with the alternative written down. Screenshots at 414x736 css px, because at 360x640 Today cuts the third item of a full slot. Target audience 18+. The AAB as its own workflow, signed in CI.
- **Checks.** `npm run check`: 116 pass (98 kept; new `test/kit.test.js`, 18 cases): the icon's pixels at every density and form (the four tile colours, ink rules of one width, the empty tile transparent in the mask, only the palette), the 512 icon (512x512, RGBA, under 1 MB, opaque corners), the masters, the feature graphic (1024x500, no alpha), 2 to 8 screenshots at 1080x1920, the listing and release-notes lengths and their stated counts, every kit file, the privacy page in step with its Markdown and its retry wording, exactly one network call in `www/js/`, the AAB workflow's guard rails, no key-shaped string or apiKey value under `kit/` or `docs/`. `npm run smoke`: all passed, new S6 cases: the six shots (size, no key, no outside request, no parked title or count on Today, the focus view, Plan and the slot sheet, no counter on Today, invented names only) and the privacy page at 360 px (no overflow, the look, the bundled fonts). No case was removed. One smoke run after the icon change ended "1 failed" with its output not kept; four runs after it passed.
- **Review:** 0 error, 2 should-fix, 7 minor; verdict fix. Applied: should-fix 1 (the policy said "at most three attempts in all"; a note refused for its key is resent on every open until the key is fixed), should-fix 2 (Data safety names the automatic resends and argues the exception from the capture), minor 3 (the frame was 1 px thicker at the bottom and right), minor 4 (the 500-character rule cited), minor 6 (the public placeholder no longer names a task or Pedro), minor 8 (SPEC 14). Minor 7 (no privacy link inside the app, which Play asks for) went to Ideas and H8. Minors 5 (Settings shot with "P…" and "C…", SPEC 11's own ellipsis rule; no width fixes it) and 9 (default baseline labels in the shots) are left for Pedro's veto. No second review round (no error).
- **For Pedro, added:** H6 (Play Console account), H7 (the upload keystore on his own computer and the four secrets), H8 (contact email and the privacy URL; the in-app link), H9 (the closed test, and Copy backup before swapping the debug APK for the Play build, since the uninstall deletes ram's data).
- **Portfolio.** `notes.md` line; `case.toml`: `state`, `[outcome]` evidence and next, a timeline line at 18:45: the current time when written, since the S6 commit does not exist yet (the last real commit after `git fetch --depth=50` is 4f55337 at 18:13, the prompt fix); the run chat corrects it to the commit time if it differs. `tools/check.py` from the portfolio clone, on a copy named `ram`: one error, the known one (ram is not a `[[source]]` in `sources.toml`, task H4). No screen moved in `ia.json`; no shot added (the Play screenshots are store art, not the 720 px screens `case.md` uses; the smoke run left `portfolio/shots/` unchanged).
- **Not done:** the phone check, the APK and AAB runs (the run chat reports them after the push).
- **Models that ran:** run chat Opus 5.5; builder Opus 5.5 (fresh, continued once for the fixes and records); reviewer Opus 5.5 (fresh).

## 6 Dec 2026 · S6 queued · Icon and Play Store kit

Pedro asked for the full app icon and the Play Store kit, the icon being four squares with one empty "to be added". Run chat Sonnet 5.5 wrote the prompt and the BACKLOG row S6; nothing built, no agents. Decided: the empty tile is the bottom-right one, plain cream with the same rules; a plus or a dashed outline is rejected for the builder to archive (a plus reads as a button, a dash breaks the rule of SPEC 11). The coaching tile is the one removed. Signing stays with Pedro: agents never create or hold a keystore, so the AAB job runs only when he adds the secrets (H6 to H9). Files: `docs/prompts/S6.md` (current), `docs/archive/2026-12-06-prompt-S6-draft.md` (first draft, left as written). Correction 18:15: the draft told the run chat to archive docs/NEXT.md, which holds the H3 prompt; the current file says docs/prompts/S6.md.

## 6 Dec 2026 · S5 follow-up · timeline time

portfolio/case.toml timeline line for S5 corrected from 17:27 (the commit that added the row) to 17:40 (the S5 build commit 7474780). Run chat Sonnet 5.5; no agents.

## 6 Dec 2026 · S5 · Full export

Row added by Pedro the same day: "I want to be able to export all the data from ram. All done and not done tasks per day, all the backlog, parked items, etc." Run chat Sonnet 5.5; builder a fresh Opus 5.5 agent; reviewer a fresh Opus 5.5 agent. Builder's notes: `docs/archive/2026-12-06-S5-build.md`; review: `docs/archive/2026-12-06-S5-review.md`; the prompt that ran: `docs/archive/2026-12-06-prompt-S5.md`; the spec before this row: `docs/archive/2026-12-06-spec-pre-S5.md`. The prompt's `Notes:` line was empty.

- **Rules (`www/js/rules.js`, pure).** `exportText({baseline, slotTypes, days, tasks}, now)` and `csvField`. Markdown: planned days newest first (each slot's items `[x]` or `[ ]`, chips and pulled tasks marked as such, the baseline snapshot ticked or not, the stash); every task with a slot (parked, pulled or done) with its state, dates, who, why and words as said; the unplaced and pending captures; the baseline list; a fenced CSV of every item (`date,slot,text,kind,done`). It is never handed the settings row, so no `apiKey` can reach it.
- **Store (`www/js/store.js`).** `exportText(now)`: one read-only transaction; only the baseline list leaves the settings row. Nothing is written.
- **Settings.** "Copy export" between "Copy backup" and "Paste backup", with Copy backup's clipboard fallback; if both ways to the clipboard fail, a read-only box shows the text to copy by hand. "Copy backup" and "Paste backup" are unchanged.
- **Spec.** Section 10 describes Copy export; sections 5, 12 and 15 and the header name it.
- **Checks.** `npm run check`: 98 pass (S4's 92 kept; new `test/export.test.js`, 6 cases): a fixture database with every kind of day and task in every state; only planned days, newest first; every item, chip, stash item, task and capture; the CSV row for row; no key even when one is handed in; the input not mutated; through the store with a key set, the database identical before and after. `npm run smoke`: all passed, new S5 cases in APK mode with a key typed in: the button next to Copy backup and only in Settings; the clipboard text with the done and not-done marks, both days, every task title, the capture, the baseline list, the CSV and no key; the store unchanged; Today, the focus view, the past day, Parked and the Plan board read the same before and after; the fallback box with no clipboard. No case was removed.
- **Decided, for Pedro's veto.**
  - Only `rules.isPlanned` days are exported (the row's words; S4's call): a default with only baseline ticks is left out, so those ticks are not in the export.
  - "The parked list" is every task that has a slot, whatever its state; unplaced and pending tasks are under "Unplaced captures". Every task appears once, with the words as said.
  - The visible fallback box (review minor 3): Copy backup has none, but the row's smoke wording asked for one, and without it the export cannot be reached on a WebView that refuses the clipboard. It shows parked titles and several days, in Settings, only after a tap and only when the clipboard fails.
  - Rejected: a CSV-injection guard (the export is Pedro's private text).
- **Review:** 0 error, 0 should-fix, 5 minor; verdict pass. The builder (continued) applied minors 1 (a transcript with line breaks stays on one line), 2 (the CSV fence outgrows any backticks in an item), 4 (one fallback box at a time) and 5 (smoke also compares the focus view and a past day), and kept 3 for Pedro's veto, with answers appended to the review. No second review round (no error).
- **Portfolio.** `notes.md` line; `case.toml`: `state`, a timeline line at 17:27 (the real commit time of the row Pedro added; the build commit has no time yet), `[outcome].evidence`. The run chat corrects the timeline time if the build commit should be the one it names. `tools/check.py` from the portfolio clone, on a copy named `ram`: one error, the same as before (ram is not a `[[source]]` in the portfolio's `sources.toml`, task H4). No screen moved in `ia.json` (Settings was already live) and no shot changed (the Backup row is below the fold of `settings.png`).
- **Not done:** the phone check and the APK run (the run chat reports it after the push).
- **Models that ran:** run chat Sonnet 5.5; builder Opus 5.5 (fresh, continued once for the fixes and records); reviewer Opus 5.5 (fresh).

## 6 Dec 2026 · S4 · Today and history

Run chat Sonnet 5.5; builder a fresh Opus 5.5 agent; reviewer a fresh Opus 5.5 agent. Builder's notes: `docs/archive/2026-12-06-S4-build.md`; review: `docs/archive/2026-12-06-S4-review.md`; the prompt that ran: `docs/archive/2026-12-06-prompt-S4.md`; the spec before this row: `docs/archive/2026-12-06-spec-pre-S4.md`. The prompt's `Notes:` line was empty.

- **Rules (`www/js/rules.js`, pure).** Section 7:
  - the baseline snapshot (`baselineSnapshot`; `plannedDay` now takes the Settings list);
  - what counts as planned (`isUntouchedDefault`, `isPlanned`) and history's step (`previousDay`);
  - the board grid (`boardGrid`) and `isPast`;
  - ticks (`tickItem`, `tickBaseline`) and the task behind a task item (`taskAfterTick`: pulled ⇄ done);
  - the rollover (`staleTasks`, `dropTaskItem`) and `msToMidnight`.
- **Store (`www/js/store.js`).** Each move is one transaction:
  - `rollover`: each pulled task whose day has passed goes back to parked through S3's `releaseTask`, and its unticked item leaves that day.
  - `showToday`: the rollover; today's default when the date has none; the snapshot retaken the first time a date is shown as today. That first show is marked by the `meta` row `shown`, now in SPEC section 5.
  - `tickItem` and `tickBaseline`; `days` and `previousDay`.

  `planDay` takes the snapshot when it creates a day. Plan's S3 moves and `Store.addItem` are reused unchanged.
- **Screens.**
  - Today (7.1): the date in Anton, with "‹" (hidden when there is nothing earlier) and "Today" (on a past day only); the baseline chips; equal tiles that fill the board for 1 to 4 slots, each the name with " ›" and its items; the mic bar.
  - Nothing planned: the cream board, "Nothing planned for today." and a black "Plan today", which opens Plan on today. S1's placeholder is gone.
  - Ticks (7.2): changed in place, so the line draws in 250 ms (none with reduced motion) and the words go to 50 %. Chips fill black with cream text.
  - The focus view: full screen in the slot's hue, the name at 76 px, large rows with square tick boxes, "‹ Today".
  - The date (7.3): rechecked on open, on coming to the foreground, and by a timer at local midnight.
  - History (7.4): one planned day back at a time, read-only but for ticks, with no mic bar.

  Today's header, chip row and mic bar are 22 px tighter in all, so three slots of three items fit at 360×740 with 44 px rows.
- **Checks.** `npm run check`: 92 pass. New `test/today.test.js` (15 cases): every rule of section 7, then the store, with a fake clock (node:test's mock timers):
  - the rollover on the next day, with the ticked task kept done;
  - the snapshot, taken on creation and on first show, never by a later Settings edit or a clock moved backwards;
  - tick and untick of a task item;
  - history over Plan's untouched defaults;
  - midnight, also across the October DST change.

  `npm run smoke`: all pass, three runs in a row. It adds, with Playwright's clock:
  - the empty state and "Plan today";
  - boards of 1, 2, 3 and 4 slots measured as equal tiles that fill the board, and a 3 × 3 board with every row whole;
  - ticks with their line, 50 % and the black chip; a reload keeps them; the focus view shows and makes the same ticks;
  - the next day, on coming to the foreground: the unticked pulled task is back in Parked, the ticked one stays done, and yesterday is one "‹" away, read-only but for ticks, with no mic bar;
  - midnight with the app open, and with a slot sheet open;
  - the rollover on app open;
  - no counter and no parked title or count on Today, the focus view or a past day.

  S1's "the static 2x2 placeholder" case now checks that there is no placeholder and that the empty state shows (the row removes the placeholder). No case was removed. Shots: `today.png` redone, `crossed.png` new.
- **Decided: the open question (S3), Plan's untouched default days.** A day shows on Today and counts for history's "‹" only when it has a slot and is not an untouched default. An untouched default was never saved, holds no item and nothing stashed, and still has the preset and slot types section 4 gives its weekday.
  - Why: Plan opens on tomorrow every time and writes the default at once. Read literally, 6.2 ("a day exists for Today as soon as it has one slot") would put empty Work and Personal tiles on almost every morning in place of the empty state, and would fill history with days nobody planned.
  - Any change or Save day makes a day a plan. The stored default stays for Plan, and "Plan today" opens on it.
  - Baseline ticks alone do not make a plan, so a date where only chips were ticked is not a stop for "‹" (review minor 3).
  - SPEC 6.2, 7.1 and 7.4 now say all this, marked as S4's call for Pedro to veto.
  - Rejected: the literal reading.
- **Decided, also.**
  - Today writes today's default when the date has none, so the baseline chips have a day to be ticked on. It is untouched, so the empty state still shows.
  - The snapshot is frozen after a date's first show as today, today's included: a chip added in Settings appears from the next day.
  - A pulled task that goes back to Parked at the rollover also leaves its past day. Otherwise history would show a parked title (rule 2). Typed items, chips and ticked task items stay as they ended.
  - Unticking a done task on a past day sends it back to Parked, and its row leaves that day at once. Nothing is deleted, but a mistaken tap there is undone by pulling the task again from Parked (review minor 4).
  - The Today tab returns from a past day, as "Today" does.
- **Review:** 0 error, 2 should-fix, 4 minor; verdict fix. The builder (continued) applied both should-fix and minors 1 and 2, and recorded minors 3 and 4. No second review round (no error). Answers are appended to the review.
  - should-fix 1: the portfolio records were not yet written. Now they are; see Portfolio below.
  - should-fix 2: the open-question decision was not recorded. It is now in this entry and in SPEC 6.2, 7.1 and 7.4 (the spec before S4 is archived).
  - minor 1: a slot sheet left open across midnight could still write to the day that had just passed. Now, at a date change, what was typed is written, the sheet and the picker close, and Plan moves to the new tomorrow (smoke case). A store-side past-date guard was rejected: it would read the real clock, and the store tests use fixed December dates.
  - minor 2: a clock moved backwards retook a snapshot. "First shown" now means a date later than any shown before (unit test), and the `meta` row is in SPEC section 5.
  - minor 3: recorded in SPEC 7.4 and above.
  - minor 4: recorded above.
- **Portfolio.**
  - `case.md`'s gallery: `today.png` and `crossed.png` replace the Today and Crossed-out mockups, in gallery order. The mockup files stay. Every screen in the gallery is now a built one.
  - `ia.json`: Today, Slot focus and Past day are live.
  - `task-states.json`: done → pulled (untick), and the rollover named on pulled → parked.
  - `case.toml`: new state, outcome evidence and next, and a timeline line. Its time (17:00) was written before the commit; the run chat corrects it if the commit time differs. S3's line (16:24) matches its commit.
  - `notes.md`: one line.
  - `tools/check.py` from the portfolio clone, on a copy named `ram`: one error, the same as before (ram is not a `[[source]]` in the portfolio's `sources.toml`, task H4).
- **Phone check note:** the S4 check is unchanged. If a crossed-out pulled task on a past day is unticked, it goes back to Parked and leaves that day.
- Models: Claude Sonnet 5.5 (run chat), Claude Opus 5.5 (builder), Claude Opus 5.5 (reviewer).

## 6 Dec 2026 · S3 · Plan

Run chat Sonnet 5.5; builder a fresh Opus 5.5 agent; reviewer a fresh Opus 5.5 agent. Builder's notes: `docs/archive/2026-12-06-S3-build.md`; review: `docs/archive/2026-12-06-S3-review.md`; the prompt that ran: `docs/archive/2026-12-06-prompt-S3.md`. The prompt's `Notes:` line was empty.

- **Rules (`www/js/rules.js`, pure).** Sections 4 and 6:
  - defaults by weekday (`defaultTypes`, `plannedDay`);
  - the date floor and the label (`planFloor`, `stepPlan`, `canStepBack`, `planLabel`);
  - the sheet's words (`sheetHeader`, `isFull`, `fullLine`);
  - the picker (`pickerTiles`, `canRemoveSlot`) and "Look in parked" (`parkedFor`: that slot type's `parked` tasks only, newest first, never unplaced);
  - the day moves `addSlot`, `swapSlot`, `removeSlot`, `applyPreset` (with `canApplyPreset`), `removeItem`, `setItemText`, `saveDay` and `releaseTask`.

  Each move returns a new day and the pulled tasks it lets go.
- **Store (`www/js/store.js`).** Every Plan state move is one transaction. `planDay`: the first open of a date applies its default and writes it. `setPreset`, `addSlot`, `swapSlot`, `removeSlot`, `removeItem`, `setItemText` and `saveDay` all go through `_dayMove`, which refuses any day `dayError` rejects (so no whole-day write passes the cap) and sends released tasks pulled → parked. `addPerson` handles family's "+ person". Items still enter only through S1's `Store.addItem`.
- **Screens.**
  - The Plan board (6.1): the date in Anton with "today", "tomorrow" or nothing under it; "‹" and "›", with "‹" off on today. The Weekday / Weekend / Trip chips. Four equal positions: a hue tile with its name, "N of 3" and "swap", or a dashed "+ Slot · optional". "Save day" stamps `savedAt` and goes to Today.
  - The slot sheet (6.3), in three forms:
    - free text, with "+ add item";
    - work's three numbered fields;
    - personal and family's chip row and "Also", with family's "+ person".

    At 3 of 3, "+ add item" is hidden, the chips not included and "Look in parked" are dimmed, and the "Slot full" lines show. "Look in parked ›" is collapsed on each open, with no count; it shows the newest 5, "+N older", "+ add" ("full" at 3 of 3) and "Nothing parked here."
  - The slot picker (6.4): two columns of the seven hue tiles, the day's types struck through, "Cancel", and "Remove slot" from swap. No confirm.

  Settings now draws under `body[data-busy]`, so the smoke run waits for it.
- **Checks.** `npm run check`: 77 pass. New `test/plan.test.js` (20 cases): every rule of section 6 (defaults, chip re-apply, swap, stash and return, remove, the date floor), then the same moves through the store.

  `npm run smoke`: all pass (230 ok lines). It adds:
  - Plan opens on tomorrow, written at once; never before today; next Wednesday with no other day on screen;
  - the chips;
  - the cap through typing, a chip and a pulled task, each with a forced click on the disabled control;
  - no parked title or count on the board, the picker or a collapsed sheet, with the demo seed's parked tasks present;
  - "Look in parked" lists only its type;
  - pull and remove against the Parked tab;
  - swap and swap-back return the same items;
  - Remove slot; "+ person"; a reload; Save day.

  S1's "plan: four open positions" now runs after a Trip tap, since tomorrow opens on its default. No case was removed. Shots: `plan.png` redone; `slot.png` and `picker.png` new.
- **Decided.**
  - The first open of a date writes its default day (section 4's "first time", 6.2's "at once").
  - A ticked (done) task item leaving a slot is stashed with the other items; only pulled tasks go back to parked.
  - "+ person" is dimmed at 3 of 3.
  - A pulled task shows as its title with "×" back to parked, not as an editable field.
  - The picker's eighth cell is cream, and a taken tile is struck through but not dimmed (dimming a hue is a tint).
  - **Positions (review minor 3, a reading):** `day.slots` is an ordered list of 1 to 4 with no holes (section 5). The board shows the set slots first and the open positions after. "+ Slot" fills the first open position, and Remove slot closes the gap. Keeping holes would change section 5's data shape for a placement Today never shows (7.1 has no empty placeholders).
- **Review:** 0 error, 2 should-fix, 3 minor; verdict fix. The builder (continued) applied both should-fix and minor 4, recorded minor 3 and left minor 5. No second review round (no error).
  - should-fix 1: on a saved day, the Trip chip emptied every slot. `canApplyPreset` now refuses a chip that would leave a saved day with no slot; Trip is dimmed there. Covered by tests and two smoke cases.
  - should-fix 2: a typed item was written only on Enter or blur. Edits are now also written after a 400 ms pause, and every field of the open sheet is written when the app is put away (`visibilitychange`, `pagehide`, the APK's `appStateChange`). Covered by three smoke cases, one across a reload.
  - minor 3: "+ Slot" does not take the tapped position. Not changed; the reading is under Decided above.
  - minor 4: re-tapping the chip the day already carries re-applied it. Now it does nothing (section 4: "another chip"). Covered by tests and a smoke case; one S3 store test changed its route (Weekend then Weekday), not removed.
  - minor 5: real first names are quoted in `docs/archive/2026-12-06-S1-review.md:35`. This is not S3's: the archive is never edited.
- **Open, for Pedro (H5 in BACKLOG):** whether to accept those names in the archived S1 review or have a chat rewrite that file (an exception to the archive rule that only he can make). They are also in git history.
- **For S4:** opening a date in Plan writes its default day, so stepping "›" leaves unsaved days with empty slots on every date passed. S4 decides, against 7.1 and 7.4, whether such a day counts as planned on Today and for history's "‹".
- **Portfolio.** In `ia.json`, Plan, the slot sheet and the slot picker are now live. `task-states.json` gives the pulled → parked move its swap. The gallery's Plan, slot sheet and picker mockups are replaced by the smoke run's shots; the mockup files stay. `case.toml` has a new state, outcome and timeline line. The S3 timeline time (16:30) was written before the commit; the run chat corrects it if the commit time differs. `tools/check.py` from the portfolio clone: one error, the same as before S3 (ram is not a `[[source]]` in the portfolio's `sources.toml`, task H4); checked on a copy named `ram`, since the folder-name check reads the directory name.
- **Phone check note:** swap-back returns typed items and chips. Pulled tasks go back to Parked when their slot is swapped away (6.4) and do not return with it.
- Models: Claude Sonnet 5.5 (run chat), Claude Opus 5.5 (builder), Claude Opus 5.5 (reviewer).

## 6 Dec 2026 · S2 · Capture and Parked

Run chat Sonnet 5.5; builder a fresh Opus 5.5 agent; reviewer a fresh Opus 5.5 agent. Builder's notes: `docs/archive/2026-12-06-S2-build.md`; review: `docs/archive/2026-12-06-S2-review.md`; the prompt that ran: `docs/archive/2026-12-06-prompt-S2.md`. The prompt's `Notes:` line was empty.

- **Speech.** `www/js/speech.js`: one interface (`start`, `stop`, `onPartial`, `onFinal`, `onError`, plus `cancel`), en-GB only. Two back ends: in the APK, Android's recogniser through `@capacitor-community/speech-recognition` 8.0.0, pinned (its peer is `@capacitor/core >=8.0.0`, so no own plugin was needed), reached through `window.Capacitor.Plugins`; on the web, `webkitSpeechRecognition` where the browser has it. The recogniser is restarted after each silence and the pieces are joined into one session. The plugin reports no error to the page after `start`, so its listening flag is polled, and three empty segments in a row count as failed.
- **Android.** Exactly two permissions, `INTERNET` and `RECORD_AUDIO`, plus the `<queries>` entry for `android.speech.RecognitionService`. The static "Capture" shortcut is in `res/xml/shortcuts.xml` (a VIEW intent to `com.apcanario.ram://capture`). www/ reads it through `@capacitor/app` 8.1.2: `getLaunchUrl` on a cold start, `appUrlOpen` when the app is already open. The 9.x line of `@capacitor/app` needs Capacitor 9, so 8.1.2. `cap sync` regenerated the two plugin Gradle files.
- **The parse (8.3).** Read from platform.claude.com/docs on 6 Dec 2026 (API overview, Developer API keys, Authentication, Structured outputs):
  - auth header `Authorization: Bearer <key>` (`x-api-key` is the legacy fallback; send only one);
  - `anthropic-version: 2026-10-21`;
  - structured output as `output_config: {format: {type: "json_schema", schema}}`, with no beta header (the old `output_format` is deprecated and needs one) and `additionalProperties: false` on objects;
  - browser requests need `anthropic-dangerous-direct-browser-access: true`, and ZDR or a customer-managed key refuses them with 401 "CORS requests are not allowed for this Organization".

  The request is `POST https://api.anthropic.com/v1/messages`, `claude-haiku-5-5`, `max_tokens` 300, 15 s timeout, the system prompt of 8.3 word for word (a test compares it with this spec), and the transcript alone as the user message. Validation is as 8.3 says, and nothing is logged. The schema has never been sent to the API: if every capture lands in Unfiltered on the phone, suspect the schema.
- **Filing (8.4 to 8.6).** Every state move is in `store.js` (`capture`, `file`, `pending`, `moveTo`, `undoCapture`, the only deletion); every rule is in `rules.js`; `filing.js` decides the move and the toast.
  - Toasts: "Parked in {slot} · Undo" and "Saved · files when online" last 6 s with Undo. "Couldn't place this" shows the title and a slot dropdown and stays until a pick or a swipe. "API key rejected · check Settings".
  - Retries happen on app open, on return to the foreground and on `online`: oldest first, once per trigger, silently. The third failed attempt sends a task to Unfiltered. A 401/403 and an offline capture spend no attempt. Any other 4xx goes to Unfiltered silently.
  - Web preview: no key field, no call; a capture is saved as unplaced.
- **Screens.** The mic bar "Park something" sits above the tab bar on Today; S1's placeholder board stays until S4. The capture sheet has Listening…, the transcript, Stop, Cancel and "Type instead", with a 60 s safety stop. The Parked tab of section 9: groups under their hue tiles, Unfiltered last, newest 5 and "+N older", a row that opens in place with why, due, the transcript and "Move to", and Settings at the foot. S1's interim line is gone. `docs/CAPTURE-TESTS.md`: 12 sentences.
- **Checks.** `npm run check`: 57 pass. It adds the request field for field, validation against 11 hand-written 200 replies, every row of the 8.5 table through the code and through the store with the toasts, retries, offline, no key, the web preview, Undo, Move to, the groups, ages and both speech back ends against fakes. The manifest case was changed to INTERNET and RECORD_AUDIO, not removed. `npm run smoke`: 125 pass. It adds the capture sheet with a fake recogniser (a pause keeps listening), typed captures with mocked replies landing under Coaching and in Unfiltered, the toasts, Undo, the pick, retries on `online`, the shortcut cold and warm, the Parked tab, and nothing parked on Today, the mic bar or the sheet after captures. The fixtures are hand-written in the documented shapes; no agent made a live call. Shots: `capture.png` is new; `parked.png` and `today.png` were redone.
- **Decided.** After a pick from "Couldn't place this", Undo sends the task back to Unfiltered instead of deleting it (rule 5 allows deletion only within 6 s of capture). The mic button is square (section 11: no radius).
- **Not done here.** Gradle did not run (no Android SDK); the workflow builds the APK. No real speech, Haiku reply or phone: that is the phone check, after H2.
- **Review**: 0 error, 2 should-fix, 4 minor; verdict fix. All six applied by the builder (continued). No second review round (no error).
  - should-fix 1: the "Couldn't place this" toast covered the mic bar and Parked's Settings. While a toast is up, the views give up its height. Smoke cases prove both stay clickable with the toast up.
  - should-fix 2: an unknown slot string kept the model's title. By the run chat's ruling it now follows 8.3 exactly: the transcript's first 80 characters, nothing else. This reverses the builder's decision in the build notes. A null slot with valid fields keeps them.
  - minor 1: a 4xx on a fresh capture showed a toast. It is now silent, as 8.5 says.
  - minor 2: the shortcut smoke cases did not prove listening. They now fake the speech plugin and assert `data-mode=listening` and one start.
  - minor 3: the `slot` schema had no type. It is now `{type: ["string", "null"], enum: [...]}`.
  - minor 4: a shortcut fired while typing threw the text away. The open sheet is now left as it is.
- Models: Claude Sonnet 5.5 (run chat), Claude Opus 5.5 (builder), Claude Opus 5.5 (reviewer).

## 6 Dec 2026 · S1 fix · APK run red

- The first APK run failed at `npx cap sync android`: Capacitor needs TypeScript installed to read `capacitor.config.ts`. Added `typescript` as a dev dependency (package.json, package-lock.json). Pages run was green.
- Model: Sonnet 5.5 (run chat), no agents.

## 6 Dec 2026 · S1 · Shell, data, look, APK shell

Run chat Sonnet 5.5; builder a fresh Opus 5.5 agent; reviewer a fresh Opus 5.5 agent. Builder's notes: `docs/archive/2026-12-06-S1-build.md`; the prompt that ran: `docs/archive/2026-12-06-prompt-S1.md`.

- **Built.** `www/` (plain HTML, CSS, ES modules): the tab shell Today · Plan · Parked with their empty states (Today a static equal 2×2 placeholder in four hues until S4; Plan's board inert until S3; Parked "Nothing parked." and the Settings text button at its foot); the Settings sheet of section 10 (key field only in the APK, baseline list, personal and family chips, Copy backup without the key, Paste backup with one confirm that keeps the key, version); the look of section 11 with Anton and Newsreader bundled from `@fontsource` 5.3.1, Latin and Latin Extended, OFL texts beside them.
- **Data.** `www/js/store.js` and `www/js/rules.js`: IndexedDB `ram` v1 with meta, settings, slotTypes, days, tasks exactly as section 5, seeded from section 3; one upgrade step per version (`UPGRADE_STEPS`) and one data step per version for backups (`DATA_STEPS`), both tested with invented v2 and v3 steps; local date keys; the cap only in `rules.addItem`, reached by every entry point through `Store.addItem`.
- **Checks.** `npm run check`: 24 node tests (cap from typing, chip and pulled task; date keys in three time zones and across DST; export without the key; import round trip keeping the key; a key inside a pasted backup dropped; migration; repo scans for key-shaped strings, keystores other than `android/app/debug.keystore`, release signing, manifest permissions, network loads, the CSS palette). `npm run smoke`: 42 Playwright cases at 360×740 with `tools/seed-demo.json` (invented names, parked tasks in every slot type), including the S1 phone check scripted (copy, rename, reload, paste, old name back); writes `portfolio/shots/{today,plan,parked,settings}.png`.
- **Pages.** `.github/workflows/pages.yml` publishes `www/` (grv's, without the build step).
- **APK shell.** Capacitor 8.6.3 as grv: `capacitor.config.ts`, `android/` (portrait, `allowBackup="false"`, INTERNET only, FileProvider removed, cream splash, light theme), a new committed debug keystore and signing as grv's G6 E2, versionCode from the run number; `.github/workflows/apk.yml` (grv's, Java 21 and SDK steps, plus `npm run check` and the build number stamped into Settings) publishing `ram-debug.apk` to the prerelease `latest`; `docs/INSTALL.md`; an original icon (`tools/make_icon.py`: four hue tiles in black rules on cream). No speech, shortcut or microphone.
- **Decided.** The key scan matches `sk-ant-` followed by a key-length run, not the bare prefix the spec itself prints. Clipboard fallbacks for the WebView (paste box with Restore; `execCommand` copy). Parked with tasks before S2 says they are listed from the next update instead of building S2's groups early. Chrome draws "Ō" from the Latin face by decomposition, so the smoke test checks which face drew the glyph (CDP) and loads the Latin Extended faces on their own.
- **Not done here.** Gradle did not run in the agent's workspace (no Android SDK); the workflow builds the APK. Playwright's Chromium could not be downloaded; smoke ran on the installed Chrome. The portfolio check's one error (ram not yet a source in apcanario/portfolio) predates S1.
- **Review** (`docs/archive/2026-12-06-S1-review.md`): 0 error, 3 should-fix, 6 minor; verdict fix. All nine applied by the builder (continued), so no second review round:
  - should-fix 1, `putDay` wrote a day past the cap: `rules.dayError` (at most 4 slots, no type twice, at most 3 items, section 5's shape) and `putDay` refuses what it rejects; store test.
  - should-fix 2, a pasted backup could rename or recolour a slot type: names and hues now always come from section 3; only the chips come from the backup; tested.
  - should-fix 3, real names in `portfolio/notes.md` (from commit 600754c, not S1): the line now says "four real names". They remain in git history; Pedro's call.
  - minor 4, looser validation: a type twice, items and titles over 80, an unparsable `createdAt` and a date twice are refused (13 spoiled-backup cases tested); a 0-slot day stays valid, with the reason in a comment (the trip default is 4 open positions).
  - minor 5, chips on any type: refused outside personal and family and for a chip id not in that type's list; tested.
  - minor 6, row buttons could not shrink: `.row .btn.fit` may shrink to 45 % of the row; a smoke case shows a long label ending at 12 px with an ellipsis.
  - minor 7, the 3 px focus ring: now 2 px.
  - minor 8 and 9, records written before the review and "No code has run": this bullet, the Done line and `case.toml`'s evidence finished after the fixes.
  - After the fixes: `npm run check` 27 pass; `npm run smoke` 43 pass.
- Models: Claude Sonnet 5.5 (run chat), Claude Opus 5.5 (builder), Claude Opus 5.5 (reviewer).

## 6 Dec 2026 · R0 · Pedro's answers

Same Fable chat, after the review was delivered. No agents, no code.

- Pedro on the mic (Question 2): "Yes, mic button tap to start and tap to stop." SPEC 8.1 and 8.2: tap to start, tap to stop; a pause does not end listening (the module restarts Android's recogniser and joins the pieces); a 60 s safety stop, added by the review so a forgotten sheet does not listen on. This replaces the review's "stops on silence".
- Pedro on tasks with no slot: "Tasks that don't get a section go to a 'un filtered parked tasks' section." SPEC 8.4, 8.5, 9 and the task states: an `unplaced` task is saved at once into an "Unfiltered" group at the end of the Parked tab and is moved from there with "Move to". The "Couldn't place this" toast with its dropdown is kept as a shortcut; it no longer waits for a pick and no longer returns on the next open. Retries that fail go to Unfiltered silently. Decided by the review, open to veto: keeping the toast at all.
- Pedro on Question 5: "what key?". Task H2 in BACKLOG now says what the key is and where it comes from.
- BACKLOG S2: bullets and phone check follow the two changes.
- docs/REVIEW-R0.md: a closing section with his answers (the archive copy of the review as delivered is untouched). SPEC before these answers: `docs/archive/2026-12-06-spec-r0.md`.
- portfolio/notes.md: one line. docs/NEXT.md: unchanged, S1 builds neither capture nor Parked's content.
- What went wrong: commit 104cd25 carries this entry's title but only the archive copy of the spec. The script that made the edits stopped on a quoting error and the commit ran anyway; caught on reading the output, and the edits landed in the next commit. Nothing was forced.
- Models: Claude Fable 5.2 (this chat). No agents.

## 6 Dec 2026 · R0 · Plan review

One Fable chat, alone: no agents, no code, no builds. Verdict: go with changes. Findings, ranked, with sources: `docs/REVIEW-R0.md` (archive copy `docs/archive/2026-12-06-review-r0.md`).

Checked against live documentation: Android WebView and Capacitor speech support, Trusted Web Activity requirements, on-device Web Speech on Android, Android static shortcuts, the Claude API's browser (CORS) rules, headers, structured outputs and the Haiku 5.5 id and price. Read `apcanario/groovebox` (de0c8d4) to see what "same wrap as grv" is: Capacitor 8.6.3.

Changed, file by file:

- **docs/SPEC.md**, rewritten in numbered sections (the design chat's version is `docs/archive/2026-12-06-spec-pre-r0.md`):
  - [blocker B1] Platform: the wrapper is named, Capacitor as on grv; speech is Android's recogniser through a native plugin, not `webkitSpeechRecognition`, which the WebView does not have; the Capture shortcut is an Android static shortcut; no service worker. A Trusted Web Activity was considered and rejected (asset links at the origin root, second pipeline, storage and key in Chrome under an origin shared with the other Pages sites).
  - [blocker B2] The backup never contains the API key; an import never overwrites it.
  - [gap] Plan reaches today (was: never before tomorrow); Today's empty state with "Plan today".
  - [gap] Saving: every change written at once; "Save day" stamps and goes to Today.
  - [gap] Swap and remove: pulled tasks back to Parked, other items to a per-day stash. Default chips on a day with items.
  - [gap] Task states: `pending` and `unplaced` added; `pulled` returns to `parked` when removed or when its day passes unticked.
  - [gap] The date rollover; history steps to the nearest earlier day; per-day baseline snapshot.
  - [gap] Capture: the capture sheet, the full Haiku system prompt, schema and validation (the model no longer returns the transcript), the error table, retries, the no-key case, persistence of "Couldn't place this".
  - [gap, proposal for Pedro's veto] Toast "Parked in {slot} · Undo" (was "Parked · Undo"); a Parked row opens to show why, due, transcript and "Move to".
  - [gap] Mic bar: tap, label "Park something" (the mockup said "Hold to park something").
  - [gap] The web preview has no key field. Settings contents and where it opens from. Empty states. Text limits and shrink-to-fit floor. Fonts from `@fontsource` with Latin Extended.
  - [gap] Data: `schemaVersion`, migration mechanism, UUIDs, `rules.js` as the one home of the cap.
  - [contradiction] No `items` store; `inkInverted` removed; `slots[1..4]`; ticked text 50 %; disabled is 35 % ink, not grey; at 3 of 3 the parked row behaves as mockup 4; a chat's ideas go to BACKLOG Ideas.
  - [new] Section 12, Checks: `npm run check` and `npm run smoke`, with the cap and the no-parked-anywhere rule tested by machine. Section 13 lists every difference from the approved mockups.
- **docs/BACKLOG.md** (previous version `docs/archive/2026-12-06-backlog-pre-r0.md`):
  - [blocker B3] Rows reordered so each can be tested when it closes: S1 also builds the APK shell; S2 is capture and the Parked tab; S3 is Plan; S4 is Today and history. Still four.
  - Each row now has "Done when" (what agents prove) and "Phone check" (Pedro, 3 to 5 minutes, exact steps).
  - New section "For Pedro": H1 Pages source, H2 the key, H3 one full day of use (was S4's done-when), H4 the case study's words.
  - Two Ideas added (due-day surfacing; a 04:00 day start). R0 to Done.
- **docs/PROCESS.md**:
  - "A session" rewritten: the run chat reads only CLAUDE.md, PROCESS and the row; builder and reviewer briefs; agents write notes, review and records to files and return ten lines; one review, the builder continued for fixes, the reviewer continued once only after an error, no third round.
  - New section "Checks and the phone": the scripted gate, no key or live API call for agents, the `Notes:` line.
  - Record rule: unchanged; added what a build session archives and the file names.
  - Portfolio run rule: the builder does it; `git fetch --depth=50` before reading commit times; `[role].stack` and `task-states.json` named; screenshots come from the smoke run.
  - Hard rules: no key in tests, logs or exports; invented names in anything committed.
- **docs/prompts/S1.md** and **docs/NEXT.md**: the S1 prompt rewritten for the new row (the design chat's version is `docs/archive/2026-12-06-prompt-s1-design.md`; the R0 prompt that ran is `docs/archive/2026-12-06-prompt-r0.md`): groovebox cloned read-only as the model for the wrap, full builder and reviewer briefs, the `Notes:` line, the reply format.
- **portfolio/notes.md**: one line, the biggest finding.

Not changed, and why: `portfolio/case.md`, `case.toml` and the archived spec page (by instruction; `case.toml`'s stack line and `ia.json`'s source line are corrected by S1 under the run rule); `CLAUDE.md` (still a true summary); nothing on the locked list.

Decided: Capacitor over a Trusted Web Activity. Rejected: a fifth row for an APK-and-speech spike (the APK shell rides in S1 instead); a service worker; on-device speech (not on Android); stripping `due` because nothing acts on it (it is shown when he looks).

Open for Pedro, five questions with recommended answers: `docs/REVIEW-R0.md`. He vetoes; the spec already carries the recommended answers.

- Models: Claude Fable 5.2 (this chat). No agents.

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

### 2026-12-06 · S4 follow-up
Timeline time of the S4 line in portfolio/case.toml corrected from 16:58 to the real commit time 16:54 (9f4e6b0). Model: Sonnet 5.5.

### 2026-12-06 · H1 closed
Pedro: "H1 is done." H1 (Pages source: GitHub Actions) marked done in docs/BACKLOG.md. Model: Sonnet 5.5.

### 2026-12-06 · S5 added (Pedro)
Pedro, after H1: "I want to be able to export all the data from ram. All done and not done tasks per day, all the backlog, parked items, etc." Added as row S5 (Full export) to the Queue of docs/BACKLOG.md. "Copy backup" already exports the whole database as JSON without the key (SPEC 5); S5 adds the readable version. Not built in this chat: the row runs as a normal session. The H3 follow-up prompt is kept as docs/archive/2026-12-06-prompt-H3-draft.md and is run after S5 or in parallel with the day of use. Model: Sonnet 5.5.
