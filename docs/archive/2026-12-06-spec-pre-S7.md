# ram v1

Tagline: Don't overfill your RAM slots.

Revised by the R0 plan review, 6 Dec 2026 (`docs/REVIEW-R0.md`), and by row S4 the same day (untouched defaults and the snapshot mark: sections 5, 6.2, 7.1 and 7.4; the spec before S4 is `docs/archive/2026-12-06-spec-pre-S4.md`), and by row S5 (Copy export, section 10; the spec before S5 is `docs/archive/2026-12-06-spec-pre-S5.md`), and by row S6 (the icon's empty tile, section 11; the Play Store kit, sections 14 and 15; the spec before S6 is `docs/archive/2026-12-06-spec-pre-S6.md`). The spec as the design chat left it is `docs/archive/2026-12-06-spec-pre-r0.md`; the approved mockups are `docs/archive/2026-12-06-spec-page.html`. Where a mockup and this file differ, this file wins and section 13 says why. Lines marked **(R0 proposal)** are the review's additions that Pedro may veto (`docs/REVIEW-R0.md`, Questions). Pedro answered two of them the same day (tap to start and stop; an Unfiltered group): sections 8.1, 8.4 and 9.

## 1. Rules that override everything

1. **Hard cap.** Max 3 items per slot per day (baked-in chips count), so max 12 a day. Enforced in one place, the data layer (`addItem` refuses a fourth), and every entry point goes through it: typing, chips, pulling a parked task. Capture never adds to a day.
2. **Out of sight, out of mind.** Parked tasks are never surfaced unasked. No counts, badges, previews or "+N parked" on Today, Plan tiles, the picker or anywhere else. They appear only in the Parked tab, or after tapping "Look in parked" in a slot sheet. The only moments one is mentioned: the capture toast, and the "Couldn't place this" toast.
3. **One day on screen.** No week strip, calendar grid, upcoming list or count of planned days anywhere.
4. **No counters on Today.** No "2/3", no "4/4 slots", no streaks. Strikethrough is the only progress signal. (Plan and the slot sheet do show "N of 3": that is the cap, not progress.)
5. **Never deleted.** A parked task is never deleted by the app. The one exception is Undo within 6 s of its capture.
6. **The API key** is typed into Settings in the installed app only. It is never in the repo, a prompt, a chat, a test, a log, or an export.
7. **Names.** The repo is public: mockups, seeds, tests and screenshots use invented names ("partner", Sofia, Marta, Leo, Tomás). Real names are typed into the installed app only. An export contains them: it is private and never committed or pasted into a chat.

Purpose: each evening pick tomorrow's focus slots (up to 4); anything outside them gets voice-captured and parked under its slot.

## 2. Platform

- **One codebase, two shells.** A static web app in `www/` (plain HTML, CSS and ES modules, no framework, no bundler; dev-only npm packages for checks and the wrap).
  - **The app:** a Capacitor Android APK that bundles `www/`. Same pipeline as grv (`apcanario/groovebox`: `capacitor.config.ts`, `android/`, `.github/workflows/apk.yml`, `docs/INSTALL.md`, committed debug keystore, release `latest`). This is where ram is used.
  - **The preview:** the same `www/` on GitHub Pages (https://apcanario.github.io/ram/), for looking at screens and for the portfolio link. No API key field, no parsing (section 8.6).
- **Why Capacitor and not a Trusted Web Activity** (R0, checked 6 Dec 2026): the app inside Capacitor runs in the Android System WebView, which has no working Web Speech API, so speech goes through a native plugin (section 8.2). A TWA would keep `webkitSpeechRecognition` and the web manifest shortcut, but it needs `/.well-known/assetlinks.json` at the root of apcanario.github.io (a separate user-site repo), a second build pipeline, a service worker for offline, and it stores the data and the key in Chrome under the origin shared by every other apcanario.github.io site. Capacitor gives app-private storage, offline by construction, and a pipeline already proven on Pedro's phone.
- **Storage:** IndexedDB inside the app's own WebView storage. It survives updates installed over the old APK; an uninstall or Android's "Clear storage" deletes it (the app opts out of Android backup, as grv does). Web preview data and APK data are separate. Call `navigator.storage.persist()` once at start; ignore the answer.
- **Offline:** every asset is in the APK, fonts included. No service worker. Only speech recognition and the Haiku call need the network (section 8).
- Android only, phone portrait, 360 px wide and up. Light only.

## 3. Layers

1. **Baseline** (health, daily, outside slots): no takeout · meds · ataraxia · water. Editable list in Settings, tick chips on Today.
2. **Slots:** 1 to 4 per day (4 is the ceiling, not a target). The seven slot types are fixed in v1 (no adding, renaming or recolouring a type). Id, display name, hue, how its items are entered:

| id | name | hue | items |
|---|---|---|---|
| work | Work | #B6DB3F pistachio | 3 numbered fields (Big 3) |
| personal | Personal | #FF8F80 salmon | baked-in chips: partner · house · meals · chores · inbox; plus "Also" free text |
| family | Family | #A98BF0 violet | baked-in chips: parents · best friends; named people become chips; plus "Also" free text |
| sports | Sports | #5AA7F2 soft sky blue | free text |
| shomen | Shōmen | #F2503F coral red | free text |
| coaching | Coaching | #FFC233 mustard | free text |
| apps | Apps | #3FD0AC mint | free text |

3. **Parked:** tasks parked per slot type, out of sight.

## 4. Defaults

Applied by Plan the first time an unplanned date is opened, by that date's weekday:

- weekday (Mon to Fri): work + personal, 2 open
- weekend: personal, 3 open
- trip: 4 open

Slots are defaults, not locks: any can be swapped or removed, and work can be added on a weekend.

The chips Weekday / Weekend / Trip show which default the day carries (`day.preset`). Tapping another chip re-applies that default: slot types in both sets keep their items; a slot that leaves is handled as a swap (section 6.4).

## 5. Data

IndexedDB database `ram`, `schemaVersion` 1. One module (`www/js/store.js`) owns every read and write; one pure module (`www/js/rules.js`, no DOM, no IndexedDB) owns the rules of sections 1, 6 and 7 so they can be unit-tested.

```
meta      {schemaVersion}; and a second row "shown": {date}  // the latest date shown as today (7.4); not in a backup
settings  {apiKey, baseline[{id, label}]}
slotTypes {id, name, hue, bakedIn[{id, label}]}            // seven rows, seeded from section 3
days      {date, preset: weekday|weekend|trip, savedAt|null,
           slots[1..4]{type, items[0..3]{id, text, done, kind: text|chip|task, chipId?, taskId?}},
           stash{type: items[]},                            // section 6.4
           baseline[{id, label, done}]}                     // snapshot, section 7.4
tasks     {id, slot|null, title, who|null, why|null, due|null, transcript, createdAt,
           status: pending|unplaced|parked|pulled|done, day|null, attempts}
```

- `date` and `due` are local dates `YYYY-MM-DD`, built from local year, month and day. Never `toISOString()`.
- Ids are `crypto.randomUUID()`.
- Text limits: an item or title is at most 80 characters; a chip label 24.
- **Migrations:** `onupgradeneeded` runs one function per version step; an export carries `schemaVersion` and an import of an older version runs the same steps. v1 has no steps; the mechanism and its test exist from S1.
- **Export** (Settings, "Copy backup"): the whole database as JSON on the clipboard, **without `apiKey`**. **Import** (Settings, "Paste backup"): validates shape and version, then asks once "Replace everything on this phone?" and replaces everything except `apiKey`. This is the only confirm dialog in the app. The readable "Copy export" (S5) is a different thing, for reading only: section 10.

### Task states

```
spoken ─▶ pending ─▶ parked ⇄ pulled ─▶ done
              └────▶ unplaced ─▶ parked
```

- `pending`: transcript saved, not parsed yet (section 8.5); shown nowhere. `unplaced`: no slot; it sits in the "Unfiltered" group of the Parked tab until Pedro moves it (sections 8.4, 9).
- `parked → pulled`: "+ add" in a slot sheet. The task becomes an item (`kind: task`, `taskId`), `task.day` is that date.
- `pulled → done`: the item is ticked. Unticking returns it to `pulled`.
- `pulled → parked`: the item is removed from the day, its slot is swapped away, or its day has passed with the item unticked (checked on app open and at the date rollover). `createdAt` is kept, so it sinks back to its place by age.
- `done` tasks leave the Parked tab and stay in the store.
- Typed items and chips left unticked are not carried to the next day. They stay in history as they ended.

## 6. Plan

### 6.1 Board
- Opens on tomorrow. Header: date in Anton, a small label under it ("today", "tomorrow", or nothing), "›" one day ahead, "‹" one day back, **never before today** (R0: the design said never before tomorrow, which left no way to plan or edit today).
- Chips Weekday / Weekend / Trip (section 4).
- The same equal-tile board as Today, always showing 4 positions: a set slot is a hue tile with its name, "N of 3" and a small "swap" tag; an open position is a dashed cream tile "+ Slot · optional". Nothing about parked tasks.
- Tap a set tile → slot sheet. Tap "swap" or "+ Slot" → slot picker.
- "Save day" (black) at the bottom, enabled once 1 slot is set. No nagging about empty tiles.

### 6.2 Saving
Every change is written at once: nothing is lost if the app is closed without saving. A day exists for Today as soon as it has one slot and is not an untouched default **(S4, 6 Dec 2026, Pedro may veto)**: the default Plan writes when a date is first opened (section 4) is not a plan until something on it changes or it is saved, since Plan opens on tomorrow every time and would otherwise plan every day it is looked at. Any item, chip, swap, added or removed slot, other chip, or Save day makes it one; baseline ticks do not. "Save day" is the closing step: it stamps `savedAt` and switches to the Today tab. Editing a saved day needs no second save.

### 6.3 Slot sheet
Full-screen. Header band in the slot hue: "‹ date" (back to the board) and "Done" (same). Section header: "Tomorrow · N of 3" (or "Today", or the date); for work "Big 3 · N of 3"; for chips "Baked in · N of 3".

- Free-text types: item fields, "+ add item" (hidden at 3). An emptied field removes the item.
- Work: three numbered fields. A pulled task fills the first empty one.
- Personal and family: a "Baked in" chip row (tap to include or skip; an included chip is an item, `kind: chip`), then "Also" free-text items. Family: "+ person" adds a name, which becomes an included chip now and a baked-in chip from then on (removable in Settings).
- **At 3 of 3:** "+ add item" is hidden; chips not included are dimmed and do not respond; a line reads "Slot full: untick a chip to add" (chip types) or "Slot full" (others); the "Look in parked ›" row is dimmed and does not open. If the parked list is already open when the third item goes in, each "+ add" reads "full" and does not respond.
- **"Look in parked ›":** a plain row, no count, no preview. Collapsed every time the sheet opens. Tapped, it lists this slot type's `parked` tasks, newest first, 5 shown (title, age, who), each with "+ add"; "+N older" shows the rest. Empty: "Nothing parked here."
- Removing a `kind: task` item returns the task to `parked`.

### 6.4 Slot picker and swap
- A sheet with a 2-column grid of the seven hue tiles, names only. Types already on that day are struck through and do not respond. "Cancel".
- Opened from "+ Slot": the picked type takes that position, empty.
- Opened from "swap": the picked type replaces the tile's type. The outgoing slot's pulled tasks go back to `parked`; its other items go to `day.stash[type]`. If a stashed type is put back on the same day, its items return. The picker also offers "Remove slot" when opened from "swap" (same handling; not offered when it is the day's only slot and the day is saved).
- No confirm on swap or remove: nothing is lost.

## 7. Today

### 7.1 Board
- Tab bar at the bottom: Today · Plan · Parked, active tab filled black.
- Date in Anton with a small "‹" (history). Baseline chip row. Equal tiles that fill the board for the slots the day has: 1 = full board, 2 = two equal rows, 3 = three equal rows, 4 = 2×2. No empty placeholders. Mic bar above the tab bar (section 8.1).
- **No day planned for today:** the board area is cream with "Nothing planned for today." and a black button "Plan today" (opens Plan on today). Baseline chips and the mic bar still work. This is also what shows when today holds only the untouched default (6.2); "Plan today" opens on it.
- Tile: slot name with " ›", then its items. A slot with no items shows only its name.

### 7.2 Interaction
- Tap an item → a strikethrough line draws across it (about 250 ms) and the text goes to 50 % opacity. Tap again to undo. No confirm, no celebration, no sound.
- Tap a baseline chip → fills black, cream text. Tap again to undo.
- Tap a slot name → focus view: that slot full-screen in its hue, name huge, items as large rows with a square tick box (filled black with ✓ when done), "‹ Today" back. Ticks are the same data as the board.

### 7.3 The date changes
The app recomputes "today" when it comes to the foreground and at local midnight if it is open. Today then shows the new date's day (or the empty state); Plan's "tomorrow" moves with it; yesterday becomes history. Pulled tasks left unticked on a past day go back to `parked` (section 5).

### 7.4 History
- Today's "‹" steps to the nearest earlier date that has a planned day (6.2: an untouched default is not one, even with baseline ticks, so such a date is not a stop, S4), one at a time; it is hidden when there is none. A "Today" button returns. No list of past days, no forward step.
- A past day is read-only except ticks (items and baseline), so a forgotten tick can be fixed. No mic bar on a past day.
- A day's baseline is a snapshot taken when the day is first created or first shown as today, so editing the baseline list in Settings never rewrites history. "First shown" means a date later than any shown before (meta "shown"), so a clock moved backwards never retakes a snapshot; after its first show a day keeps its snapshot, today included (S4).

## 8. Capture

### 8.1 Entry
- **App shortcut "Capture"** (long-press the app icon): opens the app straight into the capture sheet, listening. In the APK this is an Android static shortcut (`res/xml/shortcuts.xml`, an intent the web layer reads through `@capacitor/app`, on cold start and when the app is already open).
- **Mic bar on Today**, labelled "Park something": tap opens the capture sheet, listening. **Tap to start, tap to stop** (Pedro, 6 Dec 2026, answering Question 2; the mockup said "Hold to park something", which cannot work from the shortcut). From the shortcut the app is already listening, so there it is one tap, to stop.
- **Capture sheet:** cream, full-screen. "Listening…" in Anton, the transcript as it arrives in Newsreader, a large black "Stop" (ends listening and files what was heard), "Cancel" (discards), and "Type instead" (a text field and "Park", for when speech is unavailable). A pause does not end it: it listens until Stop is tapped. Safety stop: after 60 s it stops and files what it has, so a forgotten sheet does not listen on.

### 8.2 Speech
- English, `en-GB`, only. One module (`www/js/speech.js`) with one interface (`start`, `stop`, `onPartial`, `onFinal`, `onError`) and two back ends:
  - **APK:** Android's `SpeechRecognizer` through the Capacitor plugin `@capacitor-community/speech-recognition` (pin the version that matches the Capacitor major in use; if none does, a small own plugin as grv did for Take). The manifest gets `RECORD_AUDIO` and a `<queries>` entry for `android.speech.RecognitionService`. Reached at run time through `window.Capacitor.Plugins`, so `www/` imports nothing.
  - **Web preview:** `webkitSpeechRecognition` where the browser has it (Chrome on Android does); otherwise the sheet opens on "Type instead".
- Android's recogniser ends by itself after a silence. The module starts it again and joins the pieces, so from outside there is one session from `start` to `stop`.
- The first use asks for the microphone once. Denied, no recogniser on the phone, no speech heard, or recognition fails: the sheet shows one line saying which, and the typed field.
- Recognition normally needs the network (Android sends audio to the phone's speech service). Offline, the sheet opens on the typed field.

### 8.3 Parse
- `POST https://api.anthropic.com/v1/messages`, model `claude-haiku-5-5`, `max_tokens` 300, 15 s timeout, the key from Settings, the header `anthropic-dangerous-direct-browser-access: true` (the WebView sends an `Origin`, so this is a CORS request). The builder takes the current auth header, `anthropic-version` and structured-output request shape from the live docs on the day (platform.claude.com/docs: API overview, Authentication, Structured outputs) and records them in the changelog; on 6 Dec 2026 they were `Authorization: Bearer <key>` (with `x-api-key` as the older form), `anthropic-version: 2026-10-21`, and `output_config.format` of type `json_schema`.
- **System prompt** (the app fills the braces):

```
You file one spoken note into a personal task list. Reply with JSON only.
Today is {weekday}, {YYYY-MM-DD}.
Slots:
- work: the job, colleagues, meetings, hiring, roadmaps.
- personal: partner, home, meals, chores, admin, inbox. People: {personal chip labels}
- family: parents, relatives, friends. People: {family chip labels}
- sports: own training: karate, running, gym, swimming, cycling.
- shomen: the Shōmen apparel brand: products, sponsors, orders, suppliers.
- coaching: coaching athletes and the karate team: rosters, federation, trips.
- apps: building apps and side projects with AI.
Fields:
- title: the task in at most 60 characters, starting with a verb, in the speaker's words.
- slot: one slot id, or null if the note fits none or fits two equally. Do not guess.
- who: the person who asked or is concerned, as spoken, or null.
- why: the reason given, in at most 80 characters, or null.
- due: a date as YYYY-MM-DD if one was said ("Thursday" is the next Thursday after today; "tomorrow" is today plus one), or null.
```

- **Schema:** `{title: string, slot: "work"|"personal"|"family"|"sports"|"shomen"|"coaching"|"apps"|null, who: string|null, why: string|null, due: string|null}`, all required, no other properties. The user message is the transcript and nothing else. The model does not return the transcript: the app keeps its own copy.
- **Validation in the app:** JSON parses; `slot` lower-cased is one of the seven ids or null; `title` non-empty, cut to 80; `due` matches `YYYY-MM-DD` or becomes null. Anything else, a refusal or a `max_tokens` stop counts as "could not place" (8.4) with the transcript's first 80 characters as title.
- The typed field goes through the same parse.

### 8.4 Filing
- **Placed:** the task is saved as `parked` under its slot, no confirmation. Toast "Parked in {slot name} · Undo" for 6 s **(R0 proposal: the design's toast was "Parked · Undo"; naming the slot is the only chance to see a misfile)**. Undo removes the task.
- **Could not place** (slot null or invalid, or no API key set): saved at once as `unplaced`, which puts it in the "Unfiltered" group of the Parked tab (Pedro, 6 Dec 2026: "Tasks that don't get a section go to a 'un filtered parked tasks' section"). Toast "Couldn't place this" with the title and a dropdown of the seven slot names, as a shortcut: pick one and the task is `parked` there, the toast becoming "Parked in {slot} · Undo" for 6 s. The toast stays until a slot is picked, it is swiped away, another toast replaces it or the app closes. It never comes back: an unpicked task simply waits in Unfiltered.
- One toast at a time, above the tab bar; a new one replaces a timed one.

### 8.5 Offline and errors
- Network error, timeout, HTTP 429 or 5xx: the transcript is saved as `pending`. Toast "Saved · files when online" for 6 s with Undo.
- Retry: on app open and on the `online` event, each pending task once per trigger, oldest first. Success files it silently (no toast: nothing is surfaced unasked); one that cannot be placed goes to Unfiltered, also silently.
- HTTP 401 or 403: toast "API key rejected · check Settings"; the task stays `pending`.
- Any other 4xx, or 3 failed attempts: the task becomes `unplaced` with the transcript's first 80 characters as title and goes to Unfiltered, silently, so nothing waits forever unseen.
- No request is ever logged with its headers.

### 8.6 Web preview
On Pages the Settings sheet has no API key field and a line "Capture files in the installed app." A capture there is saved as `unplaced` (toast and Unfiltered, as 8.4), so the flow can be seen without a key. Reason: every apcanario.github.io site shares one browser origin, so a key stored there is readable by any script on any of them.

### 8.7 Cost and the key
- About 1.5k tokens in and 150 out per capture. At the 6 Dec 2026 list price for Haiku 5.5 (from $0.10 in, $0.50 out per million) that is about $0.0002 a capture, $0.14 a month at 20 a day.
- For Pedro, once, in the Claude Console: a key used only by ram, with a low monthly spend limit. Browser requests are refused for an organisation with zero data retention or a customer-managed encryption key on the workspace (401 "CORS requests are not allowed for this Organization"); if that appears, the fix is in the Console, not the app.
- What leaves the phone: audio to the phone's speech service; the transcript, the slot descriptions and the chip labels (real names) to the Anthropic API.

## 9. Parked tab

- Grouped by slot type in the order of section 3; each group headed by its hue tile; groups with nothing parked are not shown. Empty: "Nothing parked."
- After the slot groups, a last group **"Unfiltered"**: the `unplaced` tasks, headed by a cream tile with a black outline (no hue: it belongs to no slot). Not shown when empty. Its rows open like any other; "Move to" gives the task its slot. Unfiltered tasks appear nowhere else: not in any slot sheet's "Look in parked", and with no count or badge outside this tab (rule 2).
- In a group: its tasks, newest first, 5 shown, the rest under "+N older".
- Row: title, age ("today", "yesterday", "N days ago"), who. **(R0 proposal)** Tap a row to open it in place: why, due, the transcript, and a "Move to" dropdown of slot names (the same control as 8.4). This is the only place `why`, `due` and `transcript` are shown, and the only way to fix a misfile after the 6 s.
- No delete, no tick, no "pull" here: a parked task reaches a day only through that slot's sheet. A task whose slot type is not on any board simply waits.
- `due` is shown, never acted on: no sorting by it, no reminder, no badge (rule 2). See Question 1 in `docs/REVIEW-R0.md`.
- "Settings" is a text button at the foot of this tab.

## 10. Settings

A sheet: API key (APK only; a password field, shown as dots, "Paste" and "Clear"), baseline list (add, rename, remove, reorder), baked-in chips for personal and family (add, rename, remove), "Copy backup", "Copy export", "Paste backup", the app version (the APK's build number).

**Copy export** (row S5, added by Pedro, 6 Dec 2026): everything in ram as readable text on the clipboard, for reading and keeping. It is not a backup and cannot be pasted back; "Copy backup" and "Paste backup" (section 5) stay as they are.
- Built by one pure function, `rules.exportText`, from the store's baseline list, slot types, days and tasks, read in one read-only transaction (`store.exportText`). It is never handed the settings row, so **no `apiKey`** can reach it. No state moves: nothing on Today, Plan, Parked, the focus view or a past day changes, and the export appears nowhere but Settings (rules 2 and 4).
- Markdown. A heading and one line saying when it was made, that `[x]` is done and `[ ]` not done, and that it holds names and is private (rule 7). Then:
  - **Days**, newest first, only planned days (`rules.isPlanned`, 6.2: an untouched default is left out, even with baseline ticks). One block per day: the date, its preset and whether it was saved; each slot by name with its items marked `[x]` or `[ ]` (a chip or pulled task says so; a slot with no items says "nothing"); the baseline snapshot, each chip ticked or not; the stash, if any, by slot.
  - **Parked**: every task that has a slot, parked, pulled or done, grouped by slot type in the order of section 3, newest first, with its state, created date, the day it was pulled onto, due, who, why and the words as said.
  - **Unplaced captures**: the `unplaced` tasks and the `pending` ones (not filed yet), the same way.
  - **Baseline list**: the Settings list.
  - **Every item (CSV)**: a fenced CSV of every item of the listed days, stash included (its slot reads "Name (stash)"): `date,slot,text,kind,done`, `done` as yes or no, fields quoted as RFC 4180 asks.
- The same clipboard fallback as "Copy backup"; if the clipboard cannot be reached at all, the text is shown in a read-only box under the buttons to copy by hand.

## 11. Look: rstr pseudo-Swiss (from rstr's Shuffle poster mode)

- Ground cream #F1E9DA; ink black #0b0b0b only, on every hue (no inverted text, except black-filled controls, which carry cream text). Palette: Wes Anderson bright, saturated and punchy but not neon; every hue keeps black text at WCAG AA (≥ 4.5:1; lowest is shomen at 5.6:1).
- Each slot type owns one flat hue. No tints, gradients, shadows, rounded tiles or grey. A disabled control is the same ink at 35 % opacity, never a grey fill.
- Tiles separated by 2 px black rules; outlined elements use 1.5 to 2 px black.
- Type: Anton uppercase for slot names, dates, tab labels, buttons; Newsreader for items and body. Both bundled as woff2 in `www/fonts/` with their OFL licence text (take them from the `@fontsource` npm packages; no request to Google at run time). The bundled subsets include Latin Extended: "SHŌMEN" and "Tomás" must render in the bundled face, not a fallback.
- Baseline chips: black outline on cream; ticked = filled black, cream text.
- Ticked items: strikethrough, 50 % opacity.
- 44 px targets. Text never wraps or overflows on chips, tiles or buttons: it shrinks to fit down to 12 px, then ends in an ellipsis; the focus view shows an item in full, wrapping there is allowed.
- Motion: the strikethrough draw and sheet slides only; none if the phone asks for reduced motion.
- **App icon** (row S6, Pedro, 6 Dec 2026: "the 4 squares, one of them empty and to be added"): the Today board as a tiny poster, a 2x2 grid held by 2 dp black rules and a 2 dp black frame on the cream ground. Three tiles in their flat hues (work, personal, family); **the bottom-right tile is empty**: the same size and rules, filled with the cream ground, nothing inside (no plus, no dashes, no outline-only tile). In the monochrome themed icon the empty tile stays empty (transparent). No text, radius, shadow or grey. Drawn by `tools/make_icon.py`, which also renders the Play art in `kit/play/`.

## 12. Checks

Run by the builder before handing over and by the reviewer before anything else. A row is not done while either fails.

- `npm run check`: unit tests (`node --test`) of `rules.js` and of the store with a fake IndexedDB: the cap (a fourth item is refused from each entry point), task state moves, date keys, swap and stash, backup and the readable export (S5) without the key, import round trip, migration; from S2 the parse validation and the error table of 8.5 against recorded fixture responses (never a live call, never a key). Plus a scan that fails on anything shaped like an Anthropic key (`sk-ant-`) or a keystore other than the debug one.
- `npm run smoke`: Playwright against `www/` at 360×740 with a demo seed (`tools/seed-demo.json`, invented names, including parked tasks in every slot type): no horizontal overflow on any screen; every screen built so far opens; **no parked title and no number next to the word "parked" on Today, the Plan board, the picker or a collapsed slot sheet**; the cap cannot be passed through the UI; the bundled fonts are the ones rendered. It also writes the 720 px screenshots the portfolio needs.
- Each row adds its own cases; none is removed.

## 13. Where this differs from the approved mockups

| Mockup | Here | Why |
|---|---|---|
| Mic bar "Hold to park something" | "Park something", tap to start, tap to stop | the shortcut cannot be held; Pedro, 6 Dec 2026 |
| "Couldn't place this" toast waits for a pick | the task goes to an "Unfiltered" group in Parked; the toast is only a shortcut | Pedro, 6 Dec 2026 |
| Toast "Parked · Undo" | "Parked in {slot} · Undo" | a misfile is otherwise invisible (Question 4) |
| Plan never before tomorrow | never before today | today could not be planned or edited (Question 3) |
| "sideloaded APK" over Web Speech API | Capacitor with native speech | the WebView has no Web Speech API |
| S3 history, S4 Parked | history in S4, Parked in S2 | each needs what the other row builds |

## 14. Out of v1

Week or month views, calendar, starvation stats, notifications, widget, Telegram/AIssistant, sync, server, dark theme, random Shuffle layouts, new slot types, on-device speech, a service worker, iOS.

The Play Store was on this list until row S6, added by Pedro on 6 Dec 2026, which builds the store kit (`kit/play/`), the privacy policy page and a signed-AAB workflow that runs only when Pedro adds the signing secrets. Publishing itself is Pedro's (tasks H6 to H9 in `docs/BACKLOG.md`); the app's behaviour is unchanged by it.

A new idea during a build is not built. Pedro's go into ram under "apps"; a chat's go to "Ideas" in `docs/BACKLOG.md`, one line.

## 15. Rows

S1 shell, data, look, APK shell · S2 capture and Parked · S3 Plan · S4 Today and history · S5 full export (added by Pedro) · S6 app icon and Play Store kit (added by Pedro). `docs/BACKLOG.md` has each row; each session ends by writing the next prompt to `docs/NEXT.md`.
