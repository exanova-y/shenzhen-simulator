import { useMemo } from 'react'
import { Fleet, Relief, Throng, paved, relief, solid } from '../physics/index.ts'
import { boardwalkLayout } from '../rendering/ink-v2/boardwalkLayout.ts'
import { FLOODED } from '../rendering/regime.ts'
import { streetPlants } from '../rendering/default/camphorStudy.ts'
import type { Variant } from '../street/alternation.ts'
import { crowd, routes } from '../street/crowd.ts'
import { riders } from '../street/escooters.ts'
import { footprint as spread } from '../street/flautist.ts'
import { footprint, POLE, type Post } from '../street/psa.ts'
import type { Street } from '../street/types.ts'
import { WORLD } from '../street/world.ts'
import { ROOFTOPS as roofs } from './rooftops.ts'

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
      solid('mass', footprint(civic), POLE.height, 'metal'),
      solid('mass', spread(WORLD.flautist), 1.3, 'wood'),
    ]
    const ground = new Relief([...relief(model, false, streetPlants), ...standing])
    const paths = routes(model, ground)
    const { flooded, footing, lanes, planks, water } = FLOODED
      ? boardwalkLayout(model, ground, standing, paths)
      : {
          flooded: ground,
          footing: paved(ground),
          lanes: paths,
          planks: [],
          water: { gardens: [], lotuses: [] },
        }
    const reliefs: Record<Variant, Relief> = { paved: ground, flooded }
    const throng = new Throng(crowd(model, ground, lanes), footing)
    // Riders honk at the walkers too, read live as the throng moves.
    const fleet = new Fleet(riders(), lanes, footing, () => throng.agents)
    return { reliefs, throng, fleet, planks, lagoon: water }
  }, [model, civic])
}
