"""Run with Blender in background from the repo root after exporting the street."""

import runpy
import sys
from pathlib import Path

import bpy

scripts = Path(__file__).resolve().parent
source, target, output = map(Path, sys.argv[sys.argv.index("--") + 1 :])
if target.exists():
    raise FileExistsError(f"Choose a new Blender file to protect edits in {target}")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(source.resolve()))
for obj in bpy.context.scene.objects:
    obj["sceneGltf"] = True
for name in ("Canal water", "marble"):
    if name not in bpy.data.materials:
        raise ValueError(f"Missing {name} in {source}")
views = runpy.run_path(str(scripts / "canalCamera.py"))
views["setup"]()
runpy.run_path(str(scripts / "canalSky.py"))["paint_sky"](bpy.context.scene.world)
runpy.run_path(str(scripts / "canalFinish.py"))["finish"]()
scene = bpy.context.scene
overview = views["overview"](scene)
scene.render.filepath = str(output.resolve())
bpy.ops.wm.save_as_mainfile(filepath=str(target.resolve()))
bpy.ops.render.render(write_still=True)
scene.camera = overview
scene.render.filepath = str(output.resolve().with_stem(output.stem + "-overview"))
bpy.ops.render.render(write_still=True)
