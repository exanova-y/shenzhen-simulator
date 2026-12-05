/**
 * Jensen's next card: after a theft he holds the CPU for RESTOCK seconds, then a
 * new card grows into his hand over MANIFEST, and can be taken once it is whole. No three.js.
 */

// A full minute, so there is time to see the CPU in his hand.
export const RESTOCK = 60
export const MANIFEST = 0.8

/** How much of a card is in Jensen's hand at clock `now`, 0 (none) to 1 (whole). */
export function manifested(robbedAt: number | null, now: number): number {
  if (robbedAt === null) return 1
  const elapsed = now - robbedAt
  // Compared before dividing: (70.8 − 70) / 0.8 rounds to just under 1, never whole.
  if (elapsed >= RESTOCK + MANIFEST) return 1
  return Math.max(0, (elapsed - RESTOCK) / MANIFEST)
}
