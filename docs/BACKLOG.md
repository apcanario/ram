# Backlog

One row per session, in order. The next row's prompt is in `docs/NEXT.md`. A closed row moves to Done with its commit.

## Queue

### R0 · Plan review (Fable, no agents)
A fresh review of the spec, rows and process before any code: Android feasibility of speech, shortcut, storage and the direct API call inside the APK wrapper; gaps and edge cases; contradictions; row sizing for agent cost; testable done-whens. Fixes applied to the docs, findings in docs/REVIEW-R0.md, questions for Pedro.
**Done when:** docs/REVIEW-R0.md exists, blockers are fixed or escalated, and docs/NEXT.md holds the final S1 prompt.

### S1 · Shell, data, style
Static web app on GitHub Pages. The Look section of `docs/SPEC.md` exactly (tokens, Anton + Newsreader bundled, tile rules). IndexedDB store: settings, slotTypes, days, items, tasks, seeded from the spec. Days keyed by local date (YYYY-MM-DD, never toISOString). Tab shell Today · Plan · Parked with empty states; Today shows a static equal 2×2 placeholder in the slot hues. Settings sheet: API key, baseline list, baked-in lists. JSON export (copy) and import (paste).
**Done when:** opens on the phone via Pages in the new look, data survives a reload, export → import round-trips.

### S2 · Capture
Web Speech API (English, en-GB, only) → Claude Haiku 5.5 (`claude-haiku-5-5`, direct browser access header, key from Settings) with slot types, baked-in names and today's date → JSON {title, slot, who, why, due, transcript} → parked under the slot. Undo toast ("Parked · Undo", 6 s) is the only confirmation. If Haiku cannot place the slot, a "Couldn't place this" toast with a slot dropdown waits for a manual pick. Typed fallback. Offline or API error: raw transcript kept as pending and parsed later. Manifest shortcut "Capture" opens straight into listening; mic bar on Today.
**Done when:** 10 test dictations land under the right slot with no taps after speaking; an unplaceable one asks for its slot; the offline queue parses once back online; capture never adds to a day.

### S3 · Plan, one day at a time, and history
Plan opens on tomorrow; "›" steps one day ahead at a time (never before tomorrow). Defaults by weekday (weekday: work + personal; weekend: personal; trip toggle: none), applied on first open of an unplanned date. 1 to 4 slots, equal tiles, dashed optional "+ Slot", "swap", "Save day" from one slot. Slot sheet per spec (items, "N of 3", baked-in chips counting toward 3, collapsed "Look in parked ›" that opens only on tap). Slot picker without any parked counts. Today's "‹" steps back through read-only past days.
**Done when:** a full weekday is prepared in under 3 minutes; next Wednesday can be planned without the days in between being shown; last Friday opens as it ended; no screen shows a parked count.

### S4 · Today, Parked, APK
Today as in the mock-up: baseline chips, equal tiles for 1–4 slots (full, rows, 2×2), tap to cross out (line draws, text to 50 %), tap again to undo, focus view on a slot name. Parked tab grouped by slot, newest first, newest 5 then "+N older", never deleted. Then the APK wrap (same pipeline as grv) and an install on the phone.
**Done when:** ram is installed from the APK and used for one full day, evening to evening.

## Ideas

New ideas from build chats land here as one line each. They are not built in v1.

## Done

### S0 · Design · 6 Dec 2026
The system, the spec, mockups, process and portfolio folder, from one design chat. See `docs/CHANGELOG.md`.
