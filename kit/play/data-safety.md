# ram · Data safety form answers

The answers for Play Console's Data safety form (Monitor and improve › Policy and programs › App content › Data safety),
derived from the code on 6 Dec 2026 and revised by row S7 the same day (categories, fixed items, the error kept on a note). Each answer names the file that proves it. Definitions are Google's, from
https://support.google.com/googleplay/android-developer/answer/10787469 (read 6 Dec 2026): "'Collect' means transmitting
data from your app off a user's device"; "'Sharing' refers to transferring user data collected from your app to a third
party", with exceptions that include a transfer "to a third party based on a specific user-initiated action" and one to a
"service provider" that processes it on the developer's behalf. "Even developers with apps that do not collect any user
data must complete this form."

## The code, in one place

- The one network request in the app: `www/js/haiku.js` (`fetchFn(API_URL, …)`, a POST), to
  `https://api.anthropic.com/v1/messages` (`www/js/rules.js`, `API_URL`). Its body is built by `parseRequest` and
  `systemPrompt` in `www/js/rules.js`: the note's text, today's date and weekday, and each live category's id, name,
  description and fixed items (all user-editable in Settings; fixed items may be names). `test/fixtures/s7-request.json` pins
  the whole request. Its headers (`parseHeaders`, `www/js/rules.js`) carry the user's own key. It is called only
  from `www/js/filing.js`, only in the installed app (`native()`) and only with a key set: once when the user files a
  note (`capture`, on Stop or Park), and again, with no tap, for a note still waiting (`retry`: offline at capture, a
  network error, timeout, 429 or 5xx, at most three failed attempts; or a key refused with 401 or 403, until the key is
  corrected or cleared), on app open, on return to the foreground and on the `online` event (`www/js/app.js`, the
  `appStateChange`, `online` and start-up calls to `filer.retry`).
- No other `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or `EventSource` in `www/` (`npm run check`,
  test/kit.test.js, greps for them); no request from `www/` for a script, style or font (test/repo.test.js).
- Kept on the phone only (S7): a note that the API refused keeps the reply's status, error type and message as
  `error` (`rules.replyError`); it comes from Anthropic's reply, is never sent anywhere, and holds no header or key.
- Speech: `www/js/speech.js` calls Android's `SpeechRecognizer` through `window.Capacitor.Plugins.SpeechRecognition`
  (`@capacitor-community/speech-recognition`, package.json). The audio goes to the phone's speech service, not through
  ram; ram receives text only.
- Storage: IndexedDB database `ram` in `www/js/store.js`, inside the app's private WebView storage. Android backup is off:
  `android:allowBackup="false"` in `android/app/src/main/AndroidManifest.xml`.
- Permissions: `INTERNET` and `RECORD_AUDIO` only (`android/app/src/main/AndroidManifest.xml`; test/repo.test.js asserts
  the list). No `AD_ID`, no location, no contacts.
- No analytics, crash reporting, ads or Firebase SDK: none in package.json or `android/app/build.gradle`
  (`google-services.json` is absent, so the Google services plugin is not applied).

## Data collection and security

| Question | Answer | Proof |
|---|---|---|
| Does your app collect or share any of the required user data types? | **Yes.** The text of a note (and the category names, descriptions and fixed items sent with it) is transmitted off the device to Anthropic's API when the user files a note with their own key. | `www/js/haiku.js`, `www/js/rules.js` (`parseRequest`, `systemPrompt`) |
| Is all of the user data collected by your app encrypted in transit? | **Yes.** The one request is HTTPS. | `www/js/rules.js` (`API_URL` is `https://…`) |
| Which account creation methods does your app support? | **None.** No account, no sign-in. | no auth code in `www/js/`; Settings holds only the user's own API key (`www/js/store.js`, `setApiKey`) |
| Do you provide a way for users to request that their data is deleted? | **No request mechanism, because the developer holds no data.** On the phone, uninstalling or clearing storage deletes everything (stated in the privacy policy). What was sent to Anthropic is under the user's own Anthropic account. Pedro's call: answer "No" with this explanation. | `www/js/store.js` (the only store), AndroidManifest.xml (`allowBackup="false"`) |

## Data types

Only one type is declared. Everything else is **not collected**.

| Data type | Collected | Shared | Processed ephemerally | Required or optional | Purposes | Proof |
|---|---|---|---|---|---|---|
| App activity › Other user-generated content (the text of a note, spoken or typed; the categories' names, descriptions and fixed items, which may be names the user typed) | Yes | No: sent to Anthropic with the user's own key because the user filed the note (tapping Stop or Park); a note that could not go then (offline, a failed request, a refused key) is sent later by `retry` with no tap, as the completion of that same action. The user-initiated transfer exception applies (see the judgement calls) | No (Anthropic's retention follows the user's own Anthropic account, not ram) | Optional: the app works without a key; notes then stay on the phone in Unfiltered | App functionality (filing the note under a slot) | `www/js/filing.js` (`capture`: no key → `unplace`, no request), `www/js/haiku.js`, `www/js/rules.js` |

Not collected, with the reason:

| Data type | Why not | Proof |
|---|---|---|
| Audio (voice or sound recordings) | ram never receives audio. Android's speech service turns speech into text; ram gets the text. The audio's handling is the speech service's (the phone's), not ram's. | `www/js/speech.js` (the plugin's `partialResults` events carry text only) |
| Personal info (name, email, address, IDs, phone) | Not asked for. Fixed items and category descriptions may hold names of other people typed by the user; they are covered by "Other user-generated content" above. | `www/js/rules.js` (`systemPrompt`) |
| Location, contacts, calendar, photos, files, messages, health, financial info, web browsing, device or other IDs, app info and performance (crash logs, diagnostics) | No code reads or sends any of them. No analytics or crash SDK. | AndroidManifest.xml (two permissions), package.json, `www/js/` |
| The API key | A credential the user types to authenticate to Anthropic; it is sent only to Anthropic, the service it belongs to, in the request header. It is not one of Play's user data types. | `www/js/rules.js` (`parseHeaders`), `www/js/store.js` (`apiKey`, kept out of `exportBackup` and `exportText`) |

## Judgement calls for Pedro

- "Collected" is answered Yes, though the data goes to the user's own Anthropic account and never to the developer: Google's
  definition is any transmission off the device. Answering No would be the less careful reading.
- "Shared" is answered No under the user-initiated-action exception. The argument rests on the capture itself: the user
  taps Stop or Park to file the note, and a later automatic send (on app open, foreground or the network returning, after
  an offline capture, a failed request or a refused key) only completes that one action for that one note; ram never sends
  anything the user did not file. If Google's review disagrees, the alternative is
  "Shared: Yes, with Anthropic, for App functionality".
- Speech audio is answered "not collected" because ram's code never handles it; Android's own speech service does.
- Internal testing tracks are exempt from the Data safety section, but closed testing and production are not
  (https://support.google.com/googleplay/android-developer/answer/9845334, read 6 Dec 2026).
