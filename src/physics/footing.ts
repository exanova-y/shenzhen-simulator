/**
 * What the crowd and the mopeds stand on. On the paved street that is the
 * street itself: they keep off what the walker would bump into, at street
 * level. On the flooded street (ink-v2) it is the bamboo walkways: anywhere off
 * a deck is water, so it counts as blocked, and they are carried at the deck's
 * height. No three.js.
 */
import type { Point } from '../street/types.ts'
import { Relief } from './collision.ts'
import { solid, type Solid } from './relief.ts'
import type { Plank } from '../street/boardwalk.ts'

export interface Footing {
  /** true where someone at `feet` cannot stand: a wall, or off the walkways */
  blocked(p: Point, feet: number): boolean
  /** the height of what they stand on at `p`, metres */
  height(p: Point): number
}

/** What the crowd or the fleet is given to stand on: a bare relief means the paved street. */
export type Ground = Relief | Footing

/** A Footing as given, or a bare relief taken as the paved street. */
export function footed(ground: Ground): Footing {
  return ground instanceof Relief ? paved(ground) : ground
}

/** The paved street: the relief's walls, everyone at street level. */
export function paved(relief: Relief): Footing {
  return { blocked: (p, feet) => relief.blocked(p, feet), height: () => 0 }
}

/** The walkways as solids: wooden prisms up to each deck or step. */
export function planked(planks: Plank[]): Solid[] {
  return planks.map((plank) => solid('mass', plank.ring, plank.top, 'bamboo'))
}

/** The flooded street: kept to the decks, and lifted to them. */
export function decked(relief: Relief, decks: Solid[]): Footing {
  const index = new Relief(decks)
  return {
    blocked: (p, feet) => index.at(p).length === 0 || relief.blocked(p, feet),
    height: (p) => Math.max(0, ...index.at(p).map((s) => s.top)),
  }
}
