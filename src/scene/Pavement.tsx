import { useMemo } from 'react'
import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import type { Street } from '../street/types.ts'
import { tessellate } from '../street/pavement.ts'
import type { Stone } from '../street/pavement.ts'
import { Batch } from './Batch.tsx'
import type { Placement } from './Batch.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { FLOODED, V2 } from '../rendering/regime.ts'
import { relief } from '../rendering/relief.ts'
import { inkPaving } from '../rendering/scanTone.ts'
import { load } from '../rendering/surfaces.ts'
import type { Embossed, Frame } from '../rendering/relief.ts'
import { CHROMA } from '../chroma/gamut.ts'

/** Mean colour of each stone, and how far one stone may stray from it in lightness. */
const STONE: Record<Stone, { color: string; spread: number }> = {
  pale: { color: CHROMA.pavement.pale, spread: 0.025 },
  // The dark squares are visibly uneven, as granite from different blocks is.
  dark: { color: CHROMA.pavement.dark, spread: 0.07 },
}
/** The scan each kind of stone is cut from (rendering/relief.ts). */
const SCAN: Record<Stone, Embossed> = { pale: 'slabs', dark: 'flags' }
const STONES = Object.keys(SCAN) as Stone[]
// Only the flooded variant's old concrete paint needs gaps between quads.
// Both stone scans carry their own joints.
const JOINT = FLOODED ? 0.015 : 0
const LIFT = 0.045 // Above the bedding at 0.03, below footways at 0.06.

function pavingMaterial(stone: Stone, frame: Frame) {
  const kind = SCAN[stone]
  if (V2) return relief(kind, frame)
  return inkPaving(kind, frame, STONE[stone].color, load(kind))
}

/** One batch per scan. Adjacent stones share a continuous texture in the mall's frame. */
export function Pavers({ street }: { street: Street }) {
  const laid = useMemo(() => {
    const { tiles, angle, origin } = tessellate(street)
    // The square's x runs along the mall, its y across.
    const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle)
    const color = new Color()
    const items = tiles.map((tile): Placement & { stone: Stone } => {
      const { color: base, spread } = STONE[tile.stone]
      return {
        stone: tile.stone,
        matrix: new Matrix4().compose(
          new Vector3(tile.center[0], tile.center[1], LIFT),
          turn,
          new Vector3(tile.along - JOINT, tile.across - JOINT, 1),
        ),
        color: !FLOODED
          ? undefined
          : `#${color
              .set(base)
              .offsetHSL(0, 0, tile.tone * spread)
              .getHexString()}`,
      }
    })
    const batches = FLOODED
      ? []
      : STONES.map((stone) => ({
          stone,
          items: items.filter((item) => item.stone === stone),
          material: pavingMaterial(stone, { origin, angle }),
        }))
    return { items, batches }
  }, [street])
  if (!FLOODED) {
    return laid.batches.map(({ stone, items, material }) => (
      <Batch key={stone} items={items} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <primitive object={material} attach="material" />
      </Batch>
    ))
  }
  return (
    <Batch items={laid.items} receiveShadow>
      <planeGeometry args={[1, 1]} />
      {/* White, so each copy shows its own stone's colour. */}
      <Paint color={CHROMA.pavement.concrete} surface="concrete" metresPerUV={0.6} toned />
    </Batch>
  )
}
