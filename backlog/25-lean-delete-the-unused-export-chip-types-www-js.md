---
id: 25-lean-delete-the-unused-export-chip-types-www-js
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: CHIP_TYPES and its comment are gone from www/js/rules.js; check and smoke pass
claim:
closed: 2026-12-22
---

# Lean: delete the unused export CHIP_TYPES (www/js/rules.js)

docs/lean-report.md, priority 20. Only its definition names it (checked 22 Dec). The comment above it says tests name it: they do not; fix the comment with it.

Done 22 Dec 2026: claim true (only the definition named it); deleted with its comment. Evidence: grep of www, test, tools, kit, android, workflows and docs found no other use.
