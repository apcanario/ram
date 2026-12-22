# Token report: app.css

## Themes

`:root` is the set `light`: color-scheme: light on :root.

## Defined values

Every token starts as primitive. Accept or refuse each proposed semantic name by hand.

| Name | Set | Type | Value | Proposed semantic name |
|---|---|---|---|---|
| `--cream` | light | color | `#F1E9DA` | color.background.cream |
| `--ink` | light | color | `#0b0b0b` | color.text.ink |
| `--work` | light | color | `#B6DB3F` | - |
| `--personal` | light | color | `#FF8F80` | - |
| `--family` | light | color | `#A98BF0` | - |
| `--sports` | light | color | `#5AA7F2` | - |
| `--shomen` | light | color | `#F2503F` | - |
| `--coaching` | light | color | `#FFC233` | - |
| `--apps` | light | color | `#3FD0AC` | - |
| `--rule` | light | string | `2px solid var(--ink)` | string.border.rule |
| `--head` | light | fontFamily | `"Anton", Impact, sans-serif` | fontFamily.font.head |
| `--body` | light | fontFamily | `"Newsreader", Georgia, serif` | fontFamily.font.body |
| `--dim` | light | number | `.35` | number.opacity.dim |

## Hard-coded values that match no token

38 distinct values.

| Type | Value | Count | Properties | Lines |
|---|---|---|---|---|
| dimension | `12px` | 42 | padding, padding-top, gap, margin, right, margin-top, margin-bottom | 72, 72, 125, 126, 126, 127, 205, 206 … |
| dimension | `10px` | 26 | padding, margin-bottom, margin-top, gap, margin, padding-left, padding-bottom | 112, 174, 180, 211, 217, 252, 255, 257 … |
| dimension | `6px` | 26 | gap, margin-bottom, margin, padding, margin-top, padding-bottom | 181, 181, 218, 221, 314, 326, 329, 360 … |
| dimension | `4px` | 17 | margin-top, padding, text-underline-offset, margin | 78, 123, 126, 161, 221, 222, 223, 317 … |
| dimension | `8px` | 17 | padding, margin, margin-top, gap, margin-bottom | 94, 180, 217, 233, 233, 233, 271, 277 … |
| dimension | `44px` | 16 | font, min-height, min-width, width, height | 74, 137, 138, 144, 157, 173, 274, 337 … |
| dimension | `2px` | 14 | gap, outline, text-decoration-thickness, outline-offset, margin, padding, height, text-decoration | 107, 115, 160, 165, 165, 277, 316, 435 … |
| dimension | `14px` | 12 | padding, font-size, margin-top, font, margin, gap | 72, 139, 180, 206, 254, 313, 315, 396 … |
| dimension | `15px` | 10 | font-size, font | 78, 123, 221, 222, 223, 360, 367, 463 … |
| dimension | `17px` | 10 | font, font-size | 50, 168, 252, 277, 331, 396, 402, 408 … |
| dimension | `18px` | 10 | padding, font, font-size, margin-top, gap | 117, 131, 215, 250, 281, 312, 319, 407 … |
| dimension | `20px` | 10 | font-size, font, padding | 127, 151, 211, 239, 275, 285, 395, 416 … |
| dimension | `22px` | 6 | font-size, right, font, padding-left | 143, 318, 399, 513, 590, 592 |
| dimension | `19px` | 5 | font, font-size | 87, 255, 487, 566, 578 |
| dimension | `24px` | 5 | font, padding | 122, 254, 512, 529, 545 |
| dimension | `16px` | 4 | font-size, gap, padding | 314, 512, 528, 588 |
| dimension | `36px` | 4 | font-size, padding-right, width, height | 257, 281, 540, 541 |
| dimension | `3px` | 4 | top, text-decoration-thickness, padding-top, outline | 318, 451, 552, 584 |
| dimension | `52px` | 4 | min-height, font-size | 143, 251, 413, 559 |
| dimension | `26px` | 3 | font | 144, 290, 447 |
| dimension | `30px` | 3 | font | 328, 359, 393 |
| dimension | `48px` | 3 | width, height, padding | 245, 245, 588 |
| dimension | `64px` | 3 | min-height, min-width | 232, 365, 572 |
| dimension | `96px` | 3 | min-height | 180, 257, 440 |
| dimension | `140px` | 2 | min-height, flex | 255, 406 |
| dimension | `21px` | 2 | min-height | 78, 223 |
| dimension | `28px` | 2 | font, margin-top | 472, 590 |
| dimension | `-10px` | 1 | outline-offset | 116 |
| dimension | `-8px` | 1 | outline-offset | 584 |
| dimension | `240px` | 1 | min-height | 103 |
| dimension | `40px` | 1 | font | 589 |
| dimension | `54px` | 1 | min-height | 93 |
| dimension | `56px` | 1 | min-height | 302 |
| dimension | `680px` | 1 | max-width | 588 |
| dimension | `72px` | 1 | min-height | 527 |
| dimension | `76px` | 1 | font | 520 |
| duration | `.25s` | 2 | transition | 507, 556 |
| duration | `.22s` | 1 | animation | 194 |

## By hand (restructure lane 2, 2026-12-22)

**Source.** `www/css/app.css`, the only stylesheet of the app (`www/privacy.html` uses it too).

**Accepted names.** All thirteen are in the `semantic` tier: the comments in the CSS and `docs/SPEC.md` section 11 say the role of each. `cream` is the ground, `ink` is the text and the lines, the seven slot colours are the tile grounds, `head` and `body` are the two faces, `rule` is the line, `dim` is the disabled opacity. The CSS names do not change; the proposed long names are not used.

**Fonts and sizes.** The CSS names two fonts in custom properties (`--head`, `--body`). It names no type size, spacing or radius in a custom property, so the file has none. The sizes in the list above are literals.

**Pairs declared.** `ink` on `cream`, `cream` on `ink` (selected tab, primary button) and `ink` on each of the seven slot colours. All pass 4.5:1; the lowest is `shomen` at 5.62.

**Under 4.5:1, outside what the file can say** (opacity is not part of a pair; measured by hand as `ink` with alpha over its ground):

| Ground | Ticked item, opacity .5 | Disabled or placeholder, `--dim` .35 |
|---|---|---|
| `cream` | 3.54 | 2.28 |
| `work` | 3.31 | 2.20 |
| `personal` | 3.02 | 2.09 |
| `family` | 2.79 | 2.00 |
| `sports` | 2.87 | 2.03 |
| `shomen` | 2.60 | 1.92 |
| `coaching` | 3.31 | 2.20 |
| `apps` | 3.15 | 2.14 |

A ticked item is real text that stays readable on purpose (`docs/SPEC.md` section 7: crossed out). WCAG does not ask contrast of disabled controls; it does of a placeholder.

**The same colours outside the CSS.** The seven hues are written again in `www/js/rules.js` (the seeded categories, which the app sets as `--c` at run time). The ground is written again in `www/index.html` (`theme-color`), `capacitor.config.ts` and `ic_launcher_background.xml`. Nothing checks that they agree with this file.
