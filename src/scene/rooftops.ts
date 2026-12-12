// Everything placed on the roofs besides the ziplines: the shacks, the guards and
// their chairs, and the solids they add. Kept out of Scene.tsx, which only mounts them.
import { furniture, sentinels, type Solid } from '../physics/index.ts'
import type { Chair, Post } from '../street/posts.ts'
import type { Shack } from '../street/shacks.ts'
import { WORLD } from '../street/world.ts'

export interface Rooftops {
  shacks: Shack[]
  guards: Post[]
  chairs: Chair[]
  solids: Solid[]
}

/**
 * The roofs' things as placed in the world (street/world.ts), and the solids they add.
 * Worked out once: they never move.
 */
export const ROOFTOPS: Rooftops = {
  shacks: WORLD.shacks,
  guards: WORLD.guards,
  chairs: WORLD.chairs,
  solids: [...furniture(WORLD.shacks, []), ...sentinels(WORLD.guards, WORLD.chairs)],
}
