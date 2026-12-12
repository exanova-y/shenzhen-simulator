import { useMemo } from 'react'
import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import type { Street } from '../street/types.ts'
import { tessellate } from '../street/pavement.ts'
import type { Stone } from '../street/pavement.ts'
import { Batch } from './Batch.tsx'
import type { Placement } from './Batch.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { V2 } from '../rendering/regime.ts'
import { relief } from '../rendering/relief.ts'
import type { Embossed } from '../rendering/relief.ts'
import { CHROMA } from '../chroma/gamut.ts'

/** Mean colour of each stone, and how far one stone may stray from it in lightness. */
const STONE: Record<Stone, { color: string; spread: number }> = {
  pale: { color: CHROMA.pavement.pale, spread: 0.025 },
  // The dark squares are visibly uneven, as granite from different blocks is.
  dark: { color: CHROMA.pavement.dark, spread: 0.07 },
}
/** In v2 optics, the scan each kind of stone is cut from (rendering/relief.ts). */
const SCAN: Record<Stone, Embossed> = { pale: 'slabs', dark: 'flags' }
const STONES = Object.keys(SCAN) as Stone[]
/**
 * The open joint between stones, where the bedding below shows through. None
 * in v2: there the scans carry their own joints, with depth, and a second set
 * of gaps on the quads' grid would cut across them.
 */
const JOINT = V2 ? 0 : 0.015
// Above the bedding (Ground's paving at 0.03), below the footway ribbons (0.06).
const LIFT = 0.045

/**
 * Every paving stone, about 60 000 of them, as one batch: a single unit square
 * stored once, each copy placed, sized and tinted by its own matrix and colour.
 * In v2 optics it is one batch per kind of stone, untinted: each kind has its
 * own scan, laid across all its stones as one sheet.
 */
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
        color: V2
          ? undefined
          : `#${color
              .set(base)
              .offsetHSL(0, 0, tile.tone * spread)
              .getHexString()}`,
      }
    })
    return { items, frame: { origin, angle } }
  }, [street])
  if (V2) {
    return STONES.map((stone) => (
      <Batch key={stone} items={laid.items.filter((item) => item.stone === stone)} receiveShadow>
        <planeGeometry args={[1, 1]} />
        <primitive object={relief(SCAN[stone], laid.frame)} attach="material" />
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
