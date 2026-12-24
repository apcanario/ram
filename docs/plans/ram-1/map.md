# The parts of ram: a map for the next sessions

*Used by row RAM-2 (2026-12-24): what became of each part is in `docs/plans/ram-2/parts.md`. Below is the map as it was.*

2026-12-24, row RAM-1. A map only: nothing here is moved. File and line are of the commit that brings this file. "Library" is `ui/lib/` of `apcanario/toolkit` at `960ff7c`. A place with no file name is in `www/js/app.js`.

## Parts that the library has

| Part | Where: script; markup; look | Behaviour today | Look (stays) | The library has | Where a person would feel it |
|---|---|---|---|---|---|
| **Tabs** | `:47` `showTab`; `index.html:70`; `app.css:67` | a tap shows the view; a tap on Today goes back to today, one on Plan to tomorrow, also when it is chosen already; only the chosen tab can have the focus | three black boxes at the foot | `tabs.js`: roles, arrows, panel | keys: the arrows begin to work. The second tap on the chosen tab must stay: `partchange` may not come for it, so ram keeps its own click |
| **Sheets**: slot, focus, picker, capture, Settings | `:392`, `:275`, `:587`, `:818`, `:896`; `index.html:78`, `:88`, `:97`, `:105`, `:125`; `app.css:172` | a `section` that covers the page; Escape closes the one on top (`:1202`), not capture; capture and the shortcut of the phone can open over another | slides up in 0.22 s; the band in the hue of the slot | `sheet.js`: a native `dialog` | keys and screen reader: the focus stays in and comes back, the page behind is silent. A finger: Back of Android and a tap on the scrim may close it, and there is no scrim today |
| **Small sheets**: Edit and Delete, confirm | `:132`, `:1079`; `index.html:173`, `:193`; `app.css:550` | at the foot, over the page; what is above it can still be tapped | the same | `sheet.js` | a finger: with a modal `dialog` the page above is dead. Today a tap there does something. A yes of Pedro |
| **Toast** | `:719`, swipe `:764`; `index.html:68`; `app.css:250` | one at a time; 6 s; "Couldn't place this" stays; the views give up its height (`:706`), so it covers nothing; a sideways swipe of 80 px puts it away | a bar above the tabs | `toast.js`: a popover, time that stops at a focus or a pointer | a finger: the time would stop while it rests there. The 6 s are also the limit of the undo in `rules.js`, counted from the start: a toast that stays longer would offer an undo that does nothing. The height and the swipe stay ram's |
| **Three defaults** | `:378`; `index.html:46`; `app.css:317` | three pressed buttons, one of them on; Trip can be off; a tap on the chosen one does nothing | chips | `choice.js` | keys: one tab stop, and an arrow would CHOOSE. That writes the day at once. Leave it, or let the arrow only move |
| **Stepper**: Plan `‹ ›`, Today `‹` | `:372`, `:261`; `index.html:43`, `:24` | Plan stops at today, no end ahead; Today goes to the last planned day and has no way ahead but "Today" | square buttons | `pager.js` with no `data-count` | keys: at the end the button keeps the focus (`aria-disabled`); today `disabled` drops it |
| **Fields** | slot `:430`, `:454`; Settings `:1022`, `:963`; `app.css:154` | write 0.4 s after the last letter, at Enter, at the step away, and when the app is put away; an empty one removes the item | a box | `field.js`: label, hint, error | nothing for a finger. The errors of Settings (`#cat-status`) would belong to their field |
| **Open row** | `:639`; `app.css:284` | one row open at a time; a hold opens Edit and Delete | a line under the title | `disclosure.js` | a hold on a `summary` also ends in a click: the hold must stop it as today |
| **Buttons, cards** | all; `app.css:117` | native | black lines | contracts only | nothing |

## Parts that are ram's own

| Part | Where | Behaviour | Look and data (stay) | The library has |
|---|---|---|---|---|
| **Day board** | `:216`, `:347`; `app.css:88`, `:451` | one to four equal tiles, by the number of slots (`boardGrid` in `rules.js`); on Plan always four places | hues, names, "swap", "N of 3" | nothing; the plan of the toolkit says: stays in the app |
| **Tick row, baseline chip** | `:188` `ticker`, `:201`, `:210`; `app.css:469`, `:509` | changes at once and draws the line, then writes; a write that is refused draws the board again | the line through the words, 0.25 s | `button.js` turns `aria-pressed`. It would do the easy half; the write and the way back are ram's |
| **List to edit** | `:963` `labelList` | rename in place, up, down, remove with undo, add with Enter; each change draws the list again and the focus is lost | rows of a field and square buttons | nothing yet; the plan names it (grv has one too). Keep the rows and move them, and the focus stays |
| **Waiting list** | `:639`, `:672`, `:684`; in a slot `:535` | groups by category, newest first, five and then "+N older"; move, edit, delete | hue tiles; Unfiltered has none | `row` and `disclosure.js` for the parts, nothing for the whole |
| **Slot picker** | `:599`; `app.css:419` | taken ones are off and struck through; a filler keeps the grid whole | the hues | `choice.js` does not fit: a tap acts and closes |
| **Colour chips** | `:1014`; `app.css:569` | one of seven is pressed; a tap writes | seven hues, a thick frame in the chosen one | `choice.js` with a radio role. An arrow would write each hue that it passes |
| **Native select** | `:631`; `app.css:267` | the list of the phone | an arrow over it | nothing. Leave it native |
| **Speech capture** | `:788` to `:865`; `speech.js` | listens, shows the words, starts again after a pause, stops after 60 s; each fault leads to the text field with the words that were heard | one large button | nothing; the plan of the toolkit keeps it in the app until a second one asks |
| **Long press** | `:97` | 500 ms; 10 px of movement ends it; it eats the click after it and the menu of the browser | none | nothing. It is code with no look, but a gesture of a finger alone: a key for it is missing |
| **Fitted words** | `fit.js`, called at 14 places | 1 px smaller at a time down to 12 px, then "…"; it reads and writes in turns | none | nothing |

## Where a finger would feel a difference
1. **Sheets as `dialog`.** `requestClose()` and the scrim are new ways to close. In the slot sheet a close must write the fields first (`flushFields`, `:425`). A redraw behind the dialog goes on as today.
2. **Two at a time.** Edit and Delete opens over the slot sheet, over the focus view and over Parked. As dialogs they lie one on the other in the order of opening. The toast is a popover then, or it is under them: today it is above Settings.
3. **The toast and the undo have one clock.** See above.
4. **The hold.** Any part that listens to `pointerdown` or `click` on the same element must come after `longPress`, or a hold ticks.

## What the next session must know
1. **The proof is there:** `npm run front` (each state, each act, what is stored) and `npm run data`. `test/front/known.json` takes the new place of a part by name, and a difference that is meant with its reason.
2. **The faults of today are in the record**, with the word `FAULT`: eleven of them. Tabs, sheet and the list to edit repair six.
3. **`draw()` (`:76`) makes each view new.** A part that keeps its state in the page (an open row, a focus) loses it. Rows that stay are the first step, before any part of the library.
4. **Order:** sheet first (four faults), then tabs (one fault), then the list to edit. Toast, choice and disclosure repair nothing: leave them.
