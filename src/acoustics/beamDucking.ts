import type { RailgunBlast } from '../gameState.ts'

const FADE = 0.3

interface StreetBus {
  context: { currentTime: number }
  gain: {
    value: number
    cancelScheduledValues(time: number): void
    setValueAtTime(value: number, time: number): void
    linearRampToValueAtTime(value: number, time: number): void
  }
}

/** Keep the opening line clear. Repeats skip straight to the hit. */
export function duckForBeam(street: StreetBus, blast: RailgunBlast) {
  const gain = street.gain
  const now = street.context.currentTime
  const start = now + blast.lead
  const end = start + blast.duration
  const current = gain.value
  gain.cancelScheduledValues(now)
  if (blast.lead > 0) {
    gain.setValueAtTime(current, Math.max(now, start - 0.01))
    gain.linearRampToValueAtTime(blast.streetLevel, start)
  } else gain.setValueAtTime(blast.streetLevel, now)
  gain.setValueAtTime(blast.streetLevel, end)
  gain.linearRampToValueAtTime(1, end + FADE)
  return end
}
