import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt, weld } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { writeFile } from 'node:fs/promises'

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder,
})
const habitat = await io.read('blender/habitat-raw.glb')
// Preserve small changes of height where the ground, water and paths meet.
await habitat.transform(weld(), meshopt({ encoder: MeshoptEncoder, quantizePosition: 16 }))
const bytes = await io.writeBinary(habitat)
if (bytes.length > 25 * 1024 ** 2)
  throw Error(`Preview exceeds Pages limit at ${bytes.length} bytes`)
await writeFile('public/models/habitat.glb', bytes)
console.log(`Habitat preview: ${(bytes.length / 1024 ** 2).toFixed(2)} MiB`)
