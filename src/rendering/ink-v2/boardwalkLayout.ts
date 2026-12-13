import {
  cellOf,
  decked,
  planked,
  Relief,
  relief,
  solid,
  type Cell,
  type Solid,
} from '../../physics/index.ts'
import { boardwalks, shorefronts, type Plank } from '../../street/boardwalk.ts'
import { mangroves, mooring } from '../../street/inundation.ts'
import { lagoon, rim, RAFT_TOP, SEAT_TOP, type Lagoon } from '../../street/lagoon.ts'
import type { Point, Street } from '../../street/types.ts'
import { WORLD } from '../../street/world.ts'

/** The open water's gardens and lotus, clear of the walkways, the trees and the vendors' boat. */
function openWater(model: Street, planks: Plank[], cell: Cell): Lagoon {
  const canal = { ...WORLD.water, boats: WORLD.boats }
  const berth = mooring(model, canal)
  const trunks = mangroves(WORLD.plants).map((p): Point => [p.position[0], p.position[1]])
  const boats = [...(berth ? [berth.center] : []), ...canal.boats.map((b) => b.center)]
  return lagoon(model, planks, canal.basins, cell, [...trunks, ...boats])
}

export function boardwalkLayout(
  model: Street,
  ground: Relief,
  standing: Solid[],
  paths: Point[][],
) {
  const cell = cellOf(model)!
  // Flooded, the crowd and the mopeds keep to one promenade on either side of the water.
  const lanes = shorefronts(paths, cell)
  // Steps into the water run on past a lane's end only where nothing stands in the way.
  const planks = boardwalks(lanes, cell, (p) => !ground.blocked(p, 0))
  const decks = planked(planks)
  const water = openWater(model, planks, cell)
  const rafts = [
    ...water.gardens.map((disc) => solid('mass', rim(disc), RAFT_TOP, 'grass')),
    // The lotus's seed-pod seat, firm enough to stand on.
    ...water.lotuses.map((l) =>
      solid('mass', rim({ ...l, radius: l.radius * 0.3 }), SEAT_TOP, 'foliage'),
    ),
  ]

  const flooded = new Relief([...relief(model, true), ...standing, ...decks, ...rafts])
  return { flooded, footing: decked(ground, decks), lanes, planks, water }
}
