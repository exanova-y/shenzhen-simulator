// What the walker moves through (walker.ts), gathered by Scene.tsx.
import type { Cell, Relief, Throng } from '../physics/index.ts'
import type { Extent } from '../street/site.ts'
import type { Span } from '../street/zipline.ts'

/** What the walker moves through. */
export interface Terrain {
  extent: Extent
  relief: Relief
  /** the pedestrians, whose bodies stop the walker */
  throng: Throng
  /** on a torus, its cell: walking off one edge enters at the opposite edge */
  cell: Cell | null
  /** ziplines between roofs */
  spans: Span[]
}
