"""Shared lower-cost triangle buffers. Keep object space and UV layout."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent))
from common import *

start()
for asset in ('bazaar','auto','npc_rigged'):
    bpy.ops.import_scene.gltf(filepath=str(TEMP/(asset+'.glb')),merge_vertices=True)
for obj in list(bpy.data.objects):
    if obj.type!='MESH': continue
    props={'Fruit':.208,'Chai':.412,'Cooler':.36,'Minaret':.21,'Dome':.33,'Crate':.5,'Grille':.51,'Utility':.26}
    auto={'Vinyl':.38,'Chrome':.58,'Enamel':.88,'Wheel':.3,'Fork':.46,'Handlebar':.44,'Canvas':.42}
    clothes={'Trousers':.318,'Face':.10,'Details':.11,'Kurta':.346,'Topi':.125,
        'Moustache':.25,'Hair':.24,'Shoes':.273,'Scarf':.25,'Edging':.141,'Spectacles':.163}
    props.update(clothes)
    ratio=props.get(obj.name, auto.get(obj.name,.23 if obj.name.startswith('Facade') else 1))
    if ratio==1:
        bpy.data.objects.remove(obj,do_unlink=True)
        continue
    dec=obj.modifiers.new('Simplify','DECIMATE')
    dec.ratio=ratio
    # Decimate in bind pose before armature deformation. Ratios preserve
    # knees and elbows while removing small details from distant figures.
    if(obj.name in clothes):obj.modifiers.move(len(obj.modifiers)-1,0)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.modifier_apply(modifier=dec.name)
    obj.data.name=obj.name
export('lod',skins=True)
