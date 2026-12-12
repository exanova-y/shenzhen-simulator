// A picture of the whole scene in Blender, grass and all:
//   __exportScene()         in the dev page's console writes blender/scene.glb
//   pnpm scene:blend [name] makes blender/<name>.blend of it (default: scene)
// Run again over a .blend it made, it replaces only what it imported: a camera, lights or
// anything else added in Blender since are kept.
// One way only. To move things, use the working copy of world.json (worldBlend.ts).
import { execFileSync } from 'node:child_process'

const BLENDER = process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender'
const path = (relative: string) => new URL(relative, import.meta.url).pathname
const [name = 'scene'] = process.argv.slice(2)
const [GLB, BLEND, PYTHON] = [
  path('../blender/scene.glb'),
  path(`../blender/${name}.blend`),
  path('./sceneBlend.py'),
]
execFileSync(BLENDER, ['-b', '--factory-startup', '--python', PYTHON, '--', GLB, BLEND], {
  stdio: ['ignore', 'ignore', 'inherit'],
})
console.log(`${GLB} → ${BLEND}`)
