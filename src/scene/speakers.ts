import { amplifiers, type Amplifier } from '../street/audioFilters.ts'
import { entrances } from '../street/entrances.ts'
import { frontage } from '../street/storefronts.ts'
import type { Street } from '../street/types.ts'
import { canal } from '../street/water.ts'

const cache = new WeakMap<Street, Amplifier[]>()

/**
 * The street's store loudspeakers, worked out once per street and shared by the
 * cabinets drawn (AudioFilers.tsx) and the songs heard (Soundscape.tsx). Kept out of
 * earshot of the lakeside seats, where Yudhister and Guzey talk.
 */
export function storeSpeakers(street: Street): Amplifier[] {
  let found = cache.get(street)
  if (!found) {
    const bays = frontage(street)
    const seats = canal(street).seats.map((seat) => seat.position)
    found = amplifiers(bays, entrances(bays), seats)
    cache.set(street, found)
  }
  return found
}
