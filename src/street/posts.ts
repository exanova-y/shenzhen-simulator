/**
 * Where the ten rooftop security guards stand or sit, what they wear, and the
 * plastic chairs littered round them, some knocked over. No three.js.
 */
import { look, type Look } from './crowdDemographics.ts'
import { surface } from './buildingSections.ts'
import { fits, plantRoom, rectangle } from './plotter.ts'
import { seeded } from './polygon.ts'
import { centre, deck } from './zipline.ts'
import type { Shack } from './shacks.ts'
import type { Point, Street } from './types.ts'

export const GUARDS = 10
const SEED = 20261205
const LOWEST = 9 // m; a roof worth guarding
const ROOFS = 7 // roofs with a guard: every shack roof, then others
const LITTER = 2 // empty chairs per guarded roof
const SEATED = 0.5 // share of guards on a chair
const TIPPED = 1 / 3 // share of empty chairs on their side
const BODY = 1.2 // m square kept clear for a guard and their chair
const TRIES = 60

// Shenzhen property-management security: a dark uniform, a peaked cap of the same cloth.
const UNIFORMS = ['#1f2a44', '#22252b', '#2b3550']
// Moulded plastic: red and blue stools-with-backs, the white garden chair.
const PLASTIC = ['#c0392b', '#2f6fb0', '#f1efe8', '#f1efe8', '#3f8f5a']

export interface Post {
  look: Look
  /** street metres */
  at: Point
  /** the roof surface, metres above the street */
  deck: number
  /** rad from east: the way the guard faces */
  heading: number
  /** on a chair, which `chairs` lists under them */
  seated: boolean
}

export interface Chair {
  at: Point
  deck: number
  /** rad from east: the way the seat faces */
  angle: number
  color: string
  /** knocked onto its back */
  tipped: boolean
}

function uniform(random: () => number): Look {
  const color = UNIFORMS[Math.floor(random() * UNIFORMS.length)]
  return {
    ...look('chinese', random),
    top: color,
    bottom: color,
    headwear: { kind: 'cap', color },
    // Bored, not watchful: the head stays down or turned away.
    glances: false,
    tracks: false,
    mood: 'nonchalant',
  }
}

/**
 * Guards on every shack's roof and on other roofs picked by a fixed seed, each
 * on a free spot clear of `taken` (masts, solar rows, shacks), and a couple of
 * empty chairs on each of those roofs. `keep` limits spots to the torus's cell.
 */
export function posts(
  street: Street,
  shacks: Shack[],
  taken: Point[][],
  keep: (p: Point) => boolean = () => true,
): { guards: Post[]; chairs: Chair[] } {
  const random = seeded(SEED)
  const mine = new Set(shacks.map((s) => s.building))
  const others = street.buildings
    .map((b, i) => ({ b, i, key: random() }))
    .filter(({ b, i }) => b.height >= LOWEST && !mine.has(i))
    .sort((p, q) => p.key - q.key)
    .map(({ i }) => i)
  const roofs = [...mine, ...others].slice(0, ROOFS)
  const blocked = [...taken]
  const guards: Post[] = []
  const chairs: Chair[] = []

  /** A free spot on a roof, or null; claims it. */
  const claim = (building: number, size: number): Point | null => {
    const b = street.buildings[building]
    const ring = deck(b)
    const room = plantRoom(b)
    const xs = ring.map((p) => p[0])
    const ys = ring.map((p) => p[1])
    for (let k = 0; k < TRIES; k++) {
      const p: Point = [
        Math.min(...xs) + random() * (Math.max(...xs) - Math.min(...xs)),
        Math.min(...ys) + random() * (Math.max(...ys) - Math.min(...ys)),
      ]
      if (!keep(p) || !fits(ring, p, 0, [size, size], room ? [...blocked, room] : blocked, 0.6))
        continue
      blocked.push(rectangle(p, 0, size, size))
      return p
    }
    return null
  }

  for (let g = 0; guards.length < GUARDS && g < GUARDS * 3; g++) {
    const building = roofs[g % roofs.length]
    const at = claim(building, BODY)
    if (!at) continue
    const b = street.buildings[building]
    const middle = centre(deck(b))
    // Mostly facing into the roof, never quite square to anything.
    const heading = Math.atan2(middle[1] - at[1], middle[0] - at[0]) + (random() - 0.5) * 2
    const seated = random() < SEATED
    const level = surface(b)
    guards.push({ look: uniform(random), at, deck: level, heading, seated })
    if (seated) chairs.push({ at, deck: level, angle: heading, color: pick(random), tipped: false })
  }
  for (const building of roofs)
    for (let k = 0; k < LITTER; k++) {
      const at = claim(building, 0.8)
      if (!at) continue
      const level = surface(street.buildings[building])
      const tipped = random() < TIPPED
      chairs.push({ at, deck: level, angle: random() * Math.PI * 2, color: pick(random), tipped })
    }
  return { guards, chairs }
}

const pick = (random: () => number) => PLASTIC[Math.floor(random() * PLASTIC.length)]
