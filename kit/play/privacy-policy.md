# ram · Privacy policy

Effective 6 December 2026, revised 27 December 2026. This policy covers the ram app for Android (package `com.apcanario.ram`).

## In short

ram has no account, no server, no sync, no analytics, no ads and no crash reporting. What you put in ram is stored on your phone only. Two things leave the phone, both only when you capture a note: what you say goes to your phone's own speech recognition service, and the text of the note goes to Anthropic's API with the API key you typed into Settings. Nothing else is sent anywhere.

I will never gather your data. I will never use this app, or anything that you make with it, to train AI or large language models. This holds for everything that I publish.

## What is stored, and where

Everything ram keeps is in a database inside the app's own private storage on your phone (IndexedDB in the app's WebView storage):

- your days: slots, items, ticks and the daily baseline;
- your parked notes: the title, category, who, why, date and the words as said or typed, and, for a note that could not be filed, the reason Anthropic's API gave (its status code, error type and message);
- your Settings: the baseline list, your categories (their names, colours, descriptions and fixed items, which can be names of people), and your Anthropic API key, if you set one.

No other app can read this storage. The app opts out of Android's backup (`allowBackup="false"`), so none of it is copied to a Google backup. There is no copy of it anywhere else: the developer never receives any of it.

## What leaves the phone

The code of ram makes exactly one network request, and calls one system service that may use the network:

1. **Speech recognition.** When you tap "Park something" or use the Capture shortcut, ram asks Android's speech recogniser (`SpeechRecognizer`, through the `@capacitor-community/speech-recognition` plugin) to turn what you say into text, in English (UK). The recogniser is your phone's own speech service (on most phones, Google's); it normally sends the audio over the network under its own terms. ram receives only the text, and never records or stores audio. This needs the microphone permission, which Android asks you for once.
2. **Filing a note.** For each note, spoken or typed, ram sends one HTTPS request to Anthropic's Messages API (`POST https://api.anthropic.com/v1/messages`, model Claude Haiku) so the note can be filed under one of your categories. The request carries: the text of the note; today's date and weekday; each of your categories' id (a fixed word such as "work", or a random code for a category you added), name, short description and fixed items (all but the id can be edited in Settings, and they can be the names of people you added), in the instructions and in the list of answers allowed; and your API key, in the request's authorisation header (`Authorization: Bearer`), with the API version and a header that marks it as sent from an app rather than a server. Besides these it names only the model, the size and form of the reply, and that the model is not to think aloud; nothing else is in it. Anthropic's reply (a title, a category, who, why and a date) is stored on the phone with the note. If Anthropic refuses the request for a reason other than the key, the note goes to the "Unfiltered" group with the status code, error type and message of that reply, so you can see why; no header and no key is ever kept with it. A note captured offline waits on the phone and is sent when the network is back. If a request fails (no network, a timeout, or an error on Anthropic's side), the note waits on the phone and the same request is sent again, without you tapping anything, when the app is opened, when it comes back to the screen or when the network returns; after three failed attempts the note goes to the "Unfiltered" group and is not sent again. If Anthropic refuses the key, the note waits and is sent again at those same moments, with no limit, until the key is corrected; clearing the key in Settings sends every waiting note to "Unfiltered" without a request. Without a key, nothing is sent: the note is kept on the phone in the "Unfiltered" group.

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

That promise does not change. If another part of this page changes, the new text comes to this address with a new date.

## Copyright

All rights reserved. You may not use my work, or any part of it, to train, test or improve AI or machine learning models, and you may not mine it for text and data. This reserves my rights under Article 4(3) of Directive (EU) 2019/790. Parts that come with their own licence keep it.

## Contact

Contact: pedro.canario.92@gmail.com
