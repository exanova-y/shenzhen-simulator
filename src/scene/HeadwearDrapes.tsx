import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { CylinderGeometry, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { BufferAttribute, BufferGeometry, Group } from 'three'
import type { Headwear as Worn } from '../street/crowdDemographics.ts'
import { HEAD } from './figure.ts'
import { Paint } from '../rendering/Paint.tsx'

// Figure metres (stature 1); the head turns about the body's z axis at the neck.
const NECK = 0.8
const UPRIGHT = Math.PI / 2
const SIDES = [-1, 1]
// How much of the head's turn the hair's lowest point keeps: the shoulders and
// back hold the ends, so they swing less than the roots.
const TIP_SHARE = 0.3
// Nodes along the hair, each a damped rotational spring towards its share of
// the turn. Stiffness falls with distance from the scalp, so the ends trail.
const NODES = 8
const OMEGA = { root: 40, tip: 9 } // natural frequency, rad/s
const DAMPING = 0.45 // ratio; under 1, so the ends overshoot a little and settle

/** A cylinder with its transform baked in, so it can be twisted about the body's own z axis. */
function baked(radius: [number, number], height: number, segments: number, at: Matrix4) {
  const geometry = new CylinderGeometry(radius[0], radius[1], height, segments, 12)
  geometry.applyMatrix4(at)
  return geometry
}

function place(position: [number, number, number], scale: [number, number, number]) {
  const turn = new Quaternion().setFromEuler(new Euler(UPRIGHT, 0, 0))
  return new Matrix4().compose(new Vector3(...position), turn, new Vector3(...scale))
}

/**
 * Long hair that follows the head. The back sheet and the two front locks
 * (see Cutout for why long hair is drawn this way) twist about the neck's axis:
 * all the way with the head at the scalp, less towards the ends, and a moment
 * behind it, as a mass of hair hanging from a turning skull would.
 */
export function Drape({
  fall,
  color,
  head,
}: {
  fall: number
  color: string
  head: RefObject<Group | null>
}) {
  const top = HEAD.height
  const bottom = HEAD.height - HEAD.radii[2] - fall
  const pieces = useMemo(() => {
    const lockTop = top - 0.15
    // Locks stop short of the back sheet: hair over the shoulder hangs less far.
    const lockBottom = HEAD.height - HEAD.radii[2] - fall * 0.7
    // The sheet is wider than the torso so its length shows either side from the front.
    const sheet = baked(
      [1, 1],
      top - bottom,
      20,
      place([-0.17, 0, (top + bottom) / 2], [0.22, 1, HEAD.radii[1] * 1.02]),
    )
    const locks = SIDES.map((side) =>
      baked(
        [1, 0.8],
        lockTop - lockBottom,
        10,
        place([0.06, side * 0.3, (lockTop + lockBottom) / 2], [0.09, 1, 0.1]),
      ),
    )
    return [sheet, ...locks].map((geometry) => ({
      geometry,
      rest: (geometry.attributes.position as BufferAttribute).array.slice(),
      restNormal: (geometry.attributes.normal as BufferAttribute).array.slice(),
    }))
  }, [top, bottom, fall])
  useEffect(() => () => pieces.forEach(({ geometry }) => geometry.dispose()), [pieces])

  // Node i sits at height bottom + i/(NODES-1) of the way to the neck; above the neck the hair is the head's.
  const state = useRef({ angle: new Float32Array(NODES), spin: new Float32Array(NODES) })

  useFrame((_, delta) => {
    const { angle, spin } = state.current
    const yaw = head.current?.rotation.z ?? 0
    // Sub-steps keep the stiff root nodes stable at low frame rates.
    const steps = 4
    const dt = Math.min(delta, 0.1) / steps
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < NODES; i++) {
        const t = i / (NODES - 1)
        const share = TIP_SHARE + (1 - TIP_SHARE) * t * t
        const omega = OMEGA.tip + (OMEGA.root - OMEGA.tip) * t
        const pull = omega * omega * (yaw * share - angle[i]) - 2 * DAMPING * omega * spin[i]
        spin[i] += pull * dt
        angle[i] += spin[i] * dt
      }
    }
    const angleAt = (z: number) => {
      if (z >= NECK)
        return angle[NODES - 1] + (yaw - angle[NODES - 1]) * Math.min(1, (z - NECK) / 0.1)
      const u = Math.max(0, ((z - bottom) / (NECK - bottom)) * (NODES - 1))
      const i = Math.min(NODES - 2, Math.floor(u))
      return angle[i] + (angle[i + 1] - angle[i]) * (u - i)
    }
    for (const { geometry, rest, restNormal } of pieces) twist(geometry, rest, restNormal, angleAt)
  })

  return pieces.map(({ geometry }, i) => (
    <mesh key={i} geometry={geometry} castShadow>
      <Paint color={color} />
    </mesh>
  ))
}

/** Turns each vertex and its normal about z by the angle at its height. */
function twist(
  geometry: BufferGeometry,
  rest: ArrayLike<number>,
  restNormal: ArrayLike<number>,
  angleAt: (z: number) => number,
) {
  const position = geometry.attributes.position as BufferAttribute
  const normal = geometry.attributes.normal as BufferAttribute
  const p = position.array as Float32Array
  const n = normal.array as Float32Array
  for (let v = 0; v < p.length; v += 3) {
    const a = angleAt(rest[v + 2])
    const c = Math.cos(a)
    const s = Math.sin(a)
    p[v] = rest[v] * c - rest[v + 1] * s
    p[v + 1] = rest[v] * s + rest[v + 1] * c
    n[v] = restNormal[v] * c - restNormal[v + 1] * s
    n[v + 1] = restNormal[v] * s + restNormal[v + 1] * c
  }
  position.needsUpdate = true
  normal.needsUpdate = true
  geometry.computeBoundingSphere()
}

/**
 * The part of a hijab that lies on the shoulders. It belongs to the body, not
 * the head, so it stays put when the head turns.
 */
export function Shawl({ worn }: { worn: Worn }) {
  if (worn.kind !== 'hijab') return null
  return (
    <mesh position={[0, 0, 0.75]} rotation-x={UPRIGHT} castShadow>
      <cylinderGeometry args={[0.27, 0.37, 0.26, 14]} />
      <Paint color={worn.color} />
    </mesh>
  )
}
