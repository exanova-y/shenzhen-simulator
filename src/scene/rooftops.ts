// Everything placed on the roofs besides the ziplines: the shacks, the guards and
// their chairs, and the solids they add. Kept out of Scene.tsx, which only mounts them.
import { useMemo } from 'react'
import { furniture, inside, sentinels, type Cell, type Solid } from '../physics/index.ts'
import { arrays, masts, row } from '../street/ziplineSolarCells.ts'
import { rectangle } from '../street/plotter.ts'
import { posts, type Chair, type Post } from '../street/posts.ts'
import type { Span } from '../street/zipline.ts'
import { lot, shacks as plots, type Shack } from '../street/shacks.ts'
import type { Point, Street } from '../street/types.ts'

const SEAM_MARGIN = 5 // m, as for the masts in Scene.tsx

export interface Rooftops {
  shacks: Shack[]
  guards: Post[]
  chairs: Chair[]
  solids: Solid[]
}

/**
 * Claimed in order, each keeping off what came before: masts, then the solar
 * rows beside them, then the shacks, then guards and chairs. Inside the
 * torus's cell even when the torus is off, so nothing is cut by a seam.
 */
export function useRooftops(model: Street, spans: Span[], frame: Cell | null): Rooftops {
  return useMemo(() => {
    const keep = frame ? (p: Point) => inside(frame, p, SEAM_MARGIN) : undefined
    const rows = arrays(model, spans).map((r) => rectangle(r.centre, r.angle, ...row(r.panels)))
    const taken = [...masts(spans), ...rows]
    const shacks = plots(model, taken, keep)
    const { guards, chairs } = posts(model, shacks, [...taken, ...shacks.map(lot)], keep)
    const solids = [...furniture(shacks, []), ...sentinels(guards, chairs)]
    return { shacks, guards, chairs, solids }
  }, [model, spans, frame])
}
