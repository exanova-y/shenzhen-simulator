// Builds public/models/rhaphiolepis.glb, a clipped Indian hawthorn in flower, from the larger
// of the two shrubs in "Rhaphiolepis_Oriental_Pink" (CGTrader, Royalty Free; see
// public/models/SOURCES.md). Run with `pnpm models:rhaphiolepis <the .fbx> <its maps folder>`;
// needs Blender (BLENDER=path, or the macOS app), which reads the FBX. Source not committed.
//
// The shrub is ~1.65M triangles of modelled leaves (no cut-outs) and blossoms, coloured by
// vertex colour. Leaves become cards cut by the leaf's own outline (drawn from its UVs),
// in four greens measured from the model; blossoms become small five-petal cards in their
// measured pinks. Leaves and blossoms share one atlas, so one material draws the shrub.
import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { atlas, blossom, inTile, leafTile, shades } from './blossomAtlas.ts'
import { mound, parts, readObj, writeGlb } from './foliageCards.ts'
import { fitCard, type Card } from './leafCard.ts'

const [fbx, maps] = process.argv.slice(2)
if (!fbx || !maps) throw new Error('usage: pnpm models:rhaphiolepis <file.fbx> <maps folder>')
const OUT = new URL('../public/models/rhaphiolepis.glb', import.meta.url).pathname
const BLENDER = process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender'
const SHRUB = 'Rhaphiolepis_Oriental_Pink_002' // the larger, 1.03 × 0.57 m
const CARDS = 4500
const FLOWERS = 1500
const PETAL = 0.3 // how much redder than green a blossom part must be to count as petal

// --- Blender reads the FBX and writes the shrub as OBJ, in metres, y up, vertex colours kept.
const scratch = mkdtempSync(join(tmpdir(), 'rhaphiolepis-'))
const obj = join(scratch, 'shrub.obj')
const python = `import bpy
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=${JSON.stringify(fbx)})
for ob in bpy.context.scene.objects: ob.select_set(ob.name == ${JSON.stringify(SHRUB)})
bpy.ops.wm.obj_export(filepath=${JSON.stringify(obj)}, export_selected_objects=True,
  export_colors=True, export_materials=True, export_normals=False,
  forward_axis='NEGATIVE_Z', up_axis='Y')`
execFileSync(BLENDER, ['-b', '--factory-startup', '--python-expr', python], { stdio: 'ignore' })

const isBlossom = (m: string) => m.startsWith('Material')
const { v, col, vt, faces } = await readObj(obj, (_, m) => m === 'leaf' || isBlossom(m))
const leafFaces = faces.get('leaf') ?? []
const blossomFaces = [...faces].filter(([m]) => isBlossom(m)).flatMap(([, f]) => f)
const leaves = parts(leafFaces)
const mean = (part: Map<number, number>, data: number[]) =>
  [0, 1, 2].map((k) => [...part.keys()].reduce((s, p) => s + data[3 * p + k], 0) / part.size)

// --- The atlas: four leaf greens and four blossom pinks, measured from the vertex colours.
const leafShades = shades(leaves.map((part) => mean(part, col)))
// The blossom material also holds grey stamens; only the petals (pink: red well above green) get cards.
const blossoms = parts(blossomFaces).filter((part) => {
  const [r, g] = mean(part, col)
  return r - g > PETAL
})
const blossomShades = shades(blossoms.map((part) => mean(part, col)))
const firstLeaves = new Set(leaves.slice(0, 40).flatMap((part) => [...part.keys()]))
const outline = leafFaces
  .filter((face) => firstLeaves.has(face[0][0]))
  .map((face) => face.map(([, t]) => [vt[2 * t], 1 - vt[2 * t + 1]]))
const vein = await sharp(join(maps, 'Rhaphiolepis_Oriental_Pink_leaf R.jpg'))
const tiles = await Promise.all([
  ...leafShades.classes.map((rgb) => leafTile(vein.clone(), outline, rgb)),
  ...blossomShades.classes.map((rgb) => blossom(rgb)),
])
const color = await atlas(tiles)

// --- Cards: a seeded share of the leaves, fitted (leafCard.ts); blossoms as small squares.
let seed = 11
const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
const cards: Card[] = []
const keepLeaf = CARDS / leaves.length
const grow = Math.sqrt(1 / keepLeaf) * 0.95
leaves.forEach((part, i) => {
  if (random() > keepLeaf) return
  const pts = [...part].map(([p, t]) => ({
    x: [v[3 * p], v[3 * p + 1], v[3 * p + 2]],
    u: vt[2 * t],
    w: vt[2 * t + 1],
  }))
  const card = fitCard(pts, grow)
  if (!card) return
  const shade = leafShades.of[i]
  cards.push({ ...card, uv: card.uv.map((st) => inTile(shade, st)) })
})
const keepBlossom = FLOWERS / blossoms.length
blossoms.forEach((part, i) => {
  if (random() > keepBlossom) return
  const pts = [...part.keys()].map((p) => [v[3 * p], v[3 * p + 1], v[3 * p + 2]])
  const c = [0, 1, 2].map((k) => pts.reduce((s, q) => s + q[k], 0) / pts.length)
  const r = Math.max(0.012, ...pts.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2])))
  // A square across the blossom, turned at random about the vertical through it.
  const a = random() * Math.PI * 2
  const [ex, ez] = [Math.cos(a) * r * 1.4, Math.sin(a) * r * 1.4]
  const corners = [
    [c[0] - ex, c[1] - r * 1.4, c[2] - ez],
    [c[0] + ex, c[1] - r * 1.4, c[2] + ez],
    [c[0] + ex, c[1] + r * 1.4, c[2] + ez],
    [c[0] - ex, c[1] + r * 1.4, c[2] - ez],
  ]
  const square = [
    [0, 1],
    [1, 1],
    [1, 0],
    [0, 0],
  ]
  const shade = 4 + blossomShades.of[i]
  cards.push({ corners, uv: square.map((st) => inTile(shade, st)) })
})

const geometry = mound(cards, 1)
await writeGlb(OUT, 'rhaphiolepis', geometry, { color })
const size = geometry.size.map((x) => x.toFixed(2)).join(' × ')
console.log(
  `${leaves.length} leaves, ${blossoms.length} blossoms → ${cards.length} cards, ` +
    `${geometry.index.length / 3} triangles, ${size} m`,
)
