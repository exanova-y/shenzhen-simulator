/**
 * How loud the crowd's distant chatter is for the walker: full on the street,
 * fading as they climb or fly above it, muffled inside a shack. Pure, so it runs
 * under node:test without Web Audio.
 */

export const BED = 0.16 // linear gain on the street: under footsteps, over silence
const STREET = 3 // metres of eye height above the paving still counted as street level
const ABOVE = 60 // metres above the street where the crowd is no longer heard
const INDOORS = 0.35 // left of the level through a shack's tin walls

/** Chatter level for eyes `height` metres above the paving, indoors or not. */
export function hubbub(height: number, enclosed: boolean): number {
  const rise = Math.max(0, height - STREET) / (ABOVE - STREET)
  // Squared, so the first storeys up lose little and the rooftops lose most.
  const open = Math.max(0, 1 - rise) ** 2
  return BED * open * (enclosed ? INDOORS : 1)
}
