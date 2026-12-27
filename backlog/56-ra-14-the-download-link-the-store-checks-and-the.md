---
id: 56-ra-14-the-download-link-the-store-checks-and-the
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: a change of fastlane/ alone starts no page and no app; the publish step keeps the release latest and replaces its file, and a test runs that step; both records are made again from 12faccd, both known.json name nothing, and the meant files are gone; check, smoke, data, front, parts and release are green
claim:
closed: 2026-12-27
---

# RA-14: the download link, the store checks and the records

Asked by the conductor of Pedro's product pipeline. Pattern: apcanario/rdr, pull request 36.

Done 27 Dec 2026 (RA-14): `apk.yml` keeps the release `latest`, `test/latest.test.js` runs that step, and the records of both proofs are of `12faccd`. The step at GitHub itself is proved only by the run that the merge starts.
