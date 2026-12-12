// The executives who commute by zipline: white shirts, dark trousers, a tie each.
import { CHROMA } from '../chroma/gamut.ts'
import { seeded } from './polygon.ts'
import { look, type Look, type Origin } from './crowdDemographics.ts'

export interface Executive {
  look: Look
  tie: string
}

const { shirt: SHIRT, trousers: TROUSERS, ties: TIES } = CHROMA.executives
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
