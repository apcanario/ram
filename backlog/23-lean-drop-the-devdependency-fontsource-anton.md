---
id: 23-lean-drop-the-devdependency-fontsource-anton
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: package.json and the lock do not name @fontsource/anton; SPEC 11 records source and version; check and smoke pass
claim:
closed: 2026-12-22
---

# Lean: drop the devDependency @fontsource/anton

docs/lean-report.md, priority 35. No code reads it; www/fonts/ holds byte-equal copies of its two woff2 files (checked 22 Dec). docs/SPEC.md section 11 names the package as the source: keep that sentence or record the version first.

Done 22 Dec 2026: claim true, package removed with npm; source and version (5.3.1) recorded in docs/SPEC.md section 11. Evidence: the four www/fonts woff2 files were byte-equal to the packages before removal.
