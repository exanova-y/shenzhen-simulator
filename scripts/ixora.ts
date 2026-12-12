// Builds public/models/ixora.glb, a flowering Ixora (jungle geranium), from "Ixora plant set
// 03" (CGTrader, Royalty Free; see public/models/SOURCES.md). Run with
// `pnpm models:ixora <the .obj> [red|yellow|purple]`; the source is not committed.
//
// The source is 1.36M triangles in one material with no maps and no vertex colours: leaves,
// florets, floret tubes and branches are told apart by their parts' size alone (measured
// in the Blender check recorded in CHANGELOG.md). Leaves (long, strongly curved) become a
// few cards each along their length; each floret becomes a four-petal card; tubes and
// branches, hidden under the flower heads and leaves, are dropped. The atlas is drawn here:
// leaf tiles cut by the model's own leaf outline, florets in Ixora red.
import sharp from 'sharp'
import { atlas, blossom, inTile, leafTile } from './blossomAtlas.ts'
import { mound, parts, readObj, writeGlb } from './foliageCards.ts'
import { discCard, fitCard, type Card, type Sample } from './leafCard.ts'

const MM = 0.001
const FLORET = 90 // vertices in one floret part; the tubes have 30, buds 57, leaves 26–35
const LEAF = { most: 50, reach: 100 } // a leaf: at most this many vertices, longer than this (mm)
const SEGMENTS = 3 // cards per leaf, along its length, so its curve survives
const FLORETS = 1800 // kept; each enlarged so the flower heads stay as full
// sRGB, as seen on street plantings: glossy dark green, the youngest leaves lighter.
const GREENS = [
  [40, 70, 34],
  [48, 82, 38],
  [58, 94, 42],
  [78, 116, 50],
]
// Flower heads in the street's three cultivars: scarlet, golden yellow, and violet.
const BLOOMS: Record<string, { petals: number[][]; eye: string }> = {
  red: {
    petals: [
      [214, 38, 40],
      [229, 50, 43],
      [238, 74, 46],
      [242, 98, 52],
    ],
    eye: '#f6c445',
  },
  yellow: {
    petals: [
      [236, 170, 30],
      [244, 186, 40],
      [248, 202, 60],
      [250, 216, 92],
    ],
    eye: '#e07a1e',
  },
  purple: {
    petals: [
      [118, 56, 150],
      [136, 68, 168],
      [156, 86, 184],
      [176, 110, 200],
    ],
    eye: '#f4e2a0',
  },
}

const [obj, bloom = 'red'] = process.argv.slice(2)
if (!obj || !(bloom in BLOOMS))
  throw new Error('usage: pnpm models:ixora <file.obj> [red|yellow|purple]')
// Red is plain ixora.glb, as first built; the other colours are named for their bloom.
const NAME = bloom === 'red' ? 'ixora' : `ixora-${bloom}`
const OUT = new URL(`../public/models/${NAME}.glb`, import.meta.url).pathname

const { v, vt, faces } = await readObj(obj, () => true)
const all = [...faces.values()].flat()
const point = (p: number) => [v[3 * p], v[3 * p + 1], v[3 * p + 2]]
const reach = (ps: number[]) =>
  Math.max(
    ...[0, 1, 2].map((k) => {
      const xs = ps.map((p) => v[3 * p + k])
      return Math.max(...xs) - Math.min(...xs)
    }),
  )
const groups = parts(all)
// Leaves come in opposite pairs touching at the stem; split by edge, each is one leaf.
const paired = new Set(
  groups
    .filter((g) => g.size <= LEAF.most && reach([...g.keys()]) > LEAF.reach)
    .flatMap((g) => [...g.keys()]),
)
const leaves = parts(
  all.filter((face) => paired.has(face[0][0])),
  true,
)
const florets = groups.filter((g) => g.size === FLORET)

let seed = 3
const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
const cards: Card[] = []

// --- Leaves: cut along their length into overlapping thirds, each fitted with a card. The
// length is whichever UV direction is longer in space (UVs fill the square either way).
const distance = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
for (const leaf of leaves) {
  const pts: Sample[] = [...leaf].map(([p, t]) => ({ x: point(p), u: vt[2 * t], w: vt[2 * t + 1] }))
  const whole = fitCard(pts, 1)
  if (!whole) continue
  const [c0, c1, , c3] = whole.corners
  const lengthwise = (q: Sample) => (distance(c0, c1) > distance(c0, c3) ? q.u : q.w)
  const xs = pts.map(lengthwise)
  const [lo, hi] = [Math.min(...xs), Math.max(...xs)]
  const along = (q: Sample) => (lengthwise(q) - lo) / (hi - lo)
  const shade = Math.floor(random() * 4)
  for (let s = 0; s < SEGMENTS; s++) {
    const [a, b] = [s / SEGMENTS - 0.06, (s + 1) / SEGMENTS + 0.06]
    const card = fitCard(
      pts.filter((q) => along(q) >= a && along(q) <= b),
      1,
    )
    if (card) cards.push({ ...card, uv: card.uv.map((st) => inTile(shade, st)) })
  }
}

// --- Florets: a seeded share, each a four-petal card in its own plane.
const keep = Math.min(1, FLORETS / florets.length)
for (const floret of florets) {
  if (random() > keep) continue
  const card = discCard([...floret.keys()].map(point), Math.sqrt(1 / keep) * 0.9)
  const shade = 4 + Math.floor(random() * 4)
  cards.push({ ...card, uv: card.uv.map((st) => inTile(shade, st)) })
}

// --- Atlas. The leaves' UVs fill the square (their shape was an opacity map not included),
// so the outline is drawn: an Ixora leaf, oblong and tapering to both ends, its stalk at
// the foot of the tile (the model's v = 0 lies at the stem). No vein map came either.
const edge = Array.from({ length: 41 }, (_, i) => {
  const t = i / 40 // 0 at the tip, 1 at the stalk
  return [0.5 + 0.48 * Math.sin(Math.PI * t) ** 0.7, 0.02 + 0.96 * t]
})
const outline = [[...edge, ...edge.map(([u, v]) => [1 - u, v]).reverse()]]
const plain = sharp({ create: { width: 8, height: 8, channels: 3, background: '#808080' } })
const tiles = await Promise.all([
  ...GREENS.map((rgb) => leafTile(plain.clone(), outline, rgb)),
  ...BLOOMS[bloom].petals.map((rgb) => blossom(rgb, 4, BLOOMS[bloom].eye)),
])
const color = await atlas(tiles)

const geometry = mound(cards, MM)
await writeGlb(OUT, NAME, geometry, { color })
const size = geometry.size.map((x) => x.toFixed(2)).join(' × ')
console.log(
  `${leaves.length} leaves, ${florets.length} florets → ${cards.length} cards, ` +
    `${geometry.index.length / 3} triangles, ${size} m`,
)
