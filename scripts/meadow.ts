// Builds public/models/meadow.glb: the props of four particle settings of the "grass field"
// pack (cut grass, small plants #1 and #2, wild flowers; see public/models/SOURCES.md), each
// stood upright and sized as the pack's own particle systems stand and size them.
// Run with `pnpm models:meadow "<grass field.blend>"`; needs Blender (BLENDER=path, or the
// macOS app), run with scripts in the .blend disabled. The pack is not committed.
//
// Blender itself scatters each setting on a plane and reports one instance of every prop:
// that instance's rotation and the prop's own scale are baked into the exported mesh (the
// props disagree on which local axis is up: most Y, the dandelions X), its random particle
// size divided out. Scattering, turning and sizing in metres is left to src/scene/Meadow.tsx.
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions'
import { dedup, prune, quantize } from '@gltf-transform/functions'
import sharp from 'sharp'

const [blend] = process.argv.slice(2)
if (!blend) throw new Error('usage: pnpm models:meadow "<grass field.blend>"')
const BLENDER = process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender'
const OUT = new URL('../public/models/meadow.glb', import.meta.url).pathname
/** pack setting → the name Meadow.tsx knows it by */
const SETTINGS = {
  cutted_grass: 'cut',
  'small_plants #1': 'herbs',
  'small plants #2': 'ferns',
  savage_flowers: 'flowers',
}
const TEXTURE = 512 // px: a prop card is a hand's breadth on screen at walking distance
const OWN = 0.35 // how much of a card's own normal survives the bend toward up

/**
 * A card's image as a square WebP. Squared, not kept to shape: a blade strip of 319 × 3871
 * px would keep 42 px across at 512 tall, and at a few metres the mip levels average its
 * few opaque pixels below the cut-out, so the grass vanishes. And bled: each transparent
 * pixel takes the colour of the leaf nearby (a blur of colour weighted by alpha), not the
 * black it was saved with, which the mip levels would otherwise draw in as a dark rim.
 */
async function bleed(image: Uint8Array): Promise<Uint8Array> {
  const S = TEXTURE
  const raw = { raw: { width: S, height: S, channels: 4 as const } }
  const rgba = await sharp(image).resize(S, S, { fit: 'fill' }).ensureAlpha().raw().toBuffer()
  const weighted = Buffer.from(rgba)
  for (let i = 0; i < S * S; i++)
    for (let k = 0; k < 3; k++) weighted[4 * i + k] = (rgba[4 * i + k] * rgba[4 * i + 3]) / 255
  const near = await sharp(weighted, raw).blur(6).raw().toBuffer()
  for (let i = 0; i < S * S; i++) {
    if (rgba[4 * i + 3] >= 128) continue
    const a = Math.max(1, near[4 * i + 3])
    for (let k = 0; k < 3; k++) rgba[4 * i + k] = Math.min(255, (near[4 * i + k] * 255) / a)
  }
  return sharp(rgba, raw).webp({ quality: 85, alphaQuality: 100 }).toBuffer()
}

const scratch = mkdtempSync(join(tmpdir(), 'meadow-'))
const raw = join(scratch, 'meadow.glb')
const python = `import bpy, mathutils
settings = ${JSON.stringify(SETTINGS)}
bpy.ops.mesh.primitive_plane_add(size=2)
plane = bpy.context.active_object
out = bpy.data.collections.new('export')
bpy.context.scene.collection.children.link(out)
for setting, key in settings.items():
    bpy.context.view_layer.objects.active = plane
    bpy.ops.object.particle_system_add()
    plane.particle_systems[-1].settings = bpy.data.particles[setting]
    seen = set()
    for inst in bpy.context.evaluated_depsgraph_get().object_instances:
        if not (inst.is_instance and inst.parent and inst.parent.original == plane): continue
        obj = inst.object.original
        if obj.name in seen: continue
        seen.add(obj.name)
        m = inst.matrix_world.to_3x3()
        p = m.to_scale().x / obj.matrix_world.to_scale().x
        bake = (m * (1 / p)).to_4x4()
        mesh = obj.data.copy()
        mesh.transform(bake)
        prop = bpy.data.objects.new(key + '|' + obj.name, mesh)
        out.objects.link(prop)
    bpy.ops.object.particle_system_remove()
# The pack's materials are Cycles mixes (transparent, translucent, glossy, diffuse) that
# glTF cannot carry: each becomes its image's colour and alpha on a Principled BSDF.
for m in {s.material for o in out.objects for s in o.material_slots if s.material}:
    image = next((n.image for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image), None)
    if image is None: continue
    nodes, links = m.node_tree.nodes, m.node_tree.links
    nodes.clear()
    bsdf = nodes.new('ShaderNodeBsdfPrincipled')
    tex = nodes.new('ShaderNodeTexImage')
    tex.image = image
    links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    links.new(tex.outputs['Alpha'], bsdf.inputs['Alpha'])
    links.new(bsdf.outputs['BSDF'], nodes.new('ShaderNodeOutputMaterial').inputs['Surface'])
bpy.ops.object.select_all(action='DESELECT')
for o in out.objects: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=${JSON.stringify(raw)}, export_format='GLB',
  use_selection=True, export_yup=True, export_apply=False, export_image_format='AUTO')`
execFileSync(
  BLENDER,
  ['-b', '--factory-startup', '--disable-autoexec', blend, '--python-expr', python],
  {
    stdio: 'ignore',
  },
)

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const doc = await io.read(raw)
// Cut out, not blended: blended cards do not write depth and sort wrongly in a meadow.
for (const material of doc.getRoot().listMaterials())
  material.setAlphaMode('MASK').setAlphaCutoff(0.5).setDoubleSided(true).setMetallicFactor(0)
// Upright cards lit edge-on by a high sun go black: each normal is bent mostly upward
// (glTF is y up), so a prop is lit as the lawn it stands in is, keeping a little of its own
// facing for modelling.
for (const mesh of doc.getRoot().listMeshes())
  for (const primitive of mesh.listPrimitives()) {
    const normals = primitive.getAttribute('NORMAL')
    if (!normals) continue
    const n = [0, 0, 0]
    for (let i = 0; i < normals.getCount(); i++) {
      normals.getElement(i, n)
      const bent = [n[0] * OWN, n[1] * OWN + 1, n[2] * OWN]
      const l = Math.hypot(...bent)
      normals.setElement(
        i,
        bent.map((x) => x / l),
      )
    }
  }
doc.createExtension(EXTTextureWebP).setRequired(true)
await doc.transform(dedup(), prune(), quantize())
for (const texture of doc.getRoot().listTextures())
  texture.setImage(await bleed(texture.getImage()!)).setMimeType('image/webp')
await io.write(OUT, doc)
const nodes = doc
  .getRoot()
  .listNodes()
  .filter((n) => n.getMesh())
const count = (key: string) => nodes.filter((n) => n.getName().startsWith(`${key}|`)).length
console.log(
  Object.values(SETTINGS)
    .map((key) => `${key} ${count(key)}`)
    .join(', ') + ` props; ${doc.getRoot().listTextures().length} textures → ${OUT}`,
)
