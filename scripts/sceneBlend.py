"""Run by scripts/sceneBlend.ts inside Blender: imports the exported scene and saves it.

If the .blend is already there, only what an earlier import brought in is replaced: a
camera, lights or anything else added since stay as they were.
"""
import os
import sys

import bpy

TAG = "sceneGltf"  # custom property on every object this script imported

glb, blend = sys.argv[sys.argv.index("--") + 1 :]
if os.path.exists(blend):
    bpy.ops.wm.open_mainfile(filepath=blend)
    for stale in [o for o in bpy.data.objects if o.get(TAG)]:
        bpy.data.objects.remove(stale)
    bpy.data.orphans_purge(do_recursive=True)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)

before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=glb)
for brought in set(bpy.data.objects) - before:
    brought[TAG] = True

# glTF caps a colour factor at 1, so a scan the game brightens (rendering/relief.ts) comes
# with its gain as a custom property instead: multiplied in here, ahead of the base colour.
for material in bpy.data.materials:
    gain = material.get("gain")
    if not gain or not material.node_tree or material.get("gained"):
        continue
    tree = material.node_tree
    shader = next((n for n in tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
    if not shader or not shader.inputs["Base Color"].is_linked:
        continue
    source = shader.inputs["Base Color"].links[0].from_socket
    lift = tree.nodes.new("ShaderNodeVectorMath")
    lift.operation = "MULTIPLY"
    lift.inputs[1].default_value = (gain, gain, gain)
    tree.links.new(source, lift.inputs[0])
    tree.links.new(lift.outputs[0], shader.inputs["Base Color"])
    material["gained"] = True

# Textures travel inside the .blend, so it opens anywhere without the .glb beside it.
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=blend)
