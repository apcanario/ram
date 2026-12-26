# Installing ram on Android

## Download

Every push to `main` builds a fresh APK. Get it from the release `latest` on the repo's Releases page:

https://github.com/apcanario/ram/releases/tag/latest

Download `ram-debug.apk` on the phone.

## Install

1. Open the downloaded file (from the browser's downloads or the Files app).
2. The first time, Android asks to allow installs from that app (the browser or Files). Allow it once.
3. Tap Install. The name under the icon is "KS RAM" (KS: Kuro Suite). An older APK shows "ram"; it is the same app, and an update keeps your data.
4. Play Protect may say the app is unsafe or unrecognised, because it is a debug build signed with a debug key and not from the Play Store. Tap More details, then Install anyway.

## Update

Download the new `ram-debug.apk` and install it over the old one. Do not uninstall first: your days, parked tasks and settings stay with an update and are deleted with an uninstall (the app opts out of Android backup, so a reinstall does not bring them back). Before anything risky, use Settings → Copy backup and keep the text somewhere private.

Every build is signed with the same key (`android/app/debug.keystore`, committed) and carries a higher version code (the workflow's run number, also shown in Settings as the build), so Android takes it as an update of the same app.

The key is a debug key, public by design (alias `androiddebugkey`, passwords `android`). It is not a secret and is good only for this debug build: it must never sign a Play Store release, which would need its own private key kept out of the repo.

## Where the data lives

On the phone, in the app's own storage (IndexedDB inside the app). There is no account, server or sync. What you try on the web preview (the Pages site) stays in that browser and does not appear in the APK, and the other way round.

A backup (Settings → Copy backup) holds everything except the API key, including the names you typed: keep it private, never commit it or paste it into a chat. Settings → Paste backup asks once, then replaces everything on the phone except the API key. If Android will not let the app read the clipboard, a box opens to paste the backup into by hand.

## What to expect

- Portrait only. Light only.
- No network needed to plan or tick: everything, fonts included, is inside the APK. Voice capture (from S2) needs the network.
- S1 asks for no permission but internet. The microphone permission arrives with capture in S2.
