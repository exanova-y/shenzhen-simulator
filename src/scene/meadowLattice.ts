import { Group, Vector3 } from 'three'
import type { InstancedMesh } from 'three'
import { unroot } from '../rendering/thinning.ts'
import type { Bed } from '../street/greenery.ts'

/**
 * The dense grass layer as a lattice of tiles across the planter beds, built as
 * the walker approaches. A tile, not a whole bed, is the unit of work: a 20 m bed's
 * dense grass is 150 k clumps, too many to build in one frame and mostly too far to
 * see. Tiles stay built (hidden) for a while after the walker leaves, so walking
 * back past a bed does not plant it again.
 */
const TILE = 4 // metres of planted bed length per tile
const AHEAD = 4 // metres before the fade's edge a tile is built, so it is ready when it shows
const EVICT = 30 // metres past the fade's edge a built tile is freed

interface Tile {
  bed: Bed
  centre: Vector3
  /** metres from the tile's centre to its farthest corner */
  reach: number
  layer: Group | null
}

/** A bed cut across its length into tiles; `sow` plants each as it would a bed of that size. */
function tessellate(bed: Bed, inset: number): Bed[] {
  const planted = bed.length - 2 * inset
  const n = Math.max(1, Math.round(planted / TILE))
  const step = planted / n
  const [c, s] = [Math.cos(bed.angle), Math.sin(bed.angle)]
  return Array.from({ length: n }, (_, i) => {
    const along = -planted / 2 + step * (i + 0.5)
    const center: Bed['center'] = [bed.center[0] + along * c, bed.center[1] + along * s]
    // The tile's length counts the inset at both ends, which sow takes off again.
    return { ...bed, center, length: step + 2 * inset }
  })
}

function free(layer: Group) {
  for (const mesh of layer.children as InstancedMesh[]) {
    unroot(mesh.geometry)
    mesh.dispose()
  }
}

export class Lattice {
  readonly group = new Group()
  private readonly tiles: Tile[]
  private readonly world = new Vector3()
  /** metres from the camera at which the dense layer has thinned to nothing */
  private readonly outer: number
  private readonly build: (tile: Bed) => Group

  constructor(
    beds: Bed[],
    inset: number,
    height: number,
    outer: number,
    build: (tile: Bed) => Group,
  ) {
    this.outer = outer
    this.build = build
    this.tiles = beds.flatMap((bed) =>
      tessellate(bed, inset).map((tile) => ({
        bed: tile,
        centre: new Vector3(tile.center[0], tile.center[1], height),
        reach: Math.hypot(tile.length / 2, tile.width / 2),
        layer: null,
      })),
    )
  }

  /** Builds, shows, hides and frees tiles for a camera at `camera` (world space). */
  update(camera: Vector3) {
    // One build a frame, nearest first: a tile is ~30 k clumps, and one keeps a frame in budget.
    let next: Tile | null = null
    let nearest = this.outer + AHEAD
    for (const tile of this.tiles) {
      const centre = this.group.localToWorld(this.world.copy(tile.centre))
      const distance = camera.distanceTo(centre) - tile.reach
      if (!tile.layer) {
        if (distance < nearest) [next, nearest] = [tile, distance]
        continue
      }
      // Hiding at the fade's edge cannot pop: every clump there has already shrunk away.
      tile.layer.visible = distance < this.outer
      if (distance > this.outer + EVICT) {
        this.group.remove(tile.layer)
        free(tile.layer)
        tile.layer = null
      }
    }
    if (next) {
      next.layer = this.build(next.bed)
      next.layer.visible = nearest < this.outer
      this.group.add(next.layer)
    }
  }

  /** Frees every built tile; the lattice rebuilds them on the next update, so it can be reused. */
  dispose() {
    for (const tile of this.tiles) {
      if (!tile.layer) continue
      this.group.remove(tile.layer)
      free(tile.layer)
      tile.layer = null
    }
  }
}
