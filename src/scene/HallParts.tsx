// One server hall's parts and paints, shared by the halls on the roofs and those the cranes carry.
import { BoxGeometry, CylinderGeometry, MeshBasicMaterial } from 'three'
import type { BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CHROMA } from '../chroma/gamut.ts'
import { Paint } from '../rendering/Paint.tsx'
import { HALL } from '../street/dataCentres.ts'

const { dataCentre: hue } = CHROMA
const { width: W, depth: D, height: H } = HALL
const fan = (x: number) =>
  new CylinderGeometry(0.85, 0.85, 0.35, 16).rotateX(Math.PI / 2).translate(x, 0, H + 0.17)

/** One hall's parts in its own frame: x along its length, z up from the roof it stands on. */
export const HALL_PARTS: { geometry: BufferGeometry; paint: 'shell' | 'vent' | 'status' }[] = [
  { geometry: new BoxGeometry(W, D, H).translate(0, 0, H / 2), paint: 'shell' },
  // Intake louvres high on both long faces, and the rack lights in a band below them.
  { geometry: new BoxGeometry(W * 0.9, D + 0.08, 0.55).translate(0, 0, H * 0.66), paint: 'vent' },
  { geometry: mergeGeometries([fan(-1.5), fan(1.5)]), paint: 'vent' },
  { geometry: new BoxGeometry(W * 0.86, D + 0.1, 0.14).translate(0, 0, H * 0.3), paint: 'status' },
]
// Unlit, so the status lights read as lit at any hour and the ink pass's glow blooms them.
const lamp = new MeshBasicMaterial({ color: hue.status, toneMapped: false })

/** A hall's paint: the lit band is a lamp, the rest cel paint. */
export function HallPaint({ paint }: { paint: 'shell' | 'vent' | 'status' }) {
  if (paint === 'status') return <primitive object={lamp} attach="material" />
  return <Paint color={hue[paint]} surface="metal" />
}
