// Lays the paving stones of the mall: pale slabs laid across it in running
// bond, and bands of darker square tiles running along it.
import { complement, intersect, merge, scan } from './intervals.ts'
import type { Span } from './intervals.ts'
import { seeded } from './polygon.ts'
import type { Point, Street } from './types.ts'
import { WORLD } from './world.ts'

export type Stone = 'pale' | 'dark'

/** One stone, in the mall's own frame: `along` the axis and `across` it, in metres. */
export interface Tile {
  center: Point
  along: number
  across: number
  stone: Stone
  /** −1…1: how far this stone's colour strays from its kind's */
  tone: number
}

export interface Tessellation {
  tiles: Tile[]
  /** radians from east to the direction along the mall */
  angle: number
  /** the point on the axis that courses are counted from */
  origin: Point
}

export const COURSE: Record<Stone, { along: number; across: number }> = {
  pale: { along: 1.2, across: 0.4 },
  dark: { along: 0.8, across: 0.8 },
}
// Pale slabs are laid in half-slab cells, so neighbouring files can be staggered.
const CELL: Record<Stone, number> = { pale: COURSE.pale.along / 2, dark: COURSE.dark.along }
// Band edges sit on multiples of 2.4 m, which both tile widths divide, so no
// band ends in a sliver. Distances from the axis, mirrored to both sides.
const DARK_BANDS: Span[] = [
  [9.6, 12],
  [16.8, 19.2],
]
// Dark blocks across the central aisle, one in each gap between planters. Their
// ends are snapped to 2.4 m, which both cell depths divide.
const CROSSING = { spacing: 30, length: 4.8, reach: 9.6, snap: 2.4 }
const SLIVER = 0.1

/** Which spans across the mall are dark-tiled, for the cell row whose middle is at `along`. */
function darkAt(along: number): Span[] {
  const bands = DARK_BANDS.flatMap(([a, b]): Span[] => [
    [a, b],
    [-b, -a],
  ])
  const gap = Math.round(along / CROSSING.spacing) * CROSSING.spacing
  const snap = (t: number) => Math.round(t / CROSSING.snap) * CROSSING.snap
  const inBlock =
    along >= snap(gap - CROSSING.length / 2) && along < snap(gap + CROSSING.length / 2)
  return merge(inBlock ? [...bands, [-CROSSING.reach, CROSSING.reach]] : bands)
}

export function pavingFrame(street: Street) {
  const axis = street.paths.find((path) => path.kind === 'axis')
  if (!axis) return null
  const origin = axis.line[0]
  const end = axis.line.at(-1)!
  const angle = Math.atan2(end[1] - origin[1], end[0] - origin[0])
  return { origin, angle }
}

/**
 * Every stone of the paving, cut to the paving outlines and around the water.
 * Courses are laid in a straight frame along the mall's axis (it bends by
 * under a degree), so the bond is unbroken from end to end.
 */
export function tessellate(street: Street): Tessellation {
  const frame = pavingFrame(street)
  if (!frame) return { tiles: [], angle: 0, origin: [0, 0] }
  const { origin, angle } = frame
  const u: Point = [Math.cos(angle), Math.sin(angle)]
  const local = ([x, y]: Point): Point => {
    const dx = x - origin[0]
    const dy = y - origin[1]
    return [-u[1] * dx + u[0] * dy, u[0] * dx + u[1] * dy]
  }
  const world = (across: number, along: number): Point => [
    origin[0] + u[0] * along - u[1] * across,
    origin[1] + u[1] * along + u[0] * across,
  ]
  const surfaces = street.surfaces.map((s) => s.outline.map(local))
  const basins = WORLD.water.basins.map((b) => b.map(local))
  const alongs = surfaces.flat().map(([, t]) => t)
  const [start, stop] = [Math.min(...alongs), Math.max(...alongs)]
  const random = seeded(29)
  const tiles: Tile[] = []

  const edge = (at: number) => intersect(scan(surfaces, at), complement(scan(basins, at)))

  for (const stone of ['pale', 'dark'] as const) {
    const depth = CELL[stone]
    const width = COURSE[stone].across
    /** Open cells by row and file (column across the mall): their [lo, hi] across. */
    const cells = new Map<string, Span>()
    // Rows are counted in whole cells from the origin, so pale and dark rows share edges exactly.
    for (let row = Math.floor(start / depth); row * depth < stop; row++) {
      const t = row * depth
      // Inside at both edges of the row means the whole cell is on paving.
      const ground = intersect(edge(t + 1e-3), edge(t + depth - 1e-3))
      // Tested at the middle of the row, clear of the edges where rounding lives.
      const dark = darkAt(t + depth / 2)
      for (const [a, b] of intersect(ground, stone === 'dark' ? dark : complement(dark))) {
        for (let k = Math.floor(a / width); k * width < b; k++) {
          const lo = Math.max(a, k * width)
          const hi = Math.min(b, (k + 1) * width)
          if (hi - lo >= SLIVER) cells.set(`${row},${k}`, [lo, hi])
        }
      }
    }
    const lay = (row: number, rows: number, [lo, hi]: Span) =>
      tiles.push({
        center: world((lo + hi) / 2, (row + rows / 2) * depth),
        along: rows * depth,
        across: hi - lo,
        stone,
        tone: random() * 2 - 1,
      })
    for (const [key, span] of cells) {
      const [row, k] = key.split(',').map(Number)
      // Running bond along the mall: a slab starts on even rows in even files
      // and odd rows in odd files, and takes the cell after it if that is whole
      // too. Cells left unpaired, at an edge or a dark block, are half slabs.
      const next = cells.get(`${row + 1},${k}`)
      const starts = stone === 'pale' && (((row + k) % 2) + 2) % 2 === 0
      if (starts && next && next[0] === span[0] && next[1] === span[1]) {
        lay(row, 2, span)
        cells.delete(`${row + 1},${k}`)
      } else lay(row, 1, span)
    }
  }
  return { tiles, angle, origin }
}
