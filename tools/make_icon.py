#!/usr/bin/env python3
"""S1, changed by S6: draws ram's app icon and writes it as Android icon resources, every density, plus the Play kit art.

Original artwork in the look (docs/SPEC.md section 11): the Today board as a tiny poster. A 2x2 grid held by 2 dp black
rules and a 2 dp black frame on the cream ground. Three tiles carry their flat hues (work pistachio, personal salmon,
family violet); the bottom-right tile is EMPTY: the same size, the same rules and frame, filled with the cream ground and
nothing inside. It is the open slot, the product's idea ("Don't overfill your RAM slots") in one picture. (S1 had a
fourth, coaching mustard tile there; S6 removed it.) No text, no radius, no shadow, no grey, no plus, no dashes. Fixed,
nothing random.

Writes into android/app/src/main/res/:
  mipmap-{m,h,xh,xxh,xxxh}dpi/ic_launcher_foreground.png   108 dp adaptive foreground (art inside the 66 dp safe circle)
  mipmap-{...}/ic_launcher_monochrome.png                  108 dp themed-icon mask (Android 13): the three tiles opaque,
                                                           the rules and the empty tile transparent (it stays empty)
  mipmap-{...}/ic_launcher.png, ic_launcher_round.png      48 dp legacy icons (API 24-25)
  mipmap-anydpi-v26/ic_launcher.xml, ic_launcher_round.xml  the adaptive icon: background colour + foreground + monochrome
  values/ic_launcher_background.xml                         the background colour
And into kit/play/ (S6, the Play Store kit; Google applies its own mask to the 512 icon):
  icon-512.png                  512x512 RGBA, full-bleed cream square, no pre-rounded corners
  icon-foreground-1024.png      the adaptive foreground at 1024 px (transparent)
  icon-monochrome-1024.png      the monochrome mask at 1024 px
  feature-graphic-1024x500.png  the feature graphic: the icon's grid and the tagline, in Anton and Newsreader
Run: python3 tools/make_icon.py [res_dir]          (needs Pillow with FreeType; the fonts are read from www/fonts/)
     python3 tools/make_icon.py --rejected PREFIX  writes the rejected variants once (PREFIX-plus.png, PREFIX-dashed.png)
"""
import os
import sys

from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, "..")

CREAM = "#F1E9DA"
INK = "#0b0b0b"
# Top-left, top-right, bottom-left, bottom-right. None is the empty tile: the cream ground (SPEC section 3 hues).
HUES = ["#B6DB3F", "#FF8F80", "#A98BF0", None]  # work, personal, family, the open slot

DENSITIES = {"mdpi": 1.0, "hdpi": 1.5, "xhdpi": 2.0, "xxhdpi": 3.0, "xxxhdpi": 4.0}
ADAPTIVE_DP = 108
SAFE_DP = 66
LEGACY_DP = 48
ART_DP = 44  # half-diagonal 31.1 dp, inside the 33 dp safe radius
RULE_DP = 2.0


def boxes(size: float, art_dp: float, layer_dp: float):
    """The frame and the four tiles for a layer `size` px square, as inclusive pixel rectangles (x0, y0, x1, y1).

    Snapped to whole pixels (S6 review minor 3): one rule width for the frame and the middle rules, two equal tiles, so
    the frame is as thick at the bottom and right as at the top and left, at every size."""
    unit = size / layer_dp
    rule = max(1, round(RULE_DP * unit))
    inner = (round(art_dp * unit) - 3 * rule) // 2
    art = 2 * inner + 3 * rule
    x0 = y0 = (size - art) // 2
    tiles = []
    for row in range(2):
        for col in range(2):
            tx = x0 + rule + col * (inner + rule)
            ty = y0 + rule + row * (inner + rule)
            tiles.append((tx, ty, tx + inner - 1, ty + inner - 1))
    return (x0, y0, x0 + art - 1, y0 + art - 1), tiles


def tile_px(t):
    return list(t)


def draw(size: int, art_dp: float, layer_dp: float, ground=None, mono=False, round_=False, variant=None) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if ground:
        if round_:
            d.ellipse((0, 0, size - 1, size - 1), fill=ground)
        else:
            d.rectangle((0, 0, size - 1, size - 1), fill=ground)
    frame, tiles = boxes(size, art_dp, layer_dp)
    if mono:
        # The themed icon tints opaque pixels. The three hue tiles are opaque; the rules and the empty tile are not, so
        # the open slot stays empty in the mask.
        for t, hue in zip(tiles, HUES):
            if hue is not None:
                d.rectangle(tile_px(t), fill="#ffffff")
        return img
    d.rectangle(list(frame), fill=INK)
    for t, hue in zip(tiles, HUES):
        d.rectangle(tile_px(t), fill=hue or CREAM)
    if variant:
        rejected(d, tiles[3], size / layer_dp, variant)
    return img


def rejected(d: ImageDraw.ImageDraw, t, unit: float, variant: str) -> None:
    """The two variants S6 rejected, drawn only for the archive (docs/archive/, --rejected)."""
    x0, y0, x1, y1 = tile_px(t)
    rule = max(1, round(RULE_DP * unit))
    if variant == "plus":  # a plus in the empty tile
        cx, cy, arm = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.28
        d.rectangle([round(cx - arm), round(cy - rule / 2), round(cx + arm), round(cy + rule / 2)], fill=INK)
        d.rectangle([round(cx - rule / 2), round(cy - arm), round(cx + rule / 2), round(cy + arm)], fill=INK)
    elif variant == "dashed":  # the tile as a dashed outline, like Plan's open position, the solid rules cut away
        d.rectangle([x0 - rule, y0 - rule, x1 + rule, y1 + rule], fill=CREAM)
        dash = rule * 3
        for a, b in ((x0 - rule, x1 + rule),):
            p = a
            while p < b:
                q = min(p + dash, b)
                d.rectangle([p, y0 - rule, q, y0 - 1], fill=INK)
                d.rectangle([p, y1 + 1, q, y1 + rule], fill=INK)
                p += 2 * dash
        for a, b in ((y0 - rule, y1 + rule),):
            p = a
            while p < b:
                q = min(p + dash, b)
                d.rectangle([x0 - rule, p, x0 - 1, q], fill=INK)
                d.rectangle([x1 + 1, p, x1 + rule, q], fill=INK)
                p += 2 * dash


def master(size: int, variant=None) -> Image.Image:
    """The Play icon: a full-bleed cream square (Google masks it), the art at the proportion the 66 dp safe zone shows."""
    return draw(size, ART_DP, SAFE_DP, ground=CREAM, variant=variant)


def font(name: str, px: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(os.path.join(ROOT, "www", "fonts", name), px)


TAGLINE = ["Don't overfill", "your RAM slots."]  # the tagline, SPEC title line, on two lines


def feature_graphic() -> Image.Image:
    """1024x500: cream, the icon's grid with its empty tile as the one picture, the tagline, ink rules. No device frame."""
    W, H = 1024, 500
    img = Image.new("RGBA", (W, H), CREAM)
    d = ImageDraw.Draw(img)
    # The grid: the same drawing as the icon (rules at the icon's proportion, 2 of 44 dp), 300 px square, on the left.
    grid = draw(300, ART_DP, ART_DP)  # the art fills the layer: frame and tiles only
    img.alpha_composite(grid, (100, 100))
    # The words, right of the grid, held between two 4 px ink rules; each line is fitted to the column, never cut.
    left, right = 470, W - 100
    label = "ONE DAY · UP TO FOUR SLOTS"
    px = 40
    while font("anton-latin-400-normal.woff2", px).getlength(label) > right - left:
        px -= 1
    anton = font("anton-latin-400-normal.woff2", px)
    news = font("newsreader-latin-400-normal.woff2", 56)
    for line in TAGLINE:
        assert news.getlength(line) <= right - left, line
    d.rectangle([left, 100, right, 103], fill=INK)
    d.text((left, 122), label, font=anton, fill=INK)
    for i, line in enumerate(TAGLINE):
        d.text((left, 208 + i * 76), line, font=news, fill=INK)
    d.rectangle([left, 396, right, 399], fill=INK)
    return img


ADAPTIVE_XML = """<?xml version="1.0" encoding="utf-8"?>
<!-- Written by tools/make_icon.py (S1, S6). -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
"""

BG_XML = """<?xml version="1.0" encoding="utf-8"?>
<!-- Written by tools/make_icon.py (S1, S6). -->
<resources>
    <color name="ic_launcher_background">%s</color>
</resources>
""" % CREAM


def main(res: str, kit: str) -> None:
    for name, scale in DENSITIES.items():
        folder = os.path.join(res, f"mipmap-{name}")
        os.makedirs(folder, exist_ok=True)
        big = round(ADAPTIVE_DP * scale)
        small = round(LEGACY_DP * scale)
        draw(big, ART_DP, ADAPTIVE_DP).save(os.path.join(folder, "ic_launcher_foreground.png"), optimize=True)
        draw(big, ART_DP, ADAPTIVE_DP, mono=True).save(os.path.join(folder, "ic_launcher_monochrome.png"), optimize=True)
        # Legacy 48 dp: the art scaled as the adaptive one is seen through a launcher's mask (66 of 108 dp).
        legacy_art = ART_DP * LEGACY_DP / SAFE_DP
        draw(small, legacy_art, LEGACY_DP, ground=CREAM).save(os.path.join(folder, "ic_launcher.png"), optimize=True)
        draw(small, legacy_art, LEGACY_DP, ground=CREAM, round_=True).save(
            os.path.join(folder, "ic_launcher_round.png"), optimize=True)
    anydpi = os.path.join(res, "mipmap-anydpi-v26")
    os.makedirs(anydpi, exist_ok=True)
    for f in ("ic_launcher.xml", "ic_launcher_round.xml"):
        with open(os.path.join(anydpi, f), "w") as fh:
            fh.write(ADAPTIVE_XML)
    with open(os.path.join(res, "values", "ic_launcher_background.xml"), "w") as fh:
        fh.write(BG_XML)
    # The Play kit's master art, from the same drawing.
    os.makedirs(kit, exist_ok=True)
    master(512).save(os.path.join(kit, "icon-512.png"), optimize=True)
    draw(1024, ART_DP, ADAPTIVE_DP).save(os.path.join(kit, "icon-foreground-1024.png"), optimize=True)
    draw(1024, ART_DP, ADAPTIVE_DP, mono=True).save(os.path.join(kit, "icon-monochrome-1024.png"), optimize=True)
    feature_graphic().convert("RGB").save(os.path.join(kit, "feature-graphic-1024x500.png"), optimize=True)


if __name__ == "__main__":
    args = sys.argv[1:]
    if args[:1] == ["--rejected"]:
        prefix = args[1]
        for v in ("plus", "dashed"):
            master(512, variant=v).save(f"{prefix}-{v}.png", optimize=True)
        sys.exit(0)
    main(args[0] if args else os.path.join(ROOT, "android", "app", "src", "main", "res"), os.path.join(ROOT, "kit", "play"))
