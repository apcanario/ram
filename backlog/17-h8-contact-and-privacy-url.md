---
id: 17-h8-contact-and-privacy-url
type: code
size: S
state: waiting
blocked_by: []
touches:
needs_pedro: Which contact email goes into the Play listing and the privacy policy (the repo is public), and does ram get a privacy-policy link inside the app before the closed test?
place:
model:
done_when: the contact email is in both files and Pedro has decided on the in-app link
claim:
---

# H8. Contact and privacy URL

- **H8. Contact and privacy URL.** Supply the contact email (it replaces "Contact: to be added." in `kit/play/listing.md` and `kit/play/privacy-policy.md`, then `npm run privacy`) and give Play the privacy policy URL once Pages serves it: https://apcanario.github.io/ram/privacy.html. Play also asks for a link to the policy inside the app, which ram does not have (SPEC 10 lists none; see Ideas): decide before H9.

## For Pedro
Device: phone or computer
App: a Claude Code chat on apcanario/ram
Button: new chat, paste, fill the two blanks, send
Paste: "H8: contact email ___ ; privacy link inside the app: yes / no"
You see: the chat replaces "Contact: to be added." in kit/play/listing.md and privacy-policy.md and runs npm run privacy; the Play privacy URL is https://apcanario.github.io/ram/privacy.html
Minutes: 5
