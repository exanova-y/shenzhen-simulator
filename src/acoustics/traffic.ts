/**
 * Distant traffic horns heard from the mall: recorded car, truck and moped
 * horns, voiced by `farfield.ts` and placed across the block with a quiet
 * level, a gentle low-pass and a slap off the tower facades. Runs on its own
 * timer, so the scene never has to call it.
 */
import { answer, gap, honk, span, type Honk, type Vehicle } from './farfield.ts'

const TAKES: Record<Vehicle, number> = { car: 6, truck: 3, moped: 3 }
const ATTACK = 0.012 // seconds: a horn's diaphragm takes a few ms to speak; shorter clicks
const RELEASE = 0.05
// Facades 18–40 m off: the reflection arrives 0.1–0.23 s after the direct sound.
const SLAPS = [0.11, 0.23]
const SLAP_GAIN = 0.28
const SLAP_CUTOFF = 2200 // Hz: concrete and glass return the body more than the edge
const BODY = 120 // Hz high-pass: drops engine rumble in the truck takes, leaves the horn's 300–800 Hz

export class Traffic {
  private context: AudioContext
  private out: AudioNode
  private takes = new Map<Vehicle, AudioBuffer[]>()
  private slap: GainNode
  private timers = new Set<ReturnType<typeof setTimeout>>()
  private closed = false

  constructor(context: AudioContext, out: AudioNode) {
    this.context = context
    this.out = out
    this.slap = context.createGain()
    this.slap.gain.value = SLAP_GAIN
    const shade = context.createBiquadFilter()
    shade.type = 'lowpass'
    shade.frequency.value = SLAP_CUTOFF
    this.slap.connect(shade)
    for (const [i, delay] of SLAPS.entries()) {
      const echo = context.createDelay(1)
      echo.delayTime.value = delay
      const level = context.createGain()
      level.gain.value = 1 / (i + 1)
      shade.connect(echo).connect(level).connect(out)
    }
    for (const vehicle of Object.keys(TAKES) as Vehicle[]) void this.load(vehicle)
    this.later(gap(Math.random), () => this.tick())
  }

  private async load(vehicle: Vehicle): Promise<void> {
    const urls = Array.from(
      { length: TAKES[vehicle] },
      (_, i) => `${import.meta.env.BASE_URL}sounds/${vehicle}-horn-${i + 1}.wav`,
    )
    const decoded = await Promise.all(
      urls.map(async (url) => {
        try {
          const response = await fetch(url)
          return await this.context.decodeAudioData(await response.arrayBuffer())
        } catch (error) {
          // A missing take thins the traffic; it does not stop the street.
          console.warn(`sound ${url} did not load`, error)
          return null
        }
      }),
    )
    this.takes.set(
      vehicle,
      decoded.filter((buffer) => buffer !== null),
    )
  }

  private later(seconds: number, run: () => void): void {
    const timer = setTimeout(() => {
      this.timers.delete(timer)
      if (!this.closed) run()
    }, seconds * 1000)
    this.timers.add(timer)
  }

  /** One event, maybe an answer, then the next arrival. Silent while audio is suspended. */
  private tick(): void {
    if (this.context.state === 'running') {
      this.sound(honk(Math.random))
      const reply = answer(Math.random)
      if (reply !== null) this.later(reply, () => this.sound(honk(Math.random)))
    }
    this.later(gap(Math.random), () => this.tick())
  }

  private sound(event: Honk): void {
    if (this.context.state !== 'running') return
    const takes = this.takes.get(event.vehicle)
    if (!takes?.length) return
    // One horn per event, long enough for its longest press where a take allows.
    const longest = Math.max(...event.taps.map((tap) => tap.hold)) * event.rate
    const fit = takes.filter((take) => take.duration >= longest)
    const pool = fit.length ? fit : [takes.reduce((a, b) => (a.duration > b.duration ? a : b))]
    const take = pool[Math.floor(Math.random() * pool.length)]

    const context = this.context
    const body = context.createBiquadFilter()
    body.type = 'highpass'
    body.frequency.value = BODY
    const shadow = context.createBiquadFilter()
    shadow.type = 'lowpass'
    shadow.frequency.value = event.cutoff
    shadow.Q.value = 0.5 // below Butterworth: no resonant bump at the corner
    const place = context.createStereoPanner()
    place.pan.value = event.pan
    const level = context.createGain()
    level.gain.value = event.gain
    body.connect(shadow).connect(level).connect(place)
    place.connect(this.out)
    level.connect(this.slap)

    const start = context.currentTime + 0.02
    for (const { at, hold } of event.taps) {
      const length = Math.min(hold, take.duration / event.rate)
      const source = context.createBufferSource()
      source.buffer = take
      source.playbackRate.value = event.rate
      const press = context.createGain()
      const t = start + at
      press.gain.setValueAtTime(0, t)
      press.gain.linearRampToValueAtTime(1, t + ATTACK)
      press.gain.setValueAtTime(1, t + Math.max(ATTACK, length - RELEASE))
      press.gain.linearRampToValueAtTime(0, t + length)
      source.connect(press).connect(body)
      source.start(t)
      source.stop(t + length + 0.01)
    }
    // Let the chain go once the last press and its slap have rung out.
    this.later(span(event.taps) + 1, () => {
      place.disconnect()
      level.disconnect()
    })
  }

  close(): void {
    this.closed = true
    for (const timer of this.timers) clearTimeout(timer)
    this.timers.clear()
  }
}
