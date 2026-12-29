"""MP 04 TA 2847. Pressed panels, soft top, running gear and driver station."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import os
from math import cos, pi, sin, sqrt

import bpy
from common import (
    ROOT,
    TAU,
    Batch,
    X,
    Y,
    circle,
    color,
    export,
    roundrect,
    start,
    verify,
)
from mathutils import Matrix

start()
green = "086047"
darkgreen = "043a31"
gold = "ffb509"
ochre = "dc780a"
silver = "d4d1bf"
black = "1c2021"
vinyl = "452d26"
cloth = "303033"
cream = "ffde88"
paint = Batch("Enamel", 0.88)
steel = Batch("Chrome", 1.4)
rub = Batch("Vinyl", 1.5)
canvas = Batch("Canvas", 1.35)
glass = Batch("Glass")
red = Batch("BrakeLens")
decal = Batch("Lettering", ao=False)
steer = Batch("Handlebar", 1.7)
fork = Batch("Fork")
head = Batch("Headlight")


def panel(batch, profile, c, n=4, shades=None, cap=True):
    # z, width, back, front, corner radius
    batch.loft(
        [[(x, y + (a + b) / 2, z) for x, y in roundrect(w, b - a, r, n)] for z, w, a, b, r in profile],
        c,
        shades=shades,
        cap=cap,
    )


def rail(batch, p, r, c, n=7):
    batch.tube(p, r, c, n)


def frame(batch, p, w, h, r, t, c, n=4):
    x, y, z = p
    batch.tube([(x + i, y, z + j) for i, j in roundrect(w, h, r, n)], t, c, 6, loop=True)


# Unibody, step and rear deck. The back narrows above the fender line.
rub.box((0, -0.16, 0.235), (1.12, 1.98, 0.114), "212020", 0.024)
panel(
    paint,
    [
        (0.24, 0.846, -1.22, 0.87, 0.15),
        (0.28, 0.866, -1.26, 0.90, 0.16),
        (0.355, 0.866, -1.26, 0.90, 0.16),
        (0.37, 0.86, -1.22, 0.88, 0.18),
    ],
    darkgreen,
)
paint.box((0, 0.235, 0.306), (1.248, 1.02, 0.123), green, 0.028)
rub.box((0, 0.15, 0.375), (1.18, 1.06, 0.027), black, 0.008)
# Leave the seat well hollow. Below the engine hatch, the pressed body
# skirts the wheels instead of spanning their hubs.
panel(
    paint,
    [
        (0.253, 1.139, -1.222, -1.056, 0.076),
        (0.3, 1.23, -1.285, -1.046, 0.10),
        (0.48, 1.292, -1.299, -1.048, 0.12),
        (0.78, 1.29, -1.285, -1.042, 0.119),
        (0.92, 1.275, -1.278, -1.043, 0.11),
        (0.95, 1.25, -1.255, -1.05, 0.096),
    ],
    green,
    5,
    [0.46, 0.74, 0.98, 1, 1, 0.74],
)
panel(
    paint,
    [
        (0.908, 1.289, -1.286, -1.033, 0.116),
        (0.92, 1.29, -1.286, -1.03, 0.116),
        (0.94, 1.286, -1.281, -1.03, 0.116),
        (0.966, 1.262, -1.264, -1.04, 0.108),
    ],
    gold,
    5,
)
panel(rub, [(0.958, 1.27, -1.274, -1.04, 0.107), (0.981, 1.266, -1.271, -1.044, 0.105)], black, 5)
for side in (-1, 1):
    arch = (
        [(-0.43, 0.268)]
        + [(-0.73 + 0.306 * cos(i * pi / 16), 0.222 + 0.306 * sin(i * pi / 16)) for i in range(17)]
        + [(-1.08, 0.27)]
    )
    for (y, z), (y2, z2) in zip(arch, arch[1:]):
        # Keep the top of the wheel arch below the passenger's thigh.
        cap = 0.535 if (y + y2) * 0.5 > -0.639 else 0.92
        pts = [(side * 0.641, y, z), (side * 0.641, y2, z2), (side * 0.641, y2, cap), (side * 0.641, y, cap)]
        paint.quad(pts if side < 0 else pts[::-1], green)
    paint.box((side * 0.608, -0.878, 0.931), (0.071, 0.51, 0.05), gold, 0.008)
    rub.box((side * 0.606, -0.878, 0.971), (0.069, 0.51, 0.025), black, 0.008)
    rub.box((side * 0.57, -0.89, 0.757), (0.029, 0.481, 0.39), vinyl, 0.01)
for side in (-1, 1):
    x = side * 0.621
    steel.box((x, 0.19, 0.27), (0.045, 1.07, 0.034), silver, 0.008)
    rub.box((x, 0.19, 0.348), (0.05, 1.07, 0.041), "292c2e", 0.006)
    for j in range(3):
        rail(
            steel,
            [(x + side * (j - 1) * 0.012, -0.327, 0.371), (x + side * (j - 1) * 0.012, 0.709, 0.371)],
            0.0035,
            "828177",
            5,
        )
    rail(
        steel,
        [
            (x, -0.38, 0.283),
            (x + side * 0.066, -0.30, 0.204),
            (x + side * 0.066, 0.48, 0.204),
            (x, 0.64, 0.29),
        ],
        0.018,
        silver,
    )
    # Sculpted wheel arch and genuine mechanical pieces below.
    p = [
        (side * 0.651, -0.73 + 0.305 * cos(i * pi / 16), 0.222 + 0.305 * sin(i * pi / 16)) for i in range(17)
    ]
    rail(paint, p, 0.042, darkgreen, 8)
    rail(steel, [(x + side * 0.034, y, z + 0.024) for x, y, z in p], 0.009, silver)
    rub.box((side * 0.544, -1.025, 0.191), (0.195, 0.025, 0.154), black, 0.008)
    for j in range(3):
        rub.box((side * 0.544, -1.042, 0.128 + j * 0.019), (0.18, 0.006, 0.006), "423d36")
    rail(
        steel,
        [
            (side * 0.61, -0.794, 0.565),
            (side * 0.61, -0.686, 0.58),
            (side * 0.61, -0.65, 0.625),
            (side * 0.61, -0.65, 0.79),
            (side * 0.61, -0.687, 0.83),
            (side * 0.61, -0.858, 0.85),
        ],
        0.016,
        silver,
    )
    rub.box((side * 0.61, -0.766, 0.836), (0.068, 0.224, 0.055), vinyl, 0.016)
    # High and low doorway bars with rolled-up privacy curtains.
    rail(steel, [(x, 0.157, 0.355), (x, 0.157, 1.48)], 0.0195, silver)
    rail(steel, [(x, -0.675, 0.945), (x, -0.675, 1.48)], 0.016, silver)
    rail(
        steel,
        [
            (x, 0.157, 0.72),
            (x - 0.072 * side, 0.215, 0.766),
            (x - 0.072 * side, 0.32, 0.766),
            (x, 0.405, 0.724),
        ],
        0.014,
        silver,
    )
    rail(
        canvas,
        [(side * 0.60, -0.681, 1.455), (side * 0.63, 0.11, 1.44), (side * 0.595, 0.716, 1.465)],
        0.058,
        cloth,
        12,
    )
    for y in (-0.31, 0.17, 0.59):
        canvas.lathe((side * 0.623, y, 1.448), Y, [(-0.015, 0.058), (0, 0.061), (0.016, 0.059)], "8e7350", 10)
    # Open body shell stays above the bench cushion.
    paint.box((side * 0.617, -0.687, 0.698), (0.063, 0.105, 0.474), green, 0.022)
    paint.box((side * 0.611, -0.688, 0.91), (0.068, 0.113, 0.034), gold, 0.007)
    rub.box((side * 0.565, -0.996, 1.13), (0.061, 0.14, 0.38), vinyl, 0.02)
# Serviceable exhaust with a single soot-black tip.
rail(steel, [(0.311, -0.806, 0.213), (0.311, -1.06, 0.161), (0.347, -1.264, 0.154)], 0.028, "675951", 10)
steel.lathe((0.347, -1.262, 0.154), (0, -1, 0), [(0, 0.031), (0.05, 0.031), (0.054, 0.025)], "938c7e", 12)
rub.lathe((0.347, -1.262, 0.154), (0, -1, 0), [(0.054, 0.024), (0.055, 0.023)], "100f0e", 12)
rub.tube([(-0.57, -0.73, 0.223), (0.57, -0.73, 0.223)], 0.056, black, 10)
rub.box((0, -0.845, 0.3), (0.49, 0.44, 0.305), "31302d", 0.045)

# Passenger bench, driver saddle, folded upholstery piping and partition.
for y, w, d, z in [(-0.648, 1.11, 0.50, 0.60), (0.12, 0.75, 0.39, 0.594)]:
    rub.box((0, y, z - 0.106), (w - 0.045, d - 0.05, 0.19), black, 0.04)
    rub.box((0, y, z), (w, d, 0.109), vinyl, 0.043)
    for i in range(9):
        rub.box(((i - 4) * w * 0.106, y, z + 0.051), (w * 0.103, d * 0.87, 0.022), "664538", 0.009)
    rail(rub, [(-w * 0.465, y + d * 0.5, z), (w * 0.465, y + d * 0.5, z)], 0.006, cream)
    rear = y - d * 0.5
    rub.box((0, rear, z + 0.222), (w, 0.139, 0.391), vinyl, 0.036, Matrix.Rotation(-0.09, 3, "X"))
    for i in range(10):
        rub.box(
            ((i - 4.5) * w * 0.092, rear + 0.072, z + 0.23),
            (w * 0.09, 0.043, 0.301),
            "704736",
            0.017,
            Matrix.Rotation(-0.09, 3, "X"),
        )
    rail(rub, [(-w * 0.435, rear, z + 0.417), (w * 0.435, rear, z + 0.417)], 0.006, "d49959")
rail(
    steel,
    [(-0.6, -0.084, 0.96), (-0.48, -0.084, 1.04), (0.48, -0.084, 1.04), (0.6, -0.084, 0.96)],
    0.017,
    silver,
)

# Front apron and a curved yellow cowl under the windscreen.
panel(
    paint,
    [
        (0.41, 1.03, 0.654, 1.112, 0.2),
        (0.426, 1.165, 0.655, 1.163, 0.224),
        (0.46, 1.22, 0.67, 1.193, 0.238),
        (0.72, 1.25, 0.689, 1.157, 0.22),
        (0.83, 1.254, 0.67, 1.131, 0.224),
        (0.887, 1.26, 0.665, 1.114, 0.222),
    ],
    green,
    6,
)
panel(
    paint,
    [
        (0.805, 1.267, 0.665, 1.151, 0.224),
        (0.828, 1.279, 0.651, 1.155, 0.229),
        (0.973, 1.269, 0.646, 1.098, 0.211),
        (1.0, 1.249, 0.645, 1.065, 0.21),
    ],
    gold,
    6,
)
panel(steel, [(0.798, 1.268, 0.66, 1.154, 0.225), (0.81, 1.268, 0.66, 1.154, 0.225)], silver)
for side in (-1, 1):
    x = side * 0.535
    steel.lathe(
        (x, 0.984, 0.663), (0.69 * side, 0.85, 0), [(0, 0.078), (0.085, 0.079), (0.093, 0.07)], silver, 16
    )
    paint.lathe(
        (x, 0.984, 0.663),
        (0.69 * side, 0.85, 0),
        [(0.087, 0.069), (0.107, 0.063), (0.118, 0.048)],
        "ff7908",
        16,
    )
    for z in [0.44, 0.48, 0.52, 0.56]:
        rub.box((x, 1.112, z), (0.077, 0.047, 0.015), black, 0.005)
    rail(
        steel,
        [
            (side * 0.59, 0.62, 0.25),
            (side * 0.645, 0.807, 0.228),
            (side * 0.59, 1.046, 0.23),
            (side * 0.32, 1.21, 0.26),
            (side * 0.21, 1.21, 0.331),
        ],
        0.021,
        silver,
    )
# single polished headlight and marker above the wheel
steel.lathe(
    (0, 1.133, 0.657),
    Y,
    [(0, 0.158), (0.052, 0.162), (0.095, 0.16), (0.112, 0.143), (0.11, 0.125)],
    silver,
    32,
)
rub.lathe((0, 1.234, 0.657), Y, [(0, 0.13), (0.016, 0.122)], black, 28)
head.lathe((0, 1.24, 0.657), Y, [(0, 0.119), (0.026, 0.113), (0.038, 0.073), (0.042, 0.006)], "fff1bb", 32)
for i in range(-4, 5):
    l = sqrt(0.118**2 - (i * 0.023) ** 2)
    rail(
        steel,
        [(i * 0.023, 1.262, 0.657 - l), (i * 0.023, 1.284, 0.657), (i * 0.023, 1.262, 0.657 + l)],
        0.0017,
        "989380",
        4,
    )
steel.box((0, 1.153, 0.886), (0.419, 0.032, 0.107), black, 0.01)
decal.label((0, 1.171, 0.886), (-0.411, 0, 0), (0, 0, 0.096), (0, 0, 1, 0.23))


# Split windscreen with deep gaskets, overhead fascia and wiper arms.
def screen(u, t):
    return (u * (0.592 - 0.024 * t), 1.093 - 0.255 * t - 0.19 * u * u, 0.995 + 0.515 * t - 0.019 * u * u)


for pane_start, end in [(-1, -0.015), (0.015, 1)]:
    for i in range(10):
        l = pane_start + (end - pane_start) * i / 10
        r = pane_start + (end - pane_start) * (i + 1) / 10
        glass.quad([screen(r, 0), screen(l, 0), screen(l, 1), screen(r, 1)], "a1c9b4")
for t in (0, 1):
    rail(rub, [screen(i / 12, t) for i in range(-12, 13)], 0.028, black, 10)
    rail(
        steel,
        [(x, y - 0.02, z + 0.019 * (1 - 2 * t)) for x, y, z in [screen(i / 12, t) for i in range(-12, 13)]],
        0.006,
        silver,
    )
for u in (-1, 0, 1):
    rail(rub, [screen(u, 0), screen(u, 1)], 0.033 if u else 0.017, black)
    rail(
        paint if u else steel,
        [(x, y + 0.016, z) for x, y, z in [screen(u, 0), screen(u, 1)]],
        0.035 if u else 0.011,
        gold if u else silver,
    )
for side in (-1, 1):
    p = [screen(u * side, t) for u, t in ((0.71, -0.02), (0.56, 0.16), (0.33, 0.22))]
    rail(rub, [(x, y + 0.039, z) for x, y, z in p], 0.006, black)
    rail(
        rub,
        [
            (x, y + 0.036, z)
            for x, y, z in [
                screen(side * 0.058, 0.285),
                screen(side * 0.376, 0.218),
                screen(side * 0.663, 0.122),
            ]
        ],
        0.011,
        black,
    )
    # Adjustable rear-view mirrors
    rail(
        steel,
        [(side * 0.588, 0.694, 1.184), (side * 0.728, 0.671, 1.262), (side * 0.747, 0.656, 1.319)],
        0.009,
        silver,
    )
    rub.box(
        (side * 0.75, 0.652, 1.344),
        (0.161, 0.051, 0.123),
        black,
        0.021,
        Matrix.Rotation(-side * 0.32, 3, "Z"),
    )
    steel.box(
        (side * 0.742, 0.626, 1.344),
        (0.143, 0.012, 0.104),
        "b9cace",
        0.005,
        Matrix.Rotation(-side * 0.32, 3, "Z"),
    )
    rail(
        paint,
        [(side * 0.606, 0.658, 0.889), (side * 0.603, 0.71, 1.128), (side * 0.591, 0.587, 1.492)],
        0.036,
        gold,
    )
    rail(
        rub,
        [(side * 0.565, 0.655, 0.928), (side * 0.563, 0.708, 1.13), (side * 0.55, 0.586, 1.492)],
        0.016,
        black,
    )
# Meter recess and dashboard. The live meter and speed dial are canvas UVs in game.
rub.box((0, 0.747, 0.873), (1.132, 0.256, 0.133), "2d2b2b", 0.041)
rub.box((0, 0.76, 0.948), (1.095, 0.228, 0.027), "393733", 0.012)
for side in (-1, 1):
    rub.box((side * 0.356, 0.612, 0.791), (0.295, 0.069, 0.138), "211f1f", 0.018)
    for i in range(4):
        rail(
            steel,
            [(side * 0.35 - 0.111, 0.576, 0.76 + 0.021 * i), (side * 0.35 + 0.111, 0.576, 0.76 + 0.021 * i)],
            0.0035,
            "585449",
            5,
        )
rail(steel, [(0, 0.772, 0.401), (0, 0.619, 0.764), (0, 0.537, 0.857)], 0.045, "736a5d")
rub.box((0.365, 0.679, 0.985), (0.234, 0.153, 0.176), "151b1b", 0.018)
paint.box((0.365, 0.598, 0.985), (0.223, 0.021, 0.142), "cc9c40", 0.009)
rub.box((0.365, 0.584, 0.996), (0.206, 0.016, 0.113), "171c1d", 0.006)
for x in (0.306, 0.365, 0.424):
    steel.box((x, 0.576, 0.933), (0.033, 0.019, 0.014), "c39b67", 0.004)
# Instrument pod tilts up towards the driver.
pod = (0, 0.602, 0.923)
axis = (0, -0.72, 0.69)
rub.lathe(pod, axis, [(-0.07, 0.082), (0, 0.102), (0.015, 0.103)], black, 32)
steel.lathe(pod, axis, [(0.014, 0.104), (0.018, 0.106), (0.024, 0.099)], silver, 32)
rub.lathe(pod, axis, [(0.022, 0.096), (0.025, 0.095)], "191c1b", 32)
rail(
    steer,
    [
        (-0.255, 0.446, 0.822),
        (-0.18, 0.47, 0.842),
        (-0.10, 0.52, 0.855),
        (0, 0.54, 0.846),
        (0.10, 0.52, 0.855),
        (0.18, 0.47, 0.842),
        (0.255, 0.446, 0.822),
    ],
    0.017,
    silver,
    10,
)
for side in (-1, 1):
    ax = (side, -0.29, 0)
    grip = (side * 0.227, 0.452, 0.824)
    steer.lathe(
        grip, ax, [(-0.019, 0.033), (0, 0.031), (0.128, 0.025), (0.142, 0.03), (0.153, 0.026)], black, 14
    )
    for j in range(8):
        f = j * 0.014
        steer.lathe(grip, ax, [(f, 0.029), (f + 0.004, 0.03), (f + 0.006, 0.028)], "38342f", 10)
    steer.box((side * 0.186, 0.468, 0.846), (0.084, 0.089, 0.078), "292826", 0.013)
    steer.box((side * 0.184, 0.421, 0.86), (0.047, 0.02, 0.02), "c63319" if side < 0 else gold, 0.004)
    rail(
        steer,
        [(side * 0.207, 0.501, 0.841), (side * 0.246, 0.54, 0.864), (side * 0.372, 0.502, 0.837)],
        0.0075,
        silver,
    )
    steer.oval((side * 0.372, 0.502, 0.837), (0.013, 0.011, 0.012), silver, 8, 4)
# A small marigold string along the windshield pillar.
for i in range(16):
    x, y, z = screen(-0.948, i / 16)
    rub.oval(
        (x + 0.019, y - 0.049, z),
        (0.023, 0.023, 0.021),
        ["da5009", "ffba12", "e64606", "fff3bb"][i % 4],
        7,
        4,
    )

# Canvas hood. Crown is higher on the bows. Rolled seams follow its contour.
rings = []
for j, (z, w, back, front, r) in enumerate(
    [
        (1.463, 1.277, -1.239, 0.832, 0.159),
        (1.5, 1.301, -1.265, 0.866, 0.174),
        (1.56, 1.292, -1.264, 0.854, 0.18),
        (1.627, 1.244, -1.232, 0.811, 0.212),
        (1.685, 1.114, -1.153, 0.746, 0.235),
        (1.705, 0.974, -1.083, 0.681, 0.255),
    ]
):
    ring = []
    for i, (x, y) in enumerate(roundrect(w, front - back, r, 6)):
        ring.append((x, y + (front + back) / 2, z + 0.005 * sin(i * 2.32 + j * 0.72)))
    rings.append(ring)
roof = canvas.loft(rings, cloth, shades=[0.55, 0.8, 1, 0.93, 1, 1], cap=False)
canvas.face(roof[-1])
# A hollow canopy lets the driver look up through the top of the windshield.
# Sewn headliner, metal hoops, brass rivets and cords.
for j in range(8):
    y = -1.231 + 0.252 * j
    bow = [
        (-0.608, y, 1.493),
        (-0.564, y, 1.579),
        (-0.418, y, 1.626),
        (0, y, 1.638),
        (0.418, y, 1.626),
        (0.564, y, 1.579),
        (0.608, y, 1.493),
    ]
    if j % 2:
        rail(rub, bow, 0.012, "221b1a")
        rail(steel, [(x, y, z - 0.015) for x, y, z in bow], 0.004, "917459", 5)
    else:
        rail(canvas, bow, 0.009, "1f1d21")
    for side in (-1, 1):
        steel.oval((0.582 * side, y, 1.529), (0.013, 0.014, 0.013), "b09869", 7, 4)
    if j == 7:
        continue
    canvas.loft(
        [[(x, y + t, z + 0.007 - 0.009 * sin(t * pi / 0.252)) for x, y, z in bow] for t in (0, 0.124, 0.252)],
        "3c332e",
        closed=False,
        cap=False,
    )
# Inner trim at the windscreen lip
rail(
    rub,
    [(x, y - 0.019, z + 0.008) for x, y, z in [screen(i / 12, 1) for i in range(-12, 13)]],
    0.014,
    "231f1b",
)
rail(
    canvas,
    [(x, y - 0.045, z + 0.034) for x, y, z in [screen(i / 12, 1) for i in range(-12, 13)]],
    0.016,
    "7a573b",
)
for i in (2, 4):
    canvas.tube(rings[i], 0.006, "514e4a", 6, loop=True)
for y in (-0.87, -0.28, 0.34):
    rail(
        canvas,
        [
            (-0.635, y, 1.565),
            (-0.605, y, 1.646),
            (-0.516, y, 1.697),
            (0, y, 1.71),
            (0.516, y, 1.697),
            (0.605, y, 1.646),
            (0.635, y, 1.565),
        ],
        0.006,
        "474649",
    )
panel(
    paint,
    [
        (1.458, 1.29, -1.255, 0.845, 0.159),
        (1.472, 1.31, -1.27, 0.877, 0.174),
        (1.546, 1.31, -1.277, 0.877, 0.17),
        (1.556, 1.301, -1.27, 0.874, 0.17),
    ],
    gold,
    6,
    cap=False,
)
panel(
    steel, [(1.451, 1.288, -1.249, 0.839, 0.166), (1.463, 1.292, -1.259, 0.845, 0.166)], silver, 6, cap=False
)


# Back curtain with a real window opening and longitudinal fabric creases
def curtain(u, t):
    wave = 0.011 * sin(u * 34 + t * 3.1) + 0.004 * sin(91 * u - 2 * t)
    return (0.591 * u, -1.26 + 0.037 * u**8 + 0.025 * t + wave * sin(pi * t), 0.966 + 0.512 * t)


for left, right, bot, top in [
    (-1, 1, 0, 0.315),
    (-1, 1, 0.843, 1),
    (-1, -0.601, 0.315, 0.843),
    (0.601, 1, 0.315, 0.843),
]:
    canvas.loft(
        [
            [curtain(left + (right - left) * i / 28, bot + (top - bot) * j / 5) for i in range(29)]
            for j in range(6)
        ],
        cloth,
        cap=False,
        closed=False,
        shades=[0.66, 0.87, 1, 0.93, 0.9, 0.71],
    )
glass.label((0, -1.24, 1.265), (0.737, 0, 0), (0, 0.014, 0.288), tint="a5a295")
frame(rub, (0, -1.254, 1.263), 0.751, 0.292, 0.072, 0.023, "151618")
frame(steel, (0, -1.276, 1.263), 0.757, 0.297, 0.073, 0.005, "c6b195")
frame(canvas, (0, -1.266, 1.263), 0.812, 0.35, 0.072, 0.004, "9c8462")
for side in (-1, 1):
    # Pleated curtain around rear corner.
    rings = []
    for j in range(9):
        t = j / 8
        pts = []
        for i in range(27):
            a = min(1, i / 6) * pi / 2
            x = 0.502 + 0.128 * sin(a) + 0.012 * sin(34 * i / 26 + 3 * t) * sin(pi * t)
            y = -1.127 - 0.127 * cos(a) + max(0, (i - 6) / 20) * 0.475 + 0.017 * t
            pts.append((x * side, y, 0.972 + 0.526 * t))
        rings.append(pts if side == 1 else list(reversed(pts)))
    canvas.loft(rings, cloth, cap=False, closed=False)
    rail(
        canvas,
        [(side * 0.634, -0.655, 0.957), (side * 0.638, -0.678, 1.171), (side * 0.624, -0.664, 1.493)],
        0.018,
        "16181b",
    )
    for z in (1, 1.45):
        rail(canvas, [(side * 0.639, -1.128, z), (side * 0.645, -0.648, z)], 0.005, "a58a60")
    for i in range(7):
        steel.oval((side * 0.646, -0.674 - i * 0.073, 0.991), (0.008, 0.011, 0.011), silver, 6, 4)
for i in range(13):
    steel.oval(((i - 6) * 0.086, -1.271, 0.988), (0.009, 0.006, 0.009), "a89777", 6, 4)
# Rear engine hatch, bumper guards and lamps
paint.box((0, -1.294, 0.645), (0.85, 0.049, 0.459), darkgreen, 0.021)
paint.box((0, -1.316, 0.651), (0.818, 0.022, 0.437), green, 0.01)
frame(steel, (0, -1.33, 0.65), 0.833, 0.445, 0.028, 0.005, "bb9754")
for j in range(5):
    for side in (-1, 1):
        x = side * 0.19
        rub.box((x, -1.331, 0.626 - j * 0.033), (0.325, 0.018, 0.018), "172922", 0.006)
        paint.box((x, -1.343, 0.635 - j * 0.033), (0.323, 0.023, 0.012), "388063", 0.005)
for side in (-1, 1):
    x = side * 0.495
    steel.box((x, -1.298, 0.667), (0.137, 0.068, 0.337), silver, 0.021)
    rub.box((x, -1.328, 0.667), (0.125, 0.057, 0.314), black, 0.017)
    for i, (h, z, mat, col) in enumerate(
        [(0.085, 0.76, paint, "ff7b11"), (0.113, 0.647, red, "d7190f"), (0.049, 0.559, paint, "f0d6ad")]
    ):
        mat.box((x, -1.358, z), (0.101, 0.041, h), col, 0.012)
        for j in (-1, 0, 1):
            mat.box((x, -1.38, z + j * h * 0.2), (0.09, 0.006, 0.003), color(col, 0.69))
    for z in (0.444, 0.854):
        steel.oval((side * 0.376, -1.337, z), (0.008, 0.006, 0.008), silver, 8, 4)
    rail(
        steel,
        [
            (side * 0.532, -1.286, 0.188),
            (side * 0.532, -1.401, 0.25),
            (side * 0.532, -1.404, 0.445),
            (side * 0.532, -1.291, 0.483),
        ],
        0.016,
        silver,
    )
    paint.box((side * 0.363, -1.331, 0.327), (0.147, 0.016, 0.062), "b71912", 0.007)
for z in (0.259, 0.391):
    rail(
        steel,
        [
            (-0.632, -1.031, z),
            (-0.656, -1.237, z),
            (-0.596, -1.342, z),
            (-0.47, -1.383, z),
            (0.47, -1.383, z),
            (0.596, -1.342, z),
            (0.656, -1.237, z),
            (0.632, -1.031, z),
        ],
        0.023,
        silver,
        10,
    )
rub.box((0, -1.386, 0.329), (0.482, 0.034, 0.137), black, 0.011)
decal.label((0, -1.405, 0.329), (0.468, 0, 0), (0, 0, 0.117), (0, 0, 1, 0.23))
decal.label((0, -1.33, 0.765), (0.76, 0, 0), (0, 0, 0.169), (0, 0.234, 1, 0.472))
decal.label((0, -1.279, 1.051), (0.708, 0, 0), (0, 0, 0.096), (0, 0.478, 1, 0.624))
for side in (-1, 1):
    decal.label((side * 0.497, -1.275, 1.261), (0.145, 0, 0), (0, 0, 0.311), (0, 0.629, 0.195, 1))
    decal.label((side * 0.65, -0.90, 1.218), (0, side * 0.391, 0), (0, 0, 0.303), (0.203, 0.63, 0.843, 1))

# Moving front fork and pressed mudguard.
rail(fork, [(0, 0.973, 0.567), (0, 0.957, 0.443)], 0.044, black)
for side in (-1, 1):
    rail(
        fork,
        [(side * 0.109, 0.97, 0.22), (side * 0.103, 0.946, 0.407), (side * 0.062, 0.928, 0.541)],
        0.022,
        silver,
    )
fork.loft(
    [
        [
            (
                (i - 4) * 0.031,
                0.97 + 0.293 * cos(j * 2.5 / 18),
                0.223 + 0.292 * sin(j * 2.5 / 18) - 0.034 * ((i - 4) / 4) ** 2,
            )
            for i in range(9)
        ]
        for j in range(19)
    ],
    green,
    cap=False,
    closed=False,
)
for side in (-1, 1):
    rail(
        fork,
        [
            (side * 0.124, 0.97 + 0.293 * cos(j * 2.5 / 18), 0.19 + 0.292 * sin(j * 2.5 / 18))
            for j in range(19)
        ],
        0.009,
        silver,
    )
w = Batch("Wheel", 1.7, ao=False)
w.lathe(
    (0, 0, 0),
    X,
    [
        (-0.068, 0.13),
        (-0.076, 0.163),
        (-0.072, 0.197),
        (-0.052, 0.217),
        (-0.029, 0.223),
        (0.029, 0.223),
        (0.052, 0.217),
        (0.072, 0.197),
        (0.076, 0.163),
        (0.068, 0.13),
    ],
    "202020",
    36,
    True,
)
for side in (-1, 1):
    axis = (side, 0, 0)
    w.lathe(
        (0, 0, 0),
        axis,
        [
            (0, 0.13),
            (0.054, 0.137),
            (0.071, 0.133),
            (0.074, 0.124),
            (0.041, 0.115),
            (0.053, 0.093),
            (0.071, 0.075),
            (0.077, 0.035),
        ],
        "aaa899",
        28,
    )
    w.lathe((0, 0, 0), axis, [(0.076, 0.041), (0.086, 0.035), (0.09, 0.021)], "504d42", 12)
    w.lathe((0, 0, 0), axis, [(0.073, 0.174), (0.078, 0.177), (0.073, 0.181)], "373531", 32)
    for x, y in circle(6):
        w.lathe((0, x * 0.094, y * 0.094), axis, [(0.048, 0.017), (0.06, 0.014)], black, 8)
        w.lathe((0, x * 0.053, y * 0.053), axis, [(0.071, 0.01), (0.081, 0.009)], silver, 6)
for i in range(32):
    t = TAU * i / 32
    for side in (-1, 1):
        w.box(
            (side * 0.033, 0.22 * cos(t), 0.22 * sin(t)),
            (0.062, 0.006, 0.012),
            "383733",
            rot=Matrix.Rotation(t, 3, "X") @ Matrix.Rotation(side * 0.32, 3, "Y"),
        )
for mat, r, m in [
    (paint, 0.324, 0.34),
    (rub, 0.67, 0.01),
    (steel, 0.23, 0.87),
    (canvas, 0.91, 0),
    (steer, 0.46, 0.34),
    (red, 0.2, 0.21),
    (head, 0.2, 0.15),
    (fork, 0.35, 0.41),
    (decal, 0.45, 0.15),
]:
    mat.finish(r, m)
glass.finish(0.18, 0.22, True)
wheel = w.finish(0.61, 0.16)
export("auto")
if os.environ.get("PROOFS") == "1":
    nt = bpy.data.materials["Lettering"].node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(str(ROOT / "public/assets/lettering.webp"))
    shader = nt.nodes.get("Principled BSDF")
    nt.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], shader.inputs["Alpha"])
    # The game attaches three instances to the Rapier wheel centres.
    for i, (x, y) in enumerate([(0, 0.97), (-0.551, -0.73), (0.551, -0.73)]):
        obj = wheel if i == 0 else wheel.copy()
        if i:
            bpy.context.collection.objects.link(obj)
        obj.location = (x, y, 0.223)
    verify(
        [
            ("auto-" + str(i), (5 * sin(a), -5 * cos(a), 2.02), (0, 0, 0.853), None, 1)
            for i, a in enumerate([0.52, 1.57, 2.59, 3.66, 4.712, 5.76])
        ]
    )
