---
id: 27-the-nightly-run-take-the-toolkit-s-newest-full-n
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: .github/workflows/full-nightly.yml is the toolkit's newest copy, which moves its clone out of the workspace
claim:
closed: 2026-12-23
---

# The nightly run: take the toolkit's newest full-nightly.yml

- (P12, 22 Dec 2026) Both first nightly runs were green (22 Dec; the smoke job took 59 s and 85 s). The workflow here is an older copy: the toolkit's `workflows/full-nightly.yml` now moves its own clone out of the workspace, so that a repo's test runner cannot pick up the toolkit's tests. ram's glob `test/*.test.js` does not, so nothing is red today. `drift/` does not compare this file. It is in `.github/`: the pull request needs the label `guard-change`.
