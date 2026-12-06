// The app version shown in Settings (SPEC section 10). VERSION follows package.json; BUILD is "local" in the repo
// and is replaced with the run number by .github/workflows/apk.yml before the APK is built, the same number as the
// APK's versionCode (android/app/build.gradle).
export const VERSION = "0.1.0";
export const BUILD = "local";
