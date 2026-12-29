"""Six traditional shop-house sections, tapri, thela, fixtures and skyline.
Kit fronts occupy X -3…3, facing -Y. Shop floors start at pavement level.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import random
from math import atan2, cos, pi, sin

from common import TAU, Batch, V, Y, Z, circle, color, export, start
from mathutils import Matrix

start()
pick = random.choice
rand = random.uniform
iron = "3d3631"
wood = "865035"
light = "ffe1af"
bone = "eddbb3"
silver = "b6b1a6"
plasters = ["e0a057", "83b6aa", "f3dcb1", "cf7d5a", "e9d4a8", "91abb1"]
frames = ["844628", "87452b", "326361", "76371f", "625455", "573c2b"]
shutters = ["6b8784", "995339", "77989b", "4f736a", "b6995c", "698386"]
levels = [2, 1, 2, 1, 1, 2]
balconies = [True, True, False, False, True, True]
openings = [1.84, 2.35, 1.48, 0.47, 2.21, 1.77]


def beam(b, p, q, r, c, n=6):
    b.tube([p, q], r, c, n)


def sill(b, x, y, z, w, d, h, c, bevel=0.02):
    b.box((x, y, z), (w, d, h), c, bevel)


def arch(b, x, y, z, rise, w, t, col):
    # Segmented archivolt with a returned reveal.
    rows = []
    for j in range(15):
        a = pi * j / 14
        rows.append(
            [
                (x + (w / 2 + d) * cos(a), y + depth, z + (rise + d) * sin(a))
                for d, depth in [(0, 0), (t, 0), (t, 0.21), (0, 0.21)]
            ]
        )
    b.loft(rows, col, smooth=False)
    sill(b, x, y - 0.02, z + rise + 0.036, 0.174, 0.171, 0.219, col, 0.015)


def window(b, k, x, z, w, h, arched=False, grille=False):
    wood = frames[k]
    white = color(light, 0.87)
    bottom = z + 0.21 if h > 1.8 else z + 0.79
    z = bottom + h / 2
    # Dark reveal, frame, sunken fenestration, alternating louvers.
    b.box((x, 0.245, z), (w + 0.05, 0.22, h + 0.1), "302821")
    b.box((x, 0.109, z), (w - 0.13, 0.094, h - 0.13), pick(["24363a", "3a4038", "252a2b", "4d4737"]))
    for s in (-1, 1):
        b.box((x + s * (w / 2 - 0.034), 0.031, z), (0.083, 0.24, h + 0.1), wood, 0.014)
        if not arched:
            b.box((x, 0.021, z + s * h / 2), (w, 0.286, 0.103), wood)
        if k in [1, 4]:
            b.box((x + s * (w / 2 + 0.099), -0.151, z), (0.254, 0.09, h + 0.01), wood)
            for j in range(10):
                b.box(
                    (x + s * (w / 2 + 0.099), -0.2, bottom + 0.096 + j * (h - 0.13) / 10),
                    (0.196, 0.05, 0.034),
                    color(wood, 1.31),
                )
    b.box((x, 0.008, z), (0.047, 0.117, h), wood)
    for j in range(1, 4):
        b.box((x, 0.009, bottom + j * h / 4), (w, 0.08, 0.035), wood)
    if arched:
        b.box((x, 0.087, z + h / 2 - 0.03), (w, 0.19, 0.28), wood)
        arch(b, x, -0.21, z + h / 2 - 0.165, 0.29, w, 0.105, white)
    if grille:
        for i in range(9):
            b.box((x + (i - 4) * 0.096, -0.141, z), (0.022, 0.035, h * 0.96), iron)
        for a in (-1, 1):
            b.box((x, -0.157, z + a * 0.38 * h), (w, 0.056, 0.032), iron)
    sill(b, x, -0.16, bottom - 0.046, w + 0.23, 0.45, 0.118, white)
    sill(b, x, -0.205, bottom + h + (0.323 if arched else 0.114), w + 0.49, 0.59, 0.126, white)
    if h > 1.8:
        b.box((x, -0.021, bottom + 0.365), (w - 0.132, 0.082, 0.736), wood, 0.022)


def facade(k):
    b = Batch("Facade" + str(k), 0.316)
    plaster = plasters[k]
    white = bone if k != 2 else "f1c585"
    h = levels[k] * 3.02 + 3.65
    # Hollow shop assembly, thick party walls, a concrete apron and lintel.
    b.box((0, 2.81, h / 2), (6.018, 3.074, h), "7e664e")
    b.box((0, 0.62, 0.049), (6.02, 1.592, 0.177), "937c64", 0.024)
    b.box((0, 0.542, 2.925), (6, 1.386, 0.976), plaster)
    for s in [-1, 1]:
        x = s * 2.721
        b.box((x, 0.57, 1.683), (0.563, 1.351, 3.373), plaster, 0.021)
        b.box((x, -0.108, 0.386), (0.58, 0.13, 0.643), color(frames[k], 0.75), 0.02)
        b.box((x, -0.126, 2.395), (0.64, 0.173, 0.142), white, 0.018)
        for y in [-0.112, 0.076]:
            b.box((x - s * 0.28, y, 1.31), (0.043, 0.054, 2.41), iron)
        # Recess occlusion painted into the return.
        b.box((s * 2.416, 0.703, 1.31), (0.05, 1.25, 2.22), "60442d")
    sill(b, 0, -0.178, 2.974, 5.79, 0.151, 0.971, iron, 0.015)
    sill(b, 0, -0.194, 3.515, 6.045, 0.736, 0.134, white)
    sill(b, 0, -0.105, 3.393, 6.024, 0.507, 0.091, frames[k], 0)
    # Corrugated half-open shutters.
    low = openings[k]
    colorShut = shutters[k]
    b.box((0, -0.015, (2.469 + low) / 2), (4.837, 0.078, 2.47 - low), colorShut)
    for i in range(int((2.46 - low) / 0.082) + 1):
        z = low + 0.082 * i
        sill(b, 0, -0.062, z, 4.82, 0.032, 0.016, color(colorShut, rand(0.5, 0.81)), 0)
    sill(b, 0, -0.061, low, 4.863, 0.117, 0.065, iron, 0.007)
    # Counter with goods, tins and several hanging garlands.
    if low > 1:
        sill(b, 0.31, 0.63, 0.427, 3.43, 0.58, 0.63, frames[k], 0.02)
        sill(b, 0.31, 0.615, 0.754, 3.54, 0.66, 0.064, white, 0.014)
        for i in range(7):
            b.box((0.31 + (i - 3) * 0.46, 0.329, 0.44), (0.371, 0.018, 0.416), color(wood, rand(0.53, 1.14)))
        for i in range(13):
            gh = rand(0.12, 0.37)
            x = -1.28 + i * 0.255
            shade = pick([white, "b2391f", "585536", "d09127", "b06c3d", "637774"])
            lid = pick([iron, white, "ffbe24"])
            if k == 5:
                # Turn the spines towards the viewer. Vary the cloth
                # bindings, gilding and stacks across the book counter.
                if i % 4 == 0:
                    for j in range(3 + i % 2):
                        z = 0.811 + j * 0.049
                        b.box((x, 0.523, z), (0.217, 0.27, 0.048), shade)
                        b.box((x, 0.385, z), (0.192, 0.017, 0.035), bone)
                else:
                    for j in range(3):
                        p = x + (j - 1) * 0.078
                        height = 0.18 + 0.43 * gh + 0.024 * sin(i * 4 + j)
                        c = [shade, "9c3024", "274d51", "b57124"][(2 * i + j) % 4]
                        b.box((p, 0.52, 0.787 + height / 2), (0.074, 0.236, height), c)
                        for z in [0.825, 0.757 + height]:
                            b.box((p, 0.398, z), (0.061, 0.009, 0.012), "e3ba6a")
                        b.box((p, 0.398, 0.701 + height), (0.046, 0.009, 0.043), bone)
            elif k == 1 or k == 4 and i % 3 == 1:
                # Lidded jars with paper bands and a ring at the neck.
                base = 0.787
                jar = gh + 0.039
                b.lathe(
                    (x, 0.533, base),
                    Z,
                    [(0, 0.087), (0.021, 0.101), (jar - 0.044, 0.103), (jar - 0.013, 0.078), (jar, 0.079)],
                    shade,
                    10,
                )
                b.lathe((x, 0.533, base + jar), Z, [(0, 0.094), (0.023, 0.095), (0.03, 0.08)], lid, 10)
                b.lathe((x, 0.533, base + 0.31 * jar), Z, [(0, 0.104), (0.33 * jar, 0.104)], bone, 10)
                b.box((x, 0.427, base + 0.474 * jar), (0.075, 0.011, 0.024), frames[k])
            elif k == 0:
                if i % 2:
                    continue
                # Bamboo trays of fresh produce. The biggest one is
                # closest to the shop entrance.
                b.lathe((x, 0.506, 0.786), Z, [(0, 0.136), (0.101, 0.209), (0.113, 0.208)], "a8673c", 12)
                b.lathe((x, 0.506, 0.874), Z, [(0, 0.213), (0.026, 0.215)], "ebbe72", 12)
                for a in range(6):
                    dx = 0.124 * cos(TAU * a / 6)
                    dy = 0.124 * sin(TAU * a / 6)
                    b.oval(
                        (x + dx, 0.506 + dy, 0.911),
                        (0.068, 0.068, 0.071),
                        ["d13b22", "e99614", "dfb52e"][i % 3],
                        7,
                        4,
                    )
                b.oval((x, 0.506, 0.979), (0.084, 0.084, 0.074), ["de311f", "ffab21", "ebc022"][i % 3], 8, 5)
            else:
                b.box((x, 0.54, 0.787 + gh / 2), (0.206, 0.221, gh), shade)
                b.box((x, 0.532, 0.805 + gh), (0.211, 0.222, 0.041), lid)
                b.box((x, 0.425, 0.772 + gh * 0.613), (0.142, 0.014, gh * 0.43), bone)
                b.box((x, 0.416, 0.772 + gh * 0.68), (0.113, 0.006, 0.026), shade)
        for s in [-1, 1]:
            for j in range(4):
                x = s * (2.27 - j * 0.114)
                hang = rand(0.36, 0.701)
                beam(b, (x, 0.127, 1.94 - hang), (x, 0.127, 2.43), 0.009, iron, 4)
                for i in range(6):
                    b.box(
                        (x, 0.134, 1.92 - hang + i * 0.151),
                        (0.11, 0.048, 0.143),
                        pick(["b33124", "d58921", "efc710", "36753f", "ffde6e"]),
                        rot=Matrix.Rotation(rand(-0.2, 0.2), 3, "Y"),
                    )
    # True-depth wall openings intersect a recessed upper structure.
    for level in range(levels[k]):
        base = 3.58 + 3.02 * level
        veranda = balconies[k] and level == 0
        bottom = 0.21 if veranda else 0.79
        winH = 2.04 if veranda else 1.414
        count = 2 if k in [2, 4] else 3
        winW = 1.32 if count == 2 else 1.002
        b.box((0, 0.84, base + 1.44), (6.03, 0.956, 3.156), plaster)
        b.box((0, 0.147, base + bottom / 2), (6.02, 0.48, bottom), color(plaster, 0.79))
        lintel = bottom + winH
        b.box((0, 0.144, base + (lintel + 3.023) / 2), (6.02, 0.482, 3.024 - lintel), plaster)
        prev = -3.017
        for j in range(count):
            x = (j + 0.5) * 6 / count - 3
            right = x - winW / 2
            b.box(
                ((prev + right) / 2, 0.142, base + bottom + winH / 2),
                (right - prev, 0.478, winH + 0.001),
                plaster,
            )
            prev = x + winW / 2
            window(b, k, x, base, winW, winH, k in [0, 2, 5], not veranda)
        b.box(
            ((prev + 3.017) / 2, 0.142, base + bottom + winH / 2),
            (3.017 - prev, 0.478, winH + 0.001),
            plaster,
        )
        for s in [-1, 1]:
            x = s * 2.869
            b.box((x, -0.136, base + 1.482), (0.18, 0.127, 2.947), color(plaster, 1.23))
            for e in [0.144, 2.828]:
                sill(b, x, -0.181, base + e, 0.275, 0.242, 0.14, white, 0.014)
        if veranda:
            sill(b, 0, -0.49, base + 0.035, 5.77, 1.058, 0.165, white, 0.019)
            sill(b, 0, -0.951, base + 0.087, 5.82, 0.147, 0.111, frames[k], 0.013)
            for j in range(6):
                x = j - 0.25e1
                b.box(
                    (x, -0.486, base - 0.128), (0.106, 0.881, 0.13), white, rot=Matrix.Rotation(0.285, 3, "X")
                )
            for s in [-1, 1]:
                b.box((s * 2.801, -0.554, base + 0.64), (0.075, 0.896, 0.969), frames[k])
        if k in (0, 2, 3):
            # Layered cornice with small dentils.
            for j in range(17):
                b.box((j * 0.348 - 2.784, -0.167, base + 2.834), (0.138, 0.196, 0.176), white)
        sill(b, 0, -0.151, base + 2.969, 6.123, 0.674, 0.164, white, 0.02)
        sill(b, 0, -0.137, base + 2.863, 6.03, 0.317, 0.071, color(white, 0.74), 0)
    if k in [0, 1, 3, 5]:
        b.box((0, 0.05, h + 0.18), (6.09, 0.33, 0.496), plaster)
        sill(b, 0, 0.03, h + 0.431, 6.149, 0.431, 0.079, white, 0.009)
        for j in range(9):
            b.box(((j - 4) * 0.655, -0.134, h + 0.193), (0.46, 0.065, 0.267), color(plaster, 0.62))
    else:
        sill(b, 0, -0.062, h + 0.591, 6.073, 0.263, 0.118, white, 0.011)
        for i in range(19):
            b.box(((i - 9) * 0.321, -0.062, h + 0.256), (0.121, 0.15, 0.599), white)
    assert h > 6, "Upper cornice must remain above the balcony"
    # Pipe fittings and rooftop tanks break the skyline.
    x = -2.68 if k % 2 else 2.67
    b.tube(
        [(x + 0.06, -0.227, 0.119), (x, -0.227, 0.423), (x, -0.227, h - 0.27), (x, 0.061, h + 0.147)],
        0.051,
        color(white, 0.61),
        7,
    )
    for j in range(5):
        b.box((x, -0.208, 1.68 + 1.22 * j), (0.151, 0.149, 0.051), iron)
    if k % 2:
        x = (k - 3) * 0.67
        b.lathe(
            (x, 0.95, h),
            Z,
            [(0, 0.652), (0.092, 0.719), (1.32, 0.703), (1.477, 0.587), (1.541, 0.29), (1.649, 0.28)],
            "413c38",
            12,
        )
        for z in (0.303, 0.641, 0.944, 1.213):
            b.lathe((x, 0.95, h + z), Z, [(0, 0.712), (0.046, 0.722)], "302e2d", 12)
    if k in (2, 3, 5):
        b.box((1.36, 1.695, h + 0.724), (2.771, 2.174, 1.601), color(plaster, 0.89), 0.025)
        sill(b, 1.36, 1.7, h + 1.533, 2.946, 2.315, 0.123, white)
    b.finish(0.86)


for k in range(6):
    facade(k)
# Repeat separately instanced items with a single upload for each kit.
b = Batch("Grille", 1)
for z in [0, 0.152, 0.801, 0.948]:
    b.box((0, 0, z), (5.57, 0.046, 0.049), iron)
for i in range(39):
    x = (i - 19) * 0.145
    b.box((x, 0, 0.47), (0.019, 0.031, 0.934), iron)
    if i % 2 == 0:
        for s in [-1, 1]:
            b.box(
                (x, 0, 0.485), (0.23, 0.037, 0.023), color(iron, 1.32), rot=Matrix.Rotation(s * 0.81, 3, "Y")
            )
b.finish(0.54, 0.37)
b = Batch("Cooler", 1)
b.box((0, 0, 0), (0.789, 0.564, 0.55), "bfb597", 0.036)
b.box((0, -0.284, 0), (0.671, 0.017, 0.443), "473e32")
for i in range(12):
    b.box((0, -0.313, 0.196 - 0.036 * i), (0.677, 0.068, 0.019), "afa885", rot=Matrix.Rotation(-0.31, 3, "X"))
for s in [-1, 1]:
    b.box((0.282 * s, 0, -0.299), (0.045, 0.716, 0.056), iron)
    b.box((0.282 * s, 0.043, -0.458), (0.046, 0.67, 0.03), iron, rot=Matrix.Rotation(-0.442, 3, "X"))
b.finish(0.62, 0.32)

b = Batch("Crate", 1.35)
for s in [-1, 1]:
    for j in range(3):
        for i in range(2):
            b.box(
                (s * 0.321 * (i == 0), s * 0.232 * (i == 1), 0.061 + 0.11 * j),
                (0.032 if i == 0 else 0.681, 0.498 if i == 0 else 0.029, 0.096),
                pick(["906037", "a77a4d", "825233", "b18248"]),
            )
    for k in [-1, 1]:
        b.box((s * 0.278, k * 0.189, 0.18), (0.062, 0.06, 0.36), wood)
b.box((0, 0, 0.032), (0.592, 0.441, 0.035), "6c4029")
b.finish(0.83)

# Sidewalk kiosk looks toward the road. Counter, tea urns, stove, cups, biscuits.
b = Batch("Chai", 1.3)
for s in [-1, 1]:
    for j in [-1, 1]:
        b.box((s * 1.058, j * 0.52, 1.028), (0.072, 0.071, 2.04), "653e26", 0.009)
        b.box((s * 1.058, j * 0.52, 0.077), (0.125, 0.124, 0.154), iron, 0.012)
b.box((0, 0, 0.486), (2.12, 0.983, 0.735), "793c24", 0.023)
for i in range(14):
    b.box(
        (i * 0.145 - 0.944, -0.508, 0.503),
        (0.139, 0.044, 0.682),
        pick(["7c3120", "a2441f", "7c4720", "a14729"]),
    )
for z in [0.173, 0.789]:
    b.box((0, -0.548, z), (2.115, 0.046, 0.068), "e3a031")
b.box((0, -0.039, 0.899), (2.31, 1.211, 0.096), wood, 0.027)
b.box((0, -0.047, 0.959), (2.261, 1.168, 0.039), silver, 0.011)
for i in range(5):
    x = i * 0.356 - 0.736
    b.box((x, 0.408, 1.563), (0.319, 0.25, 0.441), pick(["743524", "a1522b", "7c5031"]))
    for j in range(3):
        b.box(
            (x + (j - 1) * 0.095, 0.244, 1.613),
            (0.087, 0.073, 0.232),
            pick(["df8526", "ca2a14", "c69033", "da531d"]),
        )
for z in [1.382, 1.776]:
    b.box((0, 0.354, z), (2.11, 0.371, 0.068), wood)
for x in [-0.821, -0.5]:
    b.lathe(
        (x, -0.188, 0.977),
        Z,
        [(0, 0.126), (0.041, 0.146), (0.291, 0.145), (0.33, 0.11), (0.344, 0.123), (0.376, 0.118)],
        "b47330",
        14,
    )
    b.lathe((x, -0.188, 1.33), Z, [(0, 0.132), (0.055, 0.13), (0.066, 0.071)], "be2716", 14)
    b.lathe((x, -0.188, 1.094), Z, [(0, 0.151), (0.083, 0.151)], "e5c771", 14)
b.box((0.534, 0.012, 1.037), (0.827, 0.594, 0.113), iron, 0.025)
for x in [0.312, 0.745]:
    b.lathe(
        (x, 0.013, 1.074),
        Z,
        [
            (0, 0.156),
            (0.061, 0.139),
            (0.09, 0.165),
            (0.32, 0.174),
            (0.344, 0.187),
            (0.359, 0.188),
            (0.379, 0.163),
            (0.426, 0.049),
            (0.454, 0.039),
        ],
        silver,
        20,
    )
    b.tube(
        [
            (x - 0.16, 0.015, 1.237),
            (x - 0.201, 0.012, 1.406),
            (x - 0.12, 0.011, 1.548),
            (x + 0.071, 0.012, 1.57),
            (x + 0.183, 0.014, 1.452),
            (x + 0.161, 0.013, 1.24),
        ],
        0.016,
        iron,
        7,
    )
    b.tube([(x, -0.134, 1.202), (x, -0.23, 1.281), (x, -0.296, 1.42)], [0.068, 0.045, 0.021], silver, 8)
    b.lathe((x, 0, 1.083), Z, [(0, 0.164), (0.039, 0.161)], "f18a11", 12)
for j in range(7):
    x = -0.25 + j * 0.167
    b.lathe(
        (x, -0.424, 0.982),
        Z,
        [(0, 0.04), (0.113, 0.059), (0.131, 0.06), (0.13, 0.048), (0.124, 0.048)],
        "bc6530",
        8,
    )
    b.lathe((x, -0.424, 1.098), Z, [(0, 0.046), (0.011, 0.048)], "482311", 8)
# Shallow pitched corrugated roof
for i in range(18):
    x = (i - 8.5) * 0.13
    b.box(
        (x, 0, 2.194),
        (0.131, 1.394, 0.049),
        pick(["af3220", "9c291b", "bd4926"]),
        rot=Matrix.Rotation(0.102, 3, "X"),
    )
    b.box((x + 0.061, 0, 2.222), (0.022, 1.402, 0.031), "c54825", rot=Matrix.Rotation(0.102, 3, "X"))
b.box((0, -0.617, 1.982), (2.264, 0.088, 0.35), "ce6d26", 0.011)
b.finish(0.52, 0.17)

# Wooden handcart with two sizes of spoked wheels, fruit pyramids and hanging scale
b = Batch("Fruit", 1.37)
for s in [-1, 1]:
    for j in [-1, 1]:
        x = s * 0.693
        y = j * 0.476
        b.lathe(
            (x, y, 0.319),
            Y,
            [
                (-0.044, 0.296),
                (-0.029, 0.327),
                (0.029, 0.327),
                (0.044, 0.296),
                (0.039, 0.266),
                (-0.039, 0.266),
            ],
            "302927",
            20,
            True,
        )
        b.lathe((x, y, 0.319), Y, [(-0.067, 0.053), (0.073, 0.053)], silver, 10)
        for u, v in circle(12):
            beam(b, (x, y, 0.319), (x + u * 0.287, y, 0.319 + v * 0.287), 0.009, "906945", 4)
    beam(b, (s * 0.693, -0.565, 0.319), (s * 0.693, 0.564, 0.319), 0.027, iron)
    b.box((s * 0.693, 0, 0.534), (0.129, 0.098, 0.471), wood)
    b.box((0, 0.555 * s, 0.712), (2.13, 0.084, 0.186), "298382", 0.012)
    b.box((s * 1.008, 0, 0.713), (0.067, 1.166, 0.176), "0f6765", 0.013)
b.box((0, 0, 0.715), (2.111, 1.123, 0.116), wood, 0.019)
for i in range(5):
    x = (i - 2) * 0.391
    b.box((x, 0, 0.819), (0.368, 1.058, 0.121), pick(["a97746", "c28a52", "ac6d46"]))
    for j in (-1, 1):
        b.box((x, j * 0.506, 0.883), (0.366, 0.053, 0.139), "805330")
    pigment = ["c7341d", "eb8117", "92ae33", "fac331", "b82d14"][i]

    def fruit(dx, dy, z, r, decorated=False):
        # Shallow dimples, irregular lobes and a darker core at the stem.
        h = r * [0.91, 1, 0.84, 1.04, 0.96][i]
        rings = []
        for row, (height, radius) in enumerate(
            [(-0.93, 0.43), (-0.63, 0.8), (-0.04, 0.99), (0.61, 0.894), (0.98, 0.52), (0.83, 0.134)]
        ):
            rings.append(
                [
                    (dx + r * radius * u, dy + r * radius * v, z + h * (height + 0.036 * cos(5 * t)))
                    for t, (u, v) in enumerate(circle(9))
                ]
            )
        b.loft(rings, color(pigment, rand(0.71, 1.34)), shades=[0.49, 0.79, 0.96, 1, 1, 0.62])
        if decorated:
            direction = cos(31 * z + 81 * dy)
            tip = (dx + direction * 0.012, dy + 0.008, z + h * 1.32)
            beam(b, (dx, dy, z + h * 0.78), tip, 0.0047, "59442b", 4)
            leaf = V(tip) - V((0, 0, 0.009))
            side = 1 if direction > 0 else -1
            b.loft(
                [
                    [leaf, leaf + V((0.032 * side, 0.027, 0.008)), leaf + V((0.077 * side, 0.011, -0.009))],
                    [
                        leaf + V((0, -0.004, 0)),
                        leaf + V((0.034 * side, -0.022, 0.006)),
                        leaf + V((0.076 * side, 0.005, -0.009)),
                    ],
                ],
                "60812a",
                closed=False,
                cap=False,
            )

    for j in range(3):
        for k in range(7):
            dx = x + (j - 1) * 0.119 + rand(-0.009, 0.009)
            dy = (k - 3) * 0.13 + rand(-0.009, 0.009)
            r = rand(0.062, 0.074)
            fruit(dx, dy, 0.917 + rand(0, 0.019), r, (j + k + i) % 6 == 0)
            if j == 1 and k % 2 == 0:
                fruit(dx, dy, 1.038, 0.074, True)
for x in [-1, 1]:
    beam(b, (x, 0.43, 0.81), (x, 0.43, 2.074), 0.026, wood)
beam(b, (-1, 0.45, 2.065), (1, 0.45, 2.065), 0.025, wood)
for i in range(12):
    x = (i - 5.5) * 0.191
    col = "d96b19" if i % 2 else "ffe096"
    b.box((x, -0.071, 2.016), (0.192, 1.266, 0.038), col, rot=Matrix.Rotation(0.17, 3, "X"))
    b.box((x, -0.68, 1.833), (0.193, 0.027, 0.148), col)
    b.lathe((x, -0.68, 1.758), Y, [(-0.012, 0.093), (0.012, 0.093)], col, 8)
b.finish(0.71)

b = Batch("Utility", 0.84)
b.lathe((0, 0, 0), Z, [(0, 0.124), (0.18, 0.127), (0.21, 0.106), (3, 0.09), (6.48, 0.066)], "a3977e", 8)
for z in (1.413, 1.528, 2.041, 3.531, 4.72, 5.597, 6.157):
    b.lathe((0, 0, z), Z, [(0, 0.103), (0.067, 0.103)], iron, 8)
for z in [4.73, 5.631, 6.172]:
    b.box((0, 0, z), (1.026, 0.067, 0.073), iron)
    for x in [-0.451, -0.245, 0.197, 0.446]:
        b.lathe(
            (x, 0, z),
            Z,
            [(0, 0.022), (0.072, 0.022), (0.081, 0.046), (0.113, 0.03), (0.127, 0.046), (0.159, 0.031)],
            "c7b28f",
            6,
        )
b.box((0, -0.133, 2.194), (0.271, 0.196, 0.44), "797267", 0.021)
for j in range(5):
    b.box((0, -0.237, 2.068 + j * 0.043), (0.18, 0.018, 0.014), iron)
b.tube(
    [(0.067, -0.082, 2.432), (0.172, -0.083, 2.811), (0.177, 0.022, 3.409), (0.04, 0.052, 4.793)], 0.024, iron
)
b.tube([(0, 0, 3.59), (0, -0.753, 3.973), (0, -1.214, 3.938)], 0.034, iron)
b.box((0, -1.193, 3.918), (0.248, 0.459, 0.116), iron, 0.031)
b.box((0, -1.193, 3.854), (0.192, 0.387, 0.052), "f5ca77", 0.018)
b.finish(0.72, 0.16)

# Tower with ochre bands, projecting balconies, arched lantern and onion dome.
b = Batch("Minaret", 0.16)
limestone = "ffecc8"
ochre = "d59b4a"


def band(z, r, t, col):
    b.lathe((0, 0, z), Z, [(0, r - 0.1), (0.08, r), (t - 0.04, r), (t, r - 0.06)], col, 24)


def dome(z, r, mat):
    b.lathe(
        (0, 0, z),
        Z,
        [
            (r * h, r * w)
            for h, w in [
                (0, 0.777),
                (0.091, 0.861),
                (0.246, 0.975),
                (0.454, 1),
                (0.61, 0.96),
                (0.8, 0.84),
                (1.011, 0.601),
                (1.221, 0.294),
                (1.456, 0.067),
            ]
        ],
        mat,
        32,
    )
    for u, v in circle(16):
        b.tube(
            [
                (u * r * w, v * r * w, z + r * h)
                for h, w in [
                    (0, 0.778),
                    (0.246, 0.976),
                    (0.454, 1.01),
                    (0.61, 0.97),
                    (0.8, 0.85),
                    (1.011, 0.61),
                    (1.221, 0.3),
                    (1.456, 0.07),
                ]
            ],
            r * 0.009,
            ochre,
            4,
        )
    b.lathe(
        (0, 0, z + r * 1.409),
        Z,
        [
            (0, 0.169),
            (0.19, 0.244),
            (0.31, 0.19),
            (0.444, 0.12),
            (0.673, 0.201),
            (0.891, 0.099),
            (2.022, 0.032),
        ],
        "cea049",
        12,
    )


for j, (z, r, h) in enumerate([(0, 2.56, 11), (11, 2.039, 8.12), (19.12, 1.665, 6.11)]):
    b.lathe((0, 0, z), Z, [(0, r), (0.66, r), (h - 0.73, r * 0.92), (h, r * 0.92)], limestone, 16)
    for u, v in circle(16):
        beam(b, (u * r, v * r, z), (u * r * 0.92, v * r * 0.92, z + h), 0.086, ochre, 5)
    for i in (-0.242, 0.28, 0.58):
        band(z + i, r + 0.112, 0.218, ochre)
    band(z + h - 1.289, r, 0.211, ochre)
    band(z + h - 0.853, r + 0.261, 0.262, limestone)
    band(z + h - 0.661, r + 0.482, 0.277, ochre)
    band(z + h - 0.39, r + 0.74, 0.429, limestone)
    band(z + h + 0.839, r + 0.712, 0.137, ochre)
    for u, v in circle(32):
        beam(
            b,
            (u * (r + 0.61), v * (r + 0.61), z + h),
            (u * (r + 0.61), v * (r + 0.61), z + h + 0.948),
            0.068,
            limestone,
            5,
        )
for u, v in circle(8):
    beam(b, (u * 1.23, v * 1.23, 25.23), (u * 1.23, v * 1.23, 28.717), 0.223, limestone, 8)
    b.tube(
        [
            (
                1.231 * cos(atan2(v, u) + j * pi / 32),
                1.231 * sin(atan2(v, u) + j * pi / 32),
                27.61 + 0.73 * sin(j * pi / 8),
            )
            for j in range(9)
        ],
        0.146,
        ochre,
        6,
    )
band(28.39, 1.566, 0.483, ochre)
band(28.87, 1.677, 0.215, limestone)
dome(29.04, 1.702, limestone)
b.finish(0.68)
b = Batch("Dome", 0.23)
b.lathe((0, 0, 0), Z, [(0, 4.878), (9, 4.878), (12.3, 4.755)], limestone, 20)
for z in [9.3, 10.1, 12.085]:
    band(z, 5, 0.307, ochre)
dome(12.31, 5.808, limestone)
b.finish(0.59)
export("bazaar")
