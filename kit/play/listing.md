# ram · Play Store listing

The store listing text for Play Console (Grow users › Store presence › Main store listing). Each field is the text inside
its fenced block, exactly. The lengths below are counted in code by `npm run check` (test/kit.test.js), which fails if a
field is over its limit or if a number in "Lengths" is not the real count. Limits: app name 30, short description 80,
full description 4000 (https://support.google.com/googleplay/android-developer/answer/113469, read 6 Dec 2026).

## App name

```text
ks ram: one-day planner
```

## Short description

```text
Plan tomorrow in up to four slots, three things each. Park the rest by voice.
```

## Full description

```text
Don't overfill your RAM slots.

ram is a planner for one day at a time. Each evening you choose tomorrow's focus slots: up to four, from seven fixed types (Work, Personal, Family, Sports, Shōmen, Coaching, Apps). Each slot holds at most three things. That is the whole plan: at most twelve things in a day, and usually fewer.

Anything that comes up and does not belong to today's slots gets parked. Tap "Park something", say it, tap Stop. The note is filed under its slot and kept out of sight until you go and look for it.

What it does
- Today: the day's slots as equal tiles. Tap an item to strike it through. No counters, no streaks, no badges.
- Plan: tomorrow by default, one day at a time. Weekday, Weekend and Trip defaults, a sheet per slot, swap or remove a slot without losing what was in it.
- Parked: every parked note grouped by slot, newest first, with who asked, why, a date if one was said, and the words as spoken. Notes that fit no slot wait in an Unfiltered group until you move them.
- A daily baseline of small ticks that sit outside the slots, edited in Settings.
- History: step back through earlier planned days, one at a time.
- Copy backup and Paste backup to move everything to another phone; Copy export for a readable copy of everything.
- A "Capture" shortcut on a long press of the icon opens straight into listening.

Voice capture needs the network and your own Anthropic API key
Speech is turned into text by your phone's own speech recognition service, which normally needs the network. To file a note under the right slot, ram sends the text of the note to Anthropic's API (Claude Haiku), using an Anthropic API key that you create in the Claude Console and paste into Settings. Use of the API is billed to your Anthropic account by Anthropic. Without a key, or offline, nothing is lost: notes are saved on the phone, and those without a slot wait in Unfiltered.

Privacy
There is no account, no server, no sync, no analytics and no ads. Everything is stored on the phone, in the app's own storage, and is deleted when you uninstall. The only things that leave the phone are the speech you dictate (to your phone's speech service) and, for each note, its text with today's date and your Personal and Family chip labels, sent to Anthropic with your key. The key stays on the phone and is never in a backup or export.

Limits
English (UK) speech only. Android phones, portrait, light theme only. No reminders, notifications, calendar or week view, by design.
```

## Category

Productivity (application). Play Console › Store settings › App category.

## Tags

Chosen in Play Console from Google's own list (Store settings › Tags), up to five. Candidates, to be picked from that
list on the day, since its exact names could not be read without a Play Console account: To-do list, Planner,
Productivity, Organizer, Voice notes.

## Contact details

- Email: `pedro.canario.92@gmail.com` (required; task H8 in docs/BACKLOG.md).
- Website: https://apcanario.github.io/ram/ (optional; the web preview).
- Privacy policy URL: https://apcanario.github.io/ram/privacy.html (served once Pages deploys this commit, task H8).

## Lengths

Counted in code (Unicode code points, as `[...text].length`); `npm run check` fails if these numbers are wrong.

- App name: 23 of 30
- Short description: 77 of 80
- Full description: 2494 of 4000
