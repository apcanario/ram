# ram's own parts for the behaviour library, and what stays in ram

2026-12-24, row RAM-2. `lib/` has the form of `ui/lib/` of `apcanario/toolkit` at `10a9068`: `<part>.js`, and in `parts/` the contract, the bare markup, the guide and one bad example. ram runs on a plain copy in `www/parts/`; `test/parts.test.js` finds a difference, `npm run parts` tries each part in a browser.

## Into the toolkit

1. Copy `lib/*.js` to `ui/lib/` and `lib/parts/*` to `ui/lib/parts/`. The imports are `./core.js` already. The guides have the form of `ui/guide.schema.json` at `9514fb4`; `ui/guide-check.mjs` finds no fault in them beside the library's own files. `status.since` is a commit of ram: write that of the toolkit.
2. `long-press` and `fit` are often on an element that is another part already (a tick row that can be held): then `data-hold` and `data-fit` stand beside its `data-part`. `core.js` is not changed for it.
3. In ram: `python3 <toolkit>/ui/take.py edit-list fit grouped-list long-press pager sheet tabs tick-row --into www/lib`. Then `www/parts/` goes, with the first test of `test/parts.test.js`, and the imports in `www/js/app.js` and `www/js/fit.js` say `../lib/`.
4. `test/parts/parts.mjs` has the cases of the parts for the toolkit's own tests: those above "the app". The others are of ram.

`e.detail.until` is the idea of `disclosure`, used one step further: the listener gives the promise of its write, and the library goes back when it is refused.

## Is the behaviour worth sharing?

- **Day board:** no. One to four equal tiles by a count is a grid in CSS; a person does nothing with the board itself, only with the tick rows and buttons in it.
- **Slot picker:** no. It is a sheet with native buttons, and a tap acts and closes. The one rule in it, a filler that keeps the grid whole, is CSS.
- **Speech capture:** yes, but as an engine with no markup (`www/js/speech.js`: listens on after a pause, stops after 60 s, one word for each fault), and the sheet stays in the app. It needs a real phone for its proof. Not built here.

## What does not run on the library or an engine, and why

| In ram | Reason |
|---|---|
| Small sheets (Edit and Delete, confirm) | what is beside them can be tapped today; in a dialog it is dead. A finger would feel it |
| Toast | the library's time stops at a touch; the undo in `rules.js` counts 6 s from the start. The height that the views give up, and the swipe, are ram's |
| Three defaults, colour chips | with `choice` an arrow chooses, and each choice writes the day or the category at once |
| Step back on Today | it goes to the last planned day, and it goes away when there is none; a pager keeps a button at its end. Its count would be invented |
| Opened row in Parked | one row at a time, drawn with its data when it opens; a hold on a `summary` also ends in a click. `disclosure` repairs nothing here |
| Fields | `field` brings label, hint and error; ram's fields write themselves (`www/js/dom.js`), and the look has no place for an error |
| List of categories | a list to edit with a colour, a text and a list in each row. The part has one name for a row |
| Native select | native is right |
| Speech, network, haptics | speech: see above. The call to the network is ram's own rule. ram does not vibrate |
