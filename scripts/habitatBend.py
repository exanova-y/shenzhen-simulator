"""Roll the flat Blender snapshot across the mall. Coordinates are metres, Z up."""

import math

import bmesh
import bpy
import numpy as np
from mathutils import Matrix

# The maximum chord error at R=240 is 8.4 mm, below the paving layer spacing.
STEP = 4


def coords(mesh):
    xyz = np.empty((len(mesh.vertices), 3), dtype=np.float32)
    mesh.vertices.foreach_get("co", xyz.ravel())
    return xyz


def cut(mesh, axis, offset):
    if np.ptp(offset) <= STEP:
        return
    edges = np.empty((len(mesh.edges), 2), dtype=np.int32)
    mesh.edges.foreach_get("vertices", edges.ravel())
    if not np.any(np.abs(offset[edges[:, 0]] - offset[edges[:, 1]]) > STEP):
        return
    # Split only across the tube. Vertical and longitudinal lines stay straight.
    # Shared cut planes keep stacked layers coincident even on the longest slabs.
    bm = bmesh.new()
    bm.from_mesh(mesh)
    for d in range(
        math.ceil(offset.min() / STEP) * STEP, math.ceil(offset.max()), STEP
    ):
        bmesh.ops.bisect_plane(
            bm,
            geom=[*bm.verts, *bm.edges, *bm.faces],
            dist=1e-5,
            plane_co=(*tuple(axis * d), 0),
            plane_no=(*axis, 0),
        )
    bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bm.to_mesh(mesh)
    bm.free()


def roll(xyz, origin, axis, radius, core):
    across = (xyz[:, :2] - origin) @ axis
    angle = across / radius
    radial = np.maximum(core, radius - xyz[:, 2])
    xyz[:, :2] += np.outer(radial * np.sin(angle) - across, axis)
    xyz[:, 2] = radius - radial * np.cos(angle)


def setup(scene, origin, angle, radius, core, checks):
    axis = np.array([-math.sin(angle), math.cos(angle)])
    # Compare Blender against physics/bend.ts at ground, tower and core heights.
    for point, expected in checks:
        test = np.array([point], dtype=float)
        roll(test, origin, axis, radius, core)
        np.testing.assert_allclose(test[0], expected, atol=1e-5)
    objects = [o for o in scene.objects if o.type == "MESH"]
    for obj in objects:
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        mesh = obj.data
        mesh.transform(obj.matrix_world)
        obj.parent = None
        obj.matrix_world = Matrix.Identity(4)
        xyz = coords(mesh)
        if not len(xyz):
            continue
        cut(mesh, axis, xyz[:, :2] @ axis)
        xyz = coords(mesh)
        roll(xyz, origin, axis, radius, core)
        mesh.vertices.foreach_set("co", xyz.ravel())
        # Imported split normals belong to the old tangent plane.
        if mesh.has_custom_normals:
            mesh.attributes.remove(mesh.attributes["custom_normal"])
        mesh.update()
    bpy.context.view_layer.update()
    print(
        "Bent",
        len(objects),
        "meshes. Matched",
        len(checks),
        "physics probes.",
        flush=True,
    )
