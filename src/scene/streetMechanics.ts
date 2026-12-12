import { useMemo } from 'react'
import {
  Fleet,
  Relief,
  Throng,
  cellOf,
  decked,
  paved,
  planked,
  relief,
  solid,
} from '../physics/index.ts'
import { FLOODED } from '../rendering/regime.ts'
import type { Variant } from '../street/alternation.ts'
import { boardwalks, shorefronts } from '../street/boardwalk.ts'
import { mangroves, mooring } from '../street/inundation.ts'
import { lagoon, rim, RAFT_TOP, SEAT_TOP, type Lagoon } from '../street/lagoon.ts'
import { crowd, routes } from '../street/crowd.ts'
import { riders } from '../street/escooters.ts'
import { footprint as spread } from '../street/flautist.ts'
import { footprint, type Post } from '../street/psa.ts'
import type { Plank } from '../street/boardwalk.ts'
import type { Point, Street } from '../street/types.ts'
import type { Cell } from '../physics/index.ts'
import { WORLD } from '../street/world.ts'
import { ROOFTOPS as roofs } from './rooftops.ts'

/** The open water's gardens and lotus, clear of the walkways, the trees and the vendors' boat. */
function openWater(model: Street, planks: Plank[], cell: Cell): Lagoon {
  const canal = { ...WORLD.water, boats: WORLD.boats }
  const berth = mooring(model, canal)
  const trunks = mangroves(WORLD.plants).map((p): Point => [p.position[0], p.position[1]])
  const boats = [...(berth ? [berth.center] : []), ...canal.boats.map((b) => b.center)]
  return lagoon(model, planks, canal.basins, cell, [...trunks, ...boats])
}

/**
 * The street's moving parts, built once: the relief the walker collides with
 * in each street, the crowd and the scooter fleet. In ink-v2 the lanes the
 * crowd walks and the mopeds ride are decked over as bamboo walkways in the
 * flooded street, which are solids for the walker there and the footing that
 * keeps everyone else to the lanes in both streets. The lanes are found on the
 * paved relief, so they are the same lanes in either.
 */
export function useStreetMechanics(model: Street, civic: Post) {
  return useMemo(() => {
    const standing = [
      ...roofs.solids,
      solid('mass', footprint(civic), 4.4, 'metal'),
      solid('mass', spread(WORLD.flautist), 1.3, 'wood'),
    ]
    const ground = new Relief([...relief(model), ...standing])
    const cell = cellOf(model)!
    // Flooded, the crowd and the mopeds keep to one promenade on either side of the water.
    const lanes = FLOODED ? shorefronts(routes(model, ground), cell) : routes(model, ground)
    // Steps into the water run on past a lane's end only where nothing stands in the way.
    const planks = FLOODED ? boardwalks(lanes, cell, (p) => !ground.blocked(p, 0)) : []
    const decks = planked(planks)
    const water = FLOODED ? openWater(model, planks, cell) : { gardens: [], lotuses: [] }
    const rafts = [
      ...water.gardens.map((disc) => solid('mass', rim(disc), RAFT_TOP, 'grass')),
      // The lotus's seed-pod seat, firm enough to stand on.
      ...water.lotuses.map((l) =>
        solid('mass', rim({ ...l, radius: l.radius * 0.3 }), SEAT_TOP, 'foliage'),
      ),
    ]
    const reliefs: Record<Variant, Relief> = {
      paved: ground,
      flooded: FLOODED
        ? new Relief([...relief(model, true), ...standing, ...decks, ...rafts])
        : ground,
    }
    const footing = FLOODED ? decked(ground, decks) : paved(ground)
    const throng = new Throng(crowd(model, ground, lanes), footing)
    // Riders honk at the walkers too, read live as the throng moves.
    const fleet = new Fleet(riders(), lanes, footing, () => throng.agents)
    return { reliefs, throng, fleet, planks, lagoon: water }
  }, [model, civic])
}
