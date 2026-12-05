// The executives who commute by zipline: white shirts, dark trousers, a tie each.
import { seeded } from './polygon.ts'
import { look, type Look, type Origin } from './crowdDemographics.ts'

export interface Executive {
  look: Look
  tie: string
}

const SHIRT = '#f6f5f0'
const TROUSERS = ['#23262e', '#2b3247', '#3a3d44']
const TIES = ['#b5523f', '#2f4b7c', '#30323a', '#5a8f6a', '#7b4fa3']
// Office hair: nothing that would not survive 25 m/s.
const HAIR = ['parted', 'crop', 'bob', 'tousled'] as const
const ORIGINS: Origin[] = ['chinese', 'chinese', 'russian', 'indian', 'african', 'arab']
const SEED = 9
const MOODS = ['smug', 'happy', 'nonchalant'] as const

/** `count` executives, the same on every load. */
export function executives(count: number): Executive[] {
  const random = seeded(SEED)
  return Array.from({ length: count }, (_, i) => {
    const origin = ORIGINS[i % ORIGINS.length]
    const base = look(origin, random)
    return {
      look: {
        ...base,
        hair: origin === 'african' ? 'crop' : HAIR[i % HAIR.length],
        hairFall: undefined,
        top: SHIRT,
        bottom: TROUSERS[i % TROUSERS.length],
        mood: MOODS[i % MOODS.length],
        // Both hands are on the bar, and the view is ahead.
        glances: false,
      },
      tie: TIES[i % TIES.length],
    }
  })
}
