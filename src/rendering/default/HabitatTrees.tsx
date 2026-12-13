import type { RefObject } from 'react'
import type { InstancedMesh } from 'three'
import type { Species } from '../../street/species.ts'
import { habitatTree } from './habitatTree.ts'
import { unlined } from '../../scene/models.ts'

// Stand owns the instance count so the simple crown and its LOD 2 replacement
// switch on the same frame. This geometry already includes the trunk.
const speciesOrder: Species[] = ['banyan', 'camphor', 'orchid', 'orange', 'palm']
const variants = speciesOrder.map((_, i) => habitatTree(i))

interface Props {
  species: Species
  count: number
  batch: RefObject<InstancedMesh | null>
}

export function HabitatTrees({ species, count, batch }: Props) {
  const geometry = variants[speciesOrder.indexOf(species)] ?? variants[0]
  return (
    <instancedMesh
      ref={batch}
      args={[geometry, undefined, count]}
      userData={{ inkMaterial: unlined }}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial vertexColors flatShading roughness={0.85} />
    </instancedMesh>
  )
}
