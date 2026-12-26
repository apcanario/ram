#!/usr/bin/env python3
"""Draws every file of ram's app icon from one source, tools/icon.svg. The drawing is Pedro's choice of 26 Dec 2026: do not
change it here (docs/SPEC.md section 11); test/kit.test.js holds its hash.

The square form is the drawing as it is: the 512 icon of the store and the old square launcher files.
The round form, for a launcher that cuts a shape, is the letters and the circle at 0.8, centred.

Writes into android/app/src/main/res/:
  mipmap-{m,h,xh,xxh,xxxh}dpi/ic_launcher_foreground.png   108 dp adaptive foreground: the round form, no ground
  mipmap-{...}/ic_launcher_monochrome.png                  108 dp themed-icon mask (Android 13): the same, in one colour
  mipmap-{...}/ic_launcher.png, ic_launcher_round.png      48 dp icons (API 24-25): the square form, the round form in a disc
  mipmap-anydpi-v26/ic_launcher.xml, ic_launcher_round.xml  the adaptive icon: background colour + foreground + monochrome
  values/ic_launcher_background.xml                         the background colour
And into kit/play/ (Google applies its own mask to the 512 icon), with a copy of the 512 icon in fastlane/:
  icon-512.png                  512x512 RGBA, full-bleed, no pre-rounded corners
  icon-foreground-1024.png      the adaptive foreground at 1024 px (transparent)
  icon-monochrome-1024.png      the monochrome mask at 1024 px
  feature-graphic-1024x500.png  the banner of the store: the letters and one circle on the ground, no alpha; also a copy
Run: npm run icon          (needs Pillow)
"""
import math
import os
import re
import xml.etree.ElementTree as ET

from PIL import Image, ImageDraw

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
KIT = os.path.join(ROOT, "kit", "play")
STORE = os.path.join(ROOT, "fastlane", "metadata", "android", "en-GB", "images")

SVG = ET.parse(os.path.join(ROOT, "tools", "icon.svg")).getroot()
RECT, PATH, CIRCLE = list(SVG)
GROUND, LETTERS, DOT = RECT.get("fill"), "#ffffff", CIRCLE.get("fill")
UNITS = 96

DENSITIES = {"mdpi": 1.0, "hdpi": 1.5, "xhdpi": 2.0, "xxhdpi": 3.0, "xxxhdpi": 4.0}
ADAPTIVE_DP = 108
ART_DP = 88  # the 96 units in the adaptive layer; the same value in all apps of the family
LEGACY_DP = 48


def contours(d: str):
    """The closed outlines of an SVG path with M, H, V, L, Q and Z (absolute), each curve cut into 32 lines."""
    out, x, y = [], 0.0, 0.0
    for cmd, args in re.findall(r"([A-Za-z])([^A-Za-z]*)", d):
        n = [float(v) for v in re.findall(r"-?\d*\.?\d+", args)]
        if cmd == "M" and len(n) == 2:
            out.append([])
        if cmd in "ML" and len(n) == 2:
            x, y = n
        elif cmd == "H" and len(n) == 1:
            x = n[0]
        elif cmd == "V" and len(n) == 1:
            y = n[0]
        elif cmd == "Q" and len(n) == 4:
            for i in range(1, 32):
                t = i / 32
                out[-1].append(tuple((1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c
                                     for a, b, c in ((x, n[0], n[2]), (y, n[1], n[3]))))
            x, y = n[2:]
        elif cmd == "Z":
            continue
        else:
            raise ValueError(f"tools/icon.svg: {cmd}{args} is not read here")
        out[-1].append((x, y))
    return out


def layer(size, colour: str, paint) -> Image.Image:
    """A transparent layer with one shape in one colour. `paint(k)` gives it k times as large; the edge is its average."""
    k = -(-4096 // max(size))
    img = Image.new("RGBA", size, colour)
    img.putalpha(paint((size[0] * k, size[1] * k), k).convert("L").reduce(k))
    return img


def letters(size, scale: float, dx: float, dy: float, colour: str = LETTERS) -> Image.Image:
    def paint(big, k):
        # Row by row: a dot is filled when its centre is inside (Pillow's own polygon also fills what an edge only touches).
        rows = {}
        for c in contours(PATH.get("d")):
            points = [((x * scale + dx) * k, (y * scale + dy) * k) for x, y in c]
            for (x0, y0), (x1, y1) in zip(points, points[1:] + points[:1]):
                for row in range(math.ceil(min(y0, y1) - 0.5), math.ceil(max(y0, y1) - 0.5)):
                    rows.setdefault(row, []).append(x0 + (row + 0.5 - y0) * (x1 - x0) / (y1 - y0))
        mask = Image.new("1", big)
        line = ImageDraw.Draw(mask).line
        for row, xs in rows.items():
            xs = [math.ceil(x - 0.5) for x in sorted(xs)]
            for left, right in zip(xs[::2], xs[1::2]):  # between two outlines; an outline inside another one is a hole
                if right > left:
                    line([(left, row), (right - 1, row)], fill=1)
        return mask
    return layer(size, colour, paint)


def disc(size, cx: float, cy: float, r: float, colour: str = DOT) -> Image.Image:
    def paint(big, k):
        mask = Image.new("1", big)
        ImageDraw.Draw(mask).ellipse([(cx - r) * k, (cy - r) * k, (cx + r) * k - 1, (cy + r) * k - 1], fill=1)
        return mask
    return layer(size, colour, paint)


def draw(px: int, scale: float, dx: float, dy: float, mono=False, ground=None) -> Image.Image:
    """The letters and the circle: a point (x, y) of the drawing is at (x * scale + dx, y * scale + dy)."""
    size = (px, px)
    img = ground or Image.new("RGBA", size, (0, 0, 0, 0))
    img.alpha_composite(letters(size, scale, dx, dy))
    cx, cy, r = (float(CIRCLE.get(a)) for a in ("cx", "cy", "r"))
    img.alpha_composite(disc(size, cx * scale + dx, cy * scale + dy, r * scale, LETTERS if mono else DOT))
    return img


def square(px: int) -> Image.Image:
    return draw(px, px / UNITS, 0, 0, ground=Image.new("RGBA", (px, px), GROUND))


def round_form(px: int, art: float, **how) -> Image.Image:
    """translate(48 48) scale(.8) translate(-48 -57), with the 96 units on `art` px in the centre of `px`."""
    unit = art / UNITS
    edge = (px - art) / 2
    return draw(px, 0.8 * unit, edge + (48 - 0.8 * 48) * unit, edge + (48 - 0.8 * 57) * unit, **how)


def adaptive(px: int, mono=False) -> Image.Image:
    return round_form(px, px * ART_DP / ADAPTIVE_DP, mono=mono)


def banner() -> Image.Image:
    """translate(72 285) scale(6.3889) translate(-10 -58) for the letters; the circle has its own place."""
    size, scale = (1024, 500), 6.3889
    img = Image.new("RGBA", size, GROUND)
    img.alpha_composite(letters(size, scale, 72 - 10 * scale, 285 - 58 * scale))
    img.alpha_composite(disc(size, 106, 400, 34))
    return img.convert("RGB")


ADAPTIVE_XML = """<?xml version="1.0" encoding="utf-8"?>
<!-- Written by tools/make_icon.py. -->
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
    <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
"""

BG_XML = """<?xml version="1.0" encoding="utf-8"?>
<!-- Written by tools/make_icon.py. -->
<resources>
    <color name="ic_launcher_background">%s</color>
</resources>
""" % GROUND


def save(img: Image.Image, *path) -> None:
    img.save(os.path.join(*path), optimize=True)


def write(text: str, *path) -> None:
    with open(os.path.join(*path), "w") as fh:
        fh.write(text)


def main() -> None:
    for name, scale in DENSITIES.items():
        folder = os.path.join(RES, f"mipmap-{name}")
        big, small = round(ADAPTIVE_DP * scale), round(LEGACY_DP * scale)
        save(adaptive(big), folder, "ic_launcher_foreground.png")
        save(adaptive(big, mono=True), folder, "ic_launcher_monochrome.png")
        save(square(small), folder, "ic_launcher.png")
        ground = disc((small, small), small / 2, small / 2, small / 2, GROUND)
        save(round_form(small, small, ground=ground), folder, "ic_launcher_round.png")
    for f in ("ic_launcher.xml", "ic_launcher_round.xml"):
        write(ADAPTIVE_XML, RES, "mipmap-anydpi-v26", f)
    write(BG_XML, RES, "values", "ic_launcher_background.xml")
    for path in ((KIT, "icon-512.png"), (STORE, "icon.png")):
        save(square(512), *path)
    for path in ((KIT, "feature-graphic-1024x500.png"), (STORE, "featureGraphic.png")):
        save(banner(), *path)
    save(adaptive(1024), KIT, "icon-foreground-1024.png")
    save(adaptive(1024, mono=True), KIT, "icon-monochrome-1024.png")


if __name__ == "__main__":
    main()
