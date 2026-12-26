# ram · Play Console checklist before the first production release

Everything Play Console asks for before a first production release of ram from a new personal developer account, with
ram's answer and the rule it comes from. Every rule cites the Google page it was read from and the date it was read
(6 Dec 2026; where the fetch tool served a stored copy, the copy's date is given too). What could not be confirmed is
marked **Not confirmed**. The tasks for Pedro are H6 to H9 in `docs/BACKLOG.md`.

## 0. The account (H6)

- [ ] **Developer account, personal.** "There is a US$25 one-time registration fee." Google "may require a valid government
  ID and a credit card, both issued under your legal name." Personal account owners must "verify access to an Android
  device using the Play Console mobile app before publishing apps."
  https://support.google.com/googleplay/android-developer/answer/6112435 (read 6 Dec 2026; stored copy of 6 Dec 2026).
- [ ] **Account type.** Organisation accounts are required for financial products, health apps, VPN apps and government
  apps; ram is none of these (sections 6 to 8 below), so a personal account is right.
  https://support.google.com/googleplay/android-developer/answer/10788890 (read 6 Dec 2026; stored copy of 6 Dec 2026).

## 1. Testing before production (H9)

- [ ] **Closed test, 12 testers, 14 days.** For "personal developer accounts created after November 13, 2023": a closed
  test with "a minimum of 12 testers who have been opted in continuously for at least 14 days", then Dashboard › "Apply
  for production" and answer questions about the closed test, the app and production readiness.
  https://support.google.com/googleplay/android-developer/answer/14151465 (read 6 Dec 2026; stored copy of 5 Dec 2026).
- [ ] **Testers.** Closed-test testers are added by email lists or Google Groups. An internal test takes "up to 100
  testers per app"; internal tests "might not be subject to standard Play policy or security reviews" and are exempt from
  the Data safety section.
  https://support.google.com/googleplay/android-developer/answer/9845334 (read 6 Dec 2026; stored copy of 6 Dec 2026).
  **Not confirmed:** whether days on the internal track count toward the 14 days. Read as no: the rule names a closed test.
- [ ] **Switching Pedro's own phone from the debug APK.** The Play build has the same application id
  (`com.apcanario.ram`) but a different signature from the debug APK, so Android will not install it over the debug one:
  the debug APK must be uninstalled first, and an uninstall deletes ram's data. "Copy backup" before, "Paste backup"
  after. (How Android signing works; **not confirmed** on a page read today.)
- [ ] **What to tell testers.** Voice filing needs each tester's own Anthropic API key (H2); without one, notes still save
  and go to Unfiltered. The rest of the app works without a key.

## 2. The release itself

- [ ] **AAB, not APK.** "Google Play will start requiring new apps to be published with the Android App Bundle starting
  August 2021." https://android-developers.googleblog.com/2021/06/the-future-of-android-app-bundles-is.html (read 6 Dec
  2026). ram: `.github/workflows/release.yml` alone makes it (`bundleRelease`), when a release pull request is
  merged and the four secrets of H7 are set: the run's artifact `release-aab`, a zip with `app-<version>.aab`, kept 30 days.
  **Not confirmed** on a Help Center page: the two Help pages read (answer/9859152, answer/9842756) do not state it.
- [ ] **Play App Signing.** Play App Signing "is required for app bundles" (same blog post). The upload key is yours, "Stored
  in a Java keystore (.jks or .keystore)", "an RSA key of 2048 bits or more", used "to sign your app bundle before
  uploading it"; Google holds the app signing key. "If you lose your upload key … you are not locked out of your app":
  Google can reset it. "For maximum security, your upload key and app signing key should be different."
  https://support.google.com/googleplay/android-developer/answer/9842756 (read 6 Dec 2026; stored copy of 6 Dec 2026).
  ram: the upload key is made by Pedro on his own computer (H7) and reaches CI only as four repository secrets.
- [ ] **Target API level.** "New apps and app updates must target Android 16 (API level 36) or higher to be submitted to
  Google Play" from August 31, 2026 (extension possible to November 1, 2026).
  https://support.google.com/googleplay/android-developer/answer/11926878 (read 6 Dec 2026; stored copy of 6 Dec 2026).
  ram: `targetSdkVersion = 36` in `android/variables.gradle`. Met.
- [ ] **64-bit.** "If your app uses only code written in the Java programming language or in Kotlin, including all
  libraries or SDKs, then your app supports 64-bit devices."
  https://developer.android.com/google/play/requirements/64-bit (read 6 Dec 2026; stored copy of 5 Dec 2026).
  ram: Capacitor, its two plugins and the app are Java and a WebView. **Not confirmed** until the first AAB is opened and
  shows no `lib/` folder.
- [ ] **16 KB page sizes.** All apps targeting API 35+ "must support 16 KB memory page sizes"; "Starting February 1, 2027,
  if your app updates don't support 16 KB memory page sizes, you won't be able to release these updates." Java/Kotlin-only
  apps "already support 16 KB devices." https://developer.android.com/guide/practices/page-sizes (read 6 Dec 2026; stored
  copy of 6 Dec 2026). Same check as 64-bit.
- [ ] **versionCode.** Each upload needs a higher versionCode than the last. **Not confirmed** on a page read today; it is
  how Android and Play work. ram: the AAB's versionCode is made from the version (`scripts/release/release.py plan`): 1000 + major ×
  1,000,000 + minor × 1000 + patch, so 3000 for 0.2.0. It rises with each release, and no other workflow makes an AAB.
- [ ] **Release notes.** "You can enter release notes using up to 500 Unicode characters per language", between language
  tags on their own lines (`<en-US>` … `</en-US>`).
  https://support.google.com/googleplay/android-developer/answer/9859348 (read 6 Dec 2026; stored copy of 5 Dec 2026).
  ram: `kit/play/release-notes.md` (376 of 500 characters, counted by `npm run check`).

## 3. Store listing (Grow users › Store presence › Main store listing)

- [ ] **App name, short and full description.** "App name: 30 characters", "Short description: 80 characters", "Full
  description: 4,000 characters"; "A contact email address is required"; a website "is recommended"; phone optional;
  category and tags chosen in Play Console. https://support.google.com/googleplay/android-developer/answer/113469 (read
  6 Dec 2026). Title rules: no emojis, no ALL CAPS unless the brand, no ranking, price or Play-programme claims.
  https://support.google.com/googleplay/android-developer/answer/9898842 (read 6 Dec 2026; stored copy of 6 Dec 2026).
  ram: `kit/play/listing.md` (20, 77 and 2494 characters, counted by `npm run check`).
- [ ] **Contact email (H8).** ram: in `kit/play/listing.md`, "Contact details", and in `kit/play/privacy-policy.md`.
- [ ] **App icon.** "32-bit PNG (with alpha)", "512px by 512px", "Maximum file size: 1024KB"; no badges or text that
  "suggest ranking, price, Google Play categories, or otherwise mislead users."
  https://support.google.com/googleplay/android-developer/answer/9866151 (read 6 Dec 2026; stored copy of 6 Dec 2026).
  ram: `kit/play/icon-512.png`, RGBA, full-bleed (Google applies the mask).
- [ ] **Feature graphic.** "JPEG or 24-bit PNG (no alpha)", "1024px by 500px"; no "Best", "#1", "Free" or "Sale"; avoid
  device imagery (same page). ram: `kit/play/feature-graphic-1024x500.png`, RGB, made by `npm run store`.
- [ ] **Phone screenshots.** "between 2 and 8 phone screenshots", "JPEG or 24-bit PNG (no alpha)", each side 320 to 3,840
  px, the long side at most 2.3 times the short, 9:16 portrait, "up to 8 MB each"; at least four at 1080 px or more for
  large-format promotion (same page). ram: six in `kit/play/screenshots/`, 1080x1920 RGB, made by `npm run store` ([store] in `media.toml`).
- [ ] **Category: Productivity. Tags:** picked in Play Console from Google's list. **Not confirmed:** the tag names
  (the list is only visible in Play Console).

## 4. App content (Monitor and improve › Policy and programs › App content)

- [ ] **Privacy policy.** "You must link to a privacy policy on your store listing and within your app", even when the app
  accesses no personal or sensitive data. https://support.google.com/googleplay/android-developer/answer/9859455 (read
  6 Dec 2026; stored copy of 5 Dec 2026). ram: `kit/play/privacy-policy.md`, served as
  https://apcanario.github.io/ram/privacy.html on Pages (H8). In the app: Settings,
  "Privacy policy" (SPEC section 10).
- [ ] **App access.** "You must provide all required details to enable access to your app" when parts of it are
  restricted by login or other authentication (same page, answer/9859455). ram has no login. Answer: all functionality is
  available without special access, with the note that filing a note under a slot uses the user's own Anthropic API key
  and that without one notes go to Unfiltered. **Not confirmed** whether review treats the user's API key as "other
  authentication"; if it does, Pedro decides whether to give the reviewers a key of their own with a low spend limit
  (never through a chat).
- [ ] **Ads: No.** "You must declare whether your app contains ads" (answer/9859455). ram has no ads SDK.
- [ ] **Content rating.** `kit/play/content-rating.md`. Unrated apps "will be removed from the Play Store".
  https://support.google.com/googleplay/android-developer/answer/9898843 (read 6 Dec 2026; stored copy of 6 Dec 2026).
- [ ] **Target audience and content: 18 and over.** "You must declare your app's target age group" (answer/9859455);
  prerequisites are the ads declaration, app access and the privacy policy.
  https://support.google.com/googleplay/android-developer/answer/9285070 (read 6 Dec 2026). 18+ because filing needs an
  Anthropic API account of the user's own; not designed for children, so the Families policy does not apply.
- [ ] **Data safety.** "All developers that have an app published on Google Play must complete the Data safety form."
  https://support.google.com/googleplay/android-developer/answer/10787469 (read 6 Dec 2026; stored copy of 6 Dec 2026).
  ram: `kit/play/data-safety.md`.
- [ ] **Health apps: no health features.** "All developers that have an app published on Google Play must complete the
  Health apps declaration", "Even developers with apps that do not offer any health features"; after August 31, 2024 all
  apps need an accurate one. https://support.google.com/googleplay/android-developer/answer/14738291 (read 6 Dec 2026;
  stored copy of 5 Dec 2026). Health apps are those "designed to support and improve users' health", such as fitness,
  nutrition, sleep or stress trackers and medical apps.
  https://support.google.com/googleplay/android-developer/answer/13996367 (read 6 Dec 2026; stored copy of 6 Dec 2026).
  ram is a day planner; its baseline is a user-editable tick list ("meds" and "water" are default labels), with no health
  data, no health features and no Health Connect. Answer: no health features. Pedro's call; a "yes" would also force an
  organisation account (answer/10788890).
- [ ] **Financial features: none.** "All developers that have an app published on Google Play must complete the Financial
  features declaration"; apps with none select "My app doesn't provide any financial features".
  https://support.google.com/googleplay/android-developer/answer/13849271 (read 6 Dec 2026; stored copy of 5 Dec 2026).
- [ ] **Government app: no.** Government apps must use an organisation account (answer/10788890). **Not confirmed:** the
  exact wording of the App content question.
- [ ] **News app: no.** **Not confirmed:** no Help page read today states the declaration; it appears in App content.
- [ ] **Advertising ID: not used.** Apps targeting Android 13+ that use the advertising ID declare
  `com.google.android.gms.permission.AD_ID`. https://support.google.com/googleplay/android-developer/answer/6048248 (read
  6 Dec 2026; stored copy of 6 Dec 2026). ram's manifest has no `AD_ID`. **Not confirmed:** the wording of the App content
  question; answer "No".
- [ ] **Permissions declaration form: not needed.** Required for "high-risk or sensitive permissions, such as SMS or Call
  Log" (answer/9859455). ram asks for `INTERNET` and `RECORD_AUDIO` only.

## 5. Pricing and distribution

- [ ] **Free.** "Once your app has been offered for free, the app can't be changed to paid."
  https://support.google.com/googleplay/android-developer/answer/6334373 (read 6 Dec 2026; stored copy of 5 Dec 2026).
- [ ] **Countries.** Pedro's choice in Production › Countries / regions. **Not confirmed:** no page read today on choosing
  countries for a free app. Speech is `en-GB` only, so the listing says English (UK) speech.

## What could not be confirmed (summary)

1. That AAB is required for new apps, on a Help Center page (only the 2021 blog post says so).
2. Whether internal-track days count toward the 14-day closed test.
3. The content rating questionnaire's categories and questions.
4. The wording of the news, government and advertising ID declarations.
5. The Play tag list.
6. Whether review treats the user's own API key as "other authentication" for App access.
7. That the AAB has no native code (64-bit, 16 KB), until the first AAB is built.
8. The versionCode rule, on a page.
9. Choosing countries for a free app.
