import { useMemo } from 'react'
import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import type { Street } from '../street/types.ts'
import { tessellate } from '../street/pavement.ts'
import type { Stone } from '../street/pavement.ts'
import { Batch } from './Batch.tsx'
import type { Placement } from './Batch.tsx'
import { Paint } from '../rendering/Paint.tsx'

/** Mean colour of each stone, and how far one stone may stray from it in lightness. */
const STONE: Record<Stone, { color: string; spread: number }> = {
  pale: { color: '#c3c2bd', spread: 0.025 },
  // The dark squares are visibly uneven, as granite from different blocks is.
  dark: { color: '#76787b', spread: 0.07 },
}
/** The open joint between stones, where the bedding below shows through. */
const JOINT = 0.015
// Above the bedding (Ground's paving at 0.03), below the footway ribbons (0.06).
const LIFT = 0.045

/**
 * Every paving stone, about 60 000 of them, as one batch: a single unit square
 * stored once, each copy placed, sized and tinted by its own matrix and colour.
 */
export function Pavers({ street }: { street: Street }) {
  const items = useMemo((): Placement[] => {
    const { tiles, angle } = tessellate(street)
    // The square's x runs along the mall, its y across.
    const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), angle)
    const color = new Color()
    return tiles.map((tile) => {
      const { color: base, spread } = STONE[tile.stone]
      return {
        matrix: new Matrix4().compose(
          new Vector3(tile.center[0], tile.center[1], LIFT),
          turn,
          new Vector3(tile.along - JOINT, tile.across - JOINT, 1),
        ),
        color: `#${color
          .set(base)
          .offsetHSL(0, 0, tile.tone * spread)
          .getHexString()}`,
      }
    })
  }, [street])
  return (
    <Batch items={items} receiveShadow>
      <planeGeometry args={[1, 1]} />
      {/* White, so each copy shows its own stone's colour. */}
      <Paint color="#ffffff" surface="concrete" metresPerUV={0.6} />
    </Batch>
  )
}
