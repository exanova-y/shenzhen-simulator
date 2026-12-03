import type { Point } from './types.ts'

/**
 * The modelled slab: Huaqiangbei walking street and the blocks around it,
 * centred on the south stretch of the mall beside SEG Electronics Market.
 * The mall runs within ~1° of true north here, so the slab is axis-aligned.
 */
export const SITE = {
  origin: { lat: 22.54465, lon: 114.0816 },
  /** metres, east–west */
  width: 500,
  /** metres, north–south */
  length: 500,
} as const

export interface Extent {
  width: number
  length: number
}

const METRES_PER_DEGREE = 111_320
const LON_SCALE = Math.cos((SITE.origin.lat * Math.PI) / 180)

/** Equirectangular projection: error is centimetres over a 500 m slab. */
export function project(lat: number, lon: number): Point {
  return [
    (lon - SITE.origin.lon) * METRES_PER_DEGREE * LON_SCALE,
    (lat - SITE.origin.lat) * METRES_PER_DEGREE,
  ]
}

/** Inverse of project: the lat/lon box around an extent, widened by a margin in metres. */
export function boundingBox(extent: Extent, margin: number) {
  const dLat = (extent.length / 2 + margin) / METRES_PER_DEGREE
  const dLon = (extent.width / 2 + margin) / (METRES_PER_DEGREE * LON_SCALE)
  return {
    south: SITE.origin.lat - dLat,
    north: SITE.origin.lat + dLat,
    west: SITE.origin.lon - dLon,
    east: SITE.origin.lon + dLon,
  }
}
