import type { Plant } from '../../street/species.ts'
import { WORLD } from '../../street/world.ts'
import { OPTICS } from '../regime.ts'

// Seat zero is Alexey (Water.tsx). Select by proximity so the snapshot's plant
// order can change without applying a scanned camphor trunk to another species.
const [east, north] = WORLD.water.seats[0].position
const distance = ({ position: [x, y] }: Plant) => Math.hypot(x - east, y - north)
export const specimen = WORLD.plants
  .filter(({ species }) => species === 'camphor')
  .sort((a, b) => distance(a) - distance(b))[0]

const mode =
  typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('camphor')
export const studyTree = OPTICS === 'ink' && mode !== 'original' ? specimen : undefined

// A distinct object takes the ordinary species batch, with the same size and turn.
// Keep both trunks on the paving along the eastern edge of the planter.
const spacing = 6
function twin(tree: Plant): Plant {
  const [x, y, z] = tree.position
  return { ...tree, position: [x, y + spacing, z] }
}
export const referenceTree = studyTree ? twin(studyTree) : undefined
export const streetPlants = referenceTree ? [...WORLD.plants, referenceTree] : WORLD.plants

// Looking west puts the detailed tree on the left and the reference on the right.
// A study visit must not overwrite the player's normal saved position.
export const studyView =
  OPTICS === 'ink' && specimen && (mode === 'study' || mode === 'original')
    ? {
        east: specimen.position[0] + 8.5,
        north: specimen.position[1] + spacing / 2,
        yaw: Math.PI / 2,
        pitch: 0.27,
      }
    : null
