import { image } from '../physics/torus.ts'
import { PEOPLE_LOD2 } from '../physics/peopleLod.ts'
import { RAILGUN } from '../physics/railgunImpulse.ts'
import { audience } from '../street/guzeyAudience.ts'
import type { Point } from '../street/types.ts'
import type { Terrain } from './terrain.ts'

const DURATION = 0.85
type Head = { yaw: { current: number }; pitch: { current: number }; held: Set<string> }

// Prefer straight back. At the lake, fan out along the bank before settling for a shorter view.
function retreat(from: Point, offset: Point, feet: number, { relief }: Terrain, yaw: number) {
  const [x, y] = offset
  const bearing = x || y ? Math.atan2(y, x) : yaw - Math.PI / 2
  let best = Math.hypot(x, y)
  let end = from
  // Half the glare height leaves a little margin in the walking camera’s 70° field.
  for (let i = 0; i <= 72 && best < RAILGUN.height / 2; i++) {
    const a = bearing + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * Math.PI) / 72
    const dx = Math.cos(a),
      dy = Math.sin(a)
    const along = x * dx + y * dy
    const length = Math.sqrt(RAILGUN.viewDistance ** 2 - (x * dy - y * dx) ** 2) - along
    let depth = relief.overlap(from, feet)
    const steps = Math.ceil(length / 0.25)
    for (let j = 1; j <= steps; j++) {
      const d = (length * j) / steps
      const p: Point = [from[0] + dx * d, from[1] + dy * d]
      const next = relief.overlap(p, feet)
      if (next > depth || relief.floor(p, feet) < feet - 0.35) break
      depth = next
      const distance = Math.hypot(x + dx * d, y + dy * d)
      if (distance > best) {
        best = distance
        end = p
      }
    }
  }
  return end
}

export class BlastRetreat {
  private shot = 0
  private path: { from: Point; end: Point; start: number; yaw: number; pitch: number } | null = null

  step(
    time: number,
    from: Point,
    feet: number,
    terrain: Terrain,
    head: Head,
    eyeHeight: number,
  ): Point | null {
    const t = audience.beamTime(time)
    const seat = audience.feet
    const id = audience.speech?.id
    if (!seat || !id || t === null || t < 0) return null
    const { yaw, pitch, held } = head
    if (!this.path && (id === this.shot || t < RAILGUN.beam)) return null
    const offset = image(terrain.cell, [from[0] - seat[0], from[1] - seat[1]])
    if (id !== this.shot && t >= RAILGUN.beam) {
      this.shot = id
      if (!this.path && t < DURATION + RAILGUN.beam && Math.hypot(...offset) <= PEOPLE_LOD2) {
        const end = retreat(from, offset, feet, terrain, yaw.current)
        if (end !== from)
          this.path = { from, end, start: time, yaw: yaw.current, pitch: pitch.current }
      }
    }
    const path = this.path
    if (!path) return null
    if (
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'Space',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
      ].some((k) => held.has(k))
    ) {
      this.path = null
      return null
    }
    const u = Math.min(1, (time - path.start) / DURATION)
    const f = u * u * (3 - 2 * u)
    const stride = image(
      terrain.cell,
      path.from.map((v, i) => v + f * (path.end[i] - v) - from[i]) as Point,
    )
    const x = offset[0] + stride[0],
      y = offset[1] + stride[1]
    const turn = Math.atan2(x, -y) - path.yaw
    yaw.current = path.yaw + f * Math.atan2(Math.sin(turn), Math.cos(turn))
    const distance = Math.hypot(x, y)
    const angle =
      (Math.atan2(RAILGUN.height - eyeHeight, distance) - Math.atan2(eyeHeight, distance)) / 2
    pitch.current = path.pitch + f * (angle - path.pitch)
    if (u === 1) this.path = null
    return stride
  }
}
