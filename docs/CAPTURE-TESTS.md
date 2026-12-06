# Capture tests

For the S2 phone check (`docs/BACKLOG.md`). Open ram from the **Capture** shortcut (long-press the icon), say one sentence, tap **Stop** once. Then open Parked and look for it. Names are invented (the repo is public); say them as written.

At least 9 of the first 10 should land under the slot in the right column. Pause once in the middle of a sentence (say, after the first comma of number 4): the sheet should keep listening.

| # | Say | Should land in |
|---|---|---|
| 1 | Send Marta the hiring plan before Wednesday's leadership meeting. | Work |
| 2 | Book the review of the warehouse roadmap with the product team for Tuesday. | Work |
| 3 | Buy a new shower curtain, the old one is mouldy. | Personal |
| 4 | Call Leo, about his birthday dinner, on Saturday. | Family |
| 5 | Ring my parents to sort out the Christmas train tickets. | Family |
| 6 | Add a ten kilometre tempo run to Thursday morning. | Sports |
| 7 | Ask the supplier for the new gi samples before the spring catalogue. | Shōmen |
| 8 | Tomás needs the Venice roster by Thursday for the federation. | Coaching |
| 9 | Send the parents of the cadet team the tournament timetable. | Coaching |
| 10 | Try the new icon on the groove app and fix the tap delay. | Apps |
| 11 | Look into that thing Sofia mentioned. | Unfiltered ("Couldn't place this": ignore the toast, find it under Unfiltered, move it to a slot) |
| 12 | *(airplane mode on)* Remember to renew the car insurance. | "Saved · files when online", then Personal once the network is back and the app is reopened |

Notes:

- Number 11 fits no slot on purpose: no person on a chip, no subject. Haiku is told to answer `null` rather than guess.
- Number 12: with airplane mode on, Android's speech service usually cannot listen at all, so the sheet opens on the typed field with "Offline: speech needs the network." Type the sentence and tap **Park**. The toast is "Saved · files when online"; turn airplane mode off and reopen the app: it is filed without a toast.
- Number 9 names parents but is about the team: it tests that "coaching" wins over "family". If it lands in Family, note it in the next prompt's `Notes:` line in your words.
- Undo: after any one of them, tap **Undo** within 6 s; it should not appear in Parked.
