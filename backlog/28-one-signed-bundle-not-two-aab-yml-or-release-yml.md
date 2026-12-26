---
id: 28-one-signed-bundle-not-two-aab-yml-or-release-yml
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: aab.yml and its test are gone, what the test protected is tested for release.yml, and each live text names only release.yml
claim:
closed: 2026-12-26
---

# One signed bundle, not two: aab.yml or release.yml

- (P12, 22 Dec 2026) Two workflows can make a signed bundle from the same four secrets. `aab.yml` runs on each push to `main` and gives versionCode 15, 16 and so on; `release.yml` runs on a release and gives 3000 for 0.2.0. Play refuses a versionCode that is not above the last one, so after the first upload from a release no bundle of `aab.yml` can be uploaded. To settle before H9: keep `release.yml` alone, then `aab.yml` goes, with its test in `test/kit.test.js` and the lines in `kit/play/checklist.md` and H7 that name it.

Done 26 Dec 2026 (PL-9): `aab.yml` is removed; its test protects `release.yml` now; H7, H9 and the checklist name `release.yml`.
