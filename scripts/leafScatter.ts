// Re-leafs a poly.pizza tree with photographed leaves: an ambientCG leaf set (CC0, a 3 × 2
// atlas of single leaves) scattered into a cluster that replaces the model's flat painted
// blobs. `node scripts/leafScatter.ts <model> <set>`, e.g. `pnpm models:banyan` (LeafSet022,
// close to Ficus microcarpa) or `pnpm models:camphor`. It rewrites public/models/<model>.glb in
// place and refuses one already re-leafed, so run it on the poly.pizza original.
//
// Each leaf card's UVs span the whole square, so the cluster is drawn to fill a disc like the
// blobs did: ~40 leaves, each rotated freely. A rotated normal map must also have its xy
// rotated, or the lighting would come from the wrong side of every turned leaf.
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { writeScatterOffsets } from './scatterOffsets.ts'

const MODEL = process.argv[2] ?? 'banyan'
const ID = process.argv[3] ?? 'LeafSet022'
const GLB = new URL(`../public/models/${MODEL}.glb`, import.meta.url).pathname
const SCRATCH = join(process.env.PBR_SCRATCH ?? join(tmpdir(), 'pbr'), ID)
const SRC = 1024 // the 1K set's edge, px
const OUT = 1024 // the cluster texture's edge, px
const LEAVES = 64
const LENGTH = 0.19 // a leaf's length as a fraction of the card: about the old blobs' size
// Atlas cells to draw from. LeafSet022's 0 and 3 are spotted, yellowing leaves; a street
// tree's canopy is evenly green. A set not listed here uses all six cells.
const HEALTHY = ({ LeafSet022: [1, 2, 4, 5] } as Record<string, number[]>)[ID] ?? [0, 1, 2, 3, 4, 5]

// --- The six leaves: the atlas lays them out three across, two down.
await rm(SCRATCH, { recursive: true, force: true })
await mkdir(SCRATCH, { recursive: true })
const zip = join(SCRATCH, 'set.zip')
const res = await fetch(`https://ambientcg.com/get?file=${ID}_1K-JPG.zip`)
if (!res.ok) throw new Error(`${res.status} ${ID}`)
await writeFile(zip, Buffer.from(await res.arrayBuffer()))
execFileSync('unzip', ['-q', '-o', zip, '-d', SCRATCH])
const map = (name: string, channels: 1 | 3) => {
  const img = sharp(join(SCRATCH, `${ID}_1K-JPG_${name}.jpg`))
    .resize(SRC, SRC)
    .removeAlpha()
  return (channels === 1 ? img.extractChannel(0) : img).raw().toBuffer()
}
const [color, alpha, normal] = await Promise.all([
  map('Color', 3),
  map('Opacity', 1),
  map('NormalGL', 3),
])

type Box = { x0: number; y0: number; x1: number; y1: number }
const boxes: Box[] = []
for (let row = 0; row < 2; row++)
  for (let col = 0; col < 3; col++) {
    const b = { x0: SRC, y0: SRC, x1: 0, y1: 0 }
    for (let y = (row * SRC) / 2; y < ((row + 1) * SRC) / 2; y++)
      for (let x = Math.ceil((col * SRC) / 3); x < ((col + 1) * SRC) / 3; x++)
        if (alpha[y * SRC + x] > 127)
          Object.assign(b, {
            x0: Math.min(b.x0, x),
            y0: Math.min(b.y0, y),
            x1: Math.max(b.x1, x),
            y1: Math.max(b.y1, y),
          })
    if (b.x1 <= b.x0) throw new Error(`${ID}: no leaf in cell ${row},${col}`)
    boxes.push(b)
  }

// --- The cluster, drawn back to front: later leaves cover earlier ones.
let seed = 22
const random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32
const rgb = Buffer.alloc(OUT * OUT * 3)
const nrm = Buffer.alloc(OUT * OUT * 3)
const cover = Buffer.alloc(OUT * OUT)
const depth = Buffer.alloc(OUT * OUT)
// Bare texels take the leaves' mean green and a flat normal, so mipmaps fade to leaf, not black.
for (let i = 0; i < OUT * OUT; i++) {
  rgb.set([78, 112, 46], 3 * i)
  nrm.set([128, 128, 255], 3 * i)
}

for (let n = 0; n < LEAVES; n++) {
  const box = boxes[HEALTHY[Math.floor(random() * HEALTHY.length)]]
  const radius = 0.36 * Math.sqrt(random()) // even over a disc; the blobs filled ~0.4 of the card
  const angle = random() * 2 * Math.PI
  const cx = (0.5 + radius * Math.cos(angle)) * OUT
  const cy = (0.5 + radius * Math.sin(angle)) * OUT
  const turn = random() * 2 * Math.PI
  const scale = ((LENGTH * OUT) / (box.y1 - box.y0)) * (0.8 + 0.4 * random())
  const shade = 0.85 + 0.25 * random() // sun and shade leaves differ
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
  const half = (Math.hypot(box.x1 - box.x0, box.y1 - box.y0) * scale) / 2
  const [sx, sy] = [(box.x0 + box.x1) / 2, (box.y0 + box.y1) / 2]
  for (let y = Math.max(0, Math.floor(cy - half)); y < Math.min(OUT, cy + half); y++)
    for (let x = Math.max(0, Math.floor(cx - half)); x < Math.min(OUT, cx + half); x++) {
      // Inverse map: the output texel's place on the unturned, unscaled source leaf.
      const dx = (x - cx) / scale
      const dy = (y - cy) / scale
      const u = Math.round(sx + cos * dx + sin * dy)
      const v = Math.round(sy - sin * dx + cos * dy)
      if (u < box.x0 || u > box.x1 || v < box.y0 || v > box.y1) continue
      const s = v * SRC + u
      const a = alpha[s] / 255
      if (a <= 0) continue
      const o = y * OUT + x
      // Preserve painter order through overlapping leaves. The last opaque
      // leaf is nearest the viewer and receives the largest shadow offset.
      if (a >= 0.5) depth[o] = 32 + Math.round((223 * n) / (LEAVES - 1))
      for (let k = 0; k < 3; k++)
        rgb[3 * o + k] = Math.min(255, color[3 * s + k] * shade) * a + rgb[3 * o + k] * (1 - a)
      // The normal's tangent-plane part turns with the leaf (image y runs down, hence the signs).
      const nx = normal[3 * s] / 127.5 - 1
      const ny = normal[3 * s + 1] / 127.5 - 1
      const rx = cos * nx + sin * ny
      const ry = -sin * nx + cos * ny
      nrm[3 * o] = (rx + 1) * 127.5 * a + nrm[3 * o] * (1 - a)
      nrm[3 * o + 1] = (ry + 1) * 127.5 * a + nrm[3 * o + 1] * (1 - a)
      nrm[3 * o + 2] = normal[3 * s + 2] * a + nrm[3 * o + 2] * (1 - a)
      cover[o] = Math.max(cover[o], alpha[s])
    }
}

// Reuse the exact scatter on an existing GLB without replacing its materials.
if (process.argv[4] === '--offsets-only') {
  await writeScatterOffsets(GLB, depth, OUT)
  process.exit(0)
}

const rgba = Buffer.alloc(OUT * OUT * 4)
for (let i = 0; i < OUT * OUT; i++) {
  rgba.set(rgb.subarray(3 * i, 3 * i + 3), 4 * i)
  rgba[4 * i + 3] = cover[i]
}
const raw = (channels: 3 | 4) => ({ raw: { width: OUT, height: OUT, channels } })
const leafWebp = await sharp(rgba, raw(4)).webp({ quality: 85, alphaQuality: 100 }).toBuffer()
const normalWebp = await sharp(nrm, raw(3)).webp({ quality: 90 }).toBuffer()
await sharp(rgba, raw(4)).png().toFile(join(SCRATCH, 'cluster.png')) // a preview to eyeball

// --- The .glb: the leaf image swapped, a normal map added, the binary chunk rebuilt.
const file = await readFile(GLB)
const jsonLength = file.readUInt32LE(12)
const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString('utf8'))
const bin = file.subarray(20 + jsonLength + 8)
const leaves = json.materials.findIndex((m: { name: string }) => /leaves/i.test(m.name))
const leafImage =
  json.textures[json.materials[leaves].pbrMetallicRoughness.baseColorTexture.index].extensions
    .EXT_texture_webp.source
type View = { byteOffset?: number; byteLength: number }
const chunks: Buffer[] = json.bufferViews.map((view: View, i: number) =>
  i === json.images[leafImage].bufferView
    ? leafWebp
    : bin.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength),
)
const normalImage = json.images.length
// The originals' leaf cards carry no normal map; one that does was re-leafed already.
if (json.materials[leaves].normalTexture) throw new Error(`${MODEL}.glb already re-leafed`)
json.bufferViews.push({ buffer: 0, byteLength: 0 })
chunks.push(normalWebp)
json.images.push({
  name: `${ID}_cluster_N`,
  mimeType: 'image/webp',
  bufferView: json.bufferViews.length - 1,
})
json.textures.push({ sampler: 0, extensions: { EXT_texture_webp: { source: normalImage } } })
json.materials[leaves].normalTexture = { index: json.textures.length - 1 }
json.images[leafImage].name = `${ID}_cluster`
let offset = 0
const padded = chunks.map((chunk, i) => {
  Object.assign(json.bufferViews[i], { byteOffset: offset, byteLength: chunk.length })
  const pad = (4 - (chunk.length % 4)) % 4
  offset += chunk.length + pad
  return Buffer.concat([chunk, Buffer.alloc(pad)])
})
json.buffers[0].byteLength = offset
const text = Buffer.from(JSON.stringify(json))
const head = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 0x20)])
const body = Buffer.concat(padded)
const header = Buffer.alloc(12)
header.writeUInt32LE(0x46546c67, 0) // "glTF"
header.writeUInt32LE(2, 4)
header.writeUInt32LE(12 + 8 + head.length + 8 + body.length, 8)
const chunkHead = (length: number, type: number) => {
  const b = Buffer.alloc(8)
  b.writeUInt32LE(length, 0)
  b.writeUInt32LE(type, 4)
  return b
}
await writeFile(
  GLB,
  Buffer.concat([
    header,
    chunkHead(head.length, 0x4e4f534a),
    head,
    chunkHead(body.length, 0x004e4942),
    body,
  ]),
)
console.log(
  `${LEAVES} leaves from ${ID} → ${GLB} (${(offset / 1024).toFixed(0)} KiB), preview ${join(SCRATCH, 'cluster.png')}`,
)
