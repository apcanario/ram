---
id: 16-h7-the-upload-keystore
type: code
size: S
state: waiting
blocked_by: []
touches:
needs_pedro: Use the upload key you made on 20 Dec for ram too, and add the four signing secrets?
place:
model:
done_when: the four secrets are set and a run of "Build release AAB" builds the AAB instead of skipping
claim:
---

# H7. The upload keystore

- **H7. The upload keystore.** Make the upload keystore on your own computer (Android Studio or `keytool`; RSA 2048 or more), keep it and its passwords out of every chat, prompt and file in the repo, and add the four secrets in the repo's Settings › Secrets and variables › Actions: `ANDROID_KEYSTORE_B64` (the keystore, base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Until then the AAB workflow (`.github/workflows/aab.yml`) skips. Keep a backup of the keystore: Google can reset a lost upload key, but only on request.

20 Dec 2026: an upload key already exists (pedro-upload). Use it; make a new one only if you do not want to share it.

## For Pedro
Device: your laptop (Windows)
App: PowerShell, then github.com, apcanario/ram
Button: run the one command below (it copies the key file as text). Then Settings, Secrets and variables, Actions, New repository secret, four times: ANDROID_KEYSTORE_B64 (paste), ANDROID_KEYSTORE_PASSWORD (the key file's password), ANDROID_KEY_ALIAS (pedro-upload), ANDROID_KEY_PASSWORD (the same password again: this kind of key file has one). Then Actions, "Build release AAB", Run workflow. Then, in a session on apcanario/ram, paste "H7 is done."
Paste:
```
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\keys\pedro-upload.jks")) | Set-Clipboard
```
You see: four secrets listed, and a green run with the artifact ram-release-aab. If it says the alias does not exist, tell a chat on apcanario/ram
Minutes: about 10
