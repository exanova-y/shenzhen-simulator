"""Wrap the game's fields, beach and island sea around the O'Neill habitat."""

import re
from math import ceil, cos, pi, sin, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Color, Vector, noise


def palette():
    source = (Path(__file__).resolve().parents[1] / "src/chroma/palette.ts").read_text()
    return {
        name: Color(
            tuple(c / 255 for c in bytes.fromhex(value))
        ).from_srgb_to_scene_linear()
        for name, value in re.findall(r"(\w+): '#(\w{6})'", source)
    }


def batch(scene, name, vertices, faces, colors, water=()):
    """One mesh and a single colour attribute keep the entire vista inexpensive."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    paint = mesh.color_attributes.new("Pigment", "FLOAT_COLOR", "POINT")
    paint.data.foreach_set("color", [v for rgb in colors for v in (*rgb, 1)])
    for role, roughness in [("Land", 0.88), ("Sea", 0.26)][: 2 if water else 1]:
        mat = bpy.data.materials.new(f"{name} {role}")
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        shader = nodes.get("Principled BSDF")
        shader.inputs["Roughness"].default_value = roughness
        vertex = nodes.new("ShaderNodeVertexColor")
        vertex.layer_name = paint.name
        vertex.location = (-480, 240)
        mat.node_tree.links.new(vertex.outputs[0], shader.inputs["Base Color"])
        mesh.materials.append(mat)
    mesh.polygons.foreach_set("use_smooth", [True] * len(faces))
    if water:
        mesh.polygons.foreach_set("material_index", water)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(obj)
    return obj


def setup(scene, origin, angle, radius):
    colors = palette()
    rng = Random(141)
    c, s = cos(angle), sin(angle)

    def wrap(x, y, h):
        d = (radius - h) * sin(y / radius)
        z = radius - (radius - h) * cos(y / radius)
        return origin[0] + c * x - s * d, origin[1] + s * x + c * d, z

    def blend(a, b, weight):
        t = max(0, min(1, weight))
        return colors[a] * (1 - t) + colors[b] * t

    def field(x, y):
        # Noise on the cylinder itself prevents a join through the overhead ocean.
        q = Vector((x, radius * sin(y / radius), radius * cos(y / radius)))
        broad = noise.fractal(q / 117, 1, 2, 3)
        fine = noise.fractal(q / 38, 1, 2, 3)
        edge = max(abs(x), abs(y)) - 250
        shore = 500 - abs(y) + 42 * broad + 9 * fine
        island = 45 * (broad - 0.49) + 5 * fine
        coast = max(shore, min(island, -shore - 55))
        if coast < 0:
            rgb = blend("mistBlue", "harbourTeal", -coast / 25)
            return -1.2, rgb * (1 + 0.17 * fine), True
        if coast < 3:
            return -1.2 + coast * 0.42, colors["sandstone"], False
        slope = min(1, (coast - 3) / 55, max(0, edge / 85))
        h = -0.8 + slope * max(2, 15 + 13 * broad + 4 * fine)
        if shore < 0:
            return h, blend("mossLush", "darkGreen", coast / 14), False
        # Fields laid out in 32 m and 64 m plots, with green wooded boundaries.
        parcel = noise.noise(((x // 64) * 3.7, (y // 32) * 2.8, 1.2))
        meadow = blend("lawn", "freshGreen", 0.5 + 0.45 * fine)
        crop = blend("sage", "straw", 0.5 + parcel)
        return h, (meadow * 0.7 + crop * 0.3) * (0.97 + 0.22 * parcel), False

    vertices, faces, paint, wet, materials = [], [], [], [], []
    rows, cols = 210, ceil(tau * radius / 11)
    for i in range(rows + 1):
        x = -1150 + 2300 * i / rows
        for j in range(cols):
            y = -pi * radius + j * tau * radius / cols
            h, rgb, sea = field(x, y)
            vertices.append(wrap(x, y, h))
            paint.append(rgb)
            wet.append(sea)
        if i:
            for j in range(cols):
                a = (i - 1) * cols + j
                b = (i - 1) * cols + (j + 1) % cols
                faces.append((a, a + cols, b + cols, b))
                materials.append(
                    int(wet[a] and wet[b] and wet[a + cols] and wet[b + cols])
                )
    land = batch(scene, "Habitat coast", vertices, faces, paint, materials)
    # The shell would otherwise block the exterior sun and HDR sky over the city.
    land.visible_shadow = False
    land.visible_diffuse = False

    vertices, faces, paint = [], [], []

    def rings(x, y, h, levels, count, rgb):
        # Each tree grows inward along local gravity's opposite, even overhead.
        for row, (z, spread, value) in enumerate(levels):
            start = len(vertices)
            for k in range(count):
                t = tau * k / count
                r = spread * rng.uniform(0.81, 1.17)
                vertices.append(wrap(x + r * cos(t), y + r * sin(t), h + z))
                paint.append(rgb * value)
                if row:
                    a, b = start + k, start + (k + 1) % count
                    faces.append((a - count, b - count, b, a))
        faces.append(tuple(range(start, start + count)))

    for _ in range(145):
        mx, my = rng.uniform(-1130, 1130), rng.uniform(-540, 540)
        for _ in range(rng.randint(3, 10)):
            x, y = mx + rng.gauss(0, 16), my + rng.gauss(0, 16)
            if max(abs(x), abs(y)) < 262 or abs(x) > 1146:
                continue
            h, _, sea = field(x, y)
            if sea or h < 0.5:
                continue
            size = rng.uniform(4, 11)
            rings(
                x,
                y,
                h,
                [(-1, 0.24, 0.65), (size * 0.6, 0.12, 1)],
                4,
                colors["barkBrown"],
            )
            leaf = blend("darkGreen", "freshGreen", rng.uniform(0.08, 0.76))
            levels = [
                (0.3, 0.14, 0.44),
                (0.58, 0.37, 0.8),
                (0.83, 0.3, 1),
                (1, 0.11, 1.18),
            ]
            rings(x, y, h, [(z * size, r * size, v) for z, r, v in levels], 6, leaf)
    trees = batch(scene, "Habitat groves", vertices, faces, paint)
    return land, trees
