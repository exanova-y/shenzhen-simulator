import { useMemo } from 'react'
import { contains } from '../street/polygon.ts'
import type { Path, Point, Street, Surface } from '../street/types.ts'
import { toRibbon, toShape } from './geometry.ts'
import { Paint } from '../rendering/Paint.tsx'
import { Pavers } from './Pavement.tsx'
import { PIGMENT } from '../rendering/pigment.ts'

// Coplanar layers z-fight, so each sits a few centimetres above the last.
const LIFT = { paving: 0.03, footway: 0.06, road: 0.09 }
const PATH_COLOR = { road: PIGMENT.road, footway: PIGMENT.footway }

function Paving({ surface, holes }: { surface: Surface; holes: Point[][] }) {
  const shape = useMemo(
    // A basin belongs to whichever paving area it was dug into.
    () =>
      toShape(
        surface.outline,
        holes.filter((hole) => contains(surface.outline, hole[0])),
      ),
    [surface, holes],
  )
  return (
    <mesh position-z={LIFT.paving} receiveShadow>
      <shapeGeometry args={[shape]} />
      {/* The bedding: it shows only in the joints between the stones laid over it. */}
      <Paint color={PIGMENT.grout} surface="concrete" />
    </mesh>
  )
}

function Ribbon({ path }: { path: Path }) {
  const kind = path.kind === 'road' ? 'road' : 'footway'
  const geometry = useMemo(() => toRibbon(path.line, path.width), [path])
  return (
    <mesh geometry={geometry} position-z={LIFT[kind]} receiveShadow>
      <Paint
        color={PATH_COLOR[kind]}
        surface={kind === 'road' ? 'asphalt' : 'pavers'}
        metresPerUV={path.width}
      />
    </mesh>
  )
}

interface GroundProps {
  street: Street
  /** outlines cut out of the ground so that water can sit below it */
  holes: Point[][]
}

export function Ground({ street, holes }: GroundProps) {
  const slab = useMemo(() => {
    const x = street.extent.width / 2
    const y = street.extent.length / 2
    return toShape(
      [
        [-x, -y],
        [x, -y],
        [x, y],
        [-x, y],
      ],
      holes,
    )
  }, [street, holes])
  return (
    <>
      <mesh receiveShadow>
        <shapeGeometry args={[slab]} />
        <Paint color={PIGMENT.sand} surface="concrete" />
      </mesh>
      {street.surfaces.map((surface) => (
        <Paving key={surface.id} surface={surface} holes={holes} />
      ))}
      <Pavers street={street} />
      {street.paths.map(
        (path, i) => path.kind !== 'axis' && <Ribbon key={`${path.id}-${i}`} path={path} />,
      )}
    </>
  )
}
