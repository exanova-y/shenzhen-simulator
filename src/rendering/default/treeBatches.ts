import { InstancedBufferAttribute, type InstancedMesh, type Matrix4, type Vector3 } from 'three'
import { apart, type Cell } from '../../physics/torus.ts'
import { FLORA } from '../../scene/flora.ts'
import { fill, type Level } from '../../scene/lodPlants.ts'
import type { Part } from '../../scene/models.ts'
import type { Plant } from '../../street/species.ts'
import { OPTICS } from '../regime.ts'
import { referenceTree, specimen, studyTree } from './camphorStudy.ts'

export function litTree(plant: Plant) {
  return (
    OPTICS === 'ink' &&
    !!FLORA[plant.species].bark &&
    plant !== referenceTree &&
    (plant !== specimen || !!studyTree)
  )
}

export function standsFor(plants: Plant[]) {
  const groups = new Map<string, Plant[]>()
  for (const plant of plants) {
    const key = plant.species + (litTree(plant) ? '-lit' : '')
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(plant)
  }
  return [...groups].map(([key, members]) => ({ key, members, species: members[0].species }))
}

export type TreePart = Part & { barkRange?: 'near' | 'far' }

// Match the shader's root-distance cutoff. Beyond it the displacement is
// already zero, so switching to the original topology needs no second draw.
export function closeTrunks(plants: Plant[], levels: Level[], eye: Vector3, cell: Cell | null) {
  return plants.map(
    ({ position: [x, y, z] }, i) =>
      levels[i] === 2 && apart(eye.x - x, eye.y - z, eye.z + y, cell) < 12,
  )
}

export function setTreeSlots(part: TreePart, count: number) {
  part.geometry.setAttribute('treeSlot', new InstancedBufferAttribute(new Float32Array(count), 1))
}

export function fillModel(
  batch: InstancedMesh | null,
  range: TreePart['barkRange'],
  levels: Level[],
  close: boolean[],
  matrix: (i: number) => Matrix4,
) {
  if (!batch) return
  // Instance order changes as trees cross LOD boundaries. Keep the original
  // species index beside the matrix so each tree samples its own atlas tile.
  const slot = batch.geometry.getAttribute('treeSlot')
  const matrices: Matrix4[] = []
  levels.forEach((level, i) => {
    if (level !== 2 || (range && close[i] !== (range === 'near'))) return
    slot?.setX(matrices.length, i)
    matrices.push(matrix(i))
  })
  if (slot) slot.needsUpdate = true
  fill(batch, matrices)
}
