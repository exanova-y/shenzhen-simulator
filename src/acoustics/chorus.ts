/**
 * Where the insects sing and how loud the walker hears them: cicadas in the
 * crowns of the avenue trees, crickets down in the planter beds. Every singer
 * within reach adds to its chorus, so a row of trees is louder than one. Pure,
 * so it runs under node:test without Web Audio.
 */
import { image, type Cell } from '../physics/torus.ts'
import { BED, type Planting } from '../street/greenery.ts'
import type { Point } from '../street/types.ts'
import type { Reception } from './airtime.ts'

/** How a kind of insect carries: full level within `near` metres, nothing past `reach`. */
interface Voice {
  peak: number
  near: number
  reach: number
}

// A cicada chorus is among the loudest sounds in nature (90 dB at a metre) and
// fills a block; a cricket's chirp is heard from a planter, not across the street.
export const CICADA: Voice = { peak: 0.45, near: 4, reach: 35 }
export const CRICKET: Voice = { peak: 0.35, near: 1.5, reach: 12 }
const CROWN = 0.7 // of a tree's height: where the cicadas cling, under the leaves
const GROUND = 0.3 // m over the bed's soil: crickets sing from the leaf litter

/** A singing place: street `at` (east, north), height `z`, and how far it spreads across the ground. */
export interface Singer {
  at: Point
  z: number
  /** half length and direction of the bed it fills; 0 for a point */
  half: number
  angle: number
}

const TREES = new Set(['banyan', 'camphor', 'orchid', 'palm'])

/** Where each kind sings in a planting: the trees' crowns; the beds and potted kumquats. */
export function singers(planting: Planting): { cicadas: Singer[]; crickets: Singer[] } {
  const cicadas = planting.plants
    .filter((p) => TREES.has(p.species))
    .map((p) => ({
      at: [p.position[0], p.position[1]] as Point,
      z: p.position[2] + p.height * CROWN,
      half: 0,
      angle: 0,
    }))
  const crickets = planting.beds.map((b) => ({
    at: b.center,
    z: BED.height + GROUND,
    half: b.length / 2,
    angle: b.angle,
  }))
  for (const p of planting.plants)
    if (p.species === 'orange')
      crickets.push({
        at: [p.position[0], p.position[1]],
        z: p.position[2] + GROUND,
        half: 0,
        angle: 0,
      })
  return { cicadas, crickets }
}

/**
 * The chorus of `singers` heard by a camera at three.js `eye` turned `yaw`
 * (radians, 0 facing north): the levels summed and capped at the peak, panned
 * toward the loudest side.
 */
export function chorus(
  singers: Singer[],
  voice: Voice,
  eye: { x: number; y: number; z: number },
  yaw: number,
  cell: Cell | null,
): Reception {
  let level = 0
  let pan = 0
  for (const s of singers) {
    // Street y north is three.js −z.
    let [dx, dy] = image(cell, [s.at[0] - eye.x, s.at[1] + eye.z])
    if (s.half > 0) {
      // To the nearest point of the bed's long axis: a bed sings along its length.
      const [c, n] = [Math.cos(s.angle), Math.sin(s.angle)]
      const along = Math.max(-s.half, Math.min(s.half, -(dx * c + dy * n)))
      dx += along * c
      dy += along * n
    }
    const distance = Math.hypot(dx, dy, s.z - eye.y)
    if (!(distance < voice.reach)) continue
    const fade = 1 - (distance / voice.reach) ** 2
    const heard = voice.peak * Math.min(1, voice.near / Math.max(distance, 0.1)) * fade
    // The camera's right is (cos yaw, −sin yaw) in three.js x and z; z is −north.
    const flat = Math.hypot(dx, dy) || 1
    pan += heard * ((dx * Math.cos(yaw) + dy * Math.sin(yaw)) / flat)
    level += heard
  }
  if (level === 0) return { level: 0, pan: 0 }
  return { level: Math.min(voice.peak, level), pan: Math.max(-1, Math.min(1, pan / level)) }
}
