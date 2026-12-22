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
Button: in ram: Copy backup, and keep it in a private note; uninstall the debug APK. In Play Console: Testing, Closed testing, upload the AAB, add at least 12 testers, keep them opted in for 14 days in a row; install from Play; Paste backup; then Apply for production
Paste: nothing
You see: "Production access" is requested
Minutes: about 45, plus 14 days
