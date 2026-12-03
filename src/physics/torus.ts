// Periodic boundary conditions: the street slab as a flat torus. Leaving it
// across one edge enters it across the opposite one, and every place is seen
// again one slab away in each direction, as in a molecular-dynamics cell.

/** Slab width (east–west) and length (north–south), metres. */
export type Period = [width: number, length: number]

/** `value` brought into [−period/2, period/2): the same place on the torus. */
export function wrap(value: number, period: number): number {
  return value - period * Math.floor(value / period + 0.5)
}

/** `value` kept on a slab of `size`: wrapped round on a torus, else held at the edge. */
export function confine(value: number, size: number, torus: boolean): number {
  return torus ? wrap(value, size) : Math.max(-size / 2, Math.min(size / 2, value))
}

/**
 * Distance between two points in three.js axes (dx east, dy up, dz south), or
 * between their nearest images when the plane is a torus (the minimum-image convention).
 */
export function apart(dx: number, dy: number, dz: number, period: Period | null): number {
  if (!period) return Math.hypot(dx, dy, dz)
  return Math.hypot(wrap(dx, period[0]), dy, wrap(dz, period[1]))
}

/** Offsets of the slab and its eight neighbours, centre first: [east, north] in metres. */
export function images([width, length]: Period): [number, number][] {
  const offsets: [number, number][] = [[0, 0]]
  for (const i of [-1, 0, 1])
    for (const j of [-1, 0, 1]) if (i || j) offsets.push([i * width, j * length])
  return offsets
}
