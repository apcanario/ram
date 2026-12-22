---
id: 29-build-the-css-values-from-design-tokens-json-tok
type: code
size: S
state: done
blocked_by: []
touches:
needs_pedro:
place:
model:
done_when: www/css/tokens.css is built from design/tokens.json and npm run check compares them; a page without its link fails; the capture before and after is equal
claim:
closed: 2026-12-22
---

# Build the CSS values from design/tokens.json (token step 2)

- (P12, 22 Dec 2026) The custom properties in `www/css/app.css` are written by hand; `design/tokens.json` mirrors them and nothing compares the two. The step: toolkit `tokens/README.md`, "Adopt step 2". `tools/tokens.mjs` comes with the next update of the guard, because `guard/install.py` copies and locks it. The seven hues are also in `www/js/rules.js`.

Done 22 Dec 2026 (restructure step G4): 13 names became 48, `npm run tokens` writes `www/css/tokens.css`, `test/tokens.test.js` holds both together and compares the seven hues of `www/js/rules.js`. Proof: `docs/archive/2026-12-22-g4-tokens/`. `tools/tokens.mjs` gets its lock line with the next update of the guard.
