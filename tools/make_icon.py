#!/usr/bin/env python3
"""S1: draws ram's app icon and writes it as Android adaptive icon resources, every density.

Original artwork in the look (docs/SPEC.md section 11): the Today board as a tiny poster. Four equal flat hue
tiles (work pistachio, personal salmon, family violet, coaching mustard) in a 2x2 grid, held by 2 dp black rules
and a 2 dp black frame, on the cream ground. No text, no radius, no shadow, no grey. Fixed, nothing random.

Writes into android/app/src/main/res/:
  mipmap-{m,h,xh,xxh,xxxh}dpi/ic_launcher_foreground.png   108 dp adaptive foreground (art inside the 66 dp safe circle)
  mipmap-{...}/ic_launcher_monochrome.png                  108 dp themed-icon mask (Android 13)
  mipmap-{...}/ic_launcher.png, ic_launcher_round.png      48 dp legacy icons (API 24-25)
  mipmap-anydpi-v26/ic_launcher.xml, ic_launcher_round.xml  the adaptive icon: background colour + foreground
  values/ic_launcher_background.xml                         the background colour
Run: python3 tools/make_icon.py [res_dir]   (needs Pillow)
"""
import os
import sys

from PIL import Image, ImageDraw

CREAM = "#F1E9DA"
INK = "#0b0b0b"
HUES = ["#B6DB3F", "#FF8F80", "#A98BF0", "#FFC233"]  # work, personal, family, coaching (SPEC section 3)

DENSITIES = {"mdpi": 1.0, "hdpi": 1.5, "xhdpi": 2.0, "xxhdpi": 3.0, "xxxhdpi": 4.0}
ADAPTIVE_DP = 108
LEGACY_DP = 48
ART_DP = 44  # half-diagonal 31.1 dp, inside the 33 dp safe radius
RULE_DP = 2.0


def boxes(size: float, art_dp: float, layer_dp: float):
    """The frame and the four tiles for a layer `size` px square, as rectangles (x0, y0, x1, y1)."""
    unit = size / layer_dp
    art = art_dp * unit
    rule = max(1.0, RULE_DP * unit)
    x0 = y0 = (size - art) / 2
    inner = (art - 3 * rule) / 2
    tiles = []
    for row in range(2):
        for col in range(2):
            tx = x0 + rule + col * (inner + rule)
            ty = y0 + rule + row * (inner + rule)
            tiles.append((tx, ty, tx + inner, ty + inner))
    return (x0, y0, x0 + art, y0 + art), tiles


def draw(size: int, art_dp: float, layer_dp: float, ground=None, mono=False, round_=False) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if ground:
        if round_:
            d.ellipse((0, 0, size - 1, size - 1), fill=ground)
        else:
            d.rectangle((0, 0, size - 1, size - 1), fill=ground)
    frame, tiles = boxes(size, art_dp, layer_dp)
    if mono:
        for t in tiles:
            d.rectangle([round(v) for v in t], fill="#ffffff")
        return img
    d.rectangle([round(v) for v in frame], fill=INK)
    for t, hue in zip(tiles, HUES):
        d.rectangle([round(t[0]), round(t[1]), round(t[2]) - 1, round(t[3]) - 1], fill=hue)
    return img


ADAPTIVE_XML = """<?xml version="1.0" encoding="utf-8"?>
<!-- Written by tools/make_icon.py (S1). -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
"""

BG_XML = """<?xml version="1.0" encoding="utf-8"?>
<!-- Written by tools/make_icon.py (S1). -->
<resources>
    <color name="ic_launcher_background">%s</color>
</resources>
""" % CREAM


def main(res: str) -> None:
    for name, scale in DENSITIES.items():
        folder = os.path.join(res, f"mipmap-{name}")
        os.makedirs(folder, exist_ok=True)
        big = round(ADAPTIVE_DP * scale)
        small = round(LEGACY_DP * scale)
        draw(big, ART_DP, ADAPTIVE_DP).save(os.path.join(folder, "ic_launcher_foreground.png"), optimize=True)
        draw(big, ART_DP, ADAPTIVE_DP, mono=True).save(os.path.join(folder, "ic_launcher_monochrome.png"), optimize=True)
        # Legacy 48 dp: the art scaled as the adaptive one is seen through a launcher's mask (66 of 108 dp).
        legacy_art = ART_DP * LEGACY_DP / 66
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


if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    main(sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, "..", "android", "app", "src", "main", "res"))
