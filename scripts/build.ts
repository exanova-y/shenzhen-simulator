// Converts data/osm.json into src/street/street.json: local metres, clipped to the site.
import { readFile, writeFile } from 'node:fs/promises'
import { SITE, project } from '../src/street/site.ts'
import type { Extent } from '../src/street/site.ts'
import type { Building, Path, Point, Street, Surface } from '../src/street/types.ts'
import { area, clipPolygon, clipPolyline } from './clip.ts'

type Tags = Record<string, string>
interface OsmNode {
  type: 'node'
  id: number
  lat: number
  lon: number
}
interface OsmWay {
  type: 'way'
  id: number
  nodes: number[]
  tags?: Tags
}
type OsmElement = OsmNode | OsmWay | { type: 'relation' }

const STOREY = 4 // metres; these are commercial floors, taller than residential
const DEFAULT_HEIGHT = 20
const ROAD_WIDTH: Record<string, number> = {
  trunk: 21,
  primary: 14,
  secondary: 10.5,
  tertiary: 7,
  residential: 6,
  unclassified: 6,
  service: 4,
}
const FOOTWAY_WIDTH = 2.5
const FOOTWAYS = new Set(['footway', 'path', 'steps', 'cycleway'])

const raw = JSON.parse(await readFile(new URL('../data/osm.json', import.meta.url), 'utf8'))
const elements: OsmElement[] = raw.elements
const nodes = new Map<number, OsmNode>()
for (const element of elements) if (element.type === 'node') nodes.set(element.id, element)

const round = (points: Point[]): Point[] =>
  points.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100])

function points(way: OsmWay): Point[] {
  return way.nodes.flatMap((id) => {
    const node = nodes.get(id)
    return node ? [project(node.lat, node.lon)] : []
  })
}

function isBelowGround(tags: Tags): boolean {
  return Number(tags.layer) < 0 || tags.tunnel === 'yes' || tags.location === 'underground'
}

function height(tags: Tags): number {
  const metres = parseFloat(tags.height)
  if (metres > 0) return metres
  const levels = parseFloat(tags['building:levels'])
  return levels > 0 ? levels * STOREY : DEFAULT_HEIGHT
}

/** Closed way → ring clipped to the extent, or null if nothing substantial remains. */
function ring(way: OsmWay, halfWidth: number, halfLength: number): Point[] | null {
  if (way.nodes[0] !== way.nodes.at(-1)) return null
  const clipped = clipPolygon(points(way).slice(0, -1), halfWidth, halfLength)
  return clipped.length >= 3 && area(clipped) > 1 ? round(clipped) : null
}

function extract(extent: Extent): Street {
  const halfWidth = extent.width / 2
  const halfLength = extent.length / 2
  const buildings: Building[] = []
  const surfaces: Surface[] = []
  const paths: Path[] = []

  for (const way of elements) {
    if (way.type !== 'way' || !way.tags || isBelowGround(way.tags)) continue
    const { tags, id } = way
    const name = tags.name

    // building:part is skipped: only SEG Plaza's podium is mapped as a part, and
    // rendering it would need the tower outline subtracted to avoid z-fighting.
    if (tags.building) {
      const footprint = ring(way, halfWidth, halfLength)
      if (footprint) buildings.push({ id, name, footprint, height: height(tags) })
    } else if (tags.highway === 'pedestrian' && tags.area === 'yes') {
      const outline = ring(way, halfWidth, halfLength)
      if (outline) surfaces.push({ id, name, outline })
    } else if (tags.highway === 'pedestrian') {
      // The paving area already covers the mall, so its centreline has no width.
      for (const run of clipPolyline(points(way), halfWidth, halfLength)) {
        paths.push({ id, name, kind: 'axis', width: 0, line: round(run) })
      }
    } else if (tags.highway in ROAD_WIDTH || FOOTWAYS.has(tags.highway)) {
      const kind = tags.highway in ROAD_WIDTH ? 'road' : 'footway'
      const width = ROAD_WIDTH[tags.highway] ?? FOOTWAY_WIDTH
      for (const run of clipPolyline(points(way), halfWidth, halfLength)) {
        paths.push({ id, name, kind, width, line: round(run) })
      }
    }
  }
  return {
    attribution: '© OpenStreetMap contributors (ODbL)',
    extent: { width: extent.width, length: extent.length },
    buildings,
    surfaces,
    paths,
  }
}

const street = extract(SITE)
await writeFile(
  new URL('../src/street/street.json', import.meta.url),
  JSON.stringify(street, null, 1) + '\n',
)
const tagged = street.buildings.filter((b) => b.height !== DEFAULT_HEIGHT).length
console.log(
  `${street.buildings.length} buildings (${tagged} with tagged height), ` +
    `${street.surfaces.length} surfaces, ${street.paths.length} paths`,
)
