import { useMemo } from 'react'
import { Matrix4 } from 'three'
import type { Shack } from '../street/shacks.ts'
import { Batch } from './Batch.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { PIGMENT } from '../chroma/palette.ts'
import { CHROMA } from '../chroma/gamut.ts'
import { label } from './placard.ts'
import { boards, crtScreen } from './salvage.ts'
import {
  BOARD,
  CARTON,
  SCREEN,
  SHELF,
  SLAB,
  stock,
  tierZ,
  TIERS,
  UPRIGHT,
  yardOf,
} from './shelving.ts'

/** The tier labels, one per line of stock, on each shelf board's front edge. */
function Labels({ shacks }: { shacks: Shack[] }) {
  const [, d] = SHELF.size
  const [, sy] = SHELF.at
  return shacks.map((s, i) => (
    <group key={i} position={[s.centre[0], s.centre[1], s.deck]} rotation-z={s.angle}>
      {yardOf(i)
        .stock.slice(0, TIERS)
        .map((line, k) => (
          <mesh
            key={k}
            position={[-SHELF.size[0] / 4, sy - d / 2 - 0.005, tierZ(k) + BOARD / 2]}
            rotation-x={UPRIGHT}
          >
            <planeGeometry args={[0.24, 0.12]} />
            <Paint color={CHROMA.stock.label} map={label(line.zh, line.en)} />
          </mesh>
        ))}
    </group>
  ))
}

/** Every shack's shelving and stock: a handful of draw calls for all five. */
export function Stock({ shacks }: { shacks: Shack[] }) {
  const load = useMemo(() => stock(shacks), [shacks])
  const faces = boards()
  return (
    <group>
      <Labels shacks={shacks} />
      <Batch items={load.wood} castShadow>
        <boxGeometry args={[1, 1, 1]} />
        <Paint color={PIGMENT.wood} />
      </Batch>
      <Batch items={load.cartons} castShadow>
        <boxGeometry args={CARTON} />
        <Paint color={CHROMA.stock.carton} />
      </Batch>
      {load.slabs.map((items, k) => (
        <Batch key={k} items={items}>
          <boxGeometry args={SLAB} />
          <Paint color={CHROMA.stock.board} map={faces[k]} />
        </Batch>
      ))}
      <Batch items={load.screens} castShadow>
        <boxGeometry args={SCREEN} />
        <Paint color={CHROMA.stock.monitorCase} />
      </Batch>
      {/* The glass, a plane just proud of each casing's front. */}
      <Batch
        items={load.screens.map(({ matrix }) => ({
          matrix: matrix
            .clone()
            .multiply(
              new Matrix4().makeRotationX(UPRIGHT).setPosition(0, -SCREEN[1] / 2 - 0.003, 0),
            ),
        }))}
      >
        <planeGeometry args={[SCREEN[0] - 0.06, SCREEN[2] - 0.06]} />
        <Paint color={CHROMA.stock.screen} map={crtScreen()} />
      </Batch>
    </group>
  )
}
