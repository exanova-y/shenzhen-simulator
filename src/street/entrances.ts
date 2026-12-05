// Main entrances of named buildings: a few shop bays become doorways under the building's name.
import type { Bay } from './storefronts.ts'

// One entrance per this many shopfront bays, so a long market hall gets two or three.
const BAYS_PER_ENTRANCE = 10

export const MALL = '华强路步行街'

/** Picks `count` items spread evenly through `items`, so doors are not bunched. */
export function spread<T>(items: T[], count: number): T[] {
  const n = Math.min(count, items.length)
  return Array.from({ length: n }, (_, k) => items[Math.floor(((k + 0.5) * items.length) / n)])
}

/** Bay index → building name, for bays that are building entrances rather than shops. */
export function entrances(bays: Bay[]): Map<number, string> {
  const byBuilding = new Map<string, number[]>()
  bays.forEach((bay, i) => {
    const name = bay.building.name
    if (name) byBuilding.set(name, [...(byBuilding.get(name) ?? []), i])
  })

  const doors = new Map<number, string>()
  for (const [name, own] of byBuilding) {
    // Doors open onto the walking street where the building has a wall on it.
    const mallward = own.filter((i) => bays[i].surface.name === MALL)
    const candidates = mallward.length ? mallward : own
    const count = Math.max(1, Math.round(own.length / BAYS_PER_ENTRANCE))
    for (const i of spread(candidates, count)) doors.set(i, name)
  }
  return doors
}
