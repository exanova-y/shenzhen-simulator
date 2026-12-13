import { BLAST_END, blastOpacity } from './blastLight.ts'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { Group, InstancedMesh, MeshBasicMaterial, MeshLambertMaterial } from 'three'
import { EASTERN, SPRING } from '../chroma/palette.ts'
import { audience } from '../street/guzeyAudience.ts'
import { seeded } from '../street/polygon.ts'

const G = 9.81
const random = seeded(9317)
const up = new Vector3(0, 0, 1)
const pale = new Color(EASTERN.rice)
const violet = new Color(EASTERN.violet)
const earth = new Color(SPRING.soilBrown)
const bark = new Color(SPRING.barkBrown)

// Each torn patch sends a fan of gravel and a slower plume in the same direction.
// The gaps between patches keep the street visible from inside the expanding ring.
const patches = Array.from({ length: 19 }, (_, i) => ({
  angle: ((i + random() * 0.65) * Math.PI * 2) / 19,
  radius: 0.35 + random() * 0.8,
  delay: random() * 0.12,
  speed: 2.3 + random() * 3.6,
  rise: 3 + random() * 6,
}))

const stones = patches.flatMap((patch) =>
  Array.from({ length: 9 }, (_, i) => {
    const a = patch.angle + (random() - 0.5) * 0.32
    const lift = patch.rise * (0.55 + random() * 0.8)
    return {
      ...patch,
      x: Math.cos(a),
      y: Math.sin(a),
      lift,
      landing: (2 * lift) / G,
      speed: patch.speed * (0.5 + random()),
      size: i === 0 ? 0.16 + random() * 0.16 : 0.025 + random() ** 2 * 0.11,
      spin: (random() - 0.5) * 23,
      tint: bark
        .clone()
        .lerp(earth, random())
        .lerp(violet, random() * 0.25),
    }
  }),
)

const clouds = patches.flatMap((patch) =>
  Array.from({ length: 4 }, (_, i) => {
    const a = patch.angle + (random() - 0.5) * 0.18
    const direction = new Vector3(Math.cos(a), Math.sin(a), (0.08 + i * 0.055) * patch.rise)
    return {
      ...patch,
      direction,
      tilt: new Quaternion().setFromUnitVectors(up, direction.clone().normalize()),
      speed: patch.speed * (0.55 + random() * 0.38),
      tint: violet.clone().lerp(pale, 0.12 + i * 0.18),
    }
  }),
)

const matrix = new Matrix4()
const point = new Vector3()
const size = new Vector3()
const spin = new Quaternion()
const angles = new Euler()

/** Mounted at the ground strike in the street's Z-up frame. One shared clock resets both batches. */
export function SoilBurst() {
  const root = useRef<Group>(null)
  const gravel = useRef<InstancedMesh>(null)
  const mist = useRef<InstancedMesh>(null)
  const soil = useRef<MeshLambertMaterial>(null)
  const dust = useRef<MeshBasicMaterial>(null)

  useFrame(({ clock }) => {
    const t = audience.beamTime(clock.elapsedTime)
    const rocks = gravel.current
    const plumes = mist.current
    const live = t !== null && t >= 0 && t < BLAST_END
    if (root.current) root.current.visible = live
    if (!live || !rocks || !plumes) return
    const opacity = blastOpacity(t)
    if (soil.current) {
      soil.current.emissiveIntensity = 1.5 * Math.exp(-3 * t)
      soil.current.opacity = opacity
    }
    if (dust.current) dust.current.opacity = 0.33 * opacity
    rocks.count = plumes.count = 0
    for (const s of stones) {
      const age = t - s.delay
      if (age < 0) continue
      const flight = Math.min(age, s.landing)
      const r = s.radius + s.speed * flight
      const scale = s.size * Math.min(1, age * 20)
      point.set(r * s.x, r * s.y, scale * 0.62 + flight * (s.lift - (G * flight) / 2))
      spin.setFromEuler(angles.set(s.spin * flight, s.angle + 4 * flight, s.spin))
      size.set(1.35, 0.67, 1).multiplyScalar(scale)
      rocks.setColorAt(rocks.count, s.tint)
      rocks.setMatrixAt(rocks.count++, matrix.compose(point, spin, size))
    }
    for (const c of clouds) {
      const age = t - c.delay
      if (age < 0) continue
      // Dust loses speed quickly. Its narrow jets widen into low, rolling puffs.
      const r = c.radius + c.speed * (1 - Math.exp(-age * 2.5))
      point.copy(c.direction).multiplyScalar(r)
      point.z *= 0.58 * Math.exp(-age * 1.6)
      const width = (0.14 + 1.6 * (1 - Math.exp(-age * 0.48))) * Math.min(1, age * 14)
      size.set(width, width, width + point.z * 0.82)
      plumes.setColorAt(plumes.count, c.tint)
      plumes.setMatrixAt(plumes.count++, matrix.compose(point, c.tilt, size))
    }
    for (const mesh of [rocks, plumes]) {
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
      mesh.computeBoundingSphere()
    }
  })

  return (
    <group ref={root} visible={false}>
      <instancedMesh
        ref={gravel}
        userData={{ hairline: true }}
        args={[undefined, undefined, stones.length]}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshLambertMaterial
          ref={soil}
          transparent
          depthWrite={false}
          emissive={EASTERN.violet}
          flatShading
        />
      </instancedMesh>
      <instancedMesh
        ref={mist}
        args={[undefined, undefined, clouds.length]}
        userData={{ hairline: true }}
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial ref={dust} transparent depthWrite={false} toneMapped={false} />
      </instancedMesh>
    </group>
  )
}
