// The world's placed things: everything that stands still and is not OpenStreetMap data.
// A snapshot (world.json) of what the placers once computed (scripts/worldSnapshot.ts),
// edited since in Blender (scripts/worldBlend.ts) and read back; the game reads only this,
// so a moved plant or shack stays where it was put. The placers remain, to compute afresh.
import data from './world.json' with { type: 'json' }
import type { Pitch } from './flautist.ts'
import type { Bed } from './greenery.ts'
import type { Chair, Post as Guard } from './posts.ts'
import type { Post } from './psa.ts'
import type { Shack } from './shacks.ts'
import type { Plant } from './species.ts'
import type { Bay } from './storefronts.ts'
import type { Point, Street } from './types.ts'
import type { Bridge, Boat, Seat } from './water.ts'
import type { Span } from './zipline.ts'
import type { Photovoltaic } from './ziplineSolarCells.ts'

/** A shop bay as stored: its building and paving by OpenStreetMap id, not by object. */
export interface BayRecord extends Omit<Bay, 'building' | 'surface'> {
  building: number
  surface: number
}

export interface World {
  /** planters, and the strips of bare earth down the bougainvillea beds */
  beds: Bed[]
  strips: Point[][]
  /** trees, shrubs and potted kumquats */
  plants: Plant[]
  /** the invented canal and lake: outlines, coping edges, bridges, lakeside seats */
  water: { basins: Point[][]; banks: Point[][]; bridges: Bridge[]; seats: Seat[] }
  /** where each boat drifts about; the boats themselves move */
  boats: Boat[]
  /** shop bays on the walls facing the paving */
  bays: BayRecord[]
  /** zipline cables between rooftop masts, and the solar rows by each mast */
  spans: Span[]
  solar: Photovoltaic[]
  /** rooftop shacks, guards' posts and chairs */
  shacks: Shack[]
  guards: Guard[]
  chairs: Chair[]
  /** the civic loudspeaker post, and where the flautist sits */
  psa: Post
  flautist: Pitch
}

export const WORLD = data as unknown as World

const hydrated = new WeakMap<Street, Bay[]>()

/** The shop bays with their building and paving looked up in the street. */
export function bays(street: Street): Bay[] {
  let found = hydrated.get(street)
  if (!found) {
    const building = new Map(street.buildings.map((b) => [b.id, b]))
    const surface = new Map(street.surfaces.map((s) => [s.id, s]))
    found = WORLD.bays.map((bay) => ({
      ...bay,
      building: building.get(bay.building)!,
      surface: surface.get(bay.surface)!,
    }))
    hydrated.set(street, found)
  }
  return found
}
