# Prompt: restructure lane 2 (ram), 22 Dec 2026

Sent by the restructure run's conductor session to one cloud worker chat. Shortened: the session ids and the report format are left out.

- Run lane 2 in one pull request, one commit or more per part, on branch `restructure/lane2`. Do not merge. Ask nobody.
- Do not touch `gate.yml`, `guard.yml`, `scripts/guard/`, `.agent/gate.py`, `.agent/board.py`, `.agent/guard.lock`, `.claude/settings.json`.
- Part 1, the shared rules: replace only the router part of `AGENTS.md` with the text of apcanario/rdr, word for word; show it with `cmp`.
- Part 2, the token file: toolkit `tokens/extract.py` on ram's CSS; `--check`, `contrast.py`, `showcase.py`. No change to the app's CSS, JS or HTML. `design/**` into `paths-ignore` of `aab.yml`, `apk.yml`, `pages.yml`, and into `[gate] docs`.
- Part 3, the lean report (H2): `npm ci`, toolkit `lean/report.py`, the budget into `.agent/profile.toml`, one board item per checked finding of priority 20 or more, one item for duplicates of the toolkit if there are any. No code change.
- What the app ships must not change. Changelog, hand-off file, record. `sh scripts/guard/verify.sh` ends OK.
