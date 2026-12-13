"""Compact, vertex-painted GLB for inspecting the bend without the full Cycles assets."""

import json
import struct
from collections import defaultdict
from functools import lru_cache

import numpy as np
from mathutils import Vector


def array(items, key, width=3, dtype=np.float32):
    values = np.empty((len(items), width), dtype=dtype)
    items.foreach_get(key, values.ravel())
    return values


@lru_cache(None)
def pigment(material):
    # Preview textures as their alpha-weighted average. This export runs in
    # a disposable Blender process. Never save changes to the source images.
    color = np.array(material.diffuse_color[:3])
    if not material.node_tree:
        return color
    nodes = material.node_tree.nodes
    shader = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
    if shader:
        color = np.array(shader.inputs["Base Color"].default_value[:3])
    for n in nodes:
        if n.type != "TEX_IMAGE" or not n.image or n.image.colorspace_settings.is_data:
            continue
        n.image.scale(32, 32)
        pixels = np.array(n.image.pixels[:]).reshape(-1, 4)
        if pixels[:, 3].sum() > 0:
            color *= np.average(pixels[:, :3], axis=0, weights=pixels[:, 3])
        break
    return color


def geometry(scene):
    groups = defaultdict(list)
    for obj in scene.objects:
        if obj.type != "MESH" or obj.hide_render:
            continue
        mesh = obj.data
        mat = obj.active_material
        # Tiny fixtures and the largest individual meadow batches dominate
        # transfer size. The detailed plants remain in the Blender source.
        if not mat or max(obj.dimensions) < 0.65:
            continue
        if len(mesh.polygons) > 100000 and obj.dimensions.z < 3:
            continue
        role = "City"
        if obj.name.startswith("Habitat window"):
            role = "Window"
        elif obj.name.startswith("Habitat "):
            role = obj.name
        elif mat.name in ("Canal water", "marble"):
            role = mat.name
        elif mat.diffuse_color[3] < 0.95:
            role = "Glass"
        mesh.calc_loop_triangles()
        faces = array(mesh.loop_triangles, "vertices", 3, np.uint32)
        if not len(faces):
            continue
        transform = np.asarray(obj.matrix_world)
        xyz = array(mesh.vertices, "co") @ transform[:3, :3].T + transform[:3, 3]
        xyz = xyz[:, [0, 2, 1]]
        xyz[:, 2] *= -1
        field = mesh.color_attributes.active_color
        color = np.ones_like(xyz)
        if field:
            rgb = array(field.data, "color", 4)[:, :3]
            if field.domain == "POINT":
                color = rgb
            elif field.domain == "CORNER":
                color[array(mesh.loops, "vertex_index", 1, np.int32).ravel()] = rgb
        if role == "Window":
            color = color / (1 + color)
        elif not obj.name.startswith("Habitat "):
            color *= pigment(mat)
        groups[role].append((xyz, color, faces))
    return groups


def write(scene, path):
    # One primitive per finish. Omitted normals request flat face normals in
    # glTF, keeping the hard edges of the towers without splitting vertices.
    data = bytearray()
    doc = dict(
        asset={"version": "2.0"},
        scene=0,
        scenes=[{"nodes": []}],
        nodes=[],
        meshes=[],
        materials=[],
        bufferViews=[],
        accessors=[],
    )

    # Carry the saved Blender compositions through to the orbit viewer.
    views = {}
    for key, name in [("axis", "Habitat axis"), ("canal", "Canal under the hub")]:
        camera = scene.objects[name]
        eye = camera.matrix_world.translation
        aim = camera.matrix_world @ Vector((0, 0, -(460 if key == "axis" else 208)))
        views[key] = dict(
            eye=[eye.x, eye.z, -eye.y],
            target=[aim.x, aim.z, -aim.y],
            lens=camera.data.lens,
        )
    doc["scenes"][0]["extras"] = views

    def accessor(a, kind, component, **properties):
        index = len(doc["bufferViews"])
        doc["bufferViews"].append(
            dict(buffer=0, byteOffset=len(data), byteLength=a.nbytes)
        )
        data.extend(a.tobytes())
        data.extend(bytes(-len(data) % 4))
        doc["accessors"].append(
            dict(
                bufferView=index,
                componentType=component,
                type=kind,
                count=len(a),
                **properties,
            )
        )
        return index

    for i, (role, parts) in enumerate(geometry(scene).items()):
        xyz = np.concatenate([p[0] for p in parts]).astype("<f4")
        color = np.concatenate([p[1] for p in parts])
        offsets = np.cumsum([0] + [len(p[0]) for p in parts[:-1]])
        faces = np.concatenate(
            [p[2] + start for p, start in zip(parts, offsets)]
        ).astype("<u4")
        assert (
            np.isfinite(xyz).all()
            and np.isfinite(color).all()
            and faces.max() < len(xyz)
        )
        rgb = np.rint(np.clip(color, 0, 1) * 255).astype("u1")
        position = accessor(
            xyz, "VEC3", 5126, min=xyz.min(0).tolist(), max=xyz.max(0).tolist()
        )
        # Four bytes per vertex keep the next attribute aligned on all GPUs.
        rgba = np.column_stack((rgb, np.full(len(rgb), 255, dtype="u1")))
        paint = accessor(rgba, "VEC4", 5121, normalized=True)
        indices = accessor(faces.ravel(), "SCALAR", 5125)
        attrs = dict(POSITION=position, COLOR_0=paint)
        primitive = dict(attributes=attrs, indices=indices, material=i)
        doc["meshes"].append(dict(primitives=[primitive], name=role))
        doc["nodes"].append(dict(mesh=i, name=role))
        doc["scenes"][0]["nodes"].append(i)
        rough = {"marble": 0.26, "Canal water": 0.08, "Glass": 0.21}.get(role, 0.85)
        finish = dict(metallicFactor=0, roughnessFactor=rough)
        material = dict(name=role, doubleSided=True, pbrMetallicRoughness=finish)
        if role == "Window":
            doc["extensionsUsed"] = ["KHR_materials_unlit"]
            material["extensions"] = {"KHR_materials_unlit": {}}
        doc["materials"].append(material)
        print(role, len(faces), "triangles", flush=True)
    doc["buffers"] = [{"byteLength": len(data)}]
    header = json.dumps(doc).encode()
    header += b" " * (-len(header) % 4)
    with path.open("wb") as file:
        file.write(
            struct.pack(
                "<4sIII4s",
                b"glTF",
                2,
                28 + len(header) + len(data),
                len(header),
                b"JSON",
            )
        )
        file.write(header)
        file.write(struct.pack("<I4s", len(data), b"BIN\0"))
        file.write(data)
