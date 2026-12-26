---
id: 17-h8-contact-and-privacy-url
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: listing.md and privacy-policy.md hold the email, www/privacy.html matches, and the app links to the privacy policy
claim:
closed: 2026-12-26
---

# H8. Contact and privacy URL

- **H8. Contact and privacy URL.** Supply the contact email (it replaces "Contact: to be added." in `kit/play/listing.md` and `kit/play/privacy-policy.md`, then `npm run privacy`) and give Play the privacy policy URL once Pages serves it: https://apcanario.github.io/ram/privacy.html. Play also asks for a link to the policy inside the app, which ram does not have (SPEC 10 lists none; see Ideas): decide before H9.

The email is the public support address chosen on 20 Dec 2026. The in-app link is not a choice: kit/play/checklist.md, section 4, quotes Google: "You must link to a privacy policy on your store listing and within your app".

## For Pedro
Device: phone or computer
App: the Claude app, Code tab, on apcanario/ram
Button: new session, paste, send; then merge its pull request
Paste:
```
H8: put pedro.canario.92@gmail.com as the contact in kit/play/listing.md and kit/play/privacy-policy.md, run npm run privacy, and add a link to https://apcanario.github.io/ram/privacy.html in Settings (update docs/SPEC.md). Open a pull request.
```
You see: a pull request; its merge deploys the app, so you press Merge
Minutes: about 5

Done 26 Dec 2026 (PL-7, PL-8): the contact address is in the listing and the policy, and Settings has the link (with item 22). For Play Console, the policy's address is https://apcanario.github.io/ram/privacy.html.
