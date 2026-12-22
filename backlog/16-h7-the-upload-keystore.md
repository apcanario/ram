---
id: 16-h7-the-upload-keystore
type: code
size: S
state: waiting
blocked_by: []
touches:
needs_pedro: Make the upload keystore on your own computer and add the four signing secrets to the repo.
place:
model:
done_when: the four secrets are set and the AAB workflow builds instead of skipping
claim:
---

# H7. The upload keystore

- **H7. The upload keystore.** Make the upload keystore on your own computer (Android Studio or `keytool`; RSA 2048 or more), keep it and its passwords out of every chat, prompt and file in the repo, and add the four secrets in the repo's Settings › Secrets and variables › Actions: `ANDROID_KEYSTORE_B64` (the keystore, base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Until then the AAB workflow (`.github/workflows/aab.yml`) skips. Keep a backup of the keystore: Google can reset a lost upload key, but only on request.

## For Pedro
Device: your own computer
App: a terminal (with Java's keytool), then the browser on github.com
Button: run the commands below; then apcanario/ram, Settings, Secrets and variables, Actions, New repository secret, four times
Paste:
```
keytool -genkeypair -v -keystore upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000

# the keystore as base64: use the line for your system
base64 -w0 upload.jks                                               # Linux
base64 -i upload.jks                                                # macOS
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$PWD\upload.jks"))  # Windows PowerShell

# secret names: ANDROID_KEYSTORE_B64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS (upload), ANDROID_KEY_PASSWORD
```
You see: four secrets listed under Repository secrets. Keep a backup of upload.jks and its passwords, never in a chat or in the repo
Minutes: 15
