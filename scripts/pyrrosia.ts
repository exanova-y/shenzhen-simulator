// Builds public/models/pyrrosia.glb, the hedge mound, from PANDORA-Land's "New Plant High
// detail Pyrrosia Lingua Hedge Sphere" (CGTrader, Royalty Free; see public/models/SOURCES.md).
// Run with `pnpm models:pyrrosia <the .obj> <its Maps folder>`; the source is not committed.
//
// The source is ~360k triangles per bush: far too heavy to plant ~100 times. Its bark is
// almost all hidden inside the crown, so it is dropped. Each leaf (a curved strip of ~6
// triangles) becomes one flat card fitted to it, a quarter-ish of the leaves are kept, and
// those are enlarged so the crown stays as full: about 12k triangles in all.
import { join } from 'node:path'
import sharp from 'sharp'
import { mound, parts, readObj, writeGlb } from './foliageCards.ts'
import { fitCard, type Card } from './leafCard.ts'

const [obj, maps] = process.argv.slice(2)
if (!obj || !maps) throw new Error('usage: pnpm models:pyrrosia <file.obj> <Maps folder>')
const OUT = new URL('../public/models/pyrrosia.glb', import.meta.url).pathname
const BUSH = 'Pyrrosia_Lingua_Hedge_Sphere03' // the wide mound, 2.2 × 0.88 m: a hedge's shape
const LEAF = 'vray_Material__13'
const CARDS = 6000
const TEXTURE = 1024 // px
const MM = 0.001

const { v, vt, faces } = await readObj(obj, (o, m) => o === BUSH && m === LEAF)
const leaves = parts(faces.get(LEAF) ?? [])

// --- A seeded share of the leaves, each fitted with a card (leafCard.ts).
let seed = 7
const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
const keep = CARDS / leaves.length
const grow = Math.sqrt(1 / keep) * 0.95 // fewer leaves, each bigger, overlapping so no sky shows
const cards: Card[] = []
for (const corners of leaves) {
  if (random() > keep) continue
  const pts = [...corners].map(([p, t]) => ({
    x: [v[3 * p], v[3 * p + 1], v[3 * p + 2]],
    u: vt[2 * t],
    w: vt[2 * t + 1],
  }))
  const card = fitCard(pts, grow)
  if (card) cards.push(card)
}
const geometry = mound(cards, MM)

// --- Textures: the leaf colour with the opacity map as alpha, and the normal map; 1K WebP.
const map = (name: string) => join(maps, `Pyrrosia_Lingua_Box_Hedge_${name}.jpeg`)
// Interleaved by hand: joinChannel with a greyscale JPEG silently kept 3 channels, and the
// leaves came out as solid rectangles.
const raw = (name: string, channel: 0 | null) => {
  const img = sharp(map(name)).resize(TEXTURE, TEXTURE).removeAlpha()
  return (channel === null ? img : img.extractChannel(channel)).raw().toBuffer()
}
const [rgb, alpha] = await Promise.all([raw('Leaf', null), raw('Leaf_Opacity', 0)])
const rgba = Buffer.alloc(TEXTURE * TEXTURE * 4)
for (let i = 0; i < TEXTURE * TEXTURE; i++) {
  rgba.set(rgb.subarray(3 * i, 3 * i + 3), 4 * i)
  rgba[4 * i + 3] = alpha[i]
}
const color = await sharp(rgba, { raw: { width: TEXTURE, height: TEXTURE, channels: 4 } })
  .webp({ quality: 85, alphaQuality: 100 })
  .toBuffer()
if (!(await sharp(color).metadata()).hasAlpha) throw new Error('leaf texture lost its alpha')
const normal = await sharp(map('Leaf_Normal'))
  .resize(TEXTURE, TEXTURE)
  .webp({ quality: 90 })
  .toBuffer()

await writeGlb(OUT, 'pyrrosia', geometry, { color, normal })
const size = geometry.size.map((x) => x.toFixed(2)).join(' × ')
console.log(
  `${leaves.length} leaves → ${cards.length} cards, ${geometry.index.length / 3} triangles, ${size} m`,
)
