// node scripts/leafScatter.ts banyan LeafSet022 --offsets-only
// Replaying the scatter separates leaves that touch or overlap in the atlas.
// This is a linear scalar texture with the same top-left origin as the GLB.
import { readFile } from 'node:fs/promises'
import { basename } from 'node:path'
import sharp from 'sharp'

export async function writeScatterOffsets(path: string, depth: Buffer, size: number) {
  const glb = await readFile(path)
  const end = 20 + glb.readUInt32LE(12)
  const json = JSON.parse(glb.toString('utf8', 20, end))
  const atlas = json.images.find((image: { name: string }) => image.name.endsWith('_cluster'))
  if (!atlas) throw Error('Expected a leaf cluster from leafScatter.ts')
  const { byteOffset = 0, byteLength } = json.bufferViews[atlas.bufferView]
  const start = end + 8 + byteOffset
  const { data, info } = await sharp(glb.subarray(start, start + byteLength))
    .extractChannel('alpha')
    .raw()
    .toBuffer({ resolveWithObject: true })
  if (info.width !== size || info.height !== size || data.some((a, i) => a >= 128 !== !!depth[i]))
    throw Error('Scattered leaves no longer match the installed GLB')

  // Pad surviving edges before reducing the texture. Transparent texels
  // never replace an existing depth, even in overlapping clusters.
  for (let pass = 0; pass < 6; pass++) {
    const old = Buffer.from(depth)
    for (let i = 0; i < depth.length; i++) {
      depth[i] ||= old[i - 1] || old[i + 1] || old[i - size] || old[i + size] || 0
    }
  }
  const target = new URL(`../public/textures/${basename(path, '.glb')}Offsets.png`, import.meta.url)
  await sharp(depth, { raw: { width: size, height: size, channels: 1 } })
    .resize(size / 4, size / 4, { kernel: 'nearest' })
    .toColourspace('b-w')
    .png()
    .toFile(target.pathname)
}
