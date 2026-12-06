# ram v1
Tagline: Don't overfill your RAM slots.
Hard cap: max 3 items per slot per day (baked-in chips count), max 12 a day. Enforced everywhere: typing, chips, pulling parked tasks, capture never adds to a day.
Out of sight, out of mind: parked tasks are never surfaced unasked. No counts, badges, previews or "+N parked" on Today, Plan tiles, the picker or anywhere else. They appear only in the Parked tab or after tapping "Look in parked" in a slot sheet. Capture's Undo toast ("Parked · Undo") is the only moment one is mentioned.
Purpose: each evening pick tomorrow's focus slots (up to 4); anything outside them gets voice-captured and parked under its slot, never deleted.

## Layers
1. Baseline (health, daily, outside slots): no takeout · meds · ataraxia · water. Editable list, tick chips.
2. Slots: 1 to 4 per day (4 is the ceiling, not a target). A day can be saved with a single slot. Types, hue, baked-in items:
   - work #B6DB3F (pistachio) — 3 fields: Big 3 (weekdays only by default)
   - personal #FF8F80 (salmon) — baked in: partner (renamed on the phone) · house · meals · chores · inbox (respond to all)
   - family #A98BF0 (violet) — baked in chips: parents · best friends; plus named people
   - sports #5AA7F2 (soft sky blue) — free text (karate, run, gym, swim, bike)
   - shomen #F2503F (coral red) — free text items
   - coaching #FFC233 (mustard) — free text items
   - apps #3FD0AC (mint) — free text items
3. Parked: tasks parked per slot type, out of sight.

## Defaults (Plan loads them by the selected day's weekday)
- weekday: work + personal + 2 open
- weekend: personal + 3 open
- trip (toggle): 4 open
Slots are defaults, not locks: any can be swapped.

## Screens (tabs: Today · Plan · Parked)
- Principle: one day on screen at a time. No week strip, calendar grid, upcoming list or count of planned days anywhere. The future is prepared, then kept out of sight.
- Today interaction: tap an item on a tile → strikethrough line draws across it (~250ms) and the text fades to ~50%; tap again to undo; no confirm, no celebration, no sound. Tap a baseline chip → fills black. Tap a slot name (with " ›") → focus view: that slot full-screen in its hue, name huge, items as large rows with a square tick box (filled black with ✓ when done), "‹ Today" back. Ticks sync both ways.
- Today: no counters or progress numbers anywhere (no "2/3", no "4/4 slots"); strikethrough on ticked items is the only progress signal. Tab bar at the bottom (Today · Plan · Parked, active tab filled black); date (Anton) with a small "‹" to step back into history, baseline chip row, equal tiles that fill the board for however many slots the day has: 1 = full board, 2 = two equal rows, 3 = three equal rows, 4 = 2x2 (every slot same weight; no empty placeholders on Today), items tickable, mic bar at the bottom.
- Plan: header date + "›" (and "‹" back, never before tomorrow); default chips Weekday/Weekend/Trip; the same 4-tile bento as Today showing each slot's fill state ("1 of 3", "2 of 3"), never anything about parked tasks; open tiles are dashed cream "+ Slot · optional"; each filled tile has a small "swap" tag; bottom button "Save day" (black), enabled as soon as 1 slot is set; no nagging about empty tiles. Default applied on first open of an unplanned date.
- Slot sheet (tap a Plan tile): full-screen, header band in the slot hue with "‹ date" and "Done"; section "Tomorrow" (or the date) with item fields + "+ add item"; a plain row "Look in parked ›" with no count or preview; only when tapped does it expand to that slot's parked tasks, newest 5 (title, age, who) each with "+ add" that moves it into the day, "+N older" expands. Collapsed again every time the sheet opens. Section header shows "N of 3". At 3 items: "+ add item" hidden, every parked "+ add" shows "full" (disabled), unselected chips greyed and untappable. Variants: work = 3 numbered fields (Big 3); personal/family = "Baked in" chip row (tap to include/skip; chips count toward the 3) above "Also" items; family adds named people, who then persist as chips.
- Slot picker (from "+ Slot" or "swap"): sheet with a 2-column grid of hue tiles; slots already on that day are struck through and disabled; tiles show the slot name only: no parked counts or titles.
- History: from Today, "‹" steps back one day at a time to read-only past boards (ticks fixable); "Today" button returns. No list of past days.
- Parked: grouped by slot (each group headed by its hue tile); newest 5 visible, rest collapsed under "+N older"; newest first; never auto-deleted.

## Capture (S2)
- Entry: manifest shortcut "Capture" (long-press icon) → opens listening; in-app mic on Today.
- Web Speech API (webkitSpeechRecognition), English (en-GB) only.
- POST to Anthropic Messages API, model claude-haiku-5-5, header anthropic-dangerous-direct-browser-access: true, key from settings.
- System prompt includes slot types + baked-in names + today's date; returns JSON {title, slot, who, why, due (ISO or null), transcript}.
- Auto-file, no confirmation; toast with Undo (6 s). If Haiku cannot place the slot (slot null or not one of the types): no auto-file; a toast "Couldn't place this" with a dropdown of slot types stays until a slot is picked, then the task is parked there.
- Offline or API error: store raw transcript as pending, retry on next app open/online.
- Typed fallback field.

## Data
settings{apiKey, baseline[]}
slotTypes{id, name, hue, inkInverted, bakedIn[]}
days{date, slots[4]{type, items[]{text, done}}, baseline{item: bool}}
tasks{id, slot, title, who, why, due, transcript, createdAt, status: parked|pulled|done}

## Look — rstr pseudo-Swiss (from rstr's Shuffle poster mode)
- Ground cream #F1E9DA; ink black #0b0b0b only, on every hue (no inverted text). Palette: Wes Anderson bright, saturated and punchy but not neon; every hue keeps black text at WCAG AA (≥4.5:1).
- Each slot type owns one flat hue (list above). No tints, gradients, shadows, rounded tiles or grey.
- Tiles separated by 2px black rules; outlined elements use 1.5–2px black.
- Type: Anton uppercase (Google Fonts) for slot names, dates, tab labels, buttons; Newsreader for items and body. Bundle both fonts for offline.
- Baseline chips: black outline on cream; ticked = filled black, cream text.
- Ticked items: strikethrough at ~55% opacity.
- Light only. 44px targets; text never wraps or overflows on chips, tiles or buttons (shrink to fit).

## Out of v1
week/month views, calendar, starvation stats, notifications, widget, Telegram/AIssistant, sync, server, Play Store, dark theme, random Shuffle layouts.
Any new idea during the build is captured in ram under "apps", not built.

## Sessions
S1 shell+data+style · S2 capture · S3 Plan (day stepper) + history · S4 Today + Parked + APK (same wrap as grv).
Each session ends by writing the next prompt to docs/NEXT.md.

## Names
The repo is public: mockups, sample content and seeds use invented names ("partner", Sofia, Marta, Leo, Tomás). Real names are typed into the installed app on the phone only.
