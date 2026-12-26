---
id: 49-settings-cuts-the-words-of-three-buttons-paste-c
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: Paste, Clear and Add are whole in Settings at each phone width from 360 px and with larger text; a smoke case is red before and green after; 6-settings is made again in kit/play/ and fastlane/, and the case shot settings-categories; the other pictures are the same bytes
claim:
closed: 2026-12-26
---

# Settings cuts the words of three buttons: Paste, Clear and Add show as P…, C… and A…

- (PL-12, 26 Dec 2026) In the Play picture 6-settings, at 414 px, and so in the app. The fitted words get smaller to 12 px and are then cut (SPEC 11). It is an app fault that a store visitor can see. NEXT has "P…" and "C…" open for Pedro's veto since S6; the "Add" buttons do the same. After a repair: the picture 6-settings again, and its copy in fastlane/; and the case shot settings-categories, which shows "A…" too.

Done 26 Dec 2026 (RA-49): the field of a row begins at 0 and takes what the buttons leave (`www/css/app.css`). Sheet: `docs/archive/2026-12-26-RA-49/old-new.png`.
