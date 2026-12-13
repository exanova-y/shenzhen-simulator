import { RAILGUN } from './railgunImpulse.ts'
import { image, type Cell } from './torus.ts'
import type { Vec3 } from './sinusoidalFerry.ts'

const REACH = 70 // metres across the lake and nearby approaches
const PEAK = 0.45 // seconds from the gust reaching a bird to its largest displacement

/** Sample the moving wave against the undisturbed ferry route. No accumulated drift. */
export function craneShockwave(origin: Vec3, age: number, cell: Cell | null) {
  const duration = RAILGUN.afterglow
  if (age < 0 || age >= duration) return undefined
  return (at: Vec3, ahead = 0): Vec3 => {
    const [x, y] = image(cell, [at[0] - origin[0], at[1] - origin[1]])
    const z = at[2] - origin[2]
    const distance = Math.hypot(x, y, z)
    const t = age + ahead
    const elapsed = t - duration * (distance / REACH)
    if (elapsed <= 0 || t >= duration) return at

    // A critically damped return peaks at one time constant. Taper the last
    // second so even a late arrival rejoins the route with no velocity jump.
    const u = elapsed / PEAK
    const tail = Math.min(1, duration - t)
    const strength = u * Math.exp(1 - u) * (1 - distance / REACH) * tail ** 2 * (3 - 2 * tail)
    const push = (5 * strength) / Math.max(1, distance)
    return [at[0] + x * push, at[1] + y * push, at[2] + 3 * strength + z * push]
  }
}
