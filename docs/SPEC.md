# ram v1

Tagline: Don't overfill your RAM slots.

Revised by the R0 plan review, 6 Dec 2026 (`docs/REVIEW-R0.md`), and by row S4 the same day (untouched defaults and the snapshot mark: sections 5, 6.2, 7.1 and 7.4; the spec before S4 is `docs/archive/2026-12-06-spec-pre-S4.md`), and by row S5 (Copy export, section 10; the spec before S5 is `docs/archive/2026-12-06-spec-pre-S5.md`), and by row S6 (the icon's empty tile, section 11; the Play Store kit, sections 14 and 15; the spec before S6 is `docs/archive/2026-12-06-spec-pre-S6.md`), and by row S7 (the capture request fixed and its errors kept, categories, fixed items, edit and delete: sections 1, 3 to 11 and 14; the spec before S7 is `docs/archive/2026-12-06-spec-pre-S7.md`). Lines marked **(S7, Pedro, 6 Dec 2026)** carry Pedro's words of that day; lines marked **(S7 default, Pedro may veto)** are the builder's plainest choice where the row left something open (`docs/archive/2026-12-06-S7-build.md` lists them). Row RAM-4 (24 Dec 2026) changed lines of sections 5, 8.4 and 8.6; the spec before it is `docs/archive/2026-12-24-spec-pre-RAM-4.md`, and the ones before Pedro's answers are `docs/archive/2026-12-24-spec-pre-RAM-4b.md` and `docs/archive/2026-12-24-spec-pre-RAM-4c.md`. The spec as the design chat left it is `docs/archive/2026-12-06-spec-pre-r0.md`; the approved mockups are `docs/archive/2026-12-06-spec-page.html`. Where a mockup and this file differ, this file wins and section 13 says why. Lines marked **(R0 proposal)** are the review's additions that Pedro may veto (`docs/REVIEW-R0.md`, Questions). Pedro answered two of them the same day (tap to start and stop; an Unfiltered group): sections 8.1, 8.4 and 9.

## 1. Rules that override everything

1. **Hard cap.** Max 3 items per slot per day (fixed items, the chips, count **(S7, Pedro, 6 Dec 2026)**), so max 12 a day. Enforced in one place, the data layer (`addItem` refuses a fourth), and every entry point goes through it: typing, chips, pulling a parked task. Capture never adds to a day.
2. **Out of sight, out of mind.** Parked tasks are never surfaced unasked. No counts, badges, previews or "+N parked" on Today, Plan tiles, the picker or anywhere else. They appear only in the Parked tab, or after tapping "Look in parked" in a slot sheet. The only moments one is mentioned: the capture toast, the "Couldn't place this" toast, and an Undo with no place left on the day (section 5), which gives no title.
3. **One day on screen.** No week strip, calendar grid, upcoming list or count of planned days anywhere.
4. **No counters on Today.** No "2/3", no "4/4 slots", no streaks. Strikethrough is the only progress signal. (Plan and the slot sheet do show "N of 3": that is the cap, not progress.)
5. **Nothing is deleted without Pedro's action; every delete has Undo for 6 s.** **(S7, Pedro, 6 Dec 2026)** (Pedro: "i want to be able to delete notes ... and delete or edit any item, parked or otherwise"; the rule was "Never deleted".) The app itself deletes nothing: a delete is a long-press Edit/Delete on an item or task (sections 6.3, 7.2, 9), a category deleted in Settings (section 10), or Undo within 6 s of a capture.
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
- Android only, phone portrait, 360 px wide and up. Light only. The page on a window of 900 px and up has the desktop layout of section 11 **(DT-3, Pedro, 27 Dec 2026)**.

## 3. Layers

1. **Baseline** (daily, outside slots): plants · tidy up · read · post for a new user **(RA-13, Pedro, 27 Dec 2026)**; a phone that has a list keeps it. Editable list in Settings, tick chips on Today.
2. **Slots:** 1 to 4 per day (4 is the ceiling, not a target). A slot's type is a **category** **(S7, Pedro, 6 Dec 2026)**: Settings adds, renames, recolours, describes, reorders and deletes them (section 10); at least one always remains. Pedro: "I need to create categories, fixed items in the categories, and be able to delete them". (In v1 until S7 the seven types were fixed.) A category is: a stable id (the seven seeded ones keep theirs; a new one gets a generated id that is never reused), a name (up to 24 characters), a hue from the seven below (repeats allowed), a one-line description (up to 80 characters) that goes into Haiku's prompt (8.3), its fixed items (the chips, formerly "baked in"), and its place in the order. The seven seeded rows below are ordinary categories: each can be renamed, recoloured or deleted like a new one. How a category's items are entered: a category with fixed items shows them as a chip row, then "Also" free text; `work` without fixed items keeps its 3 numbered fields (Big 3); any other category is free text **(S7 default, Pedro may veto)**.

| id | name | hue | description (seeded) | fixed items (seeded) |
|---|---|---|---|---|
| work | Work | #B6DB3F pistachio | the job, colleagues, meetings, hiring, roadmaps | none: 3 numbered fields (Big 3) |
| personal | Personal | #FF8F80 salmon | partner, home, pets, shopping, errands, meals, chores, admin, inbox | partner · house · meals · chores · inbox; plus "Also" free text |
| family | Family | #A98BF0 violet | parents, relatives, friends | parents · best friends; named people become fixed items ("+ person"); plus "Also" free text |
| sports | Sports | #5AA7F2 soft sky blue | own training: karate, running, gym, swimming, cycling | none: free text |
| shomen | Shōmen | #F2503F coral red | the Shōmen apparel brand: products, sponsors, orders, suppliers | none: free text |
| coaching | Coaching | #FFC233 mustard | coaching athletes and the karate team: rosters, federation, trips | none: free text |
| apps | Apps | #3FD0AC mint | building apps and side projects with AI | none: free text |

A deleted category is kept in the store, marked deleted, so its id is never reused and past days can still name it; it is shown nowhere but in Copy export (as deleted) and on the past days that held it (section 7.4).

3. **Parked:** tasks parked per category **(S7, Pedro, 6 Dec 2026)**, out of sight.

## 4. Defaults

Applied by Plan the first time an unplanned date is opened, by that date's weekday:

- weekday (Mon to Fri): work + personal, 2 open
- weekend: personal, 3 open
- trip: 4 open

A deleted category is skipped: the default opens with the live ones only (a weekday with Personal deleted opens with Work alone) **(S7, Pedro, 6 Dec 2026)**.

Slots are defaults, not locks: any can be swapped or removed, and work can be added on a weekend.

The chips Weekday / Weekend / Trip show which default the day carries (`day.preset`). Tapping another chip re-applies that default: slot types in both sets keep their items; a slot that leaves is handled as a swap (section 6.4).

## 5. Data

IndexedDB database `ram`, `schemaVersion` 2 (S7; 1 until S6). One module (`www/js/store.js`) owns every read and write, through the engine `www/engines/storage.js` (RAM-1); one pure module (`www/js/rules.js`, no DOM, no IndexedDB) owns the rules of sections 1, 6 and 7 so they can be unit-tested. `www/js/app.js` draws the screens in place (`www/js/dom.js`, RAM-2): an element that stays keeps its focus and its letters. What a control does comes from the behaviour library: `www/lib/` (sheet, tabs, pager) and `www/parts/` (list to edit, tick row, grouped list, long press, fitted words).

```
meta      {schemaVersion}; and a second row "shown": {date}  // the latest date shown as today (7.4); not in a backup
          and rows "draft <page>": {at, capture, leaving[{id, text}], edits, labels, category}  // words that are not stored yet (RAM-9, below); not in a backup
settings  {apiKey, baseline[{id, label}]}
slotTypes {id, name, hue, bakedIn[{id, label}],             // the categories (section 3); seven rows seeded
           description, order, deleted}                     // S7: bakedIn is the fixed items
days      {date, preset: weekday|weekend|trip, savedAt|null,
           slots[1..4]{type, name?, hue?,                   // name and hue: the snapshot of a deleted category (S7)
                       items[0..3]{id, text, done, kind: text|chip|task, chipId?, taskId?}},
           stash{type: items[]},                            // section 6.4
           baseline[{id, label, done}]}                     // snapshot, section 7.4
tasks     {id, slot|null, title, who|null, why|null, due|null, transcript, createdAt,
           status: pending|unplaced|parked|pulled|done, day|null, attempts,
           error|null}                                      // S7: why a note was not filed (8.5)
```

- A tab lets go of the database when a later version of ram opens it (RAM-4), so that version is not blocked. An open that is blocked by an older tab fails and leaves no connection behind. A failed open says one sentence at the top of the page **(Pedro, 24 Dec 2026)**. Another tab blocks it: "ram is open in another tab. Close that tab, then open ram again." A later version was here: "This is an old page of ram. Load it again." Any other reason: "ram could not open its data. Close ram and open it again." The words of the browser are in the attribute `data-why`.
- **Words that are not stored yet** **(RAM-9)**: a note in the capture sheet (typed or heard), an open Edit, a label and a category in Settings that are not added. They are kept in one row of `meta` for each open page, at the latest 0.4 s after a letter, and at once when the app goes to the back. The phone can end the app; when it opens again, the note is in its sheet, the Edit of an item is open, and the labels are in their fields. An Edit of a parked note does not open by itself (rule 2): its words wait in its Edit, in Parked or on its day. The row goes when the words are stored or cancelled. A note on its way to the store is in the row with the id that it gets, so one that is stored does not come back. It is in no backup and no export, `schemaVersion` stays 2, and older code passes over it. With two tabs, a tab takes only the words of a tab that is gone (a lock of the browser says so). When the old page ends up to 5 s after the new one has opened, the words come then. A disk that is full keeps the words from before, and nothing is said: the newer words are on the screen. When it is full while ram opens, the words come back the next time.
- **Two tabs** **(RAM-9)**: a tick writes what the person saw, ticked or not. A list of labels takes what each tab changed: new names, new labels, moves, removals; a new name counts more than a removal by a tab that did not see it. When both change the words of the same label or item, the later words stay.
- `date` and `due` are local dates `YYYY-MM-DD`, built from local year, month and day. Never `toISOString()`.
- Ids are `crypto.randomUUID()`.
- Text limits: an item or title is at most 80 characters; a chip label or a category name 24; a category description 80 **(S7, Pedro, 6 Dec 2026)**.
- **Migrations:** `onupgradeneeded` runs one function per version step; an export carries `schemaVersion` and an import of an older version runs the same steps. v1 has no steps; the mechanism and its test exist from S1. **v1 → v2** **(S7, Pedro, 6 Dec 2026)**: each slot type gains `description` (section 3's seeded text, A3's for personal), `order` (section 3's order) and `deleted: false`, keeping its name, hue and fixed items; each task gains `error: null`. Nothing else changes, so every v1 database and every v1 backup opens with nothing lost. A v1 backup must still hold the seven types; a v2 backup holds at least one live category, every hue one of section 3's seven, and days whose slots name a category in it or carry a snapshot.
- **Export** (Settings, "Copy backup"): the whole database as JSON on the clipboard, **without `apiKey`**. **Import** (Settings, "Paste backup"): validates shape and version (a day or a task that is there twice is refused), then asks once "Replace everything on this phone?" and replaces everything except `apiKey`. This and deleting a category (section 10) are the only confirm dialogs in the app **(S7, Pedro, 6 Dec 2026)**: an item or a task is deleted with no confirm, and with Undo. The readable "Copy export" (S5) is a different thing, for reading only: section 10.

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
- **Deleted** **(S7, Pedro, 6 Dec 2026)**: any task (parked, unplaced, pulled or done) can be deleted by Pedro (long-press, sections 6.3, 7.2, 9); a pulled or done one leaves its day too. Undo for 6 s puts back exactly what the delete removed, also when the day has changed since: the item comes back among what is there now (RAM-4). When its slot is full again or has left the day, nothing is lost: a note goes back to parked under its category, also a ticked one, and other words go to Unfiltered. The toast says it for 6 s: "The slot is full. It's in Parked." or "The slot is gone. It's in Parked." **(Pedro, 24 Dec 2026)**. The same chip never comes two times; words of its own that it had go to Unfiltered ("It's in Parked."). A task's title can be edited the same way (80 characters); a pulled or done task's item on its day takes the same words.
- **A category is deleted** **(S7, Pedro, 6 Dec 2026)**: its `parked` tasks become `unplaced` (Unfiltered); its pulled tasks on today and later days go back to parked as at a swap (6.4), and so to Unfiltered; `done` tasks keep their slot, as history.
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
Full-screen. Header band in the slot hue: "‹ date" (back to the board) and "Done" (same). Section header: "Tomorrow · N of 3" (or "Today", or the date); for work "Big 3 · N of 3"; for a category with fixed items "Fixed items · N of 3" (S7; it read "Baked in").

- Free-text types: item fields, "+ add item" (hidden at 3). An emptied field removes the item.
- Work: three numbered fields. A pulled task fills the first empty one.
- Any category with fixed items **(S7, Pedro, 6 Dec 2026)** (Pedro: "add baked in options to genres other than personal"): a chip row of its fixed items (tap to include or skip; an included chip is an item, `kind: chip`, shown with the item's own words), then "Also" free-text items. Family keeps "+ person": a name becomes an included chip now and a fixed item from then on (removable in Settings), and family shows its chip row even with no fixed items.
- **At 3 of 3:** "+ add item" is hidden; chips not included are dimmed and do not respond; a line reads "Slot full: untick a chip to add" (chip types) or "Slot full" (others); the "Look in parked ›" row is dimmed and does not open. If the parked list is already open when the third item goes in, each "+ add" reads "full" and does not respond.
- **"Look in parked ›":** a plain row, no count, no preview. Collapsed every time the sheet opens. Tapped, it lists this slot type's `parked` tasks, newest first, 5 shown (title, age, who), each with "+ add"; "+N older" shows the rest. Empty: "Nothing parked here."
- Removing a `kind: task` item returns the task to `parked`.
- **Long-press** (500 ms) on an item (a field, a task row or an included chip) **(S7, Pedro, 6 Dec 2026)** opens a small sheet: "Edit" (the words in place, 80 characters; a pulled task's title too; a chip item's words on that day only, not the fixed item in Settings **(S7 default, Pedro may veto)**) and "Delete" (the item leaves the day; a pulled task is deleted, from its day and from Parked), with Undo for 6 s. No confirm. The same sheet serves Today, the focus view, past days and Parked (7.2, 9).

### 6.4 Slot picker and swap
- A sheet with a 2-column grid of the live categories' hue tiles in their order, names only, as many rows as they need **(S7, Pedro, 6 Dec 2026)**. Types already on that day are struck through and do not respond. "Cancel".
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
- **Long-press** (500 ms) an item on the board, in the focus view or on a past day → the Edit/Delete sheet of 6.3 **(S7, Pedro, 6 Dec 2026)**. Edit changes the words in place; Delete removes it with Undo for 6 s. Baseline chips are edited in Settings only. Nothing is counted and no parked title appears: the toast says "Deleted · Undo".
- Tap a slot name → focus view: that slot full-screen in its hue, name huge, items as large rows with a square tick box (filled black with ✓ when done), "‹ Today" back. Ticks are the same data as the board.

### 7.3 The date changes
The app recomputes "today" when it comes to the foreground and at local midnight if it is open. Today then shows the new date's day (or the empty state); Plan's "tomorrow" moves with it; yesterday becomes history. Pulled tasks left unticked on a past day go back to `parked` (section 5).

### 7.4 History
- Today's "‹" steps to the nearest earlier date that has a planned day (6.2: an untouched default is not one, even with baseline ticks, so such a date is not a stop, S4), one at a time; it is hidden when there is none. A "Today" button returns. No list of past days, no forward step.
- A past day is read-only except ticks (items and baseline) and Pedro's long-press Edit/Delete of an item **(S7, Pedro, 6 Dec 2026)**, so a forgotten tick can be fixed. No mic bar on a past day.
- A past day that held a category since deleted keeps that slot as it was, with the category's name and hue snapshotted on the day at the delete, so it still renders in its hue **(S7, Pedro, 6 Dec 2026)**.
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
- `POST https://api.anthropic.com/v1/messages`, model `claude-haiku-5-5`, `max_tokens` 300, `thinking: {type: "disabled"}`, 15 s timeout, the key from Settings, the header `anthropic-dangerous-direct-browser-access: true` (the WebView sends an `Origin`, so this is a CORS request). Headers: `content-type: application/json`, `Authorization: Bearer <key>`, `anthropic-version: 2026-10-21`, and that CORS header; nothing else. Checked against the live docs on 6 Dec 2026 by S7 **(S7, Pedro, 6 Dec 2026)** (`docs/archive/2026-12-06-S7-build.md` has each page and what it says): the endpoint, the Bearer header (x-api-key is the legacy form; send one), the version, the CORS header, the model id and `output_config.format` of type `json_schema` matched. Two changes: Haiku 5.5 thinks by default and thinking counts toward `max_tokens`, so a 300-token reply could stop on `max_tokens`: thinking is turned off, which Haiku 5.5 accepts at its default effort **(S7 default, Pedro may veto)**; and the slot field is now a plain `enum` holding the ids and `null` (the docs list `enum` with nulls as supported; they say nothing of a type array combined with an enum, which is what it was). A key scoped to the whole organisation needs an `anthropic-workspace-id` header or the API answers 400 `invalid_request_error`: ram sends none, so its key must be scoped to one workspace (8.7).
- **System prompt**, built from the live categories (id, name, description) in their order **(S7, Pedro, 6 Dec 2026)**. The line format, the "Slots (id, name: what goes there):" header and sending every category's fixed items as " Fixed items: …" (in place of family's and personal's "People:") are the builder's **(S7 default, Pedro may veto)**: one line each, "- {id}, {name}: {description}.", or "- {id}, {name}." with no description, then " Fixed items: {labels}" when it has any. With the seeded categories it reads (the app fills the braces):

```
You file one spoken note into a personal task list. Reply with JSON only.
Today is {weekday}, {YYYY-MM-DD}.
Slots (id, name: what goes there):
- work, Work: the job, colleagues, meetings, hiring, roadmaps.
- personal, Personal: partner, home, pets, shopping, errands, meals, chores, admin, inbox. Fixed items: {personal fixed items}
- family, Family: parents, relatives, friends. Fixed items: {family fixed items}
- sports, Sports: own training: karate, running, gym, swimming, cycling.
- shomen, Shōmen: the Shōmen apparel brand: products, sponsors, orders, suppliers.
- coaching, Coaching: coaching athletes and the karate team: rosters, federation, trips.
- apps, Apps: building apps and side projects with AI.
Fields:
- title: the task in at most 60 characters as an instruction starting with a verb in the imperative (Buy, Call, Book), otherwise in the speaker's words.
- slot: one slot id, or null if the note fits none or fits two equally. Do not guess.
- who: the person who asked or is concerned, as spoken, or null.
- why: the reason given, in at most 80 characters, or null.
- due: a date as YYYY-MM-DD if one was said ("Thursday" is the next Thursday after today; "tomorrow" is today plus one), or null.
```

  The personal description and the title rule are S7's **(S7, Pedro, 6 Dec 2026)**: Pedro, "I said buying cat food and it saved unfiltered and didn't even correct to 'buy cat food'". Until S7 personal read "partner, home, meals, chores, admin, inbox" and the title "starting with a verb, in the speaker's words"; family's chips were "People:" (now " Fixed items:", **(S7 default, Pedro may veto)**).
- **Schema:** `{"type": "object", "properties": {"title": {"type": "string"}, "slot": {"enum": [...live ids, null]}, "who": {"type": ["string", "null"]}, "why": {"type": ["string", "null"]}, "due": {"type": ["string", "null"]}}, "required": [all five], "additionalProperties": false}`. The user message is the transcript and nothing else. The model does not return the transcript: the app keeps its own copy.
- **Validation in the app:** JSON parses; `slot` lower-cased is the id of a live category or null (a deleted category's id is refused) **(S7, Pedro, 6 Dec 2026)**; `title` non-empty, cut to 80; `due` matches `YYYY-MM-DD` or becomes null. Anything else, a refusal or a `max_tokens` stop counts as "could not place" (8.4) with the transcript's first 80 characters as title.
- The typed field goes through the same parse.

### 8.4 Filing
- **Placed:** the task is saved as `parked` under its slot, no confirmation. Toast "Parked in {slot name} · Undo" for 6 s **(R0 proposal: the design's toast was "Parked · Undo"; naming the slot is the only chance to see a misfile)**. Undo removes the task.
- **Could not place** (slot null or invalid, or no API key set): saved at once as `unplaced`, which puts it in the "Unfiltered" group of the Parked tab (Pedro, 6 Dec 2026: "Tasks that don't get a section go to a 'un filtered parked tasks' section"). Toast "Couldn't place this" with the title and a dropdown of the live category names (S7: they were the seven slot names), as a shortcut: pick one and the task is `parked` there, the toast becoming "Parked in {slot} · Undo" for 6 s. The toast stays until a slot is picked, it is swiped away, another toast replaces it or the app closes. It never comes back: an unpicked task simply waits in Unfiltered.
- One toast at a time, above the tab bar, and above Edit and Delete when they are open (RAM-4: its Undo lay on Delete); a new one replaces a timed one. While a finger is down beside it, a toast that comes or goes moves nothing and lets the tap through (RAM-9).
- **The phone refuses a write** (the disk is full) **(RAM-3, Pedro, 24 Dec 2026)**: the toast says "Your phone is full. This note isn't saved.", and the note is in its sheet again with its words. For a tick, a move or an edit: "Your phone is full. This change isn't saved." The tick or the move goes back; typed words stay in their field, also when their slot has filled since (then the field stands under the three items, and the cap holds) (RAM-4). The toast is an alert for a screen reader. It stays until it is put away (a tap, a swipe, Escape), or until each change that was refused is stored after all, perhaps with newer words (RAM-4). When another toast replaces it, it comes back after that one. Each Undo that is refused is offered again when the sentence is put away. When a later version of ram has the database, the sentence begins with "ram could not open its data." in the place of "Your phone is full." (RAM-4). A new day that is refused is said one time a day; on a new day with a full disk the app shows the plan that is stored. `store.js` reports each refused write (`refused`); `app.js` says it. A note that is stored and cannot be filed is no change that is lost: it waits as `pending` with the toast of 8.5, "Saved · files when online", and is sent again as there (RAM-4). A full disk can also make the browser close the database: `store.js` opens it again at the next call.

### 8.5 Offline and errors
- Network error, timeout, HTTP 429 or 5xx: the transcript is saved as `pending`. Toast "Saved · files when online" for 6 s with Undo.
- Retry: on app open and on the `online` event, each pending task once per trigger, oldest first. Success files it silently (no toast: nothing is surfaced unasked); one that cannot be placed goes to Unfiltered, also silently.
- HTTP 401 or 403: toast "API key rejected · check Settings"; the task stays `pending`.
- Any other 4xx, or 3 failed attempts: the task becomes `unplaced` with the transcript's first 80 characters as title and goes to Unfiltered, silently, so nothing waits forever unseen.
- **Nothing fails unseen** **(S7, Pedro, 6 Dec 2026)**: a note sent to Unfiltered by that silent path keeps why on the task as `error`: `{kind: "http", status, type, message}` (the HTTP status, and the API's `error.type` and `error.message` when the reply has them, the message cut to 200 characters), or `{kind: "tries"}` after 3 failed attempts. Never a header, never the key: a key-shaped string in a message is cut out. Still no toast. Parked's opened row shows it in one small line under the transcript, "Not filed: 400 · invalid_request_error" followed by the message, or "Not filed: 3 tries, no reply" (section 9); Copy backup and Copy export carry it; nothing else shows it. A note filed later (moved to a category) keeps its line until it is deleted **(S7 default, Pedro may veto)**.
- No request is ever logged with its headers.

### 8.6 Web preview
On Pages the Settings sheet has no API key field and a line "Capture files in the installed app." A capture there is saved as `unplaced`, in one write (toast and Unfiltered, as 8.4), so the flow can be seen without a key. Reason: every apcanario.github.io site shares one browser origin, so a key stored there is readable by any script on any of them.

### 8.7 Cost and the key
- About 1.5k tokens in and 150 out per capture. At the 6 Dec 2026 list price for Haiku 5.5 (from $0.10 in, $0.50 out per million) that is about $0.0002 a capture, $0.14 a month at 20 a day.
- For Pedro, once, in the Claude Console: a key used only by ram, with a low monthly spend limit. Browser requests are refused for an organisation with zero data retention or a customer-managed encryption key on the workspace (401 "CORS requests are not allowed for this Organization"); if that appears, the fix is in the Console, not the app.
- The key must be scoped to one workspace: a key scoped to the organisation makes every request fail with 400 `invalid_request_error` ("must include the anthropic-workspace-id header", platform.claude.com/docs/en/manage-claude/api-keys, read 6 Dec 2026) **(S7, Pedro, 6 Dec 2026)**. The error line of 8.5 shows it if it happens.
- What leaves the phone: audio to the phone's speech service; the transcript, the live categories' ids, names and descriptions and every live category's fixed items (which can be real names) to the Anthropic API **(S7, Pedro, 6 Dec 2026)**.

## 9. Parked tab

- Grouped by live category in the order set in Settings **(S7, Pedro, 6 Dec 2026)**; each group headed by its hue tile; groups with nothing parked are not shown. Empty: "Nothing parked."
- After the slot groups, a last group **"Unfiltered"**: the `unplaced` tasks, headed by a cream tile with a black outline (no hue: it belongs to no slot). Not shown when empty. Its rows open like any other; "Move to" gives the task its slot. Unfiltered tasks appear nowhere else: not in any slot sheet's "Look in parked", and with no count or badge outside this tab (rule 2).
- In a group: its tasks, newest first, 5 shown, the rest under "+N older".
- Row: title, age ("today", "yesterday", "N days ago"), who. **(R0 proposal)** Tap a row to open it in place: why, due, the transcript, the error line of 8.5 when the task has one **(S7, Pedro, 6 Dec 2026)**, a "Move to" dropdown of the live category names (the same control as 8.4), and two text buttons "Edit" and "Delete" **(S7, Pedro, 6 Dec 2026)**. Long-press (500 ms) on a row opens the same Edit/Delete sheet as 6.3. Edit changes the title (80 characters); Delete removes the task with Undo for 6 s, no confirm. This is the only place `why`, `due` and `transcript` are shown, and the only way to fix a misfile after the 6 s.
- No tick and no "pull" here (S7: delete is now here, see above): a parked task reaches a day only through that slot's sheet. A task whose slot type is not on any board simply waits.
- `due` is shown, never acted on: no sorting by it, no reminder, no badge (rule 2). See Question 1 in `docs/REVIEW-R0.md`.
- "Settings" is a text button at the foot of this tab.

## 10. Settings

A sheet: API key (APK only; a password field, shown as dots, "Paste" and "Clear"), baseline list (add, rename, remove, reorder), **Categories** **(S7, Pedro, 6 Dec 2026)**, "Copy backup", "Copy export", "Paste backup", the app version (the APK's build number), and under it one link, "Privacy policy" **(PL-8, 26 Dec 2026)**, to https://apcanario.github.io/ram/privacy.html (Google Play asks for it inside the app): a new tab on the web, the phone's browser from the APK.

**Categories** **(S7, Pedro, 6 Dec 2026)** (Pedro: "I need to create categories, fixed items in the categories, and be able to delete them"; it replaces S1's "Baked in" chips for personal and family):
- One block per live category, in order: its name (a field, up to 24 characters) on a band in its hue; the seven hues as swatches to recolour it (repeats allowed); its description (a field, up to 80 characters, one line; it goes into Haiku's prompt, 8.3); "↑" and "↓" to reorder; "Delete"; then its fixed items (add, rename, remove, reorder), for every category, not only personal and family.
- A last block "New category": name, hue (the first of the seven until one is picked) **(S7 default, Pedro may veto)**, description, "Add". A name is needed; a description may be empty **(S7 default, Pedro may veto)**.
- Delete opens a confirm sheet: "Delete {name}? Its parked tasks go to Unfiltered. Past days keep it." with "Delete" and "Cancel". Then: its parked tasks become unplaced (Unfiltered); today and later days drop its slot by 6.4's swap rules (pulled tasks back, other items to the stash), even a saved day's only slot, which leaves that day with nothing planned **(S7 default, Pedro may veto)**; past days keep the slot as it was, its name and hue snapshotted on the day; the toast "Deleted {name} · Undo" stays 6 s, and Undo puts back every record the delete changed, unless it has been changed since **(S7 default, Pedro may veto)**. Delete is dimmed on the last live category: at least one always remains.
- A baseline label or a fixed item removed (× or an emptied field) has the toast "Deleted · Undo" for 6 s too (rule 5) **(S7, Pedro, 6 Dec 2026)**; Undo puts the list back; when it has changed since, the label comes back in its place and the other change stays (RAM-4, Pedro, 24 Dec 2026).

**Copy export** (row S5, added by Pedro, 6 Dec 2026): everything in ram as readable text on the clipboard, for reading and keeping. It is not a backup and cannot be pasted back; "Copy backup" and "Paste backup" (section 5) stay as they are.
- Built by one pure function, `rules.exportText`, from the store's baseline list, categories, days and tasks, read in one read-only transaction (`store.exportText`). It is never handed the settings row, so **no `apiKey`** can reach it. No state moves: nothing on Today, Plan, Parked, the focus view or a past day changes, and the export appears nowhere but Settings (rules 2 and 4).
- Markdown. A heading and one line saying when it was made, that `[x]` is done and `[ ]` not done, and that it holds names and is private (rule 7). Then:
  - **Days**, newest first, only planned days (`rules.isPlanned`, 6.2: an untouched default is left out, even with baseline ticks). One block per day: the date, its preset and whether it was saved; each slot by name with its items marked `[x]` or `[ ]` (a chip or pulled task says so; a slot with no items says "nothing"); the baseline snapshot, each chip ticked or not; the stash, if any, by slot.
  - **Parked**: every task that has a slot, parked, pulled or done, grouped by category in the Settings order (deleted ones after, marked) **(S7, Pedro, 6 Dec 2026)**, newest first, with its state, created date, the day it was pulled onto, due, who, why and the words as said.
  - **Unplaced captures**: the `unplaced` tasks and the `pending` ones (not filed yet), the same way.
  - **Baseline list**: the Settings list.
  - **Categories** **(S7, Pedro, 6 Dec 2026)**: each live category in order with its description and fixed items, then the deleted ones marked "deleted". A task's line also says "not filed: …" when it has an error (8.5).
  - **Every item (CSV)**: a fenced CSV of every item of the listed days, stash included (its slot reads "Name (stash)"): `date,slot,text,kind,done`, `done` as yes or no, fields quoted as RFC 4180 asks.
- The same clipboard fallback as "Copy backup"; if the clipboard cannot be reached at all, the text is shown in a read-only box under the buttons to copy by hand.

## 11. Look: rstr pseudo-Swiss (from rstr's Shuffle poster mode)

- Ground cream #F1E9DA; ink black #0b0b0b only, on every hue (no inverted text, except black-filled controls, which carry cream text). Palette: Wes Anderson bright, saturated and punchy but not neon; every hue keeps black text at WCAG AA (≥ 4.5:1; lowest is shomen at 5.6:1).
- Each category has one flat hue, picked from the seven of section 3 (repeats allowed, so two categories may share one) **(S7, Pedro, 6 Dec 2026)**. No tints, gradients, shadows, rounded tiles or grey. A disabled control is the same ink at 35 % opacity, never a grey fill.
- Tiles separated by 2 px black rules; outlined elements use 1.5 to 2 px black.
- Type: Anton uppercase for slot names, dates, tab labels, buttons; Newsreader for items and body. Both bundled as woff2 in `www/fonts/` with their OFL licence text (taken from the npm packages `@fontsource/anton` 5.3.1 and `@fontsource/newsreader` 5.3.1, which are not dependencies; no request to Google at run time). The bundled subsets include Latin Extended: "SHŌMEN" and "Tomás" must render in the bundled face, not a fallback.
- Baseline chips: black outline on cream; ticked = filled black, cream text.
- Ticked items: strikethrough, 50 % opacity.
- 44 px targets. Text never wraps or overflows on chips, tiles or buttons: it shrinks to fit down to 12 px, then ends in an ellipsis; the focus view shows an item in full, wrapping there is allowed.
- **Desktop, 900 px wide and up** **(DT-3, Pedro, 27 Dec 2026)** ("add desktop layouts for each app to the plan"): the same tasks, words and order; under 900 px nothing is different. The tabs stand in a rail at the left, and a toast at its foot, where it covers and moves nothing. The slot sheet, the picker and the capture sheet stand in the right half, with the page whole beside them: so the plan and the parked notes of a slot are side by side, still only after "Look in parked" (rule 2). The focus view and Settings take the page beside the rail; Parked has its groups in columns. One margin of 24 px. No words under 14 px: there the shrinking stops, and the ellipsis begins.
  - Mouse: the right button does what a long-press does (the hold works too); a toast is dragged away; a click beside a sheet closes it as its own button does, and then does its own work; beside Edit and Delete it closes these alone, and words that are changed in Edit stay; what is typed or heard in the capture sheet stays, as with Escape.
  - Keys: the rail comes first, with the arrows up and down; in the capture sheet a letter ends the listening and starts the words, Enter parks them, Shift and Enter is a new line; Escape puts a toast away.
- Motion: the strikethrough draw and sheet slides only; none if the phone asks for reduced motion.
- **App icon** (row S6, Pedro, 6 Dec 2026: "the 4 squares, one of them empty and to be added"): the Today board as a tiny poster, a 2x2 grid held by 2 dp black rules and a 2 dp black frame on the cream ground. Three tiles in their flat hues (work, personal, family); **the bottom-right tile is empty**: the same size and rules, filled with the cream ground, nothing inside (no plus, no dashes, no outline-only tile). In the monochrome themed icon the empty tile stays empty (transparent). No text, radius, shadow or grey. Drawn by `tools/make_icon.py`, which also renders the Play art in `kit/play/`.

## 12. Checks

Run by the builder before handing over and by the reviewer before anything else. A row is not done while either fails.

- `npm run check`: unit tests (`node --test`) of `rules.js` and of the store with a fake IndexedDB: the cap (a fourth item is refused from each entry point), task state moves, date keys, swap and stash, backup and the readable export (S5) without the key, import round trip, migration; from S2 the parse validation and the error table of 8.5 against recorded fixture responses (never a live call, never a key). Plus a scan that fails on anything shaped like an Anthropic key (`sk-ant-`) or a keystore other than the debug one.
- `npm run smoke`: Playwright against `www/` at 360×740 with a demo seed (`tools/seed-demo.json`, invented names, including parked tasks in every slot type): no horizontal overflow on any screen; every screen built so far opens; **no parked title and no number next to the word "parked" on Today, the Plan board, the picker or a collapsed slot sheet**; the cap cannot be passed through the UI; the bundled fonts are the ones rendered. It also writes the 720 px screenshots the portfolio needs.
- Beside it, `npm run data` and `npm run front` (RAM-1): what each old database becomes, and each screen and act, equal to the record of `main` (`docs/PROCESS.md`). `npm run parts` (RAM-2): the parts of the library that came from ram, no typed word lost, and each place that writes on a full disk (RAM-3).
- `node test/desk/desk.mjs`, the second half of `npm run smoke` (DT-3): the desktop layout at 1024, 1440 and 1920 px, each screen, by mouse and by keys.
- S7 adds: the request pinned to the documented shape, the recorded replies' outcomes, the error kept and shown, the seeded prompt, the v1 → v2 migration, categories, fixed items, edit and delete with Undo, and the Play screenshot fixture's content.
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

Week or month views, calendar, starvation stats, notifications, widget, Telegram/AIssistant, sync, server, dark theme, random Shuffle layouts, on-device speech, a service worker, iOS.

The Play Store was on this list until row S6, added by Pedro on 6 Dec 2026, which builds the store kit (`kit/play/`), the privacy policy page and a signed AAB that is made only when Pedro adds the signing secrets (by `release.yml`, on a release, since PL-9). Publishing itself is Pedro's (tasks H6 to H9 in `docs/BACKLOG.md`); the app's behaviour is unchanged by it.

New slot types were on this list until row S7 **(S7, Pedro, 6 Dec 2026)**: they are categories now (section 3).

A new idea during a build is not built. Pedro's go into ram under "apps"; a chat's go to "Ideas" in `docs/BACKLOG.md`, one line.

## 15. Rows

S1 shell, data, look, APK shell · S2 capture and Parked · S3 Plan · S4 Today and history · S5 full export (added by Pedro) · S6 app icon and Play Store kit (added by Pedro) · S7 capture fix, categories and editing (added by Pedro, F1 merged in). `docs/BACKLOG.md` has each row; each session ends by writing the next prompt to `docs/NEXT.md`.
