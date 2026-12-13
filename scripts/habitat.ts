// Blender receives the actual game dimensions and independent reference coordinates.
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { CORE, bend, inhabit, CURVATURE } from '../src/physics/bend.ts'
import { cellOf } from '../src/physics/torus.ts'
import { VISTA } from '../src/physics/vista.ts'
import type { Street } from '../src/street/types.ts'
import street from '../src/street/street.json' with { type: 'json' }

inhabit('oneill')
const cell = cellOf(street as unknown as Street)!
const { angle } = cell
const [c, s] = [Math.cos(angle), Math.sin(angle)]
const origin = [cell.origin[0] + c * VISTA.slab, cell.origin[1] + s * VISTA.slab]
function point([a, b, z]: number[]) {
  return [origin[0] + c * a - s * b, origin[1] + s * a + c * b, z]
}
const checks = [-249, -81, 0, 80, 249].flatMap((x) =>
  [-0.25, 0, 1.7, 112, 292].map((z) => [point([12, x, z]), point(bend([12, x, z]))]),
)
const spec = { origin, angle, radius: CURVATURE.across, core: CORE, checks }
const blender = process.env.BLENDER ?? '/Applications/Blender.app/Contents/MacOS/Blender'
execFileSync(
  blender,
  [
    '-b',
    resolve(process.argv[2] === 'export' ? 'blender/oneill.blend' : 'blender/canal-garden.blend'),
    '--disable-autoexec',
    '--python-exit-code',
    '1',
    '--python',
    resolve('scripts/habitatBuild.py'),
    '--',
    JSON.stringify(spec),
    ...process.argv.slice(2),
  ],
  { stdio: 'inherit' },
)
if (process.argv[2] === 'export') await import('./habitatPack.ts')
