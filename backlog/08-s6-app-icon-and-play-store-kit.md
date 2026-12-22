---
id: 08-s6-app-icon-and-play-store-kit
type: code
size:
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when:
claim:
---

### S6 · App icon and Play Store kit · 6 Dec 2026
Added by Pedro. The icon is the 2x2 grid with the bottom-right tile empty (cream, same rules), in the adaptive, monochrome and legacy forms at every density, the plus and dashed variants archived; `kit/play/` holds the 512 icon and 1024 masters, the feature graphic, six phone screenshots (since F2, from the media kit: `media.toml`), the listing, release notes, privacy policy (also at `www/privacy.html` on Pages), Data safety and content-rating answers from the code, and a Play Console checklist with cited rules; `.github/workflows/aab.yml` builds a signed AAB as a workflow artifact and skips without the secrets. Check 116 and smoke pass. Review: 0 error, 2 should-fix, 7 minor; both should-fix and minors 3, 4, 6 and 8 applied, 7 to Ideas and H8, 5 and 9 left for Pedro's veto. The APK and AAB runs are reported by the run chat after the push. `docs/archive/2026-12-06-S6-build.md`.
**Phone check (3 min):** install the APK: the launcher icon shows three coloured tiles and one empty; the themed icon (Android 13) keeps the empty tile; the app still opens and works as before.
