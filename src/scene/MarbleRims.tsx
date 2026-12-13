import { useMemo } from 'react'
import {
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  LinearFilter,
  MeshNormalMaterial,
  NoBlending,
  RedFormat,
} from 'three'
import { load } from '../rendering/surfaces.ts'
import { V2 } from '../rendering/regime.ts'
import { sky } from './reflection.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { TUNING } from '../rendering/tuning.ts'
import { BED, type Bed } from '../street/greenery.ts'

export const KERB = 0.35
const TOP = BED.height - 0.06

// A section through the stone, from the paving up to the bevel and across to the
// lawn. The last coordinate approximates sky visibility near the two contacts.
// Keeping this on uv1 lets Three attenuate indirect light alone with its aoMap.
const profile = [
  [0, 0, 0.26],
  [0, 0.06, 0.38],
  [0, 0.15, 0.83],
  [0, TOP - 0.025, 1],
  [0.025, TOP, 1],
  [KERB - 0.12, TOP, 0.98],
  [KERB - 0.04, TOP, 0.75],
  [KERB + 0.005, TOP, 0.35],
]

const contact = new DataTexture(new Uint8Array([0, 255]), 2, 1, RedFormat)
contact.channel = 1
contact.minFilter = contact.magFilter = LinearFilter
contact.needsUpdate = true

// Alpha marks marble for the ink pass's indirect light calculation.
const inkMaterial = new MeshNormalMaterial({
  transparent: true,
  opacity: 0.75,
  blending: NoBlending,
})

// One draw for all four mitred lengths per bed. Unroll the scan over the
// bevel in metres so the veins continue from the wall onto the coping.
function rims(beds: Bed[]) {
  const position: number[] = []
  const uv: number[] = []
  const uv1: number[] = []
  const indices: number[] = []
  const span = TUNING.surfaces.span.marble
  for (const { length, width, center, angle } of beds) {
    for (let side = 0; side < 4; side++) {
      const turn = angle + (side * Math.PI) / 2
      const c = Math.cos(turn)
      const s = Math.sin(turn)
      const half = (side % 2 ? width : length) / 2
      const depth = (side % 2 ? length : width) / 2
      let across = center[1]
      for (let row = 1; row < profile.length; row++) {
        const a = profile[row - 1]
        const b = profile[row]
        const step = Math.hypot(b[0] - a[0], b[1] - a[1])
        const start = position.length / 3
        for (const point of [a, b]) {
          const [inset, height, visibility] = point
          if (point === b) across += step
          const y = inset - depth
          for (const x of [inset - half, half - inset]) {
            position.push(center[0] + c * x - s * y, center[1] + s * x + c * y, height)
            uv.push((x + center[0]) / span, across / span)
            uv1.push(0.25 + visibility * 0.5, 0.5)
          }
        }
        indices.push(start, start + 1, start + 2, start + 2, start + 1, start + 3)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  geometry.setAttribute('uv1', new Float32BufferAttribute(uv1, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

export function MarbleRims({ beds }: { beds: Bed[] }) {
  const geometry = useMemo(() => rims(beds), [beds])
  const { color, orm } = load('marble')
  return (
    <mesh geometry={geometry} castShadow receiveShadow userData={{ inkMaterial }}>
      <meshStandardMaterial
        name="marble"
        color={CHROMA.greenery.marbleScan}
        map={color}
        roughnessMap={orm}
        envMap={V2 ? null : sky()}
        envMapIntensity={0.65}
        aoMap={contact}
        roughness={1}
      />
    </mesh>
  )
}
