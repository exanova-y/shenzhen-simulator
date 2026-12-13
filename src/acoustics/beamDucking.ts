import { RAILGUN } from '../physics/railgunImpulse.ts'

const FADE = 0.3 // seconds on each side
const LEVEL = 0 // linear gain for the rest of the street

interface StreetBus {
  context: { currentTime: number }
  gain: {
    value: number
    cancelScheduledValues(time: number): void
    setValueAtTime(value: number, time: number): void
    linearRampToValueAtTime(value: number, time: number): void
  }
}

/** The first blast has a charge to fade under. Instant repeats start from the current level. */
export function duckForBeam(street: StreetBus, lead: number, offset: number) {
  const gain = street.gain
  const now = street.context.currentTime
  const hit = now + lead + (RAILGUN.charge - offset)
  const start = Math.max(now, hit - FADE)
  const end = Math.max(start + FADE, hit + RAILGUN.beam)
  // A repeat can interrupt either ramp. Capture its level before removing the old endpoints.
  const current = gain.value
  gain.cancelScheduledValues(now)
  gain.setValueAtTime(current, now)
  if (start > now) gain.setValueAtTime(current, start)
  gain.linearRampToValueAtTime(LEVEL, start + FADE)
  if (end > start + FADE) gain.setValueAtTime(LEVEL, end)
  gain.linearRampToValueAtTime(1, end + FADE)
}
