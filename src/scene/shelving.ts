// Where every shelf board, carton, board and screen in the shacks goes, as instance
// matrices in street metres: the layout behind Stock.tsx, kept apart from its drawing.
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { YARDS, type Yard } from '../street/scrapyard.ts'
import { FITTINGS, SHACK, type Shack } from '../street/shacks.ts'
import type { Placement } from './Batch.tsx'
import { CHROMA } from '../chroma/gamut.ts'

export type Triple = [number, number, number]
/** How a line of stock is drawn: tubes and panels as screens, boards stood on edge, the rest boxed. */
type Form = 'screen' | 'board' | 'carton'

export const SHELF = FITTINGS.find((f) => f.kind === 'shelf')!
const BENCH = FITTINGS.find((f) => f.kind === 'bench')!
export const TIERS = 4
const PITCH = SHELF.size[2] / TIERS // m between shelf boards
export const BOARD = 0.03 // m, a shelf board's thickness
export const UPRIGHT = Math.PI / 2
export const SCREEN: Triple = [0.42, 0.38, 0.36]
export const SLAB: Triple = [0.3, 0.02, 0.22]
export const CARTON: Triple = [0.24, 0.3, 0.14]

function form(en: string): Form {
  if (/MONITOR|TUBE|TV|LCD/.test(en)) return 'screen'
  if (/BOARD|PCB|CHIP|FINGER/.test(en)) return 'board'
  return 'carton'
}

export const yardOf = (i: number): Yard => YARDS[i % YARDS.length]
export const tierZ = (k: number) => SHACK.floor + k * PITCH

/** From the shack's frame (x along the front, y to the back, z up from the roof) to the street. */
function frame({ centre, angle, deck }: Shack): Matrix4 {
  return new Matrix4().makeRotationZ(angle).setPosition(centre[0], centre[1], deck)
}

function at(base: Matrix4, [x, y, z]: Triple, turn = 0, scale: Triple = [1, 1, 1]): Matrix4 {
  const local = new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(0, 0, turn)),
    new Vector3(...scale),
  )
  return base.clone().multiply(local)
}

export interface Load {
  wood: Placement[]
  cartons: Placement[]
  slabs: Placement[][]
  screens: Placement[]
}

/** Fill a run of `length` metres at height z, centred on (x, y), with one line of stock. */
function fill(
  load: Load,
  base: Matrix4,
  kind: Form,
  [x, y, z]: Triple,
  length: number,
  tint: string,
) {
  if (kind === 'screen') {
    const n = Math.floor(length / (SCREEN[0] + 0.04))
    for (let i = 0; i < n; i++)
      load.screens.push({
        matrix: at(base, [x + (i - (n - 1) / 2) * (SCREEN[0] + 0.04), y, z + SCREEN[2] / 2]),
      })
  } else if (kind === 'board') {
    const n = Math.floor(length / (SLAB[0] + 0.04))
    // Racked three deep, each a little askew, as boards are when dropped into a shelf by hand.
    for (let i = 0; i < n; i++)
      for (let r = 0; r < 3; r++)
        load.slabs[(i + r) % 4].push({
          matrix: at(
            base,
            [x + (i - (n - 1) / 2) * (SLAB[0] + 0.04), y - 0.12 + r * 0.1, z + SLAB[2] / 2],
            (((i * 7 + r * 3) % 5) - 2) * 0.04,
          ),
        })
  } else {
    const n = Math.floor(length / (CARTON[0] + 0.03))
    for (let i = 0; i < n; i++)
      // Two high, every third stack three.
      for (let h = 0; h < (i % 3 === 0 ? 3 : 2); h++)
        load.cartons.push({
          matrix: at(base, [
            x + (i - (n - 1) / 2) * (CARTON[0] + 0.03),
            y,
            z + CARTON[2] * (h + 0.5),
          ]),
          color: h % 2 ? CHROMA.shelving.kraft : tint,
        })
  }
}

/** Shelves along the back wall and, on them and the bench, each yard's stock. */
export function stock(shacks: Shack[]): Load {
  const load: Load = { wood: [], cartons: [], slabs: [[], [], [], []], screens: [] }
  const [w, d, h] = SHELF.size
  const [sx, sy] = SHELF.at
  shacks.forEach((s, i) => {
    const base = frame(s)
    const yard = yardOf(i)
    for (let k = 0; k <= TIERS; k++)
      load.wood.push({ matrix: at(base, [sx, sy, tierZ(k) + BOARD / 2], 0, [w, d, BOARD]) })
    for (const u of [-w / 2, 0, w / 2])
      for (const v of [-d / 2, d / 2])
        load.wood.push({
          matrix: at(base, [sx + u, sy + v, SHACK.floor + h / 2], 0, [0.04, 0.04, h]),
        })
    yard.stock.slice(0, TIERS).forEach((line, k) => {
      fill(load, base, form(line.en), [sx, sy, tierZ(k) + BOARD], w - 0.2, yard.color)
    })
    // Whatever the shelves have no tier for, and a set out for testing, waits on the bench.
    const spare = yard.stock[TIERS] ?? yard.stock[0]
    const [bx, by] = BENCH.at
    const top = SHACK.floor + BENCH.size[2]
    if (form(spare.en) === 'screen')
      load.screens.push({ matrix: at(base, [bx, by + 0.4, top + SCREEN[2] / 2], -UPRIGHT) })
    else fill(load, base, form(spare.en), [bx, by + 0.4, top], 0.6, yard.color)
    load.slabs[i % 4].push({ matrix: at(base, [bx, by - 0.5, top + 0.01], 0, [1.4, 7, 0.1]) })
  })
  return load
}
