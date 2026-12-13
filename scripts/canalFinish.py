"""Run finish() inside Blender after importing the GLB, from the repo root."""

import json
import math
import re
from pathlib import Path

import bpy
from mathutils import Color


def _node(tree, kind, x, y):
    node = tree.nodes.new("ShaderNode" + kind)
    node.location = (x, y)
    return node


def _water(tree, shader):
    # glTF carries no procedural normals. Rebuild a still of the game's wave
    # train in world metres so channels stay continuous across basin seams.
    settings = json.loads(Path("src/rendering/rendering.json").read_text())["water"]
    palette = Path("src/chroma/palette.ts").read_text()
    teal = re.search(r"darkTurquoise:\s*'#([0-9a-fA-F]{6})'", palette)[1]
    tint = Color(
        tuple(c / 255 for c in bytes.fromhex(teal))
    ).from_srgb_to_scene_linear()
    shader.inputs["Base Color"].default_value = (*tint, 1)
    shader.inputs["IOR"].default_value = settings["ior"]
    shader.inputs["Roughness"].default_value = settings["roughness"]
    # The exported water is a single surface, with no back face or volume.
    # Reserve some diffuse colour to approximate scattering in the canal.
    shader.inputs["Transmission Weight"].default_value = 0.58

    position = _node(tree, "NewGeometry", -1650, 220).outputs["Position"]
    noise = _node(tree, "TexNoise", -780, 620)
    tree.links.new(position, noise.inputs["Vector"])
    noise.inputs["Scale"].default_value = 7
    noise.inputs["Detail"].default_value = 2
    fine = _node(tree, "Math", -555, 620)
    fine.operation = "MULTIPLY"
    fine.inputs[1].default_value = 0.009
    tree.links.new(noise.outputs["Fac"], fine.inputs[0])
    height = fine.outputs[0]
    for index, wave in enumerate(settings["waves"]):
        y = 210 - index * 250
        k = math.tau / wave["length"]
        angle = wave["heading"]
        phase = _node(tree, "VectorMath", -1410, y)
        phase.operation = "DOT_PRODUCT"
        # glTF's Z points south, Blender's Y points north.
        phase.inputs[1].default_value = (k * math.cos(angle), -k * math.sin(angle), 0)
        tree.links.new(position, phase.inputs[0])
        sine = _node(tree, "Math", -1190, y)
        sine.operation = "SINE"
        tree.links.new(phase.outputs["Value"], sine.inputs[0])
        total = _node(tree, "Math", -960 + index * 200, y)
        total.operation = "MULTIPLY_ADD"
        tree.links.new(sine.outputs[0], total.inputs[0])
        total.inputs[1].default_value = wave["steepness"] / k
        tree.links.new(height, total.inputs[2])
        height = total.outputs[0]
    bump = _node(tree, "Bump", -120, 20)
    bump.inputs["Distance"].default_value = settings["ripple"]
    tree.links.new(height, bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"], shader.inputs["Normal"])


def _marble(tree, shader):
    # Keep the original Marble016 albedo and the unrolled UVs from MarbleRims.
    # The GLB stand-in drops the roughness map, carried by the ORM green channel.
    image = bpy.data.images.load(
        str(Path("public/textures/pbr/marble/orm.jpg").resolve())
    )
    image.colorspace_settings.name = "Non-Color"
    image.pack()
    orm = _node(tree, "TexImage", -690, -420)
    orm.image = image
    channels = _node(tree, "SeparateColor", -340, -420)
    tree.links.new(orm.outputs["Color"], channels.inputs["Color"])
    tree.links.new(channels.outputs["Green"], shader.inputs["Roughness"])
    shader.inputs["IOR"].default_value = 1.52
    shader.inputs["Metallic"].default_value = 0


def finish():
    """Restore the two named materials on a fresh import before saving the blend."""
    for material in bpy.data.materials:
        apply = {"Canal water": _water, "marble": _marble}.get(material.name)
        if apply is None:
            continue
        tree = material.node_tree
        shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")
        shader.location = (200, 240)
        tree.nodes.get("Material Output").location = (570, 240)
        apply(tree, shader)
    bpy.ops.file.pack_all()
