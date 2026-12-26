# Prompt KS-NAME (2026-12-26), from the conductor of the product pipeline

1. Pedro, 26 December 2026: "All app names now carry KS before the name when installed standalone", "Ks fnt, ks esc, ks rstr, etc". KS stands for Kuro Suite. The new installed name of this app: "KS RAM".
2. Done means: the name under the icon after installing is "KS RAM": the web manifest if there is one, the APK label, `appName` in the Capacitor config, `title.txt` of the store listing (the rest of the title stays, at most 30 characters). If the title of the tab or an `apple-mobile-web-app-title` is the source of an installed name: change the meta tag, and say so for the title. A test proves the label and the manifest.
3. Not changed: package name, repo, address, storage keys, file names, icons, the name inside the page; `id`, `start_url` and `scope` of a manifest; the other texts of the store listing.
4. A guarded file or a test of the front record that holds the name: report it, do not go round it. The front record is another row, RA-8.
5. Limits: this row only, one pull request, no merge, no guarded file, nothing private in a file. One fresh reader who did not build it.
