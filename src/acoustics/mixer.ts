/** Web Audio for the walker's feet: recorded steps and splashes, synthesised where no recording fits. */
import type { Material } from '../physics/relief.ts'
import type { Reception } from './airtime.ts'
import { Broadcast } from './broadcast.ts'
import { Bank, type Shot } from './bank.ts'
import { footstep } from './footstep.ts'
import { Hum } from './hum.ts'
import { Insects } from './insects.ts'
import { honk, prime } from './horn.ts'
import type { Approach } from './approach.ts'
import { Motor } from './motor.ts'
import { Murmur } from './murmur.ts'
import { Room } from './room.ts'
import { Loudspeaker, type Listener } from './loudspeaker.ts'
import { onAir } from './onair.ts'
import type { Cue } from '../street/amplifiers.ts'
import { Speaker, type Playing } from './speaker.ts'
import { Traffic } from './traffic.ts'

const GLIDE = 0.1 // seconds for mute to settle, so it does not click
// A store speaker near enough to be loud takes the street over: everything else drops to this.
const DUCK = 0.3
// Duck only while the store speaker is this loud at the listener, not when it is a faint wash.
const DUCKED_AT = 0.25
const DUCKING = 0.4 // seconds to settle, as a DJ rides a fader

const takes = (name: string, count: number) =>
  // Relative to where the app is served, which is not always the site's root.
  Array.from({ length: count }, (_, i) => `${import.meta.env.BASE_URL}sounds/${name}-${i + 1}.wav`)
const CLIPS = {
  step: takes('step', 4),
  grass: takes('grass', 4),
  bush: takes('bush', 4),
  splash: takes('splash', 4),
}

/**
 * Which recording each surface plays. Hard ground is the pavement step, slowed
 * a little for duller surfaces; a planter lawn is a step on grass; hedge tops
 * and tree crowns are a push through bushes. Planks have no recording and are
 * synthesised.
 */
const RECORDED: Partial<Record<Material, Shot & { clip: keyof typeof CLIPS }>> = {
  stone: { clip: 'step', gain: 0.55 },
  concrete: { clip: 'step', gain: 0.5, rate: 0.9 },
  asphalt: { clip: 'step', gain: 0.45, rate: 0.8 },
  grass: { clip: 'grass', gain: 0.5 },
  foliage: { clip: 'bush', gain: 0.55 },
}
// A wading stride: one quick slosh, cut short so strides do not pile up.
const WADE: Shot = { gain: 0.3, rate: 1.1, limit: 0.5 }

export class Mixer {
  private context = new AudioContext()
  private master = this.context.createGain()
  private muted = false
  private ducked = false
  private bank = new Bank(this.context)
  private room = new Room(this.context, this.master)
  private drone = new Hum(this.context, this.master)
  private engine = new Motor(this.context, this.master)
  private phone = new Speaker(this.context, this.master)
  private traffic = new Traffic(this.context, this.master)
  private address = new Broadcast(this.context, this.master)
  private crowd = new Murmur(this.context, this.master)
  private insects = new Insects(this.context, this.master)
  // The store speaker bypasses the master so the ducking does not duck it; muting still reaches it.
  private stage = this.context.createGain()
  private store = new Loudspeaker(this.context, this.stage)
  // Last values set, because the scene reports every frame and each change schedules automation.
  private level = 0
  private inside = false
  private heard: Approach = { distance: Infinity, speed: 0 }

  constructor() {
    this.master.connect(this.context.destination)
    this.stage.connect(this.context.destination)
    for (const [name, urls] of Object.entries(CLIPS)) void this.bank.load(name, urls)
    prime(this.context)
  }

  /** One footstep on a material. */
  footstep(material: Material): void {
    if (this.context.state !== 'running') return
    const shot = RECORDED[material]
    if (shot && this.bank.play(shot.clip, this.room.input, shot)) return
    footstep(this.context, this.room.input, material)
  }

  /** A wading stride's splash, or with a strength 0–1 the plunge of going in: bigger is louder and lower. */
  splash(strength?: number): void {
    if (this.context.state !== 'running') return
    const shot =
      strength === undefined ? WADE : { gain: 0.45 + 0.5 * strength, rate: 1 - 0.15 * strength }
    this.bank.play('splash', this.room.input, shot)
  }

  /** A scooter's double honk from `distance` metres away. */
  honk(distance: number): void {
    if (this.context.state === 'running') honk(this.context, this.room.input, distance)
  }

  /** The nearest scooter's motor, voiced from its distance and speed. */
  motor(approach: Approach): void {
    const { distance, speed } = this.heard
    // Metre and m/s steps: finer changes are inaudible and would schedule automation every frame.
    if (Math.abs(approach.distance - distance) < 0.05 && Math.abs(approach.speed - speed) < 0.1)
      return
    this.heard = approach
    this.engine.set(approach)
  }

  /** Loudness 0–1 of the nearest battery cabinet or inverter. */
  hum(level: number): void {
    if (Math.abs(level - this.level) < 0.01) return
    this.level = level
    this.drone.set(level)
  }

  /** Inside a shack, steps ring off tin walls. */
  enclose(inside: boolean): void {
    if (inside === this.inside) return
    this.inside = inside
    this.room.enclose(inside)
  }

  get state(): AudioContextState {
    return this.context.state
  }

  /** Browsers start audio suspended until the page gets a click or key press. */
  resume(): void {
    if (this.context.state === 'suspended') void this.context.resume()
    this.store.retry()
  }

  mute(muted: boolean): void {
    this.muted = muted
    this.settleMaster(GLIDE)
    this.stage.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, GLIDE)
  }

  /** The master level: silent when muted, ducked under a store speaker, else full. */
  private settleMaster(settle: number): void {
    const target = this.muted ? 0 : this.ducked ? DUCK : 1
    this.master.gain.setTargetAtTime(target, this.context.currentTime, settle)
  }

  /** The distant crowd's chatter level, from `hubbub`. */
  chatter(level: number): void {
    this.crowd.set(level)
  }

  /** Where the walker hears the civic loudspeaker post from. */
  announce(reception: Reception): void {
    this.address.hear(reception)
  }

  /** How loud, and from which side, the cicadas in the trees and the crickets in the shrubs are. */
  chorus(cicadas: Reception, crickets: Reception): void {
    this.insects.set(cicadas, crickets)
  }

  /** The TikTok clip on the nearest guard's phone, or null. */
  feed(playing: Playing | null): void {
    if (this.context.state === 'running') this.phone.set(playing)
  }

  /** The song at the nearest store loudspeaker, or null, as heard from where the walker stands. */
  amplify(cue: Cue | null, listener: Listener): void {
    if (this.context.state !== 'running') return
    this.store.set(cue, listener)
    const ducked = onAir.sounding && onAir.level > DUCKED_AT
    if (ducked === this.ducked) return
    this.ducked = ducked
    this.settleMaster(DUCKING)
  }

  close(): void {
    this.drone.close()
    this.phone.close()
    this.store.close()
    this.engine.close()
    this.traffic.close()
    this.address.close()
    this.crowd.close()
    this.insects.close()
    void this.context.close()
  }
}
