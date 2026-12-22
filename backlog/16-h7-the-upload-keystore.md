---
id: 16-h7-the-upload-keystore
type: code
size:
state: inbox
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when:
claim:
---

# H7. The upload keystore

- **H7. The upload keystore.** Make the upload keystore on your own computer (Android Studio or `keytool`; RSA 2048 or more), keep it and its passwords out of every chat, prompt and file in the repo, and add the four secrets in the repo's Settings › Secrets and variables › Actions: `ANDROID_KEYSTORE_B64` (the keystore, base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`. Until then the AAB workflow (`.github/workflows/aab.yml`) skips. Keep a backup of the keystore: Google can reset a lost upload key, but only on request.
