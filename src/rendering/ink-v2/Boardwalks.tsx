import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { CHROMA } from '../../chroma/gamut.ts'
import { Paint } from '../Paint.tsx'
import type { Plank } from '../../street/boardwalk.ts'
import type { Point } from '../../street/types.ts'
import { WATER_DEPTH } from '../../street/water.ts'
import { Batch, type Placement } from '../../scene/Batch.tsx'
import { culms, REPEAT } from './culms.ts'

const THICK = 0.12 // metres: the deck of culms on its bearers
const STILT = { radius: 0.06, spacing: 2.4 } // metres
const COLOUR = CHROMA.boardwalk

/** Every deck and step as one mesh: a top of culms, its two sides and its ends. */
function decking(planks: Plank[]): BufferGeometry {
  const position: number[] = []
  const uv: number[] = []
  const quad = (corners: number[][], uvs: number[][]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      position.push(...corners[i])
      uv.push(...uvs[i])
    }
  }
  const none = [
    [0, 0],
    [0, 0],
    [0, 0],
    [0, 0],
  ]
  for (const { left, right, along, top } of planks) {
    const bottom = top - THICK
    const at = ([x, y]: Point, z: number) => [x, y, z]
    for (let i = 0; i + 1 < left.length; i++) {
      const [v0, v1] = [along[i] / REPEAT, along[i + 1] / REPEAT]
      // Wound counter-clockwise seen from above (right edge, then left), so the top faces up.
      quad(
        [at(right[i], top), at(right[i + 1], top), at(left[i + 1], top), at(left[i], top)],
        [
          [1, v0],
          [1, v1],
          [0, v1],
          [0, v0],
        ],
      )
      quad(
        [at(left[i], top), at(left[i + 1], top), at(left[i + 1], bottom), at(left[i], bottom)],
        none,
      )
      quad(
        [at(right[i + 1], top), at(right[i], top), at(right[i], bottom), at(right[i + 1], bottom)],
        none,
      )
    }
    const [l0, r0, l1, r1] = [left[0], right[0], left.at(-1)!, right.at(-1)!]
    quad([at(r0, top), at(l0, top), at(l0, bottom), at(r0, bottom)], none)
    quad([at(l1, top), at(r1, top), at(r1, bottom), at(l1, bottom)], none)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}

const upright = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2)

/** A stilt under each edge every few metres, from the bed of the water to the deck. */
function stilts(planks: Plank[]): Placement[] {
  const placements: Placement[] = []
  const bed = -WATER_DEPTH
  for (const { left, right, along, top } of planks) {
    const length = along.at(-1)! - along[0]
    const count = Math.max(1, Math.round(length / STILT.spacing))
    const height = top - THICK - bed
    for (let k = 0; k <= count; k++) {
      const target = along[0] + (length * k) / count
      let i = 0
      while (i + 2 < along.length && along[i + 1] < target) i++
      const t = (target - along[i]) / (along[i + 1] - along[i] || 1)
      for (const edge of [left, right]) {
        const x = edge[i][0] + (edge[i + 1][0] - edge[i][0]) * t
        const y = edge[i][1] + (edge[i + 1][1] - edge[i][1]) * t
        const matrix = new Matrix4().compose(
          new Vector3(x, y, bed + height / 2),
          upright,
          new Vector3(1, height, 1),
        )
        placements.push({ matrix })
      }
    }
  }
  return placements
}

/** The flooded street's bamboo walkways: decks and steps of culms on stilts. */
export function Boardwalks({ planks }: { planks: Plank[] }) {
  const deck = useMemo(() => decking(planks), [planks])
  const posts = useMemo(() => stilts(planks), [planks])
  const texture = useMemo(() => culms(), [])
  return (
    <>
      <mesh geometry={deck} castShadow receiveShadow>
        <Paint color={COLOUR.culm} map={texture} />
      </mesh>
      <Batch items={posts} castShadow>
        <cylinderGeometry args={[STILT.radius, STILT.radius, 1, 6]} />
        <Paint color={COLOUR.stilt} />
      </Batch>
    </>
  )
}
