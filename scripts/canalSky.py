"""Keep the HDR panorama for illumination, with the game's sky on camera rays."""

import re
from pathlib import Path

from mathutils import Color


def paint_sky(world):
    source = Path("src/chroma/palette.ts").read_text()
    tree = world.node_tree
    nodes = tree.nodes
    output = next(n for n in nodes if n.type == "OUTPUT_WORLD")
    hdr = output.inputs["Surface"].links[0].from_socket
    output.location.x = 960
    position = nodes.new("ShaderNodeTexCoord")
    split = nodes.new("ShaderNodeSeparateXYZ")
    gradient = nodes.new("ShaderNodeValToRGB")
    sky = nodes.new("ShaderNodeBackground")
    light = nodes.new("ShaderNodeLightPath")
    mix = nodes.new("ShaderNodeMixShader")
    for index, n in enumerate((position, split, gradient, sky, mix)):
        n.location = (-450 + 285 * index, -350)
    light.location = (340, 280)
    ramp = gradient.color_ramp
    ramp.elements.remove(ramp.elements[1])
    for name, stop in (("coconut", 0), ("islandBreeze", 0.19), ("navyBlue", 0.65)):
        element = ramp.elements.new(stop) if stop else ramp.elements[0]
        rgb = bytes.fromhex(re.search(rf"{name}: '#(\w+)'", source)[1])
        element.color = (
            *Color(tuple(c / 255 for c in rgb)).from_srgb_to_scene_linear(),
            1,
        )
    sky.inputs["Strength"].default_value = 1.65
    for a, b in (
        (position.outputs["Generated"], split.inputs[0]),
        (split.outputs["Z"], gradient.inputs[0]),
        (gradient.outputs[0], sky.inputs[0]),
        (light.outputs["Is Camera Ray"], mix.inputs[0]),
        (hdr, mix.inputs[1]),
        (sky.outputs[0], mix.inputs[2]),
        (mix.outputs[0], output.inputs["Surface"]),
    ):
        tree.links.new(a, b)
