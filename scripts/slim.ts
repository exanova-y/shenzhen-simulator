// Slims the plant models in public/models for level of detail 2, where the
// whole model replaces the simple ball. Run with `pnpm models:slim`.
//
// The scene repaints every model in flat toon paint (scene/toon.ts) that reads
// only the colour map, so the bark normal maps are never used; they were half
// of every download. The remaining maps are shrunk to what a cartoon trunk or a
// leaf card shows at walking distance, and re-encoded as WebP, which three.js
// reads natively (EXT_texture_webp) and which keeps the leaves' alpha. Vertex
// data is stored as 16-bit integers (KHR_mesh_quantization), also read natively.
import { readdirSync, statSync } from 'node:fs'
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, quantize, textureCompress } from '@gltf-transform/functions'
import sharp from 'sharp'

const DIR = new URL('../public/models/', import.meta.url)
// Pixels on the longest side. Leaves are cut out by alpha, so their edges need more.
const LEAVES = 512
const BARK = 256

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const kB = (path: URL) => Math.round(statSync(path).size / 1000)

for (const name of readdirSync(DIR).filter(
  (file) => file.endsWith('.glb') && file !== 'habitat.glb',
)) {
  const path = new URL(name, DIR)
  const before = kB(path)
  const document = await io.read(path.pathname)
  for (const material of document.getRoot().listMaterials()) {
    material.setNormalTexture(null)
    material.setOcclusionTexture(null)
    material.setMetallicRoughnessTexture(null)
  }
  await document.transform(
    prune(),
    dedup(),
    quantize(),
    // Patterns match the image names; the two passes split bark from everything else.
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [BARK, BARK],
      pattern: /bark/i,
    }),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [LEAVES, LEAVES],
      pattern: /^(?!.*bark)/i,
    }),
  )
  await io.write(path.pathname, document)
  console.log(`${name.padEnd(20)} ${before} kB → ${kB(path)} kB`)
}
