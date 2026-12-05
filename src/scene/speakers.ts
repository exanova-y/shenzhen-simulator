import { amplifiers, type Amplifier } from '../street/amplifiers.ts'
import { entrances } from '../street/entrances.ts'
import { frontage } from '../street/frontage.ts'
import { lease } from '../street/tenancy.ts'
import type { Street } from '../street/types.ts'
import { canal } from '../street/water.ts'

const cache = new WeakMap<Street, Amplifier[]>()

/**
 * The street's store loudspeakers, worked out once per street and shared by the
 * cabinets drawn (Amplifiers.tsx) and the songs heard (Soundscape.tsx). Lives
 * apart from amplifiers.ts because the store leases read amap.json. Kept out of
 * earshot of the lakeside seats, where Yudhister and Guzey talk.
 */
export function storeSpeakers(street: Street): Amplifier[] {
  let found = cache.get(street)
  if (!found) {
    const bays = frontage(street)
    const seats = canal(street).seats.map((seat) => seat.position)
    found = amplifiers(bays, entrances(bays, lease(bays)), seats)
    cache.set(street, found)
  }
  return found
}
