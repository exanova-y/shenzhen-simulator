import { BufferGeometry, InstancedBufferAttribute } from 'three'
import type { Material } from 'three'
import type { MeshStandardNodeMaterial } from 'three/webgpu'
import {
  attribute,
  hash,
  instanceIndex,
  modelViewMatrix,
  positionLocal,
  smoothstep,
  vec4,
} from 'three/tsl'
import { TUNING } from './tuning.ts'

/**
 * Distance thinning for instanced clumps: density falls smoothly from full at
 * `inner` metres from the camera to none at `outer`. Each instance draws a fixed
 * rank from its index and shrinks to its root once the local density drops below
 * that rank, so clumps leave one at a time, far ones first, instead of a whole
 * patch switching at once. A shrunk clump is a zero-area triangle and draws nothing.
 */
export interface Fade {
  inner: number
  outer: number
}

// How much of the density range one clump takes to shrink: wide enough that
// leaving reads as wilting, narrow enough that the falloff stays near its curve.
// TUNING.thinning.softness, read when a copy is built.

const made = new WeakMap<Material, Map<string, Material>>()

/** A copy of `material` whose instances thin out with distance; one copy per fade. */
export function thinned<M extends Material>(material: M, { inner, outer }: Fade): M {
  const key = `${inner}:${outer}`
  const copies = made.get(material) ?? new Map<string, Material>()
  made.set(material, copies)
  const cached = copies.get(key)
  if (cached) return cached as M
  const copy = material.clone() as unknown as MeshStandardNodeMaterial
  // positionLocal here is already instance-transformed; `root` is the clump's base in the same space.
  const root = attribute('clumpRoot', 'vec3')
  const seen = modelViewMatrix.mul(vec4(root, 1)).xyz
  const density = smoothstep(inner, outer, seen.length()).oneMinus()
  const rank = hash(instanceIndex)
  const softness = TUNING.thinning.softness
  const size = density
    .mul(1 + softness)
    .sub(rank)
    .div(softness)
    .saturate()
  copy.positionNode = root.add(positionLocal.sub(root).mul(size))
  copies.set(key, copy as unknown as Material)
  return copy as unknown as M
}

/**
 * `source` with each instance's root added, as `thinned` reads it. The new geometry shares
 * the source's buffers, so the many tiles of one prop keep one copy of its vertices.
 */
export function rooted(source: BufferGeometry, roots: Float32Array): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setIndex(source.index)
  for (const [name, buffer] of Object.entries(source.attributes))
    geometry.setAttribute(name, buffer)
  geometry.setAttribute('clumpRoot', new InstancedBufferAttribute(roots, 3))
  return geometry
}

/** Frees a `rooted` geometry's roots only: disposing it whole would free the shared buffers too. */
export function unroot(geometry: BufferGeometry): void {
  for (const name of Object.keys(geometry.attributes))
    if (name !== 'clumpRoot') geometry.deleteAttribute(name)
  geometry.setIndex(null)
  geometry.dispose()
}
