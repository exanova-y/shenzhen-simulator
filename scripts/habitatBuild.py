"""Build the finite O'Neill study from the unmodified canal-garden snapshot."""

import json
import runpy
import sys
from pathlib import Path

import bpy
from mathutils import Vector

scripts = Path(__file__).resolve().parent


def module(name):
    return runpy.run_path(str(scripts / f"habitat{name}.py"))


def view(scene, name, eye, target, lens):
    camera = scene.camera.copy()
    camera.data = camera.data.copy()
    camera.name = name
    scene.collection.objects.link(camera)
    camera.location = eye
    camera.rotation_euler = (
        (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    camera.data.lens = lens
    return camera


args = sys.argv[sys.argv.index("--") + 1 :]
spec = json.loads(args[0])
scene = bpy.context.scene
if "export" in args:
    module("Export")["write"](scene, Path("blender/habitat-raw.glb"))
    sys.exit(0)
module("Bend")["setup"](scene, **spec)
for part in ["Land", "Sky"]:
    module(part)["setup"](scene, spec["origin"], spec["angle"], spec["radius"])

street = view(scene, "Canal under the hub", (4, -26, 10), (3, 180, 40), 22)
axis = view(scene, "Habitat axis", (-10, -400, 263), (4, 50, 148), 30)
for obj in scene.objects:
    if obj.type == "CAMERA":
        obj.data.clip_end = 3000

scene.camera = street
scene.render.filepath = "//../examples/oneill-cylinder.png"
if "draft" in args:
    scene.render.resolution_percentage = 45
    scene.cycles.samples = 4
else:
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(Path("blender/oneill.blend").resolve()))
for camera, name in [(street, "oneill-cylinder"), (axis, "oneill-axis")]:
    scene.camera = camera
    folder = Path("/private/tmp" if "draft" in args else "examples")
    scene.render.filepath = str((folder / f"{name}.png").resolve())
    bpy.ops.render.render(write_still=True)
