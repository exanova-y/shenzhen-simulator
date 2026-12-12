// The electric scooters that weave down the mall, and who rides them.
import { CHROMA } from '../chroma/gamut.ts'
import { look, type Look, type Origin } from './crowdDemographics.ts'
import { seeded } from './polygon.ts'

export interface Rider {
  look: Look
  /** the scooter's deck and stem */
  paint: string
  /** shell of the helmet; Shenzhen fines riders without one */
  helmet: string
}

const SEED = 31
const COUNT = 9
// Mostly locals: couriers and shop staff running stock between stalls.
const ORIGINS: Origin[] = ['chinese', 'chinese', 'chinese', 'indian', 'chinese', 'russian']
const { decks: DECKS, helmets: HELMETS, jackets: JACKETS } = CHROMA.escooters

/** Riders of the fleet, the same on every load. */
export function riders(): Rider[] {
  const random = seeded(SEED)
  return Array.from({ length: COUNT }, (_, i) => {
    const base = look(ORIGINS[i % ORIGINS.length], random)
    return {
      look: {
        ...base,
        // Under a helmet: nothing long enough to stream out behind.
        hair: 'crop',
        hairFall: undefined,
        top: JACKETS[i % JACKETS.length],
        // Eyes on the road, not the shoppers.
        glances: false,
        tracks: false,
        watchful: false,
        phone: undefined,
        headwear: undefined,
      },
      paint: DECKS[i % DECKS.length],
      helmet: HELMETS[(i * 3) % HELMETS.length],
    }
  })
}

/** Something shouted from a scooter: the Chinese is spoken aloud, both are written in the bubble. */
export interface Heckle {
  zh: string
  en: string
}

// Shouted with the double honk, at someone in the way. 靓仔 (leng zai) is Cantonese for "handsome",
// what Shenzhen calls any young stranger.
export const WARNINGS: Heckle[] = [
  { zh: '借过借过！', en: 'Coming through!' },
  { zh: '让一让！', en: 'Make way!' },
  { zh: '小心啊！', en: 'Watch out!' },
  { zh: '靓仔，让一下！', en: 'Move it, handsome!' },
  { zh: '喂喂喂！', en: 'Hey hey hey!' },
  { zh: '看路啊！', en: 'Eyes up!' },
]

// Shouted after hitting someone anyway.
export const COMPLAINTS: Heckle[] = [
  { zh: '哎哟！', en: 'Ouch!' },
  { zh: '走路不看路啊？', en: 'Do you even look?' },
  { zh: '我赶时间啊！', en: 'I’m in a hurry!' },
  { zh: '没事没事！', en: 'No harm done!' },
]
