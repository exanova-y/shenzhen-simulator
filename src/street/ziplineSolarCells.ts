/**
 * Solar arrays beside the zipline masts: one row of panels on the roof by each
 * mast, facing south, with a battery cabinet ("cell") between row and mast that
 * the panels and the line's generator both charge. No three.js.
 */
import { deck, type Span } from './zipline.ts'
import { fits, plantRoom, rectangle } from './plotter.ts'
import { contains } from './polygon.ts'
import type { Point, Street } from './types.ts'

/** One module, in metres; tilted to Shenzhen's latitude, the angle that maximises a year's yield. */
export const PANEL = { width: 1, length: 1.7, tilt: (22.5 * Math.PI) / 180, gap: 0.06, foot: 0.3 }
// Panels per row, most first: a crowded crown gets a shorter row rather than none.
const PANELS = [3, 2, 1]
/** Footprint of a row on the roof: panels side by side, sloping up away from where they face. */
export const row = (panels: number): [number, number] => [
  panels * (PANEL.width + PANEL.gap),
  PANEL.length * Math.cos(PANEL.tilt),
]
const REACH = [2, 2.6, 3.4, 4.4, 5.6] // m from the mast to the row's centre, nearest first
// Which way a row may face, best first: due south, then east or west where a narrow crown
// leaves room only along its edge (about 15 % less over a year at this latitude).
const FACING = [0, Math.PI / 2, -Math.PI / 2]
const BEARINGS = 12
const POST = 0.6 // m round a mast, kept clear
// Two masts on one roof closer than this share a row: a roof catching several cables at one corner.
const SHARED = 6
const CELL_OUT = 0.9 // m from the mast toward the row

export interface Photovoltaic {
  /** which cable, as an index into the spans */
  span: number
  /** which end of it: the generator sits at the low mast, so only that cell takes its current */
  end: 'high' | 'low'
  /** the row's centre */
  centre: Point
  /** of the row's length from east; the panels face a quarter turn clockwise of it (0: south) */
  angle: number
  /** roof level, metres above the street */
  deck: number
  /** the mast's foot */
  mast: Point
  /** the battery cabinet, where the conduits from mast and row meet */
  cell: Point
  panels: number
}

/** Rings that roof furniture must keep off: every mast, with a little room round it. */
export function masts(spans: Span[]): Point[][] {
  return spans.flatMap((s) => [s.high, s.low].map(([x, y]) => rectangle([x, y], 0, POST, POST)))
}

/** A row beside every mast that has room for one, the low mast's first where two share a roof. */
export function arrays(street: Street, spans: Span[]): Photovoltaic[] {
  const taken = masts(spans)
  const rows: Photovoltaic[] = []
  const ends = spans.flatMap((span, i) => [
    { span: i, end: 'low' as const, at: span.low, deck: span.decks[1] },
    { span: i, end: 'high' as const, at: span.high, deck: span.decks[0] },
  ])
  for (const { span, end, at, deck: level } of ends) {
    const mast: Point = [at[0], at[1]]
    if (rows.some((r) => Math.hypot(r.mast[0] - mast[0], r.mast[1] - mast[1]) < SHARED)) continue
    const building = street.buildings.find((b) => contains(b.footprint, mast))
    if (!building) continue
    const ring = deck(building)
    const room = plantRoom(building)
    const blocked = room ? [...taken, room] : taken
    const found = PANELS.map((n) => site(ring, mast, blocked, n)).find(Boolean)
    if (!found) continue
    const [centre, angle, panels] = found
    const out = Math.hypot(centre[0] - mast[0], centre[1] - mast[1])
    const cell: Point = [
      mast[0] + ((centre[0] - mast[0]) * CELL_OUT) / out,
      mast[1] + ((centre[1] - mast[1]) * CELL_OUT) / out,
    ]
    rows.push({ span, end, centre, angle, deck: level, mast, cell, panels })
    taken.push(rectangle(centre, angle, ...row(panels)))
  }
  return rows
}

function site(
  ring: Point[],
  mast: Point,
  taken: Point[][],
  panels: number,
): [Point, number, number] | null {
  for (const angle of FACING) {
    for (const r of REACH) {
      for (let k = 0; k < BEARINGS; k++) {
        // Start on the side the panels face: the row then casts no shadow on the mast's foot.
        const a = angle - Math.PI / 2 + (k * 2 * Math.PI) / BEARINGS
        const centre: Point = [mast[0] + r * Math.cos(a), mast[1] + r * Math.sin(a)]
        if (fits(ring, centre, angle, row(panels), taken, 0.4)) return [centre, angle, panels]
      }
    }
  }
  return null
}

/** The row whose cell a cable's generator feeds: the one beside its low mast, or -1. */
export function sink(rows: Photovoltaic[], span: Span): number {
  return rows.findIndex(
    (r) => Math.hypot(r.mast[0] - span.low[0], r.mast[1] - span.low[1]) < SHARED,
  )
}
