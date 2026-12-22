---
id: 24-lean-drop-the-devdependency-fontsource-newsreade
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: package.json and the lock do not name @fontsource/newsreader; check and smoke pass
claim:
closed: 2026-12-22
---

# Lean: drop the devDependency @fontsource/newsreader

docs/lean-report.md, priority 35. As for @fontsource/anton: no code reads it; the two woff2 files in www/fonts/ are byte-equal to the package (checked 22 Dec).

Done 22 Dec 2026: claim true, package removed with npm; source and version (5.3.1) recorded in docs/SPEC.md section 11. Evidence: the two www/fonts woff2 files were byte-equal to the package before removal.
