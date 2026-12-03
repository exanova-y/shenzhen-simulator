/** Local metres: x east, y north, origin at the site centre. */
export type Point = [x: number, y: number]

export interface Building {
  id: number
  name?: string
  footprint: Point[]
  /** metres above ground */
  height: number
}

export interface Surface {
  id: number
  name?: string
  outline: Point[]
}

/** 'axis' is the centreline of a pedestrian mall: a guide for planting, never drawn. */
export type PathKind = 'road' | 'footway' | 'axis'

export interface Path {
  id: number
  name?: string
  kind: PathKind
  /** metres */
  width: number
  line: Point[]
}

export interface Street {
  attribution: string
  /** metres; the slab everything is clipped to, centred on the origin */
  extent: { width: number; length: number }
  buildings: Building[]
  /** pedestrian paving areas */
  surfaces: Surface[]
  paths: Path[]
}
