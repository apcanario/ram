# Review of ICON-2 (2026-12-26)

Reader: fresh, did not build it. Compared the tree with `3f96442`, the commit before pull request 49.

Count: 0 error, 2 should-fix, 3 minor. All applied.

1. **Should-fix:** records of the day were reworded (KS-NAME in the changelog, `portfolio/notes.md`, `backlog/51`). They stand again as on `main`; the new lines are only added.
2. **Should-fix:** "for some hours" in a reworded line was not true. It is gone with 1.
3. **Minor:** a sentence of `backlog/51` in the present tense. It is history, and the added line corrects it.
4. **Minor:** the changelog did not say all that the name test refuses, and what went from it. Applied.
5. **Minor:** a loose "(RA-8)" in `docs/NEXT.md`. Applied.

Differing files: 16, all records but `test/repo.test.js`, with one added case. Icons, pictures, file modes, `www/` and guarded files are identical. No test is deleted, skipped or weaker.

Not verified by the reader: the whole check, smoke, an APK, a phone.
