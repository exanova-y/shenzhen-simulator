"""Daylight study for the flat street. Call setup() after importing the game scene.

The caller owns the output path, rendering and saving. Run from the project root
or import this file as a module with its original path.
"""

import json
import math
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]


def composition():
    """Look north with the sampan on the left and the marble edge on the right."""
    street = json.loads((ROOT / "src/street/world.json").read_text())
    boat = min(street["boats"], key=lambda b: abs(b["center"][1] - 52))
    middle = Vector((*boat["center"], 0))
    beds = (bed for bed in street["beds"] if bed["kind"] == "bougainvillea")
    bed = min(beds, key=lambda b: (Vector(b["center"]) - middle.xy).length)
    along = Vector((math.cos(bed["angle"]), math.sin(bed["angle"]), 0))
    east = Vector((-along.y, along.x, 0))
    # Stand just south of the first flowers, with clear sight along the towpath.
    edge = Vector((*bed["center"], 0)) - east * (bed["width"] / 2)
    eye = edge + along * (bed["length"] / 2 + 2.8) - east * 1.05
    eye.z = 2.05
    target = middle.lerp(edge, 0.48)
    target.z = 0.95
    return eye, target


def daylight(scene):
    # Share the game's overcast HDR for reflected detail. The steep sun reaches
    # the canal between the towers and grazes the west face of the marble.
    world = bpy.data.worlds.get("Canal daylight") or bpy.data.worlds.new(
        "Canal daylight"
    )
    scene.world = world
    world.use_nodes = True
    tree = world.node_tree
    tree.nodes.clear()
    env = tree.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(
        str(ROOT / "public/hdri/sky.hdr"), check_existing=True
    )
    sky = tree.nodes.new("ShaderNodeBackground")
    sky.inputs["Strength"].default_value = 0.85
    output = tree.nodes.new("ShaderNodeOutputWorld")
    env.location.x, output.location.x = -350, 300
    tree.links.new(env.outputs["Color"], sky.inputs["Color"])
    tree.links.new(sky.outputs[0], output.inputs["Surface"])

    sun = scene.objects.get("Canal sun")
    if sun is None:
        sun = bpy.data.objects.new("Canal sun", bpy.data.lights.new("Canal sun", "SUN"))
        scene.collection.objects.link(sun)
    sun.location = (-10, 38, 25)
    sun.rotation_euler = Vector((0.58, 0.44, -1)).to_track_quat("-Z", "Y").to_euler()
    sun.data.energy = 3.0
    sun.data.angle = math.radians(3)
    if hasattr(sun.data, "use_temperature"):
        sun.data.use_temperature = True
        sun.data.temperature = 5100


def setup():
    """Configure a CPU preview and return the active camera for framing tweaks."""
    scene = bpy.context.scene
    camera = scene.objects.get("Canal perspective")
    if camera is None:
        data = bpy.data.cameras.new("Canal perspective")
        camera = bpy.data.objects.new("Canal perspective", data)
        scene.collection.objects.link(camera)
    scene.camera = camera
    eye, target = composition()
    camera.location = eye
    camera.rotation_euler = (target - eye).to_track_quat("-Z", "Y").to_euler()
    camera.data.lens = 22
    camera.data.clip_end = 750
    camera.data.dof.use_dof = False
    daylight(scene)

    render = scene.render
    render.engine = "CYCLES"
    render.resolution_x, render.resolution_y = 1600, 900
    render.resolution_percentage = 100
    render.film_transparent = False
    render.image_settings.file_format = "PNG"
    cycles = scene.cycles
    cycles.device = "CPU"
    cycles.samples = 24
    cycles.use_denoising = True
    cycles.use_adaptive_sampling = True
    cycles.adaptive_threshold = 0.08
    cycles.max_bounces = 5
    cycles.diffuse_bounces = 2
    cycles.glossy_bounces = 2
    cycles.transmission_bounces = 4
    cycles.transparent_max_bounces = 12  # overlapping cutout leaves
    cycles.caustics_reflective = False
    cycles.caustics_refractive = False
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    bpy.context.view_layer.update()
    return camera


def overview(scene):
    """A second camera looking down on the lake, from the south."""
    camera = scene.camera.copy()
    camera.data = camera.data.copy()
    camera.name = "Lake overview"
    scene.collection.objects.link(camera)
    camera.location = (-3.5, -26, 19)
    target = Vector((4, 6, 0.65))
    camera.rotation_euler = (
        (target - camera.location).to_track_quat("-Z", "Y").to_euler()
    )
    camera.data.lens = 29
    return camera
