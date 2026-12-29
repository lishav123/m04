"""Shared lower-cost triangle buffers. Keep object space and UV layout."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import bpy
from common import TEMP, export, start

start()
for asset in ("bazaar", "auto", "npc_rigged"):
    bpy.ops.import_scene.gltf(filepath=str(TEMP / (asset + ".glb")), merge_vertices=True)
for obj in list(bpy.data.objects):
    if obj.type != "MESH":
        continue
    props = {
        "Fruit": 0.208,
        "Chai": 0.412,
        "Cooler": 0.36,
        "Minaret": 0.21,
        "Dome": 0.33,
        "Crate": 0.5,
        "Grille": 0.51,
        "Utility": 0.26,
    }
    auto = {
        "Vinyl": 0.38,
        "Chrome": 0.58,
        "Enamel": 0.88,
        "Wheel": 0.3,
        "Fork": 0.46,
        "Handlebar": 0.44,
        "Canvas": 0.42,
    }
    clothes = {
        "Trousers": 0.318,
        "Face": 0.10,
        "Details": 0.11,
        "Kurta": 0.346,
        "Topi": 0.125,
        "Moustache": 0.25,
        "Hair": 0.24,
        "Shoes": 0.273,
        "Scarf": 0.25,
        "Edging": 0.141,
        "Spectacles": 0.163,
    }
    props.update(clothes)
    ratio = props.get(obj.name, auto.get(obj.name, 0.23 if obj.name.startswith("Facade") else 1))
    if ratio == 1:
        bpy.data.objects.remove(obj, do_unlink=True)
        continue
    dec = obj.modifiers.new("Simplify", "DECIMATE")
    dec.ratio = ratio
    # Decimate in bind pose before armature deformation. Ratios preserve
    # knees and elbows while removing small details from distant figures.
    if obj.name in clothes:
        obj.modifiers.move(len(obj.modifiers) - 1, 0)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.modifier_apply(modifier=dec.name)
    obj.data.name = obj.name
export("lod", skins=True)
