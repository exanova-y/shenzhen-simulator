import {
  rainbowBands,
  ringPose,
  GLARE_START,
  glareCenter,
  blastOpacity,
  BLAST_END,
} from './blastLight.ts'
import { useBlastPalette } from '../chroma/useBlastPalette.ts'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { Color, DoubleSide, Float32BufferAttribute, RingGeometry } from 'three'
import type { Mesh } from 'three'
import { audience } from '../street/guzeyAudience.ts'

const SEGMENTS = 144
const FEATHER = 4

/** Soft transparent edges around the spectrum. */
function spectrum(width: number, hues: readonly string[]) {
  const rows = hues.length + 2 * FEATHER
  const geometry = new RingGeometry(1 - width * 1.65, 1, SEGMENTS, rows - 1)
  const colors = new Float32BufferAttribute(
    new Float32Array(geometry.attributes.position.count * 4),
    4,
  )
  for (let row = 0; row < rows; row++) {
    const color = new Color(hues[Math.max(0, Math.min(row - FEATHER, hues.length - 1))])
    const edge = Math.min(1, row / FEATHER, (rows - 1 - row) / FEATHER)
    const alpha = edge * edge * (3 - 2 * edge)
    for (let i = 0; i <= SEGMENTS; i++) {
      colors.setXYZW(row * (SEGMENTS + 1) + i, color.r, color.g, color.b, alpha)
    }
  }
  geometry.setAttribute('color', colors)
  return geometry
}

export function PrismaticRings() {
  const meshes = useRef<(Mesh | null)[]>([])
  const { colors, radii } = useBlastPalette()
  const ribbons = useMemo(() => rainbowBands.map(({ width }) => spectrum(width, colors)), [colors])
  useFrame(({ clock }) => {
    const t = audience.beamTime(clock.elapsedTime) ?? -1
    const age = t - GLARE_START
    const center = glareCenter(age)
    const light = blastOpacity(t)
    rainbowBands.forEach((band, i) => {
      const { ring, delay, opacity } = band
      const mesh = meshes.current[i]
      if (!mesh || Array.isArray(mesh.material)) return
      mesh.visible = age > delay && t < BLAST_END
      if (!mesh.visible) return
      const pose = ringPose(band.plane, radii[ring], center)
      mesh.scale.setScalar(pose.radius)
      mesh.position.z = pose.height
      mesh.rotation.x = pose.tilt
      mesh.material.opacity = opacity * Math.min(1, (age - delay) / 0.13) * light
    })
  }, 0.6)

  return rainbowBands.map((_, i) => (
    <mesh
      key={ribbons[i].uuid}
      ref={(mesh) => void (meshes.current[i] = mesh)}
      geometry={ribbons[i]}
      visible={false}
      userData={{ hairline: true }}
    >
      <meshBasicMaterial
        vertexColors
        transparent
        side={DoubleSide}
        forceSinglePass
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  ))
}
