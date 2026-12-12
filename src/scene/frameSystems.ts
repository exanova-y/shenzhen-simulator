/**
 * What the scene does every frame that draws nothing, as systems for the game
 * controller's loop (gameState.ts): sensors that tell the stores where the
 * walker is and what they face, and the jolt on the view. Each says in which
 * phases it runs. Mounted in order by Scene.tsx through Systems.tsx.
 */
import type { RootState } from '@react-three/fiber'
import { ambience } from '../acoustics/ambience.ts'
import type { System } from '../gameState.ts'
import {
  image,
  instruments,
  intercept,
  torus,
  within,
  wobble,
  type Vector,
} from '../physics/index.ts'
import type { Trade } from '../street/economics.ts'
import { entrances } from '../street/entrances.ts'
import { custody, REACH } from '../street/jensenAwareness.ts'
import type { Shack } from '../street/shacks.ts'
import { bays as frontage } from '../street/world.ts'
import type { Street } from '../street/types.ts'
import { sightOf } from './sight.ts'
import { tradeOf } from './signs.ts'
import { EYE_HEIGHT } from './walker.ts'

export type SceneSystem = System<RootState>

// Above this the viewer is flying or riding a zipline, not standing at a counter.
const WALKING_EYE = 3 // metres
// The ground floor and its sign band: the part of a shop that reads as the shop.
const WINDOW_HEIGHT = 5 // metres

/**
 * Every storefront as a buyer of stolen goods: tells custody each frame the
 * trade of the shop window under the crosshair within reach, which decides what it deals
 * in (economics.ts). Building entrances are not shops, so they are left out, as
 * Shops.tsx draws them.
 */
export function fence(street: Street): SceneSystem {
  const bays = frontage(street)
  const doors = entrances(bays)
  const counters = bays
    .map((bay, i) => ({ ...bay, trade: tradeOf(i) }))
    .filter((_, i) => !doors.has(i))
  return {
    name: 'fence',
    phases: ['playing'],
    update({ camera }) {
      if (camera.position.y > WALKING_EYE) return custody.shop(null)
      const sight = sightOf(camera)
      const [x, y] = sight.eye
      let trade: Trade | null = null
      let nearest = REACH
      for (const { center, along, width, trade: kind } of counters) {
        // The window's nearest image on a torus, so a shop across the seam can be faced too.
        const [dx, dy] = image(torus.cell, [center[0] - x, center[1] - y])
        const base: Vector = [x + dx, y + dy, 0]
        const range = intercept(sight, { base, along, width, height: WINDOW_HEIGHT })
        if (range < nearest) [trade, nearest] = [kind, range]
      }
      custody.shop(trade)
    },
    dispose: () => custody.shop(null),
  }
}

/**
 * Occupancy sensor: reports each frame whether the walker's feet are inside a
 * shack, so the Soundscape can ring the steps off its tin. Kept out of
 * WalkControls, which moves the walker and need not know what rooms exist.
 */
export function occupancy(shacks: Shack[]): SceneSystem {
  return {
    name: 'occupancy',
    phases: 'always',
    update({ camera }) {
      // Three.js has north at −z and up at +y; the street is x east, y north, z up.
      const feet = camera.position.y - EYE_HEIGHT
      ambience.enclosed = within(shacks, [camera.position.x, -camera.position.z], feet) !== null
    },
    dispose() {
      ambience.enclosed = false
    },
  }
}

/** Reports where the walker is each frame, for the debug readout. */
export const fix: SceneSystem = {
  name: 'fix',
  phases: 'always',
  update({ camera }) {
    // three.js north is −z.
    const { x, y, z } = camera.position
    instruments.fix = { east: x, north: -z, up: y }
  },
  dispose() {
    instruments.fix = null
  },
}

/**
 * Shakes the walker's view for a second after a scooter hits them. Listed last and
 * run after the walking system (walker.ts): that sets the camera's rotation outright each
 * frame, and this adds the wobble on top. In the same phases, or the wobble would pile up
 * on a camera nobody resets.
 */
export const shake: SceneSystem = {
  name: 'shake',
  phases: ['loading', 'playing'],
  update({ camera, clock }) {
    const { roll, pitch } = wobble(clock.elapsedTime)
    camera.rotation.x += pitch
    camera.rotation.z += roll
  },
}
