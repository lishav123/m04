"""A weighted 15-bone kurta-clad adult. Model forward is -Y (+Z in glTF).
One 1.24 m stride, exact planted-ankle intervals, three 30 Hz baked actions.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import json
from math import acos, atan2, cos, exp, pi, sin, sqrt

import bpy
from common import ROOT, TAU, Batch, V, X, Y, Z, circle, color, export, start, verify
from mathutils import Matrix, Quaternion

start()
H, K, A = 0.921, 0.512, 0.108
shoulder, elbow, wrist = 1.382, 1.081, 0.832
skin = "ad6b48"
dark = "79432f"
hair = "271d1b"
layers = {
    name: Batch(name, 2.2, False)
    for name in (
        "Face",
        "Hair",
        "Kurta",
        "Trousers",
        "Scarf",
        "Shoes",
        "Details",
        "Topi",
        "Spectacles",
        "Moustache",
        "Edging",
    )
}
face, cap, shirt, pants, scarf, boots, trim, topi, specs, stache, edging = layers.values()
sides = [(-1, "R"), (1, "L")]


def sat(v):
    return min(1, max(0, v))


def blend(a, b, t):
    return {a: 1 - sat(t), b: sat(t)}


def sleeve(p):
    z = p[2]
    if z < elbow + 0.043:
        return blend("Forearm" + suffix, "Arm" + suffix, (z - elbow + 0.043) / 0.086)
    return {"Arm" + suffix: 1}


def body(p):
    x, y, z = p
    if z < 0.935:
        left = sat(0.5 + x * 9.5)
        influence = 0.99 * sat((0.932 - z) / 0.178)
        return {"ThighL": left * influence, "ThighR": (1 - left) * influence, "Hips": 1 - influence}
    return blend("Hips", "Spine", (z - 0.95) / 0.265)


def profile(layer, rings, c, n=16, pleat=0, shades=None):
    rows = []
    for j, (z, x, y, w, d) in enumerate(rings):
        pts = []
        for i, (u, v) in enumerate(circle(n)):
            wave = pleat * (0.64 * sin(TAU * 6 * i / n + j * 0.6) + 0.28 * cos(TAU * 4 * i / n - j * 0.29))
            pts.append((x + u * (w + wave), y + v * (d + wave), z + wave * 0.37))
        rows.append(pts)
    layer.loft(rows, c, shades=shades)


for s, suffix in sides:
    x = s * 0.092
    boots.weight = {"Foot" + suffix: 1}
    # Leather jutti, rounded upturned toe, contrasting welt and heel
    for z, h, col in [(0.001, 0.023, "39251b"), (0.024, 0.011, "93653c")]:
        boots.loft(
            [
                [(x + u * (0.061 - 0.009 * v), -0.054 + 0.136 * v, z + t) for u, v in circle(14)]
                for t in [0, h]
            ],
            col,
        )
    boots.loft(
        [
            [(x + u * w * (1 - 0.11 * v), cy + d * v, z + lift * (-v)) for u, v in circle(14)]
            for z, w, cy, d, lift in [
                (0.03, 0.062, -0.054, 0.136, 0),
                (0.046, 0.064, -0.055, 0.135, 0.001),
                (0.077, 0.058, -0.048, 0.127, -0.007),
                (0.107, 0.05, -0.004, 0.071, -0.006),
                (0.128, 0.044, 0.007, 0.056, 0),
            ]
        ],
        "513329",
        shades=[0.4, 0.96, 1, 0.95, 0.47],
    )
    boots.tube(
        [(x + 0.048 * u, -0.102 + 0.017 * u * u, 0.076 - 0.012 * u * u) for u in [-1, -0.5, 0, 0.5, 1]],
        0.0035,
        "c68548",
        5,
    )
    pants.weight = lambda p: blend("Shin" + suffix, "Thigh" + suffix, (p[2] - K + 0.079) / 0.158)
    profile(
        pants,
        [
            (0.092, x, 0.01, 0.051, 0.057),
            (0.104, x, 0.004, 0.063, 0.069),
            (0.129, x, -0.006, 0.062, 0.075),
            (0.151, x, 0.001, 0.053, 0.062),
            (0.173, x, 0.005, 0.062, 0.073),
            (0.197, x, 0.004, 0.058, 0.061),
            (0.25, x, 0.007, 0.059, 0.067),
            (0.366, x, 0.01, 0.077, 0.081),
            (0.441, x, -0.002, 0.069, 0.075),
            (0.484, x, 0.004, 0.071, 0.083),
            (0.51, x, -0.009, 0.073, 0.08),
            (0.54, x, -0.004, 0.071, 0.08),
            (0.56, x, 0.002, 0.079, 0.091),
            (0.63, x, 0, 0.087, 0.095),
            (0.696, x, 0.002, 0.084, 0.088),
            (0.736, x, 0.004, 0.068, 0.068),
            (0.764, x, 0, 0.052, 0.054),
        ],
        "fffcf5",
        12,
        0.005,
        [0.63, 0.83, 0.91, 0.49, 0.89, 0.67, 0.88, 1, 0.83, 0.91, 0.88, 0.78, 0.95, 1, 0.76, 0.61, 0.41],
    )
    # Skin passes under the cuff. One continuous profile through the elbow.
    face.weight = lambda p: (
        blend("Hand" + suffix, "Forearm" + suffix, (p[2] - wrist + 0.024) / 0.052) if p[2] < 1 else sleeve(p)
    )
    profile(
        face,
        [
            (0.792, s * 0.27, -0.02, 0.029, 0.021),
            (0.831, s * 0.27, -0.015, 0.028, 0.021),
            (0.875, s * 0.268, -0.014, 0.03, 0.024),
            (0.925, s * 0.265, -0.007, 0.035, 0.032),
            (0.984, s * 0.261, -0.004, 0.044, 0.04),
            (1.022, s * 0.259, 0, 0.046, 0.042),
            (1.055, s * 0.257, 0.001, 0.043, 0.041),
            (1.081, s * 0.256, 0.004, 0.046, 0.045),
            (1.104, s * 0.251, 0.002, 0.044, 0.043),
            (1.135, s * 0.248, 0, 0.047, 0.042),
            (1.215, s * 0.239, 0, 0.051, 0.047),
        ],
        skin,
        18,
        0,
        [0.77, 0.92, 1, 1, 0.99, 0.95, 0.93, 0.91, 0.79, 0.66, 0.57],
    )
    face.weight = {"Hand" + suffix: 1}
    profile(
        face,
        [
            (0.746, s * 0.271, -0.025, 0.032, 0.014),
            (0.77, s * 0.269, -0.023, 0.041, 0.02),
            (0.797, s * 0.27, -0.021, 0.037, 0.022),
            (0.827, s * 0.27, -0.015, 0.029, 0.021),
            (0.843, s * 0.27, -0.014, 0.026, 0.019),
        ],
        skin,
        18,
        0,
        [0.89, 0.95, 1, 0.95, 0.77],
    )
    for j in range(4):
        dx = (j - 1.5) * 0.018
        length = [0.073, 0.081, 0.075, 0.06][j]
        face.tube(
            [
                (s * (0.27 + dx), -0.024, 0.764),
                (s * (0.27 + dx * 1.08), -0.028, 0.736),
                (s * (0.27 + dx * 1.18), -0.022, 0.754 - length * 0.7),
                (s * (0.27 + dx * 1.24), -0.017, 0.754 - length),
                (s * (0.27 + dx * 1.24), -0.016, 0.749 - length),
            ],
            [0.011, 0.009, 0.008, 0.007, 0.004],
            skin,
            9,
        )
    face.tube(
        [
            (s * 0.249, -0.021, 0.803),
            (s * 0.231, -0.037, 0.787),
            (s * 0.217, -0.041, 0.764),
            (s * 0.207, -0.032, 0.749),
            (s * 0.204, -0.032, 0.746),
        ],
        [0.019, 0.016, 0.013, 0.01, 0.007],
        skin,
        10,
    )
    # The rolled cuff rides the upper arm. Bending it across the elbow
    # collapses the rim when the passenger lifts his hand to hail the auto.
    shirt.weight = {"Arm" + suffix: 1}
    profile(
        shirt,
        [
            (1.101, s * 0.251, 0.003, 0.047, 0.05),
            (1.101, s * 0.251, 0.003, 0.063, 0.064),
            (1.106, s * 0.251, 0.003, 0.066, 0.067),
            (1.114, s * 0.25, 0.002, 0.066, 0.067),
            (1.117, s * 0.25, 0.002, 0.064, 0.065),
            (1.141, s * 0.248, 0, 0.065, 0.066),
            (1.148, s * 0.248, 0, 0.068, 0.069),
            (1.152, s * 0.248, 0, 0.063, 0.063),
            (1.156, s * 0.248, 0.002, 0.059, 0.061),
            (1.171, s * 0.247, 0.003, 0.069, 0.073),
            (1.192, s * 0.244, 0.001, 0.062, 0.067),
            (1.227, s * 0.241, 0, 0.069, 0.078),
            (1.279, s * 0.235, 0, 0.064, 0.07),
            (1.354, s * 0.212, 0, 0.077, 0.086),
            (1.403, s * 0.201, 0, 0.072, 0.078),
            (1.435, s * 0.187, 0, 0.05, 0.058),
            (1.448, s * 0.169, 0, 0.017, 0.025),
        ],
        "fffefa",
        16,
        0.0026,
        [0.35, 0.66, 0.99, 1, 0.83, 1, 1, 0.76, 0.52, 0.96, 0.87, 1, 0.91, 1, 1, 0.88, 0.68],
    )
    trim.weight = {"Forearm" + suffix: 1}
    trim.lathe(
        (s * 0.269, -0.015, 0.86), Z, [(0, 0.031), (0.012, 0.032)], "b47929" if s < 0 else "693e28", 12
    )
    if s > 0:
        trim.oval((s * 0.284, -0.044, 0.864), (0.016, 0.008, 0.016), "cbb775", 8, 4)

# Relaxed tunic with visible folds, layered collar, stitched placket and pocket.
shirt.weight = body
profile(
    shirt,
    [
        (0.682, 0, 0, 0.234, 0.154),
        (0.694, 0, 0, 0.237, 0.155),
        (0.717, 0, 0.002, 0.232, 0.159),
        (0.805, 0, 0.006, 0.221, 0.148),
        (0.909, 0, 0.006, 0.197, 0.13),
        (0.997, 0, 0.001, 0.171, 0.119),
        (1.026, 0, -0.005, 0.174, 0.12),
        (1.052, 0, -0.003, 0.16, 0.117),
        (1.087, 0, -0.003, 0.161, 0.116),
        (1.105, 0, -0.002, 0.167, 0.122),
        (1.141, 0, -0.002, 0.166, 0.116),
        (1.237, 0, -0.004, 0.176, 0.124),
        (1.307, 0, -0.008, 0.193, 0.127),
        (1.37, 0, 0.001, 0.217, 0.126),
        (1.416, 0, 0.004, 0.217, 0.111),
        (1.442, 0, 0.007, 0.189, 0.102),
        (1.466, 0, 0.005, 0.115, 0.086),
        (1.474, 0, 0, 0.067, 0.069),
    ],
    "fffcf5",
    24,
    0.006,
    [0.86, 0.99, 0.98, 0.92, 1, 0.87, 0.99, 0.78, 0.91, 1, 0.89, 0.94, 0.96, 0.85, 0.96, 0.84, 0.65, 0.51],
)
trim.weight = body
trim.tube(
    [(0, -0.134, 1.23), (0, -0.142, 1.317), (0, -0.13, 1.376), (0, -0.102, 1.43), (0, -0.083, 1.465)],
    0.009,
    "ab7542",
    6,
)
for y, z in [(-0.144, 1.249), (-0.151, 1.316), (-0.135, 1.381), (-0.105, 1.437)]:
    trim.lathe((0, y, z), (0, -1, 0), [(0, 0.006), (0.006, 0.006)], "f7ce74", 8)
shirt.box((0.102, -0.115, 1.284), (0.083, 0.011, 0.084), "e3dccb", 0.004)
shirt.box((0.102, -0.121, 1.325), (0.088, 0.009, 0.015), "fffcf4", 0.003)
shirt.weight = {"Spine": 1}
profile(
    shirt,
    [(1.427, 0, 0.002, 0.099, 0.088), (1.463, 0, 0, 0.082, 0.075), (1.489, 0, 0.002, 0.078, 0.073)],
    "f9eacc",
    18,
)

# Cotton scarf loops behind the neck, two asymmetrical pleated tails.
edging.weight = scarf.weight = body
for s, _ in sides:
    bottom = 0.796 if s < 0 else 1.017
    rows = []
    for j in range(13):
        t = j / 12
        z = bottom + (1.424 - bottom) * t
        cx = s * (0.102 + 0.027 * sin(t * 4.1 + 0.65) + 0.011 * (1 - t))
        y = -0.151 - 0.023 * (1 - t) ** 3 + 0.009 * sin(2.5 * t)
        rows.append(
            [
                (cx + u * 0.051, y + 0.006 * sin(u * 7 + j * 0.13) + 0.004 * cos(u * 3), z + 0.013 * u * s)
                for u in [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]
            ]
        )
    for y, z, cx in [
        (-0.122, 1.458, 0.109),
        (-0.068, 1.478, 0.113),
        (-0.008, 1.479, 0.116),
        (0.073, 1.464, 0.093),
        (0.127, 1.433, 0.074),
        (0.151, 1.388, 0.060),
        (0.149, 1.349, 0.047),
    ]:
        rows.append(
            [
                (cx * s + u * 0.051, y + 0.005 * sin(6 * u), z + 0.011 * cos(8 * u))
                for u in [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1]
            ]
        )
    scarf.loft(rows, lambda j, i, p: color("fffbf0", 0.6 if i in (2, 6) else 1), cap=False, closed=False)
    for i in (0, 8):
        edging.tube([row[i] for row in rows], 0.0023, "e8bc6e", 4)
    for i, p in enumerate(rows[0]):
        scarf.tube([p, V(p) + V((0.004 * sin(i), 0.002, -0.044 + 0.012 * cos(i * 6.7)))], 0.0035, "f7eddf", 5)
    for j in (0, 1):
        edging.tube(rows[j], 0.003, "eeba62", 4)

# Head. Cross sections shape the jaw, cheekbones, brow and cranium.
face.weight = lambda p: blend("Spine", "Head", (p[2] - 1.455) / 0.058)
profile(
    face,
    [(1.417, 0, 0.009, 0.062, 0.059), (1.482, 0, 0.011, 0.057, 0.056), (1.557, 0, 0.006, 0.06, 0.062)],
    skin,
    14,
    0,
    [0.42, 0.65, 0.71],
)
for m in (face, cap, trim, topi, specs, stache):
    m.weight = {"Head": 1}
head = [
    (1.491, 0.026, 0.032, -0.047),
    (1.502, 0.044, 0.052, -0.035),
    (1.514, 0.055, 0.066, -0.021),
    (1.534, 0.066, 0.076, -0.011),
    (1.556, 0.069, 0.083, -0.003),
    (1.577, 0.076, 0.087, 0.001),
    (1.599, 0.079, 0.086, 0.003),
    (1.614, 0.078, 0.087, 0.005),
    (1.628, 0.078, 0.091, 0.005),
    (1.658, 0.077, 0.089, 0.008),
    (1.681, 0.072, 0.081, 0.012),
    (1.705, 0.055, 0.064, 0.014),
    (1.721, 0.029, 0.039, 0.013),
    (1.724, 0.007, 0.01, 0.013),
]
rows = []
for z, w, d, y in head:
    row = []
    for i, (u, v) in enumerate(circle(24)):
        xx = u * w
        yy = y + v * d
        if v < 0:
            yy -= 0.012 * abs(u) * (-v)
            yy += 0.006 * exp(-(((z - 1.604) / 0.014) ** 2) - ((abs(xx) - 0.035) / 0.016) ** 2)
            yy -= 0.005 * exp(-(((z - 1.576) / 0.013) ** 2) - ((abs(xx) - 0.039) / 0.027) ** 2)
        row.append((xx, yy, z))
    rows.append(row)
face.loft(rows, skin, shades=[0.48, 0.79, 0.92, 1, 0.88, 0.98, 1, 0.89, 0.98, 0.96, 0.88, 0.77, 0.72, 0.59])
profile(
    face,
    [
        (1.553, 0, -0.085, 0.012, 0.008),
        (1.559, 0, -0.096, 0.018, 0.012),
        (1.567, 0, -0.099, 0.016, 0.016),
        (1.577, 0, -0.094, 0.012, 0.015),
        (1.601, 0, -0.083, 0.01, 0.009),
        (1.621, 0, -0.081, 0.01, 0.007),
    ],
    skin,
    12,
    0,
    [0.58, 0.77, 0.99, 1, 0.84, 0.8],
)
for s, _ in sides:
    # carved ears, nostrils, almond-shaped eyes, eyelids and swept brows
    face.oval((s * 0.076, -0.002, 1.579), (0.016, 0.021, 0.033), skin, 10, 6)
    face.oval((s * 0.084, -0.013, 1.582), (0.007, 0.012, 0.019), dark, 8, 5)
    face.oval((s * 0.015, -0.093, 1.562), (0.009, 0.011, 0.007), skin, 9, 4)
    face.oval((s * 0.01, -0.105, 1.559), (0.005, 0.003, 0.003), "4e281e", 8, 4)
    cx = s * 0.033
    trim.oval((cx, -0.078, 1.599), (0.018, 0.005, 0.007), "e6ccac", 12, 5, Matrix.Rotation(s * 0.34, 3, "Z"))
    trim.oval((cx, -0.0828, 1.599), (0.006, 0.003, 0.006), "2d1913", 10, 5)
    trim.oval((cx - 0.001, -0.0856, 1.601), (0.0014, 0.0009, 0.0013), "ffebcb", 6, 4)
    face.tube(
        [
            (s * 0.014, -0.084, 1.598),
            (s * 0.031, -0.084, 1.606),
            (s * 0.043, -0.079, 1.605),
            (s * 0.053, -0.071, 1.6),
        ],
        0.0024,
        "4c281f",
        6,
    )
    cap.tube(
        [
            (s * 0.012, -0.089, 1.619),
            (s * 0.022, -0.088, 1.623),
            (s * 0.043, -0.081, 1.622),
            (s * 0.06, -0.064, 1.617),
        ],
        [0.004, 0.005, 0.005, 0.002],
        hair,
        6,
    )
    stache.tube(
        [
            (s * 0.002, -0.094, 1.549),
            (s * 0.015, -0.094, 1.548),
            (s * 0.03, -0.089, 1.541),
            (s * 0.036, -0.083, 1.537),
        ],
        [0.005, 0.007, 0.005, 0.002],
        hair,
        6,
    )
    cap.tube(
        [(s * 0.071, -0.029, 1.642), (s * 0.073, -0.026, 1.607), (s * 0.074, -0.023, 1.571)],
        [0.013, 0.009, 0.005],
        hair,
        7,
    )
face.tube(
    [
        (-0.029, -0.087, 1.538),
        (-0.012, -0.093, 1.532),
        (0, -0.094, 1.531),
        (0.012, -0.093, 1.532),
        (0.029, -0.087, 1.538),
    ],
    [0.002, 0.004, 0.004, 0.004, 0.002],
    "713521",
    6,
)
face.tube([(-0.017, -0.092, 1.528), (0, -0.094, 1.527), (0.017, -0.092, 1.528)], 0.0034, "b9654e", 6)
profile(
    cap,
    [
        (1.524, 0, 0.066, 0.04, 0.021),
        (1.558, 0, 0.057, 0.067, 0.041),
        (1.627, 0, 0.029, 0.082, 0.078),
        (1.664, 0, 0.01, 0.083, 0.099),
        (1.698, -0.005, 0.004, 0.081, 0.094),
        (1.728, -0.011, 0, 0.055, 0.069),
        (1.735, -0.008, 0, 0.032, 0.044),
    ],
    hair,
    22,
    0.004,
)
for j in range(8):
    t = j / 7
    cap.tube(
        [
            (0.052, -0.061 + 0.011 * t, 1.673 + 0.021 * t),
            (0.019, -0.08 + 0.02 * t, 1.678 + 0.041 * t),
            (-0.028, -0.077 + 0.023 * t, 1.668 + 0.056 * t),
            (-0.06, -0.05 + 0.014 * t, 1.664 + 0.035 * t),
            (-0.076, -0.013, 1.643 + 0.02 * t),
        ],
        [0.009, 0.014, 0.018, 0.015, 0.006],
        color(hair, 0.84 + 0.23 * (j % 3)),
        7,
    )

# Optional pieces on this same skeleton. The runtime batches a chosen
# combination of them with each person's clothing.
topi.lathe(
    (0, 0.004, 1.636),
    Z,
    [(0, 0.103), (0.012, 0.104), (0.024, 0.102), (0.09, 0.099), (0.114, 0.084), (0.121, 0.052)],
    "fff7de",
    24,
)
for z in [1.644, 1.654, 1.705, 1.712]:
    topi.lathe((0, 0.004, z), Z, [(0, 0.1045), (0.003, 0.1045)], "dcb972", 24)
for j in range(20):
    a = TAU * j / 20
    topi.tube(
        [
            (0.102 * cos(a + t), 0.004 + 0.102 * sin(a + t), z)
            for t, z in [(-0.151, 1.681), (0, 1.701), (0.151, 1.681), (0, 1.659), (-0.151, 1.681)]
        ],
        0.0028,
        "bb9043",
        4,
    )
for s, _ in sides:
    specs.tube(
        [(0.035 * s + 0.027 * u, -0.101 + 0.008 * u * s, 1.597 + 0.021 * v) for u, v in circle(16)],
        0.0028,
        "413024",
        5,
        loop=True,
    )
    specs.tube(
        [
            (0.062 * s, -0.093, 1.602),
            (0.076 * s, -0.081, 1.607),
            (0.083 * s, -0.007, 1.606),
            (0.082 * s, 0.016, 1.578),
        ],
        0.003,
        "473124",
        5,
    )
specs.tube([(-0.011, -0.108, 1.601), (0, -0.11, 1.603), (0.011, -0.108, 1.601)], 0.003, "473124", 5)

# Build the rest hierarchy. All deformations are convex combinations of
# adjacent joints. Animation angles below describe world deltas from rest.
data = bpy.data.armatures.new("PassengerRig")
rig = bpy.data.objects.new("Passenger", data)
bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")


def bone(name, a, b, parent=None):
    bone = data.edit_bones.new(name)
    bone.head = a
    bone.tail = b
    if parent:
        bone.parent = data.edit_bones[parent]


bone("Hips", (0, 0, H), (0, 0, 1.08))
bone("Spine", (0, 0, 1.08), (0, 0, 1.46), "Hips")
bone("Head", (0, 0, 1.46), (0, 0, 1.712), "Spine")
for s, suf in sides:
    x = 0.092 * s
    bone("Thigh" + suf, (x, 0, H), (x, 0, K), "Hips")
    bone("Shin" + suf, (x, 0, K), (x, 0, A), "Thigh" + suf)
    bone("Foot" + suf, (x, 0, A), (x, -0.151, 0.063), "Shin" + suf)
    bone("Arm" + suf, (s * 0.195, 0, shoulder), (s * 0.255, 0, elbow), "Spine")
    bone("Forearm" + suf, (s * 0.255, 0, elbow), (s * 0.27, -0.015, wrist), "Arm" + suf)
    bone("Hand" + suf, (s * 0.27, -0.015, wrist), (s * 0.27, -0.022, 0.733), "Forearm" + suf)
bpy.ops.object.mode_set(mode="OBJECT")
for layer in layers.values():
    obj = layer.finish(0.78 if layer != face else 0.64)
    obj.parent = rig
    obj.modifiers.new("Skin", "ARMATURE").object = rig
    assert all(abs(sum(w.values()) - 1) < 0.001 for w in layer.weights)
rig.animation_data_create()


def rx(a):
    return Quaternion(X, a)


def ry(a):
    return Quaternion(Y, a)


def rz(a):
    return Quaternion(Z, a)


def pose(act, t):
    walk = act == "Walk"
    wave = act == "Wave"
    seat = act in ("Bench", "Drive")
    drive = act == "Drive"
    crouch = act in ("Duck", "Climb", "Pivot")
    a = t * TAU
    # Offset is zero laterally during gait so planted foot paths are straight.
    z = -0.076 + 0.039 * sin(a) ** 2 if walk else -0.017 + 0.003 * sin(a)
    if seat:
        z = -0.191
    delta = {"Hips": rx(0)}
    delta["Spine"] = rx(-0.06 if walk else 0.018 * sin(a)) @ rz(0.11 * cos(a) if walk else 0.018 * cos(a))
    delta["Head"] = rx(-0.026 + 0.021 * sin(a)) @ rz(0.04 * cos(a) if walk else 0.106 * sin(a))
    if wave:
        delta["Spine"] = ry(-0.026 - 0.027 * sin(a)) @ rz(0.052 - 0.024 * cos(a))
        delta["Head"] = rx(0.027 * sin(a)) @ ry(0.028 - 0.044 * cos(a)) @ rz(0.061 * sin(a))
    if seat:
        delta["Spine"] = rx(-0.06 if drive else 0.012)
        delta["Head"] = rx(0)
    if crouch:
        delta["Spine"] = rx(0.613 if act == "Duck" else 0.426)
        delta["Head"] = rx(0.443)
    for s, suf in sides:
        f = (t + (0 if s == 1 else 0.5)) % 1
        fwd = cos(f * TAU)
        lift = 0
        y = 0
        pitch = 0
        if walk:
            if f <= 0.5:
                y = -0.31 + 1.24 * f
            else:
                u = (f - 0.5) * 2
                y = 0.31 * cos(pi * u) + 0.62 * u * (1 - u) * (1 - 2 * u)
                lift = 0.116 * sin(pi * u) ** 2
                pitch = 0.24 * sin(pi * u) ** 2 * cos(pi * u)
        d = H + z - A - lift
        l1 = H - K
        l2 = K - A
        hyp = sqrt(d * d + y * y)
        thigh = atan2(y, d) - acos(min(1, (hyp * hyp + l1 * l1 - l2 * l2) / (2 * l1 * hyp)))
        shin = atan2(y, d) + acos(min(1, (hyp * hyp + l2 * l2 - l1 * l1) / (2 * l2 * hyp)))
        if seat:
            thigh = -2.006
            shin = -0.062
            pitch = 0
        if crouch:
            # Right foot finds the running board first. Draw the other
            # leg in and rotate both knees forward to sit on the bench.
            thigh = -0.957
            shin = 0.957
            if act == "Pivot" or (act == "Climb" and s < 0):
                thigh = -2.291
                shin = 0.475
        delta["Thigh" + suf] = rx(thigh)
        delta["Shin" + suf] = rx(shin)
        delta["Foot" + suf] = rx(pitch)
        swing = 0.34 * fwd if walk else 0.043 * sin(a + s)
        upper = rx(swing + 0.04) @ ry(-s * 0.014)
        lower = rx(swing - 0.19) @ ry(s * 0.052)
        hand = lower @ rz(s * 1.03)
        if wave and s == -1:
            upper = rx(-0.367) @ ry(1.065 + 0.075 * sin(a))
            lower = rx(0.355) @ ry(3.024 + 0.188 * sin(a * 2))
            hand = rx(0.26) @ ry(3.152 + 0.44 * sin(a * 2 + 0.27))
        if seat:
            upper = rx(-0.46 if drive else -0.14)
            lower = rx(-1.69 if drive else -1.12)
            hand = rx(-pi / 2) if drive else rx(-1.2) @ rz(0.75 * s)
        if crouch:
            upper = rx(-0.27) @ ry(0.134 * s)
            lower = rx(-1.32) @ ry(0.167 * s)
            hand = rx(-1.16) @ rz(0.75 * s)
        delta["Arm" + suf] = upper
        delta["Forearm" + suf] = lower
        delta["Hand" + suf] = hand
    result = {}
    for b in rig.pose.bones:
        basis = b.bone.matrix_local.to_quaternion()
        parent = delta[b.parent.name] if b.parent else Quaternion()
        rot = basis.inverted() @ parent.inverted() @ delta[b.name] @ basis
        if rot.dot(b.rotation_quaternion) < 0:
            rot.negate()
        b.rotation_quaternion = rot
        if not b.parent:
            b.location = basis.inverted() @ V((0, 0, z))
        result[b.name] = list(rot)
    return result


for name, count in [("Idle", 90), ("Walk", 30), ("Wave", 54)]:
    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    action["loop"] = True
    if name == "Walk":
        action["stride_m"] = 1.24
    rig.animation_data.action = action
    for frame in range(count + 1):
        pose(name, frame / count)
        for b in rig.pose.bones:
            b.keyframe_insert("rotation_quaternion", frame=frame + 1, group=b.name)
            if not b.parent:
                b.keyframe_insert("location", frame=frame + 1, group=b.name)
rig.animation_data.action = None
# Runtime overrides use local rest-relative rotations. Capture world targets
# through the exact same rest bases as the exported armature.
poses = {}
for name in ("Bench", "Drive", "Duck", "Climb", "Pivot"):
    pose(name, 0)
    bpy.context.view_layer.update()
    poses[name] = {}
    for b in rig.pose.bones:
        local = b.parent.matrix.inverted() @ b.matrix if b.parent else b.matrix
        q = local.to_quaternion() if b.parent else Quaternion()
        poses[name][b.name] = [round(x, 7) for x in (q.x, q.y, q.z, q.w)]
(ROOT / "src/poses.json").write_text(json.dumps(poses, indent=2) + "\n")
for b in rig.pose.bones:
    b.matrix_basis = Matrix.Identity(4)
bpy.context.scene.frame_set(1)
export("npc_rigged", True)
for piece in ("Topi", "Spectacles"):
    bpy.data.objects[piece].hide_render = True
for part, hue in [("Kurta", "147e83"), ("Scarf", "ee7d22"), ("Trousers", "f5e1c1")]:
    nt = bpy.data.materials[part].node_tree
    tint = nt.nodes.new("ShaderNodeMixRGB")
    tint.blend_type = "MULTIPLY"
    tint.inputs[0].default_value = 1
    tint.inputs[2].default_value = (*color(hue), 1)
    nt.links.new(next(n for n in nt.nodes if n.type == "VERTEX_COLOR").outputs[0], tint.inputs[1])
    nt.links.new(tint.outputs[0], nt.nodes.get("Principled BSDF").inputs["Base Color"])
verify(
    [
        ("contact", (1.27, -3.23, 1.275), (0, 0, 0.895), "Walk", 1),
        ("walk", (1.93, -2.94, 1.17), (0, 0, 0.885), "Walk", 8),
        ("wave", (-0.79, -3.39, 1.196), (-0.18, 0, 0.906), "Wave", 10),
        ("portrait", (-0.43, -1.315, 1.561), (-0.084, 0, 1.45), "Wave", 11),
    ]
)
