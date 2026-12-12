/**
 * How the store speaker's song travels to the ear. Close in, it is heard clean;
 * further off it turns into a street PA (lofi.ts) and the air dulls it. It
 * arrives along the direct line and, a little later, off the nearest facades
 * (reflections.ts), each path delayed, attenuated and placed by HRTF (ray.ts),
 * over a street-canyon tail. Everything sums into a soft ceiling so a loud
 * track never clips.
 */
import { image, type Cell } from '../physics/torus.ts'
import { REACH, type Cue } from '../street/audioFilters.ts'
import type { Point } from '../street/types.ts'
import { lofi } from './lofi.ts'
import { echoes, type Wall } from './reflections.ts'
import { canyon, Ray } from './ray.ts'
import { scope, tap } from './scope.ts'
import { telemetry } from './telemetry.ts'

const PEAK = 0.85 // linear level within NEAR; headroom for the street mixed on top
const NEAR = 3 // m within which the direct sound is at full level
const CABINET = 0.7 // m; the cones' height above the paving
// m. Within CLEAN the song is heard as released; by GRIT it is all street PA.
const CLEAN = 10
const GRIT = 25
const ECHOES = 4
const REFLECT = 0.55 // share of the level a facade of glass and concrete sends back
const BACKING = 2 // m; the shop wall behind the cabinet is part of the cabinet's sound
const TAIL = { near: 0.12, far: 0.4 } // reverb send, close by and at REACH
const SETTLE = 0.08

/** Where the walker stands and faces: three.js eye, yaw (0 facing north), the torus cell, the facades. */
export interface Listener {
  eye: { x: number; y: number; z: number }
  yaw: number
  cell: Cell | null
  walls: Wall[]
}

const fade = (path: number, reach: number) => Math.max(0, 1 - (path / reach) ** 2)
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** A gentle tanh ceiling: transparent below about −6 dB, rounding peaks off above. */
function ceiling(context: AudioContext): WaveShaperNode {
  const curve = new Float32Array(1024)
  for (let i = 0; i < curve.length; i++)
    curve[i] = Math.tanh(((i / 1023) * 2 - 1) * 1.2) / Math.tanh(1.2)
  return new WaveShaperNode(context, { curve, oversample: '2x' })
}

export class Propagation {
  /** the direct sound's level at the ear, for the readout and the ducking */
  level = 0
  private context: AudioContext
  private clean: GainNode
  private dirty: GainNode
  private send: GainNode
  private grit
  private direct: Ray
  private bounces: Ray[]

  constructor(context: AudioContext, source: AudioNode, destination: AudioNode) {
    this.context = context
    const bus = new GainNode(context)
    const out = new GainNode(context)
    out.connect(ceiling(context)).connect(destination)
    this.clean = new GainNode(context)
    this.dirty = new GainNode(context, { gain: 0 })
    this.grit = lofi(context)
    source.connect(this.clean).connect(bus)
    source.connect(this.grit.input)
    this.grit.output.connect(this.dirty).connect(bus)
    this.direct = new Ray(context, out)
    this.bounces = Array.from({ length: ECHOES }, () => new Ray(context, out))
    for (const ray of [this.direct, ...this.bounces]) bus.connect(ray.input)
    this.send = new GainNode(context, { gain: 0 })
    bus.connect(this.send).connect(canyon(context)).connect(out)
    scope.dry = tap(context, source)
    scope.wet = tap(context, out)
  }

  /** Each frame: where the walker is relative to the speaker in `cue`, or silence if null. */
  hear(cue: Cue | null, { eye, yaw, cell, walls }: Listener): void {
    const now = this.context.currentTime
    this.orient(yaw)
    if (!cue) {
      this.level = 0
      for (const ray of [this.direct, ...this.bounces]) ray.silence()
      this.send.gain.setTargetAtTime(0, now, SETTLE)
      return
    }
    const ear: Point = [eye.x, -eye.z]
    const raw: Point = [cue.where[0] - ear[0], cue.where[1] - ear[1]]
    // The nearest copy of the speaker on a torus; the walls are moved with it.
    const offset = image(cell, raw)
    const shifted: Point = [ear[0] + raw[0] - offset[0], ear[1] + raw[1] - offset[1]]
    const rise = CABINET - eye.y
    const distance = Math.hypot(offset[0], offset[1], rise)
    const grit = smoothstep(CLEAN, GRIT, distance)
    this.clean.gain.setTargetAtTime(1 - grit, now, SETTLE)
    this.dirty.gain.setTargetAtTime(grit, now, SETTLE)
    this.level = PEAK * Math.min(1, NEAR / Math.max(distance, 0.1)) * fade(distance, REACH)
    this.direct.aim([offset[0], rise, -offset[1]], distance, this.level)
    const tail = TAIL.near + (TAIL.far - TAIL.near) * Math.min(1, distance / REACH)
    this.send.gain.setTargetAtTime(this.level * tail, now, SETTLE)
    // The echogram draws in the speaker's frame: the ear is moved to the copy beside it.
    telemetry.field = { ear: shifted, yaw, source: cue.where, level: this.level, bounces: [] }
    this.reflect(cue.where, shifted, eye.y, walls)
  }

  close(): void {
    this.grit.close()
    scope.dry = scope.wet = null
  }

  /** Points the HRTF listener the way the camera faces; the panners are placed relative to it. */
  private orient(yaw: number): void {
    const { listener } = this.context
    const now = this.context.currentTime
    listener.forwardX.setTargetAtTime(-Math.sin(yaw), now, SETTLE)
    listener.forwardY.setTargetAtTime(0, now, SETTLE)
    listener.forwardZ.setTargetAtTime(-Math.cos(yaw), now, SETTLE)
  }

  /**
   * Gives each of the strongest echoes a ray, keeping a ray on its wall while it lasts.
   * Every echo in reach goes to the echogram; only the ECHOES shortest are voiced.
   */
  private reflect(source: Point, ear: Point, height: number, walls: Wall[]): void {
    const all = echoes(source, ear, walls, {
      count: Infinity,
      reach: REACH * 1.5,
      backing: BACKING,
      heights: [CABINET, height],
    })
    const level = (path: number) =>
      PEAK * Math.min(1, NEAR / path) * REFLECT * fade(path, REACH * 1.5)
    for (const { hit, path } of all) telemetry.field.bounces.push({ hit, path, level: level(path) })
    const found = all.slice(0, ECHOES)
    const free = this.bounces.filter((ray) => !found.some((e) => e.wall === ray.wall))
    for (const echo of found) {
      let ray = this.bounces.find((r) => r.wall === echo.wall)
      const fresh = !ray
      ray ??= free.shift()
      if (!ray) continue
      ray.wall = echo.wall
      const offset: [number, number, number] = [
        echo.image[0] - ear[0],
        CABINET - height,
        -(echo.image[1] - ear[1]),
      ]
      ray.aim(offset, echo.path, level(echo.path), fresh)
    }
    for (const ray of free) {
      ray.wall = null
      ray.silence()
    }
  }
}
