"""Procedural road, plaster, fabric, metal and market atlases. No network inputs."""

import random
from math import cos, pi, sin

import numpy as np
from paint import ASSETS, flower, noise, pixels, rng, text
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, maximum_filter

random.seed(404)
pick = random.choice
rand = random.uniform


def save(im, key, q=84):
    assert max(im.size) <= 1024
    im.save(ASSETS / (key + ".webp"), quality=q, method=5)


def normal(h, gain):
    dx, dy = [(np.roll(h, -1, axis) - np.roll(h, 1, axis)) * gain for axis in (1, 0)]
    norms = np.stack([-dx, dy, np.ones_like(dx)], -1)
    return pixels(127.5 + 127.5 * norms / np.linalg.norm(norms, axis=2, keepdims=True))


def noise_layers(n):
    return [noise(n, n, s) for s in (0, 0.92, 3, 9, 32, 96)]


def asphalt():
    n = 1024
    a, b, c, d, e, f = noise_layers(n)
    # Fractures use the zero contour of warped fields with broken edges.
    lines = abs(noise(n, n, 45) + 0.07 * c + 0.12 * d + 0.025 * b)
    cracks = np.maximum(0, 1 - 8 * lines) * np.clip(1.5 * (f + 0.15 * c - 0.24), 0, 1)
    # Branching fractures and a worn aggregate edge beside the dark seam.
    branch = np.abs(e + 0.075 * d + 0.032 * c + 0.015 * b)
    cracks = np.maximum(cracks, np.clip(1 - branch * 12, 0, 1) * np.clip(0.84 * f + 0.3 * d - 0.19, 0, 1))
    seam = np.clip(1 - branch * 3.2, 0, 1) * np.clip(0.84 * f - 0.12, 0, 1)
    tar = np.clip(5 * (e + 0.17 * c + 0.16 * d + f * 0.31 - 1.42), 0, 1)
    grit = maximum_filter((a > 2.18).astype(float), size=2)
    patch = gaussian_filter(grit, 0.7, mode="wrap")
    h = 0.5 + 0.092 * a + 0.074 * b + 0.035 * c + 0.018 * d + 0.09 * patch - 0.135 * tar - 0.36 * cracks
    surface = (
        110 + 14 * a + 9 * b + 4 * c + 3 * d + 6 * e + 5 * f - 17 * tar - 71 * cracks + 44 * patch + 13 * seam
    )
    save(pixels(np.stack([surface + 3 + d * 2, surface + 1, surface + 1 - e], -1)), "asphalt", 93)
    save(normal(h, 0.92), "asphalt-n", 92)
    save(
        pixels(
            np.stack(
                [240 + 10 * a - 70 * cracks, 195 + 11 * b + 12 * c + 8 * f - 54 * tar, np.zeros_like(a)], -1
            )
        ),
        "asphalt-orm",
        88,
    )


def walls():
    n = 1024
    a, b, c, d, e, f = noise_layers(n)
    x, y = np.meshgrid(np.arange(n), np.arange(n))
    leak = np.maximum(noise(n, n, (57, 2.2)) - 1, 0)
    stain = np.maximum(noise(n, n, (121, 14)) + 0.36 * d, 0)
    damage = np.clip(3 * (e + 0.24 * d + 0.11 * c + 0.08 * b - 1.65), 0, 1)
    h = 0.075 * a + 0.062 * b + 0.089 * c - 0.34 * damage + 0.09 * d + 0.16 * e - 0.07 * leak
    base = 224 + 9 * a + 6 * b + 5 * c + 6 * d + 9 * e + 6 * f - 18 * leak - 28 * stain - 42 * damage
    save(pixels(np.stack([base + 3, base, base - 6 - 12 * damage], -1)), "plaster", 88)
    save(normal(h, 1.04), "plaster-n")
    # Exposed brick interrupts the key colour. Matching mortar height and pigment.
    brx = (x + 32 * ((y // 32) % 2) + 1.22 * c) % 64
    bry = (y + 0.79 * c + 0.42 * b) % 32
    mortar = np.clip(2.5 - np.minimum.reduce([brx, 64 - brx, bry, 32 - bry]), 0, 1)
    bricks = np.repeat(rng.uniform(0.69, 1.15, (32, 16)), 32, 0)
    bricks = np.take_along_axis(bricks, ((x + 32 * ((y // 32) % 2)) % 1024) // 64, axis=1)
    values = np.stack([base * 0.84, base * 0.42, base * 0.284], -1) * bricks[:, :, None]
    save(pixels(values * (1 - mortar[:, :, None]) + (base * 0.92)[:, :, None] * mortar[:, :, None]), "brick")
    save(normal(h * 0.8 - 0.39 * mortar, 1.38), "brick-n")
    # Woven fabric and enamel use the same neutral scuffing in different channels.
    n = 512
    a, b, c, d, e, f = noise_layers(n)
    x, y = np.meshgrid(np.arange(n), np.arange(n))
    weave = np.sin(x * pi * 0.875) * np.sin(y * pi * 0.89)
    crease = np.exp(-np.abs(noise(n, n, (31, 5)) + 0.3 * c) * 3)
    base = 231 + weave * 14 + 7 * a + 7 * b + 4 * d + 5 * f - 42 * crease
    save(pixels(np.stack([base + 2, base, base - 3], -1)), "weave", 89)
    save(normal(h[:512, :512] * 0.2 + weave * 0.22 - 0.2 * crease, 0.86), "weave-n", 91)
    # Cloth worn next to the skin has a finer gingham than a sunshade.
    # Reserve a flat sample for hands and face in the batched skin shader.
    cotton = 238 + weave * 9 + 3 * a + 3 * b + 2 * d + 1.5 * f - 12 * crease
    cotton[320:360, 226:266] = 241
    save(pixels(np.stack([cotton + 1, cotton, cotton - 2], -1)), "cotton", 91)
    wear = np.clip(1.35 * a + 0.36 * b + 0.12 * c + 0.45 * d - 3.41, 0, 1)
    covered = np.clip(0.5 * noise(n, n, (2, 8)) + 0.4 * d + 0.33 * f - 1.05, 0, 1)
    base = 245 + 5 * a + 2 * b + 4 * c + 3 * d + 2 * f - 89 * wear - 47 * covered
    save(pixels(np.stack([base + covered * 23, base, base - 14 * covered], -1)), "paint", 93)
    save(
        pixels(
            np.stack(
                [
                    244 - 34 * wear,
                    176 + 8 * a + 11 * d + 13 * f + 75 * wear + 85 * covered,
                    227 - 168 * wear - 125 * covered,
                ],
                -1,
            )
        ),
        "paint-orm",
        92,
    )
    save(normal(-wear * 0.2 + 0.022 * a + 0.009 * b + 0.01 * c, 0.58), "paint-n", 87)


names = [
    ("भारत ऑटो रिपेयर", "BHARAT AUTO REPAIR"),
    ("नूर टी हाउस", "NOOR TEA HOUSE"),
    ("अमन वस्त्रालय", "AMAN TEXTILES"),
    ("राजू चाय भंडार", "RAJU CHAI BHANDAR"),
    ("इकबाल घड़ी साज़", "IQBAL WATCH CO."),
    ("भोपाल जनरल स्टोर", "BHOPAL GENERAL STORE"),
    ("नर्मदा मेडिकल", "NARMADA MEDICALS"),
    ("शर्मा नमकीन", "SHARMA NAMKEEN"),
    ("सलीम जूते वाले", "SALEEM FOOTWEAR"),
    ("राज इलेक्ट्रिकल्स", "RAJ ELECTRICALS"),
    ("खान कलेक्शन", "KHAN COLLECTION"),
    ("नई दुनिया प्रेस", "NAI DUNIYA PRESS"),
    ("रंग महल", "RANG MAHAL PAINTS"),
    ("सागर जूस सेंटर", "SAGAR JUICE CENTRE"),
    ("जैन किराना", "JAIN KIRANA"),
    ("स्टार साइकिल", "STAR CYCLE WORKS"),
    ("सबा बुटीक", "SABA BOUTIQUE"),
    ("हीरा ज्वेलर्स", "HEERA JEWELLERS"),
    ("चौक मिष्ठान", "CHOWK MISTHAN"),
    ("लक्ष्मी होटल", "LAXMI HOTEL"),
    ("नवाब परफ्यूम्स", "NAWAB PERFUMES"),
    ("श्री गणेश फल", "SHREE GANESH FRUIT"),
    ("मालवा मिष्ठान", "MALWA SWEETS"),
    ("मामा पान भंडार", "MAMA PAAN BHANDAR"),
    ("सुरभि मसाले", "SURABHI SPICES"),
    ("बाबू टेलर्स", "BABU TAILORS"),
    ("बाज़ार हार्डवेयर", "BAZAAR HARDWARE"),
    ("पुस्तक सदन", "PUSTAK SADAN"),
    ("देसी चाय", "DESI CHAI"),
    ("अली फोटो स्टूडियो", "ALI PHOTO STUDIO"),
    ("गुलाब फूलवाले", "GULAB FLORIST"),
    ("अर्चना सिल्क", "ARCHANA SILKS"),
    ("निशात किचन", "NISHAT KITCHEN"),
    ("छोटू चाट", "CHHOTU CHAAT"),
    ("दिलीप पेंट्स", "DILIP PAINTS"),
    ("गुफ़्तगू कैफ़े", "GUFTAGU CAFE"),
    ("पूनम साड़ीज़", "POONAM SAREES"),
    ("सीमा चश्मे", "SEEMA OPTICALS"),
    ("मिलन टेंट हाउस", "MILAN TENT HOUSE"),
    ("राजधानी चाय", "RAJDHANI TEA"),
    ("चाय", "CHAI  •  ₹10"),
]
# Shorter messages read across the road. Each key is the matching fascia.
blades = {
    1: ("चाय", "TEA"),
    2: ("कपड़ा", "CLOTH"),
    4: ("घड़ी", "WATCHES"),
    5: ("किराना", "GROCERY"),
    7: ("नमकीन", "SNACKS"),
    8: ("जूते", "SHOES"),
    10: ("खान", "KHAN"),
    11: ("प्रेस", "PRESS"),
    13: ("जूस", "JUICE"),
    14: ("राशन", "GOODS"),
    16: ("सबा", "SABA"),
    17: ("सोना", "GOLD"),
    19: ("भोजन", "MEALS"),
    20: ("इत्र", "ATTAR"),
    21: ("फल", "FRUIT"),
    23: ("पान", "PAAN"),
    24: ("मसाले", "SPICES"),
    26: ("औज़ार", "TOOLS"),
    27: ("किताबें", "BOOKS"),
    29: ("फोटो", "PHOTO"),
    30: ("फूल", "FLOWERS"),
    32: ("रसोई", "KITCHEN"),
    33: ("चाट", "CHAAT"),
    35: ("कैफ़े", "CAFE"),
    36: ("साड़ी", "SAREES"),
    38: ("टेंट", "TENTS"),
    39: ("चाय", "CHAI"),
}
assert list(blades) == [i for i in range(40) if (i % 20) % 3 != (0 if i < 20 else 2)]
palettes = [
    ("#9e2217", "#ffe29a", "#fff4c9"),
    ("#175472", "#fff2d0", "#ffc642"),
    ("#ffd044", "#ad1710", "#102b36"),
    ("#963017", "#ffdb73", "#fff3dd"),
    ("#e8cf99", "#173555", "#872109"),
    ("#03635d", "#ffefc4", "#ffc33d"),
    ("#21438a", "#fff8d2", "#ffcb1e"),
    ("#d3450b", "#fff9ef", "#ffd338"),
    ("#771c38", "#f9bd4a", "#fffad2"),
    ("#e6bc6d", "#70210c", "#192325"),
    ("#216c58", "#fff4dc", "#ffdc60"),
    ("#aa261c", "#ffffdb", "#ffc235"),
]


def shop_sign(index, short=False):
    w = 128 if short else 512
    h = 128
    hi, en = blades[index] if short else names[index]
    bg, fg, detail = palettes[index % len(palettes)]
    img = Image.new("RGBA", (w, h), bg)
    draw = ImageDraw.Draw(img)
    draw.rectangle((2, 2, w - 3, h - 3), outline="#322822", width=3)
    draw.rectangle((6, 6, w - 7, h - 7), outline=detail, width=2)
    draw.rectangle((9, 9, w - 10, h - 10), outline=detail, width=1)
    for x in [14, w - 15]:
        for y in [14, h - 15]:
            draw.ellipse((x - 3, y - 3, x + 3, y + 3), "#603833")
            draw.ellipse((x - 2, y - 2, x + 1, y + 1), "#baa57e")
    f = "SerifDevanagari-Bold" if index % 3 == 0 else "SansDevanagari-Bold"
    if short:
        text(img, (13, 19, 102, 56), hi, fg, f, 1)
        text(img, (15, 85, 98, 24), en, detail)
        draw.line((21, 79, 106, 79), detail, width=1)
    elif index % 4 == 0 and index < 40:
        draw.ellipse((23, 27, 105, 106), fill=fg)
        draw.ellipse((28, 32, 100, 101), outline=bg, width=3)
        text(img, (32, 43, 64, 45), en[0], bg, "SerifDisplay-BoldItalic")
        text(img, (122, 13, 364, 69), hi, fg, f)
        text(img, (124, 85, 355, 26), en, detail)
    elif index < 40:
        text(img, (46, 16, 424, 70), hi, "#442012", f, 1)
        text(img, (43, 13, 424, 70), hi, fg, f, 1)
        text(img, (79, 85, 354, 27), en, detail, pick(["SerifDisplay-Bold", "SansDisplay-Bold"]))
        for x in [37, w - 37]:
            draw.line((x - 16, 97, x + 16, 97), detail, 3)
            flower(draw, x, 97, 11, detail, fg)
    else:
        text(img, (82, 13, 345, 68), hi, fg, f)
        text(img, (60, 81, 393, 35), en, detail)
        flower(draw, 42, 61, 27, fg, detail)
        flower(draw, 469, 61, 27, fg, detail)
    for i in range(37):
        x, y = random.randrange(w - 1), random.choice([0, 0, 0, 124, random.randrange(125)])
        draw.line(
            (x, y, x + rand(-2, 2), y + rand(-3, 31)),
            pick(["#854022", "#613725", "#9e5f35"]),
            random.randint(1, 2),
        )
    arr = np.array(img)[:, :, :3].astype(float)
    a = noise(h, w, 0)
    b = noise(h, w, 2)
    c = noise(h, w, (19, 1))
    x, y = np.meshgrid(np.arange(w), np.arange(h))
    edge = np.minimum.reduce([x, y, w - x, h - y])
    chips = np.clip(2.4 * (a * 0.65 + b * 0.45 + c * 0.11 - 2.37 + 1.9 * np.exp(-edge * 0.13)), 0, 1)
    rust = np.clip(c * 0.15 + 0.17 * b + 0.32 * np.exp(-edge * 0.04) - 0.32, 0, 0.8)
    arr = arr * (0.995 + 0.07 * a + 0.04 * b - 0.085 * np.exp(-edge * 0.063))[:, :, None]
    arr = arr * (1 - chips[:, :, None]) + np.array([178, 149, 115]) * chips[:, :, None]
    arr = arr * (1 - rust[:, :, None]) + np.array([93, 45, 21]) * rust[:, :, None]
    relief = 175 + 0.225 * arr.mean(axis=-1) + 16 * a + 18 * b + 33 * rust - 110 * chips
    return pixels(arr), pixels(relief)


def signs():
    for i in range(3):
        atlas = Image.new("RGB", (1024, 1024))
        rough = Image.new("L", (1024, 1024))
        for j in range(min(16, len(names) - 16 * i)):
            im, r = shop_sign(i * 16 + j)
            origin = (j % 2 * 512, j // 2 * 128)
            atlas.paste(im, origin)
            rough.paste(r, origin)
        if i == 2:
            for j, index in enumerate(blades, 36):
                im, r = shop_sign(index, True)
                origin = (j % 8 * 128, j // 8 * 128)
                atlas.paste(im, origin)
                rough.paste(r, origin)
        save(atlas, "shops" + str(i), 92)
        save(rough, "shops" + str(i) + "-r", 74)


def interiors():
    # A set of dark shelves with warm pools of light and varied tiny stock.
    sheet = Image.new("RGBA", (1024, 1024))
    for j in range(8):
        im = Image.new("RGBA", (512, 256), "#32221a")
        d = ImageDraw.Draw(im)
        for y in range(5):
            z = 36 + y * 49
            for i in range(2):
                x = 8 + 246 * i
                d.rectangle((x - 5, z - 36, x + 235, z + 8), fill="#1f1516", outline="#6b4931", width=4)
                x1 = x
                while x1 < x + 214:
                    w = random.randrange(7, 19)
                    h = random.randint(12, 34)
                    if j % 2 == 0:
                        w += 5
                    col = pick(
                        [
                            "#ce7845",
                            "#8b3020",
                            "#dfaf4b",
                            "#8a8c4e",
                            "#6e9390",
                            "#d8bc8c",
                            "#ce4943",
                            "#386468",
                        ]
                    )
                    d.rounded_rectangle((x1, z - h, x1 + w - 1, z), radius=2, fill=col, outline="#3c2421")
                    d.rectangle(
                        (x1 + 1, z - h + 3, x1 + w - 3, z - h + 5), pick(["#fff3b8", "#f0cc89", "#7d3925"])
                    )
                    d.line((x1 + 2, z - h + 6, x1 + 2, z - 3), fill="#efc688")
                    if w > 11:
                        d.rectangle((x1 + 2, z - h + 7, x1 + w - 4, z - 4), fill="#d5b680")
                    x1 += w + random.randint(0, 4)
        for i in range(3):
            d.rectangle((i * 248, 0, i * 248 + 6, 255), fill="#573828")
        x, y = np.meshgrid(np.arange(512), np.arange(256))
        pools = np.exp(-(((x - 144) / 62) ** 2) - ((y - 42) / 148) ** 2) + np.exp(
            -(((x - 366) / 87) ** 2) - ((y - 115) / 82) ** 2
        )
        out = np.array(im)[:, :, :3] * (0.44 + 0.69 * pools + 0.04 * noise(256, 512, 0))[:, :, None]
        sheet.paste(pixels(out), (512 * (j % 2), 256 * (j // 2)))
    save(sheet.convert("RGB"), "shelves", 86)
    # Laminated advertisements and torn wall notices.
    img = Image.new("RGBA", (512, 512))
    d = ImageDraw.Draw(img)
    for i in range(8):
        x = i % 4 * 128
        y = i // 4 * 256
        bg, fg, dec = palettes[i]
        d.rectangle((x, y, x + 127, y + 255), "#eadab3")
        d.rectangle((x + 6, y + 4, x + 122, y + 248), bg)
        text(
            img,
            (x + 10, y + 17, 107, 38),
            ["बाज़ार", "उत्सव", "बिक्री", "भोपाल"][i % 4],
            fg,
            "SansDevanagari-Bold",
        )
        flower(d, x + 64, y + 119, 48, fg, dec, 12)
        for j in range(6):
            d.rectangle((x + 14, y + 180 + j * 10, x + random.randint(80, 116), y + 182 + j * 10), dec)
    save(img.convert("RGB"), "posters", 81)


def foliage():
    img = Image.new("RGBA", (512, 512))
    d = ImageDraw.Draw(img)

    def branch(x, y, t, l, depth):
        x1 = x + l * cos(t)
        y1 = y + l * sin(t)
        d.line((x, y, x1, y1), fill="#635432", width=depth * 2 + 1)
        if depth > 0:
            for v in [-1, 1]:
                branch(x1, y1, t + rand(0.25, 0.79) * v, l * rand(0.55, 0.83), depth - 1)
            branch(x1, y1, t + rand(-0.24, 0.24), 0.65 * l, depth - 1)
        if depth < 3:
            for i in range(9):
                cx = x1 + rand(-27, 27)
                cy = y1 + rand(-17, 18)
                angle = t + rand(-1.93, 1.93)
                r = rand(11, 28)
                d.polygon(
                    [
                        (
                            cx + r * (a * cos(angle) - b * sin(angle)),
                            cy + r * (b * cos(angle) + a * sin(angle)),
                        )
                        for a, b in [
                            (-0.34, 0),
                            (0, -0.31),
                            (0.47, -0.29),
                            (1, 0),
                            (0.62, 0.29),
                            (0.08, 0.28),
                        ]
                    ],
                    fill=pick(["#748831", "#3c562b", "#899631", "#485d22", "#acaf44", "#596625"]),
                )

    branch(240, 510, -1.57, 127, 4)
    save(img, "leaves", 88)
    n = 256
    y, x = np.mgrid[-1 : 1 : n * 1j, -1 : 1 : n * 1j]
    d = np.sqrt(x * x + y * y)
    save(
        pixels(np.dstack([np.zeros((n, n, 3)), 255 * np.exp(-3.15 * d * d) * np.clip((1 - d) * 6, 0, 1)])),
        "contact",
        95,
    )


def concrete():
    # Small broken stones, pale lime patches, crazing and chipped aggregate.
    n = 512
    a, b, c, d, e, f = noise_layers(n)
    chips = gaussian_filter(maximum_filter((a > 2.19).astype(float), size=3), 0.75, mode="wrap")
    fissure = np.clip(1 - 10 * abs(e + 0.12 * d + 0.035 * c + 0.024 * b), 0, 1) * np.clip(f + c * 0.24, 0, 1)
    lime = np.clip(d * 0.43 + e * 0.72 + f * 0.3 - 0.85, 0, 1)
    g = 192 + 15 * a + 12 * b + 5 * c + 6 * d + 11 * e + 6 * f - 35 * chips - 74 * fissure + lime * 23
    h = 0.062 * a + 0.041 * b + 0.066 * c + 0.05 * d - 0.28 * fissure - 0.115 * chips
    save(pixels(np.stack((g + 5, g + 1, g - 5), -1)), "concrete", 90)
    save(normal(h, 1.2), "concrete-n", 89)


if __name__ == "__main__":
    asphalt()
    walls()
    signs()
    interiors()
    foliage()
    concrete()
