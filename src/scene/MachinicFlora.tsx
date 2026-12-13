import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Matrix4,
  Path,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three'
import type { Group } from 'three'
import { CHROMA } from '../chroma/gamut.ts'
import { Paint } from '../rendering/Paint.tsx'
import { V2 } from '../rendering/regime.ts'
import { scan } from '../rendering/scanTone.ts'
import { BED } from '../street/greenery.ts'
import { machinicFlora, type Specimen } from '../street/machinicFlora.ts'
import { WORLD } from '../street/world.ts'
import { Batch, type Placement } from './Batch.tsx'

const { machinicFlora: hue } = CHROMA
// Unit shapes, z up, base at the origin, scaled by each placement.
const STEM = new CylinderGeometry(0.5, 1, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5)
const FROND = new BoxGeometry(1, 1, 0.04).translate(0.5, 0, 0)
const BULB = new SphereGeometry(1, 16, 12)
const ARCH = new TorusGeometry(1, 0.025, 8, 40, Math.PI).rotateX(Math.PI / 2)

/** A gear outline with `teeth` teeth and a hole through the middle, `radius` 1, flat in xy. */
function gearGeometry(teeth: number) {
  const shape = new Shape()
  for (let i = 0; i < teeth * 4; i++) {
    const a = (i / (teeth * 4)) * Math.PI * 2
    const r = i % 4 < 2 ? 1 : 0.8
    if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r)
    else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r)
  }
  const hole = new Path()
  hole.absarc(0, 0, 0.32, 0, Math.PI * 2, true)
  shape.holes.push(hole)
  return new ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false }).translate(0, 0, -0.08)
}
const GEAR = gearGeometry(14)
// The iron parts wear the rust scan. The ink look shows it in its own colour, cel-shaded, under
// a white wash; v2 gets the whole scanned set (surfaces.ts). The shapes are unit-sized and
// scaled per placement, so a tile per UV unit is about a tile per part.
const RUST = V2 ? undefined : scan('rust', 1)
const rusted = (color: string) => ({
  color: V2 ? color : hue.rust,
  map: RUST,
  surface: 'rust' as const,
})

const place = (x: number, y: number, z: number, rotation: Euler, scale: Vector3): Matrix4 =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(rotation), scale)
const tint = new Color()

/** The static parts of every specimen, as one placement list per shape. */
function parts(flora: Specimen[]) {
  const stems: Placement[] = []
  const fronds: Placement[] = []
  const bulbs: Placement[] = []
  const arches: Placement[] = []
  const z = BED.height
  for (const p of flora) {
    const [x, y] = p.at
    if (p.kind === 'fern' || p.kind === 'gear') {
      const thick = p.kind === 'fern' ? 0.07 : 0.05
      // A gear's stem stops inside the gear's solid ring (0.32 to 0.8 of its radius, GEAR), so it
      // holds the gear from below instead of showing through the hole at its hub.
      const tall = p.kind === 'gear' ? p.height - 0.6 * p.radius : p.height
      stems.push({ matrix: place(x, y, z, new Euler(), new Vector3(thick, thick, tall)) })
    }
    if (p.kind === 'fern') {
      // Fronds spiral up at the golden angle, shorter and steeper towards the top.
      const count = Math.round(p.height / 0.32)
      for (let k = 0; k < count; k++) {
        const f = (k + 1) / count
        const turn = p.twist + k * 2.4
        const length = 0.85 * (1.05 - f * 0.65)
        const tilt = 0.35 + 0.3 * f
        const color = `#${tint
          .set(hue.frond)
          .lerp(new Color(hue.frondPale), (k * 0.37) % 1)
          .getHexString()}`
        fronds.push({
          matrix: place(
            x,
            y,
            z + p.height * (0.25 + 0.75 * f),
            new Euler(0, -tilt, turn, 'ZYX'),
            new Vector3(length, 0.26 * (1.1 - f * 0.5), 1),
          ),
          color,
        })
      }
    }
    if (p.kind === 'bulb') {
      const [tx, ty] = p.lean
      stems.push({
        matrix: place(x, y, z, new Euler(tx, ty, 0), new Vector3(0.018, 0.018, p.height)),
      })
      const top = new Vector3(0, 0, p.height).applyEuler(new Euler(tx, ty, 0))
      bulbs.push({
        matrix: place(
          x + top.x,
          y + top.y,
          z + top.z + p.size * 0.6,
          new Euler(),
          new Vector3(p.size, p.size, p.size * 1.15),
        ),
      })
    }
    if (p.kind === 'arch')
      arches.push({
        matrix: place(
          x,
          y,
          z,
          new Euler(0, 0, p.angle + Math.PI / 2),
          new Vector3(p.radius, p.radius, p.radius),
        ),
      })
  }
  return { stems, fronds, bulbs, arches }
}

/**
 * The machinic garden: machine plants installed in the mall's planters among the living ones
 * (street/machinicFlora.ts). Everything but the gears is drawn in batches; the gears turn.
 */
export function MachinicFlora() {
  const flora = useMemo(() => machinicFlora(WORLD.beds), [])
  const { stems, fronds, bulbs, arches } = useMemo(() => parts(flora), [flora])
  const gears = useMemo(() => flora.filter((p) => p.kind === 'gear'), [flora])
  const wheels = useRef<(Group | null)[]>([])
  useFrame(({ clock }) =>
    gears.forEach((g, i) => void wheels.current[i]?.rotation.set(0, 0, clock.elapsedTime * g.spin)),
  )
  return (
    <group>
      <Batch items={stems} castShadow>
        <primitive object={STEM} attach="geometry" />
        <Paint {...rusted(hue.stem)} />
      </Batch>
      <Batch items={fronds} castShadow>
        <primitive object={FROND} attach="geometry" />
        <Paint color="#ffffff" doubleSided />
      </Batch>
      <Batch items={bulbs}>
        <primitive object={BULB} attach="geometry" />
        <Paint color={hue.bulb} />
      </Batch>
      <Batch items={arches} castShadow>
        <primitive object={ARCH} attach="geometry" />
        <Paint {...rusted(hue.copper)} />
      </Batch>
      {gears.map((g, i) => (
        // Stood on edge at the stem's top, its face turned towards `facing`.
        <group
          key={i}
          position={[g.at[0], g.at[1], BED.height + g.height]}
          rotation={[Math.PI / 2, 0, g.facing, 'ZXY']}
        >
          <group ref={(w) => void (wheels.current[i] = w)} scale={g.radius}>
            <mesh geometry={GEAR} castShadow>
              <Paint {...rusted(i % 2 ? hue.brass : hue.copper)} />
            </mesh>
          </group>
        </group>
      ))}
    </group>
  )
}
