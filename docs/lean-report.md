# Lean report: ram

Measured 2026-12-22. Stack: TypeScript/JavaScript, Python. This report changes no code; the test gate proves each deletion.

Tools: knip 6.53.0, jscpd 5.4.3, size-limit 14.3.0, ruff 0.17.6 (F401, F811, F841), vulture 2.16, deptry 0.25.1 (only those that fit the stack).
Duplication threshold: the jscpd default, a clone of at least 5 lines and 50 tokens (mild mode, no percent limit).

## Findings

priority = (impact + risk) x (6 - effort). Each score is 1 to 5, set by rule for the kind of finding. Risk is the harm of keeping the code.

| what | where | lines | impact | risk | effort | priority |
|---|---|---:|---:|---:|---:|---:|
| unused devDependency `@fontsource/anton` | package.json | 1 | 3 | 4 | 1 | 35 |
| unused devDependency `@fontsource/newsreader` | package.json | 1 | 3 | 4 | 1 | 35 |
| unused export `CHIP_TYPES` | www/js/rules.js:32 | 1 | 2 | 2 | 1 | 20 |
| unused export `PARSE_SCHEMA` | www/js/rules.js:519 | 1 | 2 | 2 | 1 | 20 |
| duplicate block (copy of tools/media/harness.js:23-35) | tools/smoke.js:1098-1110 | 13 | 2 | 4 | 3 | 18 |
| duplicate block (copy of test/plan.test.js:10-19) | test/today.test.js:10-19 | 9 | 2 | 4 | 3 | 18 |
| duplicate block (copy of test/s7.test.js:63-70) | www/js/rules.js:508-515 | 8 | 2 | 4 | 3 | 18 |
| duplicate block (copy of tools/smoke.js:998-1004) | tools/smoke.js:1010-1016 | 7 | 2 | 4 | 3 | 18 |
| duplicate block (copy of tools/smoke.js:998-1004) | tools/smoke.js:1023-1029 | 7 | 2 | 4 | 3 | 18 |
| duplicate block (copy of tools/smoke.js:1441-1447) | tools/smoke.js:1579-1585 | 7 | 2 | 4 | 3 | 18 |
| duplicate block (copy of www/js/rules.js:894-900) | www/js/rules.js:937-943 | 7 | 2 | 4 | 3 | 18 |
| duplicate block (copy of test/export.test.js:13-18) | test/plan.test.js:13-18 | 6 | 2 | 4 | 3 | 18 |
| duplicate block (copy of test/plan.test.js:11-17) | test/s7.test.js:23-28 | 6 | 2 | 4 | 3 | 18 |
| duplicate block (copy of www/js/rules.js:936-941) | www/js/rules.js:1048-1053 | 6 | 2 | 4 | 3 | 18 |
| duplicate block (copy of www/js/store.js:703-708) | www/js/store.js:721-726 | 6 | 2 | 4 | 3 | 18 |
| unused export `FIT_FLOOR` (drop `export` only) | www/js/fit.js:4 | 0 | 1 | 2 | 1 | 15 |
| unused export `fit` (drop `export` only) | www/js/fit.js:6 | 0 | 1 | 2 | 1 | 15 |
| unused export `PRESETS` (drop `export` only) | www/js/rules.js:11 | 0 | 1 | 2 | 1 | 15 |
| unused export `ITEM_KINDS` (drop `export` only) | www/js/rules.js:12 | 0 | 1 | 2 | 1 | 15 |
| unused export `TASK_STATUSES` (drop `export` only) | www/js/rules.js:13 | 0 | 1 | 2 | 1 | 15 |
| unused export `DATA_STEPS` (drop `export` only) | www/js/rules.js:266 | 0 | 1 | 2 | 1 | 15 |
| unused export `API_VERSION` (drop `export` only) | www/js/rules.js:466 | 0 | 1 | 2 | 1 | 15 |
| unused export `THINKING` (drop `export` only) | www/js/rules.js:467 | 0 | 1 | 2 | 1 | 15 |
| unused export `ERROR_MESSAGE_MAX` (drop `export` only) | www/js/rules.js:472 | 0 | 1 | 2 | 1 | 15 |
| unused export `PRESET_TYPES` (drop `export` only) | www/js/rules.js:722 | 0 | 1 | 2 | 1 | 15 |
| unused export `categoryError` (drop `export` only) | www/js/rules.js:86 | 0 | 1 | 2 | 1 | 15 |
| unused export `LANG` (drop `export` only) | www/js/speech.js:11 | 0 | 1 | 2 | 1 | 15 |

## Totals

- Lines of code (non-blank, TypeScript/JavaScript, Python): 9306
- Lines flagged: 84
- Duplicate blocks: 11
- Unused dependencies: 2
- Full test run: not available (no .gate/ledger.json)

## Likely false positives

Not counted above. Check each one before any deletion.

- No finding matched the rules for this list.

Files loaded by HTML, a worker or a worklet. knip got them as entry points for this run. To make that permanent, add an `entry` (not an ignore) to the knip config:

```json
{"entry": ["www/js/app.js"]}
```

- `www/js/app.js`, loaded by `www/index.html`

## Proposed budgets

Today's value plus 5 %, for `.agent/profile.toml`. A budget stops growth; cutting comes later.

```toml
[budget]
code_lines = 9772
# full_minutes: not proposed, no full-run time
```

## Notes

- Not counted: `docs/`, build output, vendored and minified files; lines in HTML, CSS and other languages.
- size-limit: not applicable, the repository builds no bundle (no bundler and no size-limit config).
- deptry: not applicable, no pyproject.toml or requirements.txt at the root.

## Checked by hand (2026-12-22)

- **True, priority 35:** `@fontsource/anton` and `@fontsource/newsreader`. No code reads them. The four woff2 files in `www/fonts/` are byte-equal to the files in the two packages, so the packages are only the record of where the fonts came from (`docs/SPEC.md` section 11). Two backlog items.
- **True, priority 20:** `CHIP_TYPES` (`www/js/rules.js:32`). Only its definition names it. Its comment says that tests name it; none does. One backlog item.
- **True, priority 20:** `PARSE_SCHEMA` (`www/js/rules.js:519`). Only its definition names it in code; `parseRequest` calls `parseSchema` itself. One backlog item.
- **False positives at priority 20 or more:** none.
- **Duplicates of the toolkit:** none to remove, so no item. `.agent/gate.py`, `.agent/board.py` and `scripts/guard/` are pinned copies that the guard installs on purpose; `full-nightly.yml` is the toolkit's template, copied as its own header says (it still pins the toolkit at `v0.3.0`). `tools/make_icon.py` draws the art; the kit's `icons.py` wraps such a script and does not replace it.
- **Not checked:** the duplicate blocks and the other findings under priority 20.
- **Seen on the way:** `.agent/check_skills_lock.py` is named by no file, and `.agent/skills.lock` lists no skill.
- **Not in the line count:** `www/index.html` and `www/css/app.css`.
