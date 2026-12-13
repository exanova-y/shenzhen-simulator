import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { PALETTE, SPRING } from '../../chroma/palette.ts'
import { seeded } from '../../street/polygon.ts'

type Ring = [height: number, radius: number, brightness: number]

// Match scripts/habitatLand.py at the middle of its 4–11 m height range.
// The game supplies the final scale and bends the tree with its surroundings.
const TRUNK: Ring[] = [
  [0, 0.24 / 7.5, 0.65],
  [0.6, 0.12 / 7.5, 1],
]
const CROWN: Ring[] = [
  [0.3, 0.14, 0.44],
  [0.58, 0.37, 0.8],
  [0.83, 0.3, 1],
  [1, 0.11, 1.18],
]

/** One indexed mesh for instancing. Ground at Z=0, tip at Z=1, linear RGB vertex colours. */
export function habitatTree(variant = 0): BufferGeometry {
  const random = seeded(141 + variant)
  const positions: number[] = []
  const colors: number[] = []
  const faces: number[] = []

  function rings(levels: Ring[], sides: number, pigment: Color) {
    const base = positions.length / 3
    for (const [height, radius, brightness] of levels) {
      const start = positions.length / 3
      const tint = pigment.clone().multiplyScalar(brightness)
      for (let i = 0; i < sides; i++) {
        const theta = (2 * Math.PI * i) / sides
        const r = radius * (0.81 + 0.36 * random())
        positions.push(r * Math.cos(theta), r * Math.sin(theta), height)
        colors.push(tint.r, tint.g, tint.b)
        if (start === base) continue
        const a = start + i
        const b = start + ((i + 1) % sides)
        faces.push(a - sides, b - sides, b, a - sides, b, a)
      }
    }
    // Close the underside too. The player can look straight up through a crown.
    const top = positions.length / 3 - sides
    for (let i = 1; i < sides - 1; i++) {
      faces.push(top, top + i, top + i + 1, base, base + i + 1, base + i)
    }
  }

  rings(TRUNK, 4, new Color(SPRING.barkBrown))
  const leaf = new Color(PALETTE.darkGreen).lerp(
    new Color(SPRING.freshGreen),
    0.08 + 0.68 * random(),
  )
  rings(CROWN, 6, leaf)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(faces)
  geometry.computeVertexNormals()
  return geometry
}
