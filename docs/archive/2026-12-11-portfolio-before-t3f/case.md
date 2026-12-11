## Problem

It started with someone else's list: a reel of ten "winter arc" habit rules, saved to think about later. I wrote my own, and the first critique was that half of it could not be ticked. Gratitude is a state, not an action. Water is a flow. Curiosity went.

What was left was not really a habit list. It was a limit:

> "Don't overfill your RAM slots."

I run too many things at once: a job, a relationship, training, a clothing brand, coaching, apps. The trouble is not doing them. It is that everything that could happen today arrives at once, and every request feels like it deserves a yes.

## Strategy

- **Up to four slots a day, picked the night before.** Work and personal come pre-filled on weekdays; anything can be swapped. A coaching trip takes personal's place for three days, and that is a choice, not a failure.
- **A health baseline under the slots.** No takeout, meds, calm, water. Ticked, never counted.
- **Three items per slot, at most.** Twelve in a day is the ceiling, not a target. A day can be saved with one slot.
- **A no gets somewhere to go.** Anything outside today's slots is said into the mic and parked under its slot.

> "If a thought comes over or a request comes over for something that is not in one of those 4 slots, my brain gets a rational reason to say no thanks."
> -- me, 6 Dec 2026

```diagram
day-gate
```

### The pile is the point

Claude proposed expiring parked tasks after thirty days, so the backlog would not become the new noise. I kept them. Things I said no to and never needed again are the evidence that saying no worked. They sink; they are never deleted.

### Outside Claude, on purpose

The quickest capture would have been a chat. It was also the worst place: opening Claude pulls me into building something. So capture is its own app. A voice note goes to a small model that pulls out the task, the slot, who asked, why and by when, and files it without asking me to confirm. Estimated running cost: about $0.14 a month.

## Product

![Today](shots/today.png "Today | The built app. Baseline chips, equal slots that fill the screen, a mic for everything else.")
![Crossed out](shots/crossed.png "Crossing out | The built app. A tap draws the line. No counters, no confetti.")
![Plan](shots/plan.png "Plan | The built app. Opens on tomorrow, one day at a time. Empty slots are optional.")
![Slot sheet](shots/slot.png "Slot sheet | The built app. Three items, then the slot is full. Parked tasks stay behind one closed row.")
![Slot picker](shots/picker.png "Slot picker | The built app. Names only, no counts; slots already on the day are struck through.")
![Capture](shots/capture.png "Capture | The built app. Tap the mic, talk, tap Stop. Pauses keep it listening.")
![Parked](shots/parked.png "Parked | The built app. Grouped by slot, newest first; a row opens with why, when and the words as said.")
![Settings](shots/settings.png "Settings | The built app. The baseline sits above the slots; every line moves or goes in place.")
![Categories](shots/settings-categories.png "Categories | The built app. My own slots: a name, a colour, what belongs there, and fixed items.")
![Unfiltered](shots/parked-error.png "Unfiltered | The built app. A note the model could not file stays as said, with the reason.")
![Today, mockup](shots/m-today.png "Today | Mockup from the approved spec page. Equal tiles, the baseline on top.")
![Crossing out, mockup](shots/m-crossed.png "Crossing out | Mockup. A tap strikes the item through.")
![Focus, mockup](shots/m-focus.png "Focus | Mockup. One slot on the whole screen.")
![Plan, mockup](shots/m-plan.png "Plan | Mockup. Tomorrow, with the fourth slot optional.")
![Slot sheet, mockup](shots/m-slot.png "Slot sheet | Mockup. Three lines, parked tasks behind one closed row.")
![Slot picker, mockup](shots/m-picker.png "Slot picker | Mockup. Slots already on the day are struck through.")
![Parked, opened, mockup](shots/m-parked-open.png "Parked, opened | Mockup. Shown only when I go looking.")
![Baked in, mockup](shots/m-baked-in.png "Baked in | Mockup. Fixed chips count toward the three.")

The look comes from another project of mine: the pseudo-Swiss poster mode I had designed for rstr that same morning. Flat colour tiles, one black ink, condensed capitals. Each slot owns a colour, so the day reads as a small poster.

Only one day is ever on screen. Plan opens on tomorrow and steps forward one day at a time. History steps back the same way. There is no week, no calendar and no number of days planned ahead.

```diagram
ia
```

```diagram
task-states
```

## Leadership

Most of the hour was spent correcting, not adding. The calls that changed the product:

- **The slots are daily, not standing.** Claude first read them as four long-running projects and told me something had to be dropped. The point was the opposite: choose tonight, for tomorrow only.
- **Colours by meaning.** I reassigned them in four messages: work lime, personal salmon, sports blue, the brand red. Then one rule over all of them: black text on every colour, bright but not neon. Every colour was measured against black; the lowest is 5.6:1.
- **Phone first, for building too.** The repo, the key and the build chats all work from the phone, and the key never goes into a chat.

## Orchestration

One design chat produced the system, the cost estimate, a spec page with interactive mockups, the build plan, the process and this folder. It went through fourteen revisions in under an hour.

The build runs the way my other projects do: a thin run chat reads one backlog row, a fresh agent builds it, a second fresh agent reviews it without having seen the build, and every finding is fixed before the row closes. Every row also updates this case study in the same commit.

```diagram
loop
```

## Where it went wrong

The AI kept adding what the product exists to remove.

- **A week view.** Added to show history and plan ahead. I removed it on first sight: "that weekly view becomes very overwhelming because it reminds me of all of the other things that I still have to do."
- **Parked counts.** "+3 parked" on Today, counts in the picker, previews in every slot sheet. Each one undid the parking. They are all gone, and the spec now says so as a rule.
- **Rules borrowed with the style.** The poster's largest-first tile made one slot more important than the others, and a progress counter appeared on one tile only. Equal tiles, no counters: the line through a done item is enough.

None of these were bugs. Each was a reasonable default for a planning app. This one is built to show less.
