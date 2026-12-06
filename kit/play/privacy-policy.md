# ram · Privacy policy

Effective 6 December 2026. This policy covers the ram app for Android (package `com.apcanario.ram`).

## In short

ram has no account, no server, no sync, no analytics, no ads and no crash reporting. What you put in ram is stored on your phone only. Two things leave the phone, both only when you capture a note: what you say goes to your phone's own speech recognition service, and the text of the note goes to Anthropic's API with the API key you typed into Settings. Nothing else is sent anywhere.

## What is stored, and where

Everything ram keeps is in a database inside the app's own private storage on your phone (IndexedDB in the app's WebView storage):

- your days: slots, items, ticks and the daily baseline;
- your parked notes: the title, slot, who, why, date and the words as said or typed;
- your Settings: the baseline list, the Personal and Family chip labels, and your Anthropic API key, if you set one.

No other app can read this storage. The app opts out of Android's backup (`allowBackup="false"`), so none of it is copied to a Google backup. There is no copy of it anywhere else: the developer never receives any of it.

## What leaves the phone

The code of ram makes exactly one network request, and calls one system service that may use the network:

1. **Speech recognition.** When you tap "Park something" or use the Capture shortcut, ram asks Android's speech recogniser (`SpeechRecognizer`, through the `@capacitor-community/speech-recognition` plugin) to turn what you say into text, in English (UK). The recogniser is your phone's own speech service (on most phones, Google's); it normally sends the audio over the network under its own terms. ram receives only the text, and never records or stores audio. This needs the microphone permission, which Android asks you for once.
2. **Filing a note.** For each note, spoken or typed, ram sends one HTTPS request to Anthropic's Messages API (`POST https://api.anthropic.com/v1/messages`, model Claude Haiku) so the note can be filed under a slot. The request carries: the text of the note; today's date and weekday; a fixed description of the seven slot types; the labels of your Personal and Family chips (which can be the names of people you added); and your API key, in the request's authorisation header. Anthropic's reply (a title, a slot, who, why and a date) is stored on the phone with the note. A note captured offline waits on the phone and is sent when the network is back. If a request fails (no network, a timeout, or an error on Anthropic's side), the note waits on the phone and the same request is sent again, without you tapping anything, when the app is opened, when it comes back to the screen or when the network returns; after three failed attempts the note goes to the "Unfiltered" group and is not sent again. If Anthropic refuses the key, the note waits and is sent again at those same moments, with no limit, until the key is corrected; clearing the key in Settings sends every waiting note to "Unfiltered" without a request. Without a key, nothing is sent: the note is kept on the phone in the "Unfiltered" group.

The request is made with your own Anthropic account and key, so what Anthropic does with it is covered by your agreement with Anthropic and Anthropic's own privacy policy, not by the developer of ram. The developer has no access to those requests.

Nothing else leaves the phone: no analytics, no usage statistics, no identifiers, no location, no contacts, no files. ram's fonts and every other part of the app are inside the app; it loads nothing from the internet.

## The API key

You create the key yourself in the Claude Console and paste it into ram's Settings. It is stored on your phone only, in the app's private storage. It is sent only to Anthropic, with each request to file a note. It is never put in a backup ("Copy backup") or an export ("Copy export"), never logged and never sent to the developer. "Clear" in Settings removes it.

## The clipboard

"Copy backup" and "Copy export" in Settings put your data on the phone's clipboard, and "Paste backup" reads it, only when you tap them. Once on the clipboard, other apps you use can read it, as with anything you copy. They never include the API key.

## Permissions

- **Internet** (`android.permission.INTERNET`): for the two uses above.
- **Microphone** (`android.permission.RECORD_AUDIO`): for speech recognition, only while the capture sheet is listening.

## Deleting your data

Uninstall ram, or clear its storage (Android Settings › Apps › ram › Storage › Clear storage): everything ram stored, the key included, is deleted from the phone. The developer holds no copy, so there is nothing else to delete. Requests already sent to Anthropic are handled under your own Anthropic account.

## Children

ram is not directed at children.

## The web preview

The same app can be viewed at https://apcanario.github.io/ram/ for looking at its screens. There it stores what you enter in your browser only, never calls Anthropic and has no key field; speech, where the browser offers it, goes to the browser's own speech service. That site is hosted by GitHub Pages.

## Changes

A change to this policy is published at this address with a new effective date.

## Contact

Contact: to be added.
