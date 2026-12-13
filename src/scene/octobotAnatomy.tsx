// One octobot's body, from the CAD model in src/octobot.py, in centimetres (head radius 6.2 =
// 62 mm). Built y up with the face towards +z, as in src/octopus-garden.html; Octobots.tsx stands
// it up in the street's z-up axes and scales it.
import { forwardRef, useImperativeHandle, useRef } from 'react'
import { CircleGeometry, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from 'three'
import type { Group } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { Paint } from '../rendering/Paint.tsx'

const HEAD = { radius: 6.2, centre: 3.2 }
const ARMS = 8
// An arm is an egg 7.2 cm out from the axis, cut flat underneath so it lies on the floor.
const ARM_REACH = 7.2

function armGeometry() {
  const g = new SphereGeometry(1, 24, 16)
  g.scale(3.6, 1.9, 1.9)
  const position = g.attributes.position
  for (let k = 0; k < position.count; k++) if (position.getY(k) < -1.2) position.setY(k, -1.2)
  // Pivot at the arm's root, so a rotation lifts or drops the tip.
  g.translate(3.6, 0, 0)
  g.computeVertexNormals()
  return g
}

// Shared by every octobot: the geometry is the same, only the pose differs.
const HEAD_GEOMETRY = new SphereGeometry(HEAD.radius, 40, 28)
const ARM = armGeometry()
const EYE = new SphereGeometry(1.12, 20, 14)
const GLINT = new SphereGeometry(0.2, 8, 6)
const SMILE = new TorusGeometry(0.56, 0.075, 6, 20, Math.PI * 0.8)
const PORT = new CircleGeometry(0.45, 16)

/** A point on the head at (azimuth, elevation) degrees from the face, and the way out there. */
function onHead(azimuth: number, elevation: number, r = HEAD.radius) {
  const [az, el] = [(azimuth * Math.PI) / 180, (elevation * Math.PI) / 180]
  const out = new Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el))
  const at = new Vector3(0, HEAD.centre, 0).addScaledVector(out, r)
  // A part is modelled facing +z; this turns +z to the way out.
  return { at, facing: new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), out) }
}

/** Something set on the head's surface, facing out. */
function Facing(props: {
  azimuth: number
  elevation: number
  r: number
  children: React.ReactNode
}) {
  const { at, facing } = onHead(props.azimuth, props.elevation, props.r)
  return (
    <group position={at} quaternion={facing}>
      {props.children}
    </group>
  )
}

/** The handle Octobots.tsx poses each frame. */
export interface Pose {
  /** radians each arm's tip is raised (negative drops it), arm 0 first */
  curl(arm: number, radians: number): void
  /** cm the body rises off the floor */
  lift(cm: number): void
}

const lens = <Paint color={CHROMA.octobot.lens} />

export const OctobotBody = forwardRef<Pose>(function OctobotBody(_, handle) {
  const arms = useRef<(Group | null)[]>([])
  const body = useRef<Group>(null)
  useImperativeHandle(handle, () => ({
    curl: (arm, radians) => void arms.current[arm]?.rotation.set(0, 0, radians),
    lift: (cm) => void body.current?.position.setY(cm),
  }))
  return (
    <group ref={body}>
      <mesh geometry={HEAD_GEOMETRY} position-y={HEAD.centre} castShadow receiveShadow>
        <Paint color={CHROMA.octobot.skin} />
      </mesh>
      {Array.from({ length: ARMS }, (_, i) => (
        // Half a step round, so a gap sits under the face (as in the CAD model).
        <group key={i} rotation-y={((i + 0.5) * Math.PI * 2) / ARMS}>
          <group position={[ARM_REACH - 3.6, 1.2, 0]} ref={(g) => void (arms.current[i] = g)}>
            <mesh geometry={ARM} castShadow receiveShadow>
              <Paint color={CHROMA.octobot.skin} />
            </mesh>
          </group>
        </group>
      ))}
      {[1, -1].map((side) => (
        <Facing key={side} azimuth={side * 25} elevation={8} r={6.02}>
          <mesh geometry={EYE} scale-z={0.42}>
            {lens}
          </mesh>
          <mesh geometry={GLINT} position={[0.34, 0.42, 0.4]}>
            <Paint color={CHROMA.octobot.glint} />
          </mesh>
        </Facing>
      ))}
      <Facing azimuth={0} elevation={-4} r={6.16}>
        <mesh geometry={SMILE} rotation-z={Math.PI * 1.1}>
          {lens}
        </mesh>
      </Facing>
      {[45, -45, 135, -135].map((azimuth) => (
        <Facing key={azimuth} azimuth={azimuth} elevation={-9} r={6.215}>
          <mesh geometry={PORT}>{lens}</mesh>
        </Facing>
      ))}
    </group>
  )
})
