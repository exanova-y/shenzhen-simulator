// A crane kite's streamer: a red tail rippling out behind it from its tail feathers. Thin meshes
// rather than three.js lines, because lines are not bent round the cylinder (curvature.ts) and
// would hang in the wrong place.
import { forwardRef, useImperativeHandle, useRef } from 'react'
import { BoxGeometry, Quaternion, Vector3 } from 'three'
import type { Mesh } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { Paint } from '../rendering/Paint.tsx'
import { unlined } from './models.ts'
import type { Vec3 } from '../physics/sinusoidalFerry.ts'

const { kite: hue } = CHROMA
// A unit length along z, base at 0: stretched from one point to the next.
const STRAND = new BoxGeometry(1, 1, 1).translate(0, 0, 0.5)
// The tail: segments, m apiece, m it droops per segment, m it ripples aside at its end, ripples/s.
const TAIL = { segments: 8, length: 0.7, droop: 0.25, ripple: 0.6, pace: 5, width: 0.22 }
// Strands a few pixels wide would be all outline; drawn without ink, like the foliage.
const BARE = { inkMaterial: unlined }

const Z = new Vector3(0, 0, 1)
const [from, to, span] = [new Vector3(), new Vector3(), new Vector3()]
const turn = new Quaternion()

/** Lays a strand mesh from `a` to `b`, `width` × `thick` in section. */
function stretch(mesh: Mesh, a: Vector3, b: Vector3, width: number, thick: number) {
  span.subVectors(b, a)
  mesh.position.copy(a)
  mesh.quaternion.copy(turn.setFromUnitVectors(Z, span.clone().normalize()))
  mesh.scale.set(width, thick, span.length())
}

export interface Rigging {
  /** Streams the tail from `at` away from `heading`, rippling with `time`. */
  fly(at: Vec3, heading: Vec3, time: number): void
}

export const KiteRig = forwardRef<Rigging>(function KiteRig(_, handle) {
  const tail = useRef<(Mesh | null)[]>([])
  useImperativeHandle(handle, () => ({
    fly(at, heading, time) {
      const flat = Math.hypot(heading[0], heading[1]) || 1
      const [bx, by] = [-heading[0] / flat, -heading[1] / flat]
      for (let k = 0; k < TAIL.segments; k++) {
        const ripple = (s: number) =>
          TAIL.ripple * (s / TAIL.segments) * Math.sin(time * TAIL.pace - s * 0.9)
        const point = (s: number, out: Vector3) =>
          out.set(
            at[0] + bx * TAIL.length * s - by * ripple(s),
            at[1] + by * TAIL.length * s + bx * ripple(s),
            at[2] - TAIL.droop * s,
          )
        const mesh = tail.current[k]
        if (mesh) stretch(mesh, point(k, from), point(k + 1, to), TAIL.width, 0.02)
      }
    },
  }))
  return (
    <>
      {Array.from({ length: TAIL.segments }, (_, k) => (
        <mesh
          key={k}
          ref={(m) => void (tail.current[k] = m)}
          geometry={STRAND}
          frustumCulled={false}
          userData={BARE}
        >
          <Paint color={hue.tail} />
        </mesh>
      ))}
    </>
  )
})
