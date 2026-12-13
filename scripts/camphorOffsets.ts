// Build a linear depth coefficient for each silhouette on the camphor card.
// Run with node scripts/camphorOffsets.ts whenever the leaf atlas changes.
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const glb = readFileSync('public/models/camphor.glb')
const end = 20 + glb.readUInt32LE(12)
const model = JSON.parse(glb.toString('utf8', 20, end))
const leaf = model.images.find(
  (image: { name: string }) => image.name === 'Leaves_NormalTree_C.png',
)
const { byteOffset = 0, byteLength } = model.bufferViews[leaf.bufferView]
const start = end + 8 + byteOffset
const {
  data: alpha,
  info: { width, height },
} = await sharp(glb.subarray(start, start + byteLength))
  .extractChannel('alpha')
  .raw()
  .toBuffer({ resolveWithObject: true })

// Flood from inside each leaf. Neighbouring leaves get contrasting depths.
// Coordinates are in the GLB image's original top-left frame.
const seeds = [
  [259, 133, 235],
  [376, 120, 60],
  [150, 173, 110],
  [376, 226, 190],
  [102, 263, 215],
  [210, 303, 35],
  [398, 329, 85],
  [311, 379, 255],
  [98, 364, 140],
  [227, 423, 165],
]
const depth = Buffer.alloc(width * height)
const queue: number[] = []
function visit(i: number, value: number) {
  if (!depth[i] && alpha[i] >= 128) {
    depth[i] = value
    queue.push(i)
  }
}
for (const [x, y, value] of seeds) {
  const i = y * width + x
  if (alpha[i] < 128 || depth[i]) throw Error('Camphor leaf layout changed')
  visit(i, value)
  while (queue.length) {
    const pixel = queue.pop()!
    for (const step of [-1, 1, -width, width, -width - 1, -width + 1, width - 1, width + 1])
      visit(pixel + step, value)
  }
}

// Extend into transparent gutters so bilinear filtering keeps the same
// coefficient through antialiased edges. Store a quarter-size scalar map.
for (let pass = 0; pass < 6; pass++) {
  const previous = Buffer.from(depth)
  for (let i = 0; i < depth.length; i++) {
    depth[i] ||=
      previous[i - 1] || previous[i + 1] || previous[i - width] || previous[i + width] || 0
  }
}
if (alpha.some((a, i) => a >= 128 && !depth[i])) throw Error('Unassigned camphor leaf texel')
await sharp(depth, { raw: { width, height, channels: 1 } })
  .resize(width / 4, height / 4, { kernel: 'nearest' })
  .toColourspace('b-w')
  .png()
  .toFile('public/textures/camphorOffsets.png')
