# Review of ICON and STORE (2026-12-26)

Reader: fresh, did not build it. Read: the diff from `d4a2a2e`.

Count: 0 error, 2 should-fix, 4 minor.

1. **Should-fix**, `kit/play/listing.md`: "seven fixed types" is not true since S7. Not applied: the row lets only the name and the look change in the listing. Item 53, `docs/NEXT.md` and the changelog say that it waits for Pedro.
2. **Should-fix**, `test/kit.test.js`: a picture with no caption passed. Applied: the test finds the white line, its place and its end.
3. **Minor**, `docs/NEXT.md`: the phone check of S6 speaks of the old icon. Applied.
4. **Minor**, `tools/smoke.js`: an old comment on where the store pictures come from. Applied.
5. **Minor**, `docs/SPEC.md`: the list of revisions had no ICON. Applied.
6. **Minor**, the caption test read all of `listing.md`, and "as it is" was not exact. Applied: it reads the three texts only.

Two checks went with a reason in the diff: the cream ground of the icon in `test/tokens.test.js`, and the rule widths and palette of the old grid. `npm run store` in a copy gave the same bytes.

Not verified by the reader: smoke and the gate, a real phone, the media kit with the changed `media.toml`, the other apps of the family, the pages of Google.
