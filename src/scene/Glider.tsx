import { useMemo } from 'react'
import { Shape } from 'three'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const SAIL = CHROMA.glider.sail
const TUBE = CHROMA.glider.tube
// Metres. A rigid hang-glider of 10.5 m², near aerofoil.ts's 10 m²: nose
// ahead, a swept trailing edge, the keel 1.3 m over the hands on the bar.
const SPAN = 10
const ROOT = 2.6 // m of keel from nose to trailing edge
const TIP = 1.1 // m the trailing edge sweeps forward at each tip
const KEEL = 1.3
const BAR = 1.4 // m wide, the control bar the hands hold

/** A tube from `a` to `b` in the glider's frame. */
function Tube({ a, b }: { a: [number, number, number]; b: [number, number, number] }) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const long = Math.hypot(...d)
  const mid = a.map((v, k) => v + d[k] / 2) as [number, number, number]
  // Cylinders are built along y; tip y onto the tube's direction in the y–z plane.
  return (
    <mesh position={mid} rotation-x={Math.atan2(d[2], d[1])}>
      <cylinderGeometry args={[0.025, 0.025, long, 6]} />
      <Paint color={TUBE} />
    </mesh>
  )
}

/**
 * The wing an executive glides under, in the hands' frame: x the heading, z up.
 * Drawn from the hands up, so it shows wherever the pilot holds the bar.
 */
export function Glider() {
  const sail = useMemo(() => {
    const s = new Shape()
    // In the sail's own plane: x ahead, y to the left.
    s.moveTo(ROOT / 2, 0)
    s.lineTo(ROOT / 2 - ROOT + TIP, SPAN / 2)
    s.lineTo(-ROOT / 2 + 0.5, 0)
    s.lineTo(ROOT / 2 - ROOT + TIP, -SPAN / 2)
    s.closePath()
    return s
  }, [])
  return (
    <group position-z={KEEL}>
      <mesh>
        <shapeGeometry args={[sail]} />
        {/* A glass wing in the ink look; from the street the sky shows through it. */}
        <Paint color={SAIL} doubleSided glazed />
      </mesh>
      {/* The A-frame: two uprights from the keel down to the bar, and the bar. */}
      <Tube a={[0, 0, 0]} b={[0, BAR / 2, -KEEL]} />
      <Tube a={[0, 0, 0]} b={[0, -BAR / 2, -KEEL]} />
      <Tube a={[0, -BAR / 2, -KEEL]} b={[0, BAR / 2, -KEEL]} />
    </group>
  )
}
