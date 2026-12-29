"""Printed tin signs, shop textiles and hand-painted chai art."""

from math import cos, pi, sin

import numpy as np
from paint import ASSETS, flower, noise, pixels, text
from PIL import Image, ImageDraw


def market():
    sheet = Image.new("RGBA", (1024, 1024))
    # A sign writer's tea cup, behind the folded shutter and on the tapri.
    tea = Image.new("RGBA", (512, 512), "#981d11")
    d = ImageDraw.Draw(tea)
    yellow = "#ffd040"
    ivory = "#fff3ce"
    for offset, c, w in [(4, "#582019", 9), (17, yellow, 7), (27, "#e9862e", 3)]:
        d.rectangle((offset, offset, 511 - offset, 511 - offset), outline=c, width=w)
    for i in range(40):
        a = i * pi / 20
        d.polygon(
            [(250, 306)] + [(250 + 138 * cos(a + t), 292 + 126 * sin(a + t)) for t in (0, 0.097)], "#aa3419"
        )
    d.ellipse((126, 337, 399, 393), fill="#5f1b0e")
    d.ellipse((122, 326, 395, 381), fill=ivory)
    d.ellipse((133, 333, 385, 369), fill="#e9b773")
    d.ellipse((298, 230, 384, 308), fill=ivory)
    d.ellipse((307, 241, 370, 293), fill="#a73316")
    d.polygon(
        [(152, 220), (342, 220), (333, 288), (312, 325), (288, 347), (206, 347), (175, 324), (157, 279)],
        ivory,
    )
    d.polygon(
        [(310, 223), (342, 223), (333, 288), (312, 325), (288, 347), (252, 347), (288, 319), (312, 279)],
        "#efc186",
    )
    d.ellipse((152, 201, 343, 248), fill=ivory)
    d.ellipse((161, 208, 335, 241), fill="#562b13")
    d.ellipse((177, 213, 323, 239), fill="#c66c21")
    d.arc((165, 102, 234, 204), -52, 46, ivory, 7)
    for x in [196, 245, 292]:
        d.line([(x + 12 * sin(j * 0.111 + 0.6), 224 - j) for j in range(74)], ivory, 6)
    flower(d, 244, 292, 37, "#bb3014", "#d29928")
    text(tea, (55, 45, 407, 104), "कड़क चाय", yellow, "SerifDevanagari-Bold")
    text(tea, (53, 404, 403, 63), "MASALA  CHAI", ivory, "SerifDisplay-Bold")
    for x in [78, 436]:
        for y in (201, 328):
            flower(d, x, y, 27, yellow, ivory)
    sheet.paste(tea, (0, 0))

    # A clock shop's old enamel dial. Minute marks are visible close up.
    clock = Image.new("RGBA", (512, 512), "#083c37")
    d = ImageDraw.Draw(clock)
    for off, col in [(8, "#241e1b"), (16, "#b79245"), (24, "#1c2132"), (31, "#ffebbc")]:
        d.ellipse((off, off, 512 - off, 512 - off), col)
    for j in range(60):
        angle = (j / 30 - 0.5) * pi
        d.line(
            [(256 + cos(angle) * r, 256 + sin(angle) * r) for r in [208, 190 if j % 5 == 0 else 198]],
            "#2d281e",
            6 if j % 5 == 0 else 3,
        )
        if j % 5 == 0:
            n = str(j // 5 or 12)
            w = 23 * len(n)
            text(
                clock,
                (256 + 157 * cos(angle) - w / 2, 237 + 157 * sin(angle), w, 37),
                n,
                "#241d18",
                "SerifDisplay-Bold",
            )
    text(clock, (170, 299, 172, 45), "इकबाल", "#86210e", "SansDevanagari-Bold")
    for l, t, w in [(122, -2.64, 16), (173, -0.616, 10), (183, 1.92, 4)]:
        d.line((256, 256, 256 + l * cos(t), 256 + l * sin(t)), "#8e290d" if w == 4 else "#272321", w)
    d.ellipse((238, 238, 274, 274), "#883a12")
    sheet.paste(clock, (512, 0))

    # Patterns and borders for hanging saris and folded silk.
    for i in range(4):
        x = i * 256
        bg = ["#74132f", "#114846", "#ac381e", "#1f3352"][i]
        img = Image.new("RGBA", (256, 512), bg)
        d = ImageDraw.Draw(img)
        for a in range(8):
            for b in range(11):
                xx = 16 + 32 * a + 16 * (b % 2)
                yy = 19 + b * 44
                flower(d, xx, yy, 9 if i % 2 == 0 else 6, "#b78644", "#ffd684", 6)
        for y in [14, 22, 424, 438, 486, 494]:
            d.rectangle((0, y, 256, y + 3), "#ffdb73")
        d.rectangle((0, 448, 256, 477), "#b98643")
        for x1 in range(0, 256, 12):
            d.polygon([(x1, 475), (x1 + 6, 450), (x1 + 12, 475)], fill=bg)
        sheet.paste(img, (x, 512))
    x, y = np.mgrid[:1024, :1024]
    a = noise(1024, 1024, 0)
    b = noise(1024, 1024, (39, 4))
    colour = np.asarray(sheet)[:, :, :3].astype(float)
    colour *= (0.94 + 0.078 * a + 0.032 * noise(1024, 1024, 4) + 0.071 * b)[:, :, None]
    marks = np.clip(1.56 * (0.8 * a + 0.34 * b + noise(1024, 1024, 2) * 0.52 - 2.57), 0, 1)[:, :, None]
    colour = colour * (1 - marks) + np.array([152, 123, 81]) * marks
    pixels(colour).save(ASSETS / "market.webp", quality=90, method=5)
    # Feathered steam streaks from the hot kettles.
    x, y = np.meshgrid(np.linspace(-1, 1, 128), np.linspace(1, 0, 256))
    heat = np.zeros_like(x)
    for k in range(4):
        t = x + 0.21 * np.sin(11 * y + k * 1.95) * y + 0.111 * np.cos(14 * y + k) + noise(256, 128, 5) * 0.06
        heat += np.exp(-t * t / (0.008 + y * 0.051))
    alpha = np.clip((204 + 31 * noise(256, 128, 6)) * heat * y * (1 - y) ** 1.4, 0, 204)
    pixels(np.dstack([np.full_like(x, 255), np.full_like(x, 245), np.full_like(x, 219), alpha])).save(
        ASSETS / "steam.webp", quality=90, method=5
    )


if __name__ == "__main__":
    market()
