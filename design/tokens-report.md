# The tokens of ram

`design/tokens.json` is the source. `npm run tokens` writes `www/css/tokens.css`; each page links it before `www/css/app.css`. `npm run check` fails when the two do not agree, when a page has no link, when `app.css` holds a colour or a token of its own, and when a copy of a colour outside the CSS is not the token (the seeded categories in `www/js/rules.js`, `theme-color`, the ground in `capacitor.config.ts`; the ground of the icon is its own since ICON). The names are ram's own. The report before this step: `docs/archive/2026-12-22-g4-tokens/tokens-report-before.md`.

ram has one theme, light (`docs/PROCESS.md`, Hard rules). The state of a slot is not a theme: a tile gets its hue from `--c`, which the app sets from the data on that tile. `--c` is therefore not a token.

## Names

| Group | Names | Meaning |
|---|---|---|
| Two colours (primitive) | `cream`, `ink` | Used only by the five roles below. |
| Roles | `ground`, `text`, `line`, `fill`, `on-fill` | The page; words; rules, frames and the strikethrough; a black-filled control; the words on it. |
| Slot hues | `work`, `personal`, `family`, `sports`, `shomen`, `coaching`, `apps` | Each named by the category that starts with it. |
| Lines, corners | `line-width` 2, `line-width-strong` 3, `rule`, `radius` 0 | |
| Faces | `head`, `body` | |
| Type sizes | `text-fine` 14, `-small` 15, `-body` 17, `-button` 18, `-item` 19, `-title` 20, `-lead` 22, `-read` 24, `-band` 26, `-tile` 28, `-name` 30, `-date` 44, `-focus` 76 | |
| Spacing | `space-hair` 2, `-line` 4, `-gap` 6, `-snug` 8, `-inner` 10, `-edge` 12, `-head` 14, `-part` 18 | |
| Sizes | `target` 44, `target-wide` 52, `small-line` 21 | |
| Opacity | `dim` .35, `done` .5 | Disabled or placeholder; ticked. |
| Times | `time-draw` .25 s, `time-slide` .22 s | The strikethrough; a sheet. |

There is no shadow token: ram has no shadow (`docs/SPEC.md` section 11), and a test holds that.

A value is a token when two or more places use it with one meaning, or when the look itself names it (`text-tile`, `text-date`, `text-focus`, `time-slide`). In `app.css` each `--cream` and `--ink` is now the role that it has there.

## Values that stay in app.css

| Value | Where | Why |
|---|---|---|
| Type 52, 40, 36, 16 px | head of the capture sheet, `h1` of the privacy page, "Stop", the words of an opened note | Each is used once. |
| Line heights .92 to 1.4, 1; letter spacing -.005em; weight 400 | with each font | They belong to the face at that size. The bundled files have one weight. |
| Heights 54, 56, 64, 72, 96, 140, 240 px; widths 64, 140, 680 px; squares 36, 48 px | tab bar, note row, mic bar, focus row, fields and picker tiles, board, page | The size of one part. 96 and 64 occur for unlike parts. |
| Spacing 3, 16, 20, 22, 24, 28, 36, 48 px | focus row, empty day, privacy page, select arrow | One drawing each; 22 is the arrow in an indented select, 36 the room for the arrow. |
| Offsets 2, 4, -8, -10 px; `calc(50% - 3px)` | focus ring, underline, chosen swatch, open tile, arrow | They place one line. Two of them have the number of a token and not its meaning. |
| `vw`, `vh`, `%`, `z-index`, `ease-out`, `transform` | layout and motion | Not a value of the look. |
| 12 px floor | `www/js/fit.js` | A rule of the code (SPEC 11), not in the CSS. |

## Nearly equal: questions for Pedro

Nothing was merged. Each pair below differs by little and could be one value; that would be a visible change.

- **Type:** 14 and 15; 15, 16 and 17; 17 and 18; 19 and 20; 22 and 24; 26, 28 and 30 (three sizes of slot name); 36 and 40.
- **Spacing:** 10 and 12; 14 and 16; 18 and 20.
- **Heights:** tab bar 54, wide button 52, note row 56.
- **Line height of body text:** 1.2, 1.25 and 1.3. **Of large heads:** .92 and .95.
- **Lines:** 2 and 3 px. **Times:** .22 and .25 s.
- **Mic bar:** its first rule says 64 px with a 48 px square; Today sets 52 and 44, and there is no other mic bar. The first pair is never seen.

## Contrast

`contrast.py` of the toolkit: nine pairs, all over 4.5:1; the lowest is `text` on `shomen`, 5.62. Opacity is not part of a pair. Measured by hand on 22 Dec 2026, as `ink` with alpha over its ground:

| Ground | Ticked item, `done` .5 | Disabled or placeholder, `dim` .35 |
|---|---|---|
| `cream` | 3.54 | 2.28 |
| `work` | 3.31 | 2.20 |
| `personal` | 3.02 | 2.09 |
| `family` | 2.79 | 2.00 |
| `sports` | 2.87 | 2.03 |
| `shomen` | 2.60 | 1.92 |
| `coaching` | 3.31 | 2.20 |
| `apps` | 3.15 | 2.14 |

A ticked item is real text that stays readable on purpose (SPEC 7: crossed out). WCAG does not ask contrast of disabled controls; it does of a placeholder.
