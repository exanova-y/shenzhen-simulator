/**
 * Which street a copy of the cell shows. In ink-v2 with the torus on, the
 * copies along the mall take turns: the bamboo boardwalk street, then
 * Huaqiangbei as paved, then the boardwalks again, so walking on down the mall
 * the one street gives way to the other. Copies round the drum (across the
 * mall) repeat the walker's own. Crossing a seam ahead or behind steps into the
 * other street. No three.js.
 */
export type Variant = 'paved' | 'flooded'

export const alternation = {
  /** the street the walker starts in, and every copy's when they do not take turns */
  home: 'paved' as Variant,
  /** whether copies along the mall take turns */
  alternating: false,
  /** an odd number of seams crossed along the mall: the walker is in the other street */
  crossed: false,
}

const other = (v: Variant): Variant => (v === 'paved' ? 'flooded' : 'paved')

/** The street shown `step` copies along the mall from the walker's (0: their own). */
export function variantAt(step = 0): Variant {
  const { home, alternating, crossed } = alternation
  if (!alternating) return home
  return (Math.abs(step) % 2 === 1) !== crossed ? other(home) : home
}
