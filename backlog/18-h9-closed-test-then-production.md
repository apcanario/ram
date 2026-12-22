---
id: 18-h9-closed-test-then-production
type: code
size: M
state: waiting
blocked_by: [15-h6-play-console-account, 16-h7-the-upload-keystore, 17-h8-contact-and-privacy-url]
touches:
needs_pedro: Run the closed test, then apply for production.
place:
model:
done_when: Play Console has accepted the application for production
claim:
---

# H9. Closed test, then production

- **H9. Closed test, then production.** Run the closed test the current rules require before production (for a personal account made after 13 Nov 2023: at least 12 testers opted in for 14 days in a row, then "Apply for production"; `kit/play/checklist.md`, section 1), with the testers Google asks for. Before installing the Play build on your own phone: Copy backup, uninstall the debug APK (a different signature cannot install over it, and the uninstall deletes ram's data), install from Play, Paste backup.

## For Pedro
Device: computer, and the Android phone with ram
App: ram, then play.google.com/console
Button: in Play Console: Testing, Closed testing, upload the AAB, add at least 12 testers, release it. When the test is live: in ram, Copy backup into a private note; uninstall the debug APK; install ram from the test link; Paste backup. Keep the testers opted in for 14 days in a row, then Apply for production. Then new session on apcanario/ram (Claude app, Code tab), paste, send
Paste: H9 is done.
You see: "Production access" is requested
Minutes: about 45, plus 14 days
