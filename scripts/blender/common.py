"""Small indexed mesh toolbox in Blender metres. Z up, +Y toward the market."""

import os
import random
from math import cos, pi, sin
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
TEMP = ROOT / ".generated"
TEMP.mkdir(exist_ok=True)
TAU = 2 * pi
X, Y, Z = (1, 0, 0), (0, 1, 0), (0, 0, 1)
V = Vector


def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = 30
    random.seed(404)


def linear(x):
    x = x / 255.0
    return x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4


def color(value, ao=1):
    if isinstance(value, str):
        value = tuple(linear(int(value[i : i + 2], 16)) for i in (0, 2, 4))
    return tuple(min(1, max(0, x * ao)) for x in value[:3])


def roundrect(w, d, r, n=4):
    r = max(0.00001, min(r, w * 0.499, d * 0.499))
    return [
        (sx * (w / 2 - r) + r * cos(a), sy * (d / 2 - r) + r * sin(a))
        for j, (sx, sy) in enumerate([(1, 1), (-1, 1), (-1, -1), (1, -1)])
        for a in [(j + i / n) * pi / 2 for i in range(n + 1)]
    ]


def circle(n):
    return [(cos(TAU * i / n), sin(TAU * i / n)) for i in range(n)]


class Batch:
    def __init__(self, name, density=1, ao=True):
        self.name = name
        self.density = density
        self.verts = []
        self.faces = []
        self.colors = []
        self.smooth = []
        self.uv = []
        self.weights = []
        self.weight = {}
        self.ao = ao

    def vertex(self, p, c):
        self.verts.append(tuple(p))
        self.colors.append(color(c))
        self.weights.append(self.weight if not callable(self.weight) else self.weight(p))
        return len(self.verts) - 1

    def face(self, idx, smooth=False, uv=None):
        self.faces.append(tuple(idx))
        self.smooth.append(smooth)
        self.uv.append(uv)

    def quad(self, pts, c, uv=None):
        self.face([self.vertex(p, c) for p in pts], False, uv)

    def label(self, center, right, up, bounds=(0, 0, 1, 1), tint="ffffff"):
        p, u, v = V(center), V(right) / 2, V(up) / 2
        l, t, r, b = bounds
        self.quad(
            [p - u - v, p + u - v, p + u + v, p - u + v],
            tint,
            [(l, 1 - b), (r, 1 - b), (r, 1 - t), (l, 1 - t)],
        )

    def loft(self, rings, c, smooth=True, cap=True, closed=True, wrap=False, shades=None):
        ids = []
        for j, ring in enumerate(rings):
            coll = []
            for k, p in enumerate(ring):
                col = c(j, k, p) if callable(c) else c
                coll.append(self.vertex(p, color(col, shades[j] if shades else 1)))
            ids.append(coll)
        n = len(ids[0])
        for j in range(len(ids) if wrap else len(ids) - 1):
            a, b = ids[j], ids[(j + 1) % len(ids)]
            for i in range(n if closed else n - 1):
                i2 = (i + 1) % n
                self.face((a[i], a[i2], b[i2], b[i]), smooth)
        if cap and not wrap:
            self.face(reversed(ids[0]))
            self.face(ids[-1])
        return ids

    def box(self, center, size, c, b=0, rot=None):
        p = V(center)
        w, d, h = size
        b = min(b, w * 0.42, d * 0.42, h * 0.42)

        def pos(x, y, z):
            v = V((x, y, z))
            return p + (rot @ v if rot else v)

        if not b:
            ids = [
                self.vertex(pos(w * x / 2, d * y / 2, h * z / 2), c)
                for z in (-1, 1)
                for y in (-1, 1)
                for x in (-1, 1)
            ]
            for face in ((0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6)):
                self.face([ids[i] for i in face])
            return
        # Three vertices per corner give each edge its own chamfer plane.
        ids = {}
        for i in (-1, 1):
            for j in (-1, 1):
                for k in (-1, 1):
                    for m in range(3):
                        ids[i, j, k, m] = self.vertex(
                            pos(
                                i * (w / 2 - (m != 0) * b),
                                j * (d / 2 - (m != 1) * b),
                                k * (h / 2 - (m != 2) * b),
                            ),
                            c,
                        )
                    corner = [ids[i, j, k, m] for m in range(3)]
                    self.face(corner if i * j * k > 0 else reversed(corner))
        for ax in range(3):

            def point(s, t, u, a):
                v = [s, t, u]
                return ids[tuple(v[-ax:] + v[:-ax] + [a])]

            for s in (-1, 1):
                face = [point(s, t, u, ax) for t, u in [(-1, -1), (1, -1), (1, 1), (-1, 1)]]
                self.face(face if s > 0 else reversed(face))
                for t in (-1, 1):
                    adj = (ax + 1) % 3
                    face = [
                        point(s, t, -1, ax),
                        point(s, t, -1, adj),
                        point(s, t, 1, adj),
                        point(s, t, 1, ax),
                    ]
                    self.face(face if s * t > 0 else reversed(face))

    def oval(self, p, r, c, n=12, m=8, rot=None):
        def vertex(t, a):
            v = V((r[0] * cos(t) * cos(a), r[1] * cos(t) * sin(a), r[2] * sin(t)))
            return V(p) + (rot @ v if rot else v)

        self.loft(
            [[vertex((j / m - 0.5) * (pi - 0.012), TAU * i / n) for i in range(n)] for j in range(m + 1)], c
        )

    def tube(self, pts, r, c, n=8, loop=False, cap=True):
        pts = list(map(V, pts))
        rings = []
        for i, p in enumerate(pts):
            prev = pts[i - 1] if i or loop else p
            nxt = pts[(i + 1) % len(pts)] if (i < len(pts) - 1 or loop) else p
            axis = ((p - prev).normalized() + (nxt - p).normalized()).normalized()
            if i == 0:
                u = axis.cross(V(Z) if abs(axis.z) < 0.9 else V(Y)).normalized()
            v = axis.cross(u).normalized()
            u = v.cross(axis).normalized()
            ri = r[i] if isinstance(r, (list, tuple)) else r
            rings.append([p + (u * x + v * y) * ri for x, y in circle(n)])
        self.loft(rings, c, cap=cap, wrap=loop)

    def lathe(self, p, axis, profile, c, n=16, wrap=False):
        a = V(axis).normalized()
        u = a.cross(V(Z) if abs(a.z) < 0.9 else V(Y)).normalized()
        v = a.cross(u)
        self.loft(
            [[V(p) + a * d + (u * x + v * y) * r for x, y in circle(n)] for d, r in profile], c, wrap=wrap
        )

    def finish(self, rough=0.7, metal=0, glass=False):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts, [], self.faces)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(obj)
        attr = mesh.color_attributes.new(name="COLOR_0", type="FLOAT_COLOR", domain="POINT")
        for k, (p, col) in enumerate(zip(self.verts, self.colors)):
            # Contact dirt up the first few centimetres and in underside cavities.
            f = 1
            if self.ao:
                f = (0.57 + 0.43 * min(1, max(0, p[2]) * 3.2)) * (
                    1 - 0.24 * max(0, -mesh.vertices[k].normal.z)
                )
            attr.data[k].color = (*color(col, f), 1)
        mesh.color_attributes.active_color = attr
        uv = mesh.uv_layers.new(name="Projection")
        for j, face in enumerate(mesh.polygons):
            face.use_smooth = self.smooth[j]
            if self.uv[j] is not None:
                uvs = self.uv[j]
            else:
                a = max(range(3), key=lambda i: abs(face.normal[i]))
                axes = [(1, 2), (0, 2), (0, 1)][a]
                uvs = [
                    (self.verts[k][axes[0]] * self.density, self.verts[k][axes[1]] * self.density)
                    for k in face.vertices
                ]
            for i, coord in zip(face.loop_indices, uvs):
                uv.data[i].uv = coord
        mat = bpy.data.materials.new(self.name)
        mat.use_nodes = True
        nt = mat.node_tree
        bs = nt.nodes.get("Principled BSDF")
        vc = nt.nodes.new("ShaderNodeVertexColor")
        vc.layer_name = "COLOR_0"
        nt.links.new(vc.outputs[0], bs.inputs["Base Color"])
        bs.inputs["Roughness"].default_value = rough
        bs.inputs["Metallic"].default_value = metal
        if glass:
            bs.inputs["Alpha"].default_value = 0.22
        obj.data.materials.append(mat)
        groups = {}
        for i, weights in enumerate(self.weights):
            for bone, value in weights.items():
                if value < 0.0001:
                    continue
                if bone not in groups:
                    groups[bone] = obj.vertex_groups.new(name=bone)
                groups[bone].add([i], value, "REPLACE")
        return obj


def export(name, animated=False, skins=False):
    bpy.ops.export_scene.gltf(
        filepath=str(TEMP / (name + ".glb")),
        export_format="GLB",
        export_animations=animated,
        export_animation_mode="ACTIONS",
        export_force_sampling=True,
        export_anim_slide_to_zero=True,
        export_frame_range=False,
        export_yup=True,
        export_skins=animated or skins,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_materials="EXPORT",
        export_texcoords=True,
        export_cameras=False,
        export_lights=False,
        export_extras=True,
    )


def verify(views):
    # Small pose / form proofs only. No texture baking.
    if os.environ.get("PROOFS") != "1":
        return
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 8
    scene.cycles.max_bounces = 2
    scene.cycles.use_denoising = False
    scene.render.resolution_x = 640
    scene.render.resolution_y = 640
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new("Softbox")
    scene.world.color = (0.41, 0.46, 0.54)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.008))
    for x, y, z, watt, size in [(-3, -4, 4, 410, 4), (2, 3, 5, 560, 3), (1, -2, 3, 80, 4)]:
        bpy.ops.object.light_add(type="AREA", location=(x, y, z))
        light = bpy.context.object
        light.data.energy = watt
        light.data.size = size
        light.rotation_euler = (V((0, 0, 0.9)) - light.location).to_track_quat("-Z", "Y").to_euler()
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    cam.data.lens = 60
    for name, p, target, action, frame in views:
        cam.location = p
        cam.rotation_euler = (V(target) - cam.location).to_track_quat("-Z", "Y").to_euler()
        if action:
            bpy.data.objects["Passenger"].animation_data.action = bpy.data.actions[action]
            scene.frame_set(frame)
        scene.render.filepath = str(TEMP / (name + ".png"))
        bpy.ops.render.render(write_still=True)
