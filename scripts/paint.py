"""Raster lettering and tileable material utilities. All maps are at most 1K."""

import os
from math import cos, pi, sin
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import gaussian_filter

ASSETS = Path(__file__).resolve().parents[1] / "public/assets"
ASSETS.mkdir(parents=True, exist_ok=True)
NOTO = Path(os.environ.get("NOTO_DIR", "/usr/share/fonts/truetype/noto"))
rng = np.random.default_rng(404)


def text(im, box, title, col, font="SansDisplay-Bold", stroke=0, outline=None):
    x, y, w, h = box
    f = ImageFont.truetype(str(NOTO / ("Noto" + font + ".ttf")), 144)
    a, b, c, d = f.getbbox(title, stroke_width=stroke)
    txt = Image.new("RGBA", (c - a + 8, d - b + 8))
    ImageDraw.Draw(txt).text((4 - a, 4 - b), title, col, f, stroke_width=stroke, stroke_fill=outline)
    im.alpha_composite(txt.resize((int(w), int(h)), Image.Resampling.LANCZOS), (int(x), int(y)))


def flower(draw, x, y, r, c="#ef3820", accent="#ffcf34", count=8):
    for j in range(count):
        a = j * pi * 2 / count
        draw.polygon(
            [
                (x + r * e * cos(a + t), y + r * e * sin(a + t))
                for e, t in [(0, 0), (0.7, -0.35), (1, 0), (0.7, 0.35)]
            ],
            fill=c,
            outline=accent,
            width=2,
        )
    draw.ellipse((x - r * 0.31, y - r * 0.31, x + r * 0.31, y + r * 0.31), fill=accent)
    draw.ellipse((x - r * 0.15, y - r * 0.15, x + r * 0.15, y + r * 0.15), fill="#962406")


def noise(h, w, sigma):
    n = rng.standard_normal((h, w)).astype("float32")
    if sigma:
        n = gaussian_filter(n, sigma, mode="wrap")
    return n / (n.std() + 1e-8)


def pixels(a):
    return Image.fromarray(np.clip(a, 0, 255).astype("uint8"))


def auto():
    im = Image.new("RGBA", (1024, 1024))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((0, 0, 1023, 234), 19, fill="#ffc416", outline="#241802", width=6)
    d.rounded_rectangle((16, 15, 1008, 219), 12, outline="#6f450c", width=4)
    text(im, (40, 31, 945, 172), "MP 04 TA 2847", "#191511")
    for x in [24, 997]:
        for y in [27, 208]:
            d.ellipse((x - 8, y - 8, x + 8, y + 8), "#2b2516")
            d.ellipse((x - 6, y - 6, x + 5, y + 5), "#928771")
    # Enamel sign-writing on the engine hatch.
    for x, y, tint in [(138, 296, "#072723"), (132, 287, "#e14210"), (128, 280, "#fff3ad")]:
        text(im, (x, y, 764, 160), "BHOPAL", tint, "SerifDisplay-Bold", 2)
    for x in [67, 955]:
        flower(d, x, 370, 56)
        d.polygon([(x - 9, 285), (x, 257), (x + 9, 285), (x, 313)], "#ffd831")
        d.polygon([(x - 9, 450), (x, 420), (x + 9, 450), (x, 475)], "#ffd831")
    for y in (255, 469):
        d.line((125, y, 900, y), fill="#ffad16", width=6)
    text(im, (232, 503, 570, 118), "फिर मिलेंगे", "#ffd94e", "SansDevanagari-Bold", 2)
    for s in [-1, 1]:
        flower(d, 512 + s * 344, 567, 38, "#fc3822")
        d.polygon([(512 + s * 400, 550), (512 + s * 498, 568), (512 + s * 400, 580)], "#fff6c8")
    for y in [679, 989]:
        flower(d, 100, y, 34, "#ffcd39", "#f14f21")
    flower(d, 100, 834, 84, "#e54322", "#ffcc48", 10)
    for s in [-1, 1]:
        for i in range(3):
            x = 100 + s * 30
            y = 834 + (i - 1) * 132
            if i == 1:
                continue
            d.polygon(
                [(100, 834 + (i - 1) * 96), (x, y), (x + s * 45, y - 12 * (i - 1)), (x, 834 + (i - 1) * 97)],
                "#37bd83",
                outline="#d3cf4b",
                width=3,
            )
    d.rounded_rectangle((226, 656, 849, 1011), 75, outline="#efa32e", width=7)
    d.rounded_rectangle((234, 664, 841, 1003), 66, outline="#ffdd77", width=3)
    text(im, (277, 730, 529, 189), "भोपाल", "#ef3510", "SerifDevanagari-Bold", 3)
    text(im, (269, 722, 529, 189), "भोपाल", "#ffe47c", "SerifDevanagari-Bold", 3)
    for x in (324, 534, 744):
        flower(d, x, 953, 31)
        flower(d, x, 697, 26)
    arr = np.array(im).astype(float)
    dirt = noise(1024, 1024, 0) * 0.029 + noise(1024, 1024, 5) * 0.042 + noise(1024, 1024, 47) * 0.059
    arr[:, :, :3] *= 0.966 + dirt[:, :, None]
    arr[:, :, 3][dirt < -0.186] *= 0.2
    pixels(arr).save(ASSETS / "lettering.webp", quality=91, method=5)


if __name__ == "__main__":
    auto()
