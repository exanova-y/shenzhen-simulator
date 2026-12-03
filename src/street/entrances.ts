// Main entrances of named buildings: a few shop bays become doorways under the building's name.
import type { Bay } from './frontage.ts'
import { MALL, spread } from './tenancy.ts'

// One entrance per this many shopfront bays, so a long market hall gets two or three.
const BAYS_PER_ENTRANCE = 10

/** Bay index → building name, for bays that are building entrances rather than shops. */
export function entrances(bays: Bay[], leased: Map<number, unknown>): Map<number, string> {
  const byBuilding = new Map<string, number[]>()
  bays.forEach((bay, i) => {
    const name = bay.building.name
    if (name) byBuilding.set(name, [...(byBuilding.get(name) ?? []), i])
  })

  const doors = new Map<number, string>()
  for (const [name, own] of byBuilding) {
    // Named stores keep their bays; an entrance takes a free one.
    const free = own.filter((i) => !leased.has(i))
    // Doors open onto the walking street where the building has a wall on it.
    const mallward = free.filter((i) => bays[i].surface.name === MALL)
    const candidates = mallward.length ? mallward : free
    const count = Math.max(1, Math.round(own.length / BAYS_PER_ENTRANCE))
    for (const i of spread(candidates, count)) doors.set(i, name)
  }
  return doors
}
