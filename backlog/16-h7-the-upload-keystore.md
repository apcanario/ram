---
id: 16-h7-the-upload-keystore
type: code
size: S
state: waiting
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: the four secrets are listed under their exact names; the first release proves their values (its run of release.yml has the artifact release-aab)
claim:
waits_for: rlx: on Google Play first
---

# H7. The upload keystore

- **H7. The upload keystore.** Make the upload keystore on your own computer (Android Studio or `keytool`; RSA 2048 or more), keep it and its passwords out of every chat, prompt and file in the repo, and add the four secrets in the repo's Settings › Secrets and variables › Actions: `ANDROID_KEYSTORE_B64` (the keystore, base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Until then a release (`.github/workflows/release.yml`) has no signed bundle for Google Play. Keep a backup of the keystore: Google can reset a lost upload key, but only on request.

20 Dec 2026: an upload key already exists (pedro-upload). Use it; make a new one only if you do not want to share it.

25 Dec 2026: Pedro was asked "Does an app go on Google Play now?" and answered on a card, 21:49 UTC: "rlx first". So this waits, and nothing here is asked of him now. When rlx is on Google Play: clear `waits_for` and write `needs_pedro: Use the upload key you made on 20 Dec for ram too, and add the four signing secrets?` again.

26 Dec 2026 (PL-9): `release.yml` alone makes the signed bundle, on a release. No workflow can be started by hand any more to try the four secrets; the first release tries them.

## For Pedro
Device: your laptop (Windows)
App: PowerShell, then github.com, apcanario/ram
Button: run the one command below (it copies the key file as text). Then Settings, Secrets and variables, Actions, New repository secret, four times: ANDROID_KEYSTORE_B64 (paste), ANDROID_KEYSTORE_PASSWORD (the key file's password), ANDROID_KEY_ALIAS (pedro-upload), ANDROID_KEY_PASSWORD (the same password again: this kind of key file has one). Then, in a session on apcanario/ram, paste "H7 is done."
Paste:
```
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\keys\pedro-upload.jks")) | Set-Clipboard
```
You see: four secrets listed. The first release tries them: when its pull request is merged, the run of "release" for that merge (Actions) has the artifact release-aab. If the job release-sign is red there, or there is no artifact (a secret is missing or has another name), tell a chat on apcanario/ram
Minutes: about 10
