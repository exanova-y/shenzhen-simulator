# Blender's side of scripts/worldBlend.ts, run inside Blender (its own Python, not uv):
#   build <spec.json> <out.blend>   lay the world's things out as objects, OSM as reference
#   read  <out.json>                dump every thing's object, as it now stands, to JSON
# All mapping between records and transforms is in TypeScript (scripts/worldObjects.ts and
# worldRecords.ts), where it is tested; this file only makes and reads objects.
import json
import re
import sys
from pathlib import Path

import bmesh
import bpy

ASSET = (
    "asset:"  # collections holding one plant model each, 1 m tall, base at the origin
)
REFERENCE = "OpenStreetMap (reference)"
COLOURS = {
    "beds": (0.35, 0.3, 0.22, 1),
    "bridges": (0.55, 0.4, 0.25, 1),
    "bays": (0.3, 0.5, 0.8, 1),
    "solar": (0.15, 0.2, 0.45, 1),
    "shacks": (0.7, 0.45, 0.3, 1),
    "seats": (0.9, 0.9, 0.2, 1),
    "boats": (0.9, 0.5, 0.1, 1),
    "guards": (0.2, 0.3, 0.6, 1),
    "chairs": (0.8, 0.2, 0.2, 1),
    "psa": (0.9, 0.1, 0.1, 1),
    "flautist": (0.6, 0.2, 0.7, 1),
}


def collection(name, parent=None):
    found = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if found.name not in (parent or bpy.context.scene.collection).children:
        (parent or bpy.context.scene.collection).children.link(found)
    return found


def material(kind):
    found = bpy.data.materials.get(kind)
    if not found:
        found = bpy.data.materials.new(kind)
        found.diffuse_color = COLOURS.get(kind, (0.5, 0.5, 0.5, 1))
    return found


def unit_box():
    if "unit box" not in bpy.data.meshes:
        mesh = bpy.data.meshes.new("unit box")
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1)
        b.to_mesh(mesh)
    return bpy.data.meshes["unit box"]


def wedge():
    """A flat arrow 1 m long pointing along +x: which way a seat, guard or boat faces."""
    if "wedge" not in bpy.data.meshes:
        mesh = bpy.data.meshes.new("wedge")
        mesh.from_pydata(
            [(0.6, 0, 0.1), (-0.4, 0.3, 0.1), (-0.4, -0.3, 0.1)], [], [(0, 1, 2)]
        )
    return bpy.data.meshes["wedge"]


def asset(species, path):
    name = ASSET + species
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]
    holder = bpy.data.collections.new(name)
    for o in new:
        for c in o.users_collection:
            c.objects.unlink(o)
        holder.objects.link(o)
    corners = [
        o.matrix_world @ v.co for o in new if o.type == "MESH" for v in o.data.vertices
    ]
    lo = [min(c[i] for c in corners) for i in range(3)]
    hi = [max(c[i] for c in corners) for i in range(3)]
    root = bpy.data.objects.new(name + " (fit)", None)
    holder.objects.link(root)
    for o in new:
        if not o.parent:
            o.parent = root
    s = 1 / (hi[2] - lo[2])
    root.scale = (s, s, s)
    root.location = (-(lo[0] + hi[0]) / 2 * s, -(lo[1] + hi[1]) / 2 * s, -lo[2] * s)
    collection("assets").children.link(holder)
    return holder


def place(thing, assets):
    kind, shape = thing["kind"], thing["shape"]
    if shape == "curve":
        data = bpy.data.curves.new(kind, "CURVE")
        data.dimensions = "3D"
        spline = data.splines.new("POLY")
        spline.points.add(len(thing["points"]) - 1)
        for p, (x, y, z) in zip(spline.points, thing["points"]):
            p.co = (x, y, z, 1)
        spline.use_cyclic_u = bool(thing.get("closed"))
        data.bevel_depth = 0.08
        obj = bpy.data.objects.new(kind, data)
    elif shape == "asset":
        obj = bpy.data.objects.new(thing["asset"], None)
        obj.instance_type = "COLLECTION"
        obj.instance_collection = asset(thing["asset"], assets[thing["asset"]])
    else:
        obj = bpy.data.objects.new(kind, unit_box() if shape == "box" else wedge())
        # The box and wedge meshes are shared, so each object holds its colour itself.
        if not obj.data.materials:
            obj.data.materials.append(None)
        obj.material_slots[0].link = "OBJECT"
        obj.material_slots[0].material = material(kind)
    obj.location = thing["location"]
    obj.rotation_euler = (0, 0, thing["rotation"])
    obj.scale = thing["scale"]
    obj["kind"], obj["shape"] = kind, shape
    obj["record"] = json.dumps(thing["record"])
    obj["order"], obj["basis"] = thing["order"], json.dumps(thing["basis"])
    collection(kind, collection("world")).objects.link(obj)


def reference(osm):
    """Buildings as blocks and paving as sheets, unselectable: placed things go round them."""
    holder = collection(REFERENCE)
    holder.hide_select = True
    for kind, rings in (("buildings", osm["buildings"]), ("paving", osm["surfaces"])):
        mesh, b = bpy.data.meshes.new(kind), bmesh.new()
        for ring, height in rings:
            face = b.faces.new([b.verts.new((x, y, -0.02)) for x, y in ring])
            if height > 0:
                top = bmesh.ops.extrude_face_region(b, geom=[face])["geom"]
                up = [v for v in top if isinstance(v, bmesh.types.BMVert)]
                bmesh.ops.translate(b, verts=up, vec=(0, 0, height))
        b.to_mesh(mesh)
        obj = bpy.data.objects.new(kind, mesh)
        obj.display_type = "WIRE" if kind == "buildings" else "SOLID"
        holder.objects.link(obj)


def build(spec_path, out):
    bpy.ops.wm.read_homefile(use_empty=True)
    spec = json.loads(Path(spec_path).read_text())
    assets_layer = collection("assets")
    reference(spec["reference"])
    for thing in spec["things"]:
        place(thing, spec["assets"])
    # The models are only instanced: their own copies stay out of the scene.
    bpy.context.view_layer.layer_collection.children[assets_layer.name].exclude = True
    bpy.context.scene.unit_settings.system = "METRIC"
    # Opens on the plants' own textures, with room to see the whole street.
    for screen in bpy.data.screens:
        for area in (a for a in screen.areas if a.type == "VIEW_3D"):
            area.spaces[0].shading.color_type = "TEXTURE"
            area.spaces[0].clip_end = 3000
    bpy.ops.wm.save_as_mainfile(filepath=out)


def read(out):
    dumped = []
    for obj in bpy.data.objects:
        if "kind" not in obj or obj.users_collection[0].name.startswith(ASSET):
            continue
        m = obj.matrix_world
        thing = {
            "kind": obj["kind"],
            "shape": obj["shape"],
            "record": json.loads(obj["record"]),
            "location": list(m.to_translation()),
            "rotation": m.to_euler().z,
            "scale": list(m.to_scale()),
            "order": obj.get("order"),
            "basis": json.loads(obj.get("basis", "null")),
        }
        if obj.instance_collection:
            # Duplicating an instance with its collection gives Blender's copy a numbered
            # name (asset:ixora.001); the species is the name without it.
            name = obj.instance_collection.name.removeprefix(ASSET)
            thing["asset"] = re.sub(r"\.\d{3}$", "", name)
        if obj.type == "CURVE":
            spline = obj.data.splines[0]
            thing["points"] = [list(m @ p.co.xyz) for p in spline.points]
            thing["closed"] = spline.use_cyclic_u
        dumped.append(thing)
    Path(out).write_text(json.dumps(dumped))


args = sys.argv[sys.argv.index("--") + 1 :]
build(*args[1:]) if args[0] == "build" else read(*args[1:])
