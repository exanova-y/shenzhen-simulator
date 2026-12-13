"""The two distant window assemblies of the cylindrical habitat, in metres."""

import math
import re
from pathlib import Path

import bpy
from mathutils import Color, Vector

ROOT = Path(__file__).resolve().parents[1]
PALETTE = (ROOT / "src/chroma/palette.ts").read_text()
SEGMENTS = 192


def _color(name):
    rgb = bytes.fromhex(re.search(rf"{name}: '#(\w+)'", PALETTE)[1])
    return Vector(Color(tuple(c / 255 for c in rgb)).from_srgb_to_scene_linear())


def _material():
    material = bpy.data.materials.new("Habitat • luminous glass")
    material.use_nodes = True
    # These are distant scenery. Preserve the existing HDR lighting and
    # avoid sampling the small solar disks as high-energy mesh lights.
    material.cycles.emission_sampling = "NONE"
    tree = material.node_tree
    tree.nodes.clear()

    def node(kind, x, y):
        result = tree.nodes.new("ShaderNode" + kind)
        result.location = (x, y)
        return result

    colors = node("VertexColor", -600, 40)
    colors.layer_name = "Window radiance"
    cluster = node("TexImage", -600, -170)
    path = ROOT / "public/textures/sky/pismis24.jpg"
    cluster.image = bpy.data.images.load(str(path), check_existing=True)
    if not cluster.image.packed_file:
        cluster.image.pack()
    mix = node("MixRGB", -230, 40)
    mix.blend_type = "ADD"
    glow = node("Emission", 0, 40)
    output = node("OutputMaterial", 250, 40)
    tree.links.new(colors.outputs["Alpha"], mix.inputs[0])
    tree.links.new(colors.outputs["Color"], mix.inputs[1])
    tree.links.new(cluster.outputs["Color"], mix.inputs[2])
    tree.links.new(mix.outputs[0], glow.inputs[0])
    tree.links.new(glow.outputs[0], output.inputs["Surface"])
    return material


def _assembly(radius):
    dawn, mist, dusk = map(_color, ("sunsetGold", "sky2", "duskBlue"))
    solar, steel = map(_color, ("sandstone", "harbourTeal"))
    vertices, colors, faces = [], [], []

    # Local X points out of the cylinder, local Y across the glass. The
    # radiance field is baked at vertices, with denser rings near the sun.
    def ring(r, depth, paint):
        start = len(vertices)
        for i in range(SEGMENTS):
            a = i * math.tau / SEGMENTS
            y, z = r * math.cos(a), r * math.sin(a)
            vertices.append((depth, radius * y, radius * z))
            if paint is not None:
                colors.append((*paint, 0))
                continue
            tint = dawn.lerp(mist, min(1, (z + 1) * 1.2))
            tint = tint.lerp(dusk, min(1, max(0, z + 0.25)))
            spill = 2.5 * math.exp(-8 * r) + 8 * math.exp(-43 * r)
            rgb = tint * (1.55 - 0.55 * z) + solar * spill
            colors.append((*rgb, 0.32))
        return start

    def join(a, b, stride=1):
        for i in range(0, SEGMENTS, stride):
            j = (i + 1) % SEGMENTS
            faces.append((a + i, a + j, b + j, b + i))

    last = ring(0.041, 0, None)
    for i in range(1, 57):
        current = ring(0.041 + 0.959 * (i / 56) ** 1.6, 0, None)
        join(last, current)
        last = current

    # Rim and stepped glazing bars project slightly into the habitat.
    for r, width, tint in (
        (0.975, 0.025, steel * 1.4),
        (0.956, 0.004, mist),
        (0.91, 0.007, steel * 1.9),
        (0.78, 0.002, steel * 2),
        (0.59, 0.002, steel * 3),
        (0.075, 0.005, dawn * 2),
    ):
        join(ring(r - width, -2, tint), ring(r + width, -2, tint))
    join(ring(0.91, -3, steel), ring(1, -3, steel), 4)

    # Tapered radial cables fade into the glare over the central boss.
    for i in range(48):
        a = math.tau * i / 48
        start = len(vertices)
        width = 0.0028 if i % 4 else 0.005
        for r, w in ((0.041, -1), (0.041, 1), (0.95, 1), (0.95, -1)):
            y = r * math.cos(a) - w * width * math.sin(a)
            z = r * math.sin(a) + w * width * math.cos(a)
            vertices.append((-4, radius * y, radius * z))
            colors.append((*(steel if r > 0.5 else mist * 1.4), 0))
        faces.append(tuple(range(start, start + 4)))

    core = ring(0.044, -5, solar * 9)
    join(core, ring(0.037, -5, solar * 24))
    faces.append(tuple(reversed(range(core + SEGMENTS, core + 2 * SEGMENTS))))
    mesh = bpy.data.meshes.new("Habitat • tension wheel")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new()
    aspect = 1159 / 1600
    for loop in mesh.loops:
        _, y, z = vertices[loop.vertex_index]
        uv.data[loop.index].uv = (
            0.5 + y / (2 * radius),
            0.5 + z * aspect / (2 * radius),
        )
    field = mesh.color_attributes.new("Window radiance", "FLOAT_COLOR", "POINT")
    field.data.foreach_set("color", [c for color in colors for c in color])
    mesh.materials.append(_material())
    return mesh


def setup(scene, origin, angle, radius):
    """Both windows share one mesh. The caller sets the camera clip distance."""
    mesh = _assembly(radius)
    for side in (1, -1):
        end = bpy.data.objects.new(f"Habitat window {1150 * side:+d} m", mesh)
        end.location = (
            origin[0] + side * 1150 * math.cos(angle),
            origin[1] + side * 1150 * math.sin(angle),
            radius,
        )
        end.rotation_euler.z = angle + (math.pi if side < 0 else 0)
        end.visible_shadow = end.visible_diffuse = end.visible_volume_scatter = False
        scene.collection.objects.link(end)
