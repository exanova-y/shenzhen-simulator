// Edits the world's placed things (src/street/world.json) in Blender:
//   pnpm world:blend   builds blender/world.blend: every thing an object, plants as their
//                      models, OpenStreetMap's buildings and paving as unselectable reference
//   pnpm world:read    writes world.json back from blender/world.blend as it now stands
// Either takes a file name after it (pnpm world:blend world2 → blender/world2.blend), so a
// second working copy can sit beside the first.
// Blender is at BLENDER, or the usual macOS place. The .blend is a working copy, not
// committed: world.json is what the game reads.
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { FLORA } from '../src/scene/flora.ts'
import type { Street } from '../src/street/types.ts'
import type { World } from '../src/street/world.ts'
import { things, type Thing } from './worldObjects.ts'
import { serialize, world } from './worldRecords.ts'

const BLENDER = process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender'
const path = (relative: string) => new URL(relative, import.meta.url).pathname
const [command, name = 'world'] = process.argv.slice(2)
const [STREET, WORLD, BLEND, PYTHON] = [
  path('../src/street/street.json'),
  path('../src/street/world.json'),
  path(`../blender/${name}.blend`),
  path('./worldBlend.py'),
]
const blender = (...args: string[]) =>
  execFileSync(BLENDER, ['-b', '--factory-startup', ...args], {
    stdio: ['ignore', 'ignore', 'inherit'],
    maxBuffer: 1 << 26,
  })
const scratch = mkdtempSync(join(tmpdir(), 'world-'))
const old = JSON.parse(readFileSync(WORLD, 'utf8')) as World

if (command === 'build') {
  const street = JSON.parse(readFileSync(STREET, 'utf8')) as Street
  const built = things(old)
  const species = [...new Set(built.flatMap((t) => (t.asset ? [t.asset] : [])))]
  const spec = {
    things: built,
    assets: Object.fromEntries(
      species.map((s) => [s, path(`../public/models/${FLORA[s as keyof typeof FLORA].model}`)]),
    ),
    reference: {
      buildings: street.buildings.map((b) => [b.footprint, b.height]),
      surfaces: street.surfaces.map((s) => [s.outline, 0]),
    },
  }
  const specPath = join(scratch, 'spec.json')
  writeFileSync(specPath, JSON.stringify(spec))
  mkdirSync(path('../blender'), { recursive: true })
  blender('--python', PYTHON, '--', 'build', specPath, BLEND)
  console.log(`${built.length} things → ${BLEND}`)
} else if (command === 'read') {
  const out = join(scratch, 'things.json')
  blender(BLEND, '--python', PYTHON, '--', 'read', out)
  const read = JSON.parse(readFileSync(out, 'utf8')) as Thing[]
  writeFileSync(WORLD, serialize(world(read, old)))
  console.log(`${read.length} things → ${WORLD}`)
} else {
  throw new Error('usage: node scripts/worldBlend.ts build|read [name]')
}
