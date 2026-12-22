---
id: 26-lean-delete-the-unused-export-parse-schema-www-j
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: PARSE_SCHEMA is gone from www/js/rules.js; check and smoke pass
claim:
closed: 2026-12-22
---

# Lean: delete the unused export PARSE_SCHEMA (www/js/rules.js)

docs/lean-report.md, priority 20. Only its definition names it; parseRequest calls parseSchema(slotTypes) itself (checked 22 Dec).

Done 22 Dec 2026: claim true (only the definition named it in code); deleted. Evidence: S7 A1 pins the request body with the schema.
