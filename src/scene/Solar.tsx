import { useMemo } from 'react'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import type { Substation } from '../physics/substation.ts'
import { CABINET } from '../physics/enclosure.ts'
import { PANEL, row, type Photovoltaic } from '../street/photovoltaic.ts'
import type { Span } from '../street/ropeway.ts'
import type { Point } from '../street/types.ts'
import { Batch, type Placement } from './Batch.tsx'
import { Flow, Generator, Gauge } from './Current.tsx'
import { Paint } from './Paint.tsx'
import { PIGMENT } from './pigment.ts'
import { cellPlate } from './placard.ts'
import { cabinetFace, solarCell } from './salvage.ts'

const THICK = 0.04 // m, a module with its frame
const LEG = 0.06 // m square, the aluminium rack
// Plane geometry faces +z; a quarter turn about x turns it to face −y, upright.
const UPRIGHT = Math.PI / 2

function place([x, y, z]: [number, number, number], euler: Euler, scale = [1, 1, 1]): Matrix4 {
  return new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(euler),
    new Vector3(...scale),
  )
}

/** The modules and the rack under them, for every row at once: two draw calls in all. */
function racks(rows: Photovoltaic[]): { modules: Placement[]; legs: Placement[] } {
  const modules: Placement[] = []
  const legs: Placement[] = []
  const rise = PANEL.length * Math.sin(PANEL.tilt)
  for (const r of rows) {
    const [width, depth] = row(r.panels)
    const [cos, sin] = [Math.cos(r.angle), Math.sin(r.angle)]
    const at = (u: number, v: number): Point => [
      r.centre[0] + u * cos - v * sin,
      r.centre[1] + u * sin + v * cos,
    ]
    for (let k = 0; k < r.panels; k++) {
      const u = (k + 0.5) * (width / r.panels) - width / 2
      const [x, y] = at(u, 0)
      modules.push({
        matrix: place(
          [x, y, r.deck + PANEL.foot + rise / 2],
          new Euler(PANEL.tilt, 0, r.angle, 'ZYX'),
        ),
      })
      // A tall leg under the high edge and a short one under the low, at each module's sides.
      for (const side of [-0.45, 0.45]) {
        for (const [v, h] of [
          [depth / 2 - 0.05, PANEL.foot + rise],
          [-depth / 2 + 0.05, PANEL.foot],
        ]) {
          const [lx, ly] = at(u + side, v)
          legs.push({
            matrix: place([lx, ly, r.deck + h / 2], new Euler(0, 0, r.angle), [1, 1, h]),
          })
        }
      }
    }
  }
  return { modules, legs }
}

/** A battery cabinet: steel box, its door, the nameplate and the charge gauge. */
function Cabinet({ r, index, station }: { r: Photovoltaic; index: number; station: Substation }) {
  const out = Math.atan2(r.cell[1] - r.mast[1], r.cell[0] - r.mast[0])
  const { width, depth, height } = CABINET
  return (
    <group position={[r.cell[0], r.cell[1], r.deck]} rotation-z={out + Math.PI / 2}>
      <mesh position-z={height / 2} castShadow>
        <boxGeometry args={[width, depth, height]} />
        <Paint color={PIGMENT.slate} />
      </mesh>
      {/* The door faces away from the mast, toward the panels it serves. */}
      <mesh position={[0, -depth / 2 - 0.004, height / 2]} rotation-x={UPRIGHT}>
        <planeGeometry args={[width - 0.06, height - 0.1]} />
        <Paint color="#ffffff" map={cabinetFace()} />
      </mesh>
      <mesh position={[0, depth / 2 + 0.004, height * 0.72]} rotation={[UPRIGHT, Math.PI, 0]}>
        <planeGeometry args={[width - 0.1, (width - 0.1) / 2]} />
        <Paint color="#ffffff" map={cellPlate()} />
      </mesh>
      <Gauge station={station} index={index} at={[width / 2 + 0.006, 0, height * 0.3]} />
    </group>
  )
}

/**
 * The solar rows by the zipline masts, each with its battery cabinet; the
 * generator at every low mast that feeds a cabinet; and the conduits between
 * them, along which pulses run while current flows.
 */
export function Solar({ station, spans }: { station: Substation; spans: Span[] }) {
  const rows = station.rows
  const { modules, legs } = useMemo(() => racks(rows), [rows])
  const fed = useMemo(
    () =>
      spans.map((span) => ({ span, index: station.feeds(span) })).filter(({ index }) => index >= 0),
    [spans, station],
  )
  return (
    <group>
      <Batch items={modules} castShadow receiveShadow>
        <boxGeometry args={[PANEL.width, PANEL.length, THICK]} />
        <Paint color="#ffffff" map={solarCell()} />
      </Batch>
      <Batch items={legs}>
        <boxGeometry args={[LEG, LEG, 1]} />
        <Paint color={PIGMENT.granite} />
      </Batch>
      {rows.map((r, i) => (
        <group key={i}>
          <Cabinet r={r} index={i} station={station} />
          <Flow from={r.centre} to={r.cell} deck={r.deck} watts={() => station.solar(i)} />
        </group>
      ))}
      {fed.map(({ span, index }, k) => {
        const r = rows[index]
        const foot: Point = [span.low[0], span.low[1]]
        return (
          <group key={k}>
            <Generator at={foot} deck={r.deck} watts={() => station.dynamo(index)} />
            <Flow
              from={foot}
              to={r.cell}
              deck={r.deck}
              watts={() => station.dynamo(index)}
              bright
            />
          </group>
        )
      })}
    </group>
  )
}
