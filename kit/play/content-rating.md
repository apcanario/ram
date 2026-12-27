# ram · Content rating (IARC questionnaire) answers

Play Console › Monitor and improve › Policy and programs › App content › Content rating. Every new app must complete it:
the questionnaire is required "for each new app submitted to the Play Console", ratings come from the International Age
Rating Coalition (IARC), and "We don't allow apps without a content rating on Google Play"
(https://support.google.com/googleplay/android-developer/answer/9898843, read 6 Dec 2026). The steps are "Select a
category" then "Complete the questionnaire" (https://support.google.com/googleplay/android-developer/answer/188189, read
6 Dec 2026).

**Not confirmed:** neither Help page lists the categories or the questions, and the questionnaire itself is only visible
inside a Play Console account. The topics below are the IARC topics as they are generally asked; Pedro answers the live
wording with these facts. Every answer is "No" unless the code says otherwise, and here it never does.

## Category

**Utility, Productivity, Communication, or Other** (not a game, not social, not reference or news). ram is a personal
planner: `docs/SPEC.md` sections 1 to 10.

## Answers

| Topic | Answer | Why, from the code |
|---|---|---|
| Violence (realistic, fantasy, blood, gore) | No | No images, video or game content; the app shows the user's own text in fixed tiles (`www/index.html`, `www/js/app.js`). |
| Fear, horror | No | as above |
| Sexuality, nudity | No | as above |
| Language (profanity, crude humour) | No | The app's own words are fixed UI labels (`www/index.html`, `www/js/app.js`). What a user types stays on their phone. |
| Controlled substances (drugs, alcohol, tobacco) | No | No such content. The default baseline labels are "plants", "tidy up", "read" and "post", and the user edits them (`docs/SPEC.md` section 3). |
| Gambling, simulated gambling | No | none |
| Crude humour, discrimination | No | none |
| Users can interact or exchange content with other users | No | No account, no server, no sharing between users: nothing a user writes reaches another user (`www/js/` has one network call, to Anthropic, `www/js/haiku.js`). |
| Shares the user's current physical location with other users | No | No location permission or code (`android/app/src/main/AndroidManifest.xml`: INTERNET and RECORD_AUDIO only). |
| Allows users to buy digital goods | No | No purchases, no billing library (package.json, `android/app/build.gradle`). |
| Unrestricted internet access (a web browser or search) | No | The WebView loads only the bundled `www/`; the one request is a fixed API call (`www/js/rules.js`, `API_URL`). |
| Contains ads | No | No ads SDK (package.json, `android/app/build.gradle`). |
| Is a web browser or search engine | No | as above |
| Generative AI content shown to users | Not a separate IARC question as far as could be read. If asked: the app uses Claude Haiku only to file the user's own note (a title of at most 80 characters, a slot, who, why, a date), shown back to the same user in Parked. | `www/js/rules.js` (`systemPrompt`, `readOutcome`) |

Expected outcome: the lowest age rating in each region (for example PEGI 3, ESRB Everyone). **Not confirmed** until the
questionnaire is submitted.
