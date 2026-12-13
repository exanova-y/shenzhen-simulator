/** Web Audio for the walker's feet: recorded steps and splashes, synthesised where no recording fits. */
import type { RailgunBlast } from '../gameState.ts'
import type { Material } from '../physics/relief.ts'
import type { Reception } from './airtime.ts'
import { Broadcast } from './broadcast.ts'
import { Dizi } from './dizi.ts'
import { duckForBeam } from './beamDucking.ts'
import { Bank } from './bank.ts'
import { BLAST, CLIPS, HEARD, NEAR, RECORDED, SPOKEN, VOICE, WADE } from './takes.ts'
import { footstep } from './footstep.ts'
import { Hum } from './hum.ts'
import { Insects } from './insects.ts'
import { honk, prime } from './horn.ts'
import { crackle } from './firecrackers.ts'
import type { Approach } from './approach.ts'
import { Motor } from './motor.ts'
import { Murmur } from './murmur.ts'
import { Room } from './room.ts'
import { Loudspeaker, type Listener } from './loudspeaker.ts'
import { onAir } from './onair.ts'
import type { Cue } from '../street/audioFilters.ts'
import { Speaker, type Playing } from './speaker.ts'
import { Traffic } from './traffic.ts'
import { Voices } from './voices.ts'
import type { Utterance } from '../street/timeline.ts'

const GLIDE = 0.1 // seconds for mute to settle, so it does not click
// A store speaker near enough to be loud takes the street over: everything else drops to this.
const DUCK = 0.3
// Duck only while the store speaker is this loud at the listener, not when it is a faint wash.
const DUCKED_AT = 0.25
const DUCKING = 0.4 // seconds to settle, as a DJ rides a fader

export class Mixer {
  private context = new AudioContext()
  private master = this.context.createGain()
  private street = this.context.createGain()
  private output = this.context.createGain()
  private ducked = false
  private bank = new Bank(this.context)
  private room = new Room(this.context, this.master)
  private drone = new Hum(this.context, this.master)
  private engine = new Motor(this.context, this.master)
  private phone = new Speaker(this.context, this.master)
  private traffic = new Traffic(this.context, this.master)
  private address = new Broadcast(this.context, this.master)
  private flute = new Dizi(this.context, this.master)
  private speech = new Voices(this.context, this.master)
  private crowd = new Murmur(this.context, this.master)
  private insects = new Insects(this.context, this.master)
  // Store music bypasses its own ducking but shares the street's beam fade.
  private store = new Loudspeaker(this.context, this.street)
  private quietUntil = 0
  // Last values set, because the scene reports every frame and each change schedules automation.
  private level = 0
  private inside = false
  private heard: Approach = { distance: Infinity, speed: 0 }

  constructor() {
    this.master.connect(this.street).connect(this.output).connect(this.context.destination)
    for (const [name, urls] of Object.entries({ ...CLIPS, ...SPOKEN }))
      void this.bank.load(name, urls)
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

  /** A passer-by saying a recorded line (a slug in SPOKEN) from `distance` metres away. */
  utter(clip: string, distance: number): void {
    if (this.context.state !== 'running' || distance > HEARD) return
    this.bank.play(clip, this.room.input, { gain: VOICE.gain * Math.min(1, NEAR / distance) })
  }

  /** The walker saying "Stop scrolling your phone!" out loud. */
  remark(): void {
    // No running check: the click that says it also wakes audio, and a queued source plays on resume.
    this.bank.play('remark', this.room.input, VOICE)
  }

  /** A scooter's double honk from `distance` metres away. */
  honk(distance: number): void {
    if (this.context.state === 'running') honk(this.context, this.room.input, distance)
  }

  /** A string of firecrackers popping (firecrackers.ts) or a recorded blast when the line ends. */
  impact(cue: RailgunBlast | { kind: 'firecrackers'; lead: number }): void {
    if (cue.kind === 'railgun') {
      this.bank.play('explosion', this.output, { ...BLAST, lead: cue.lead, offset: cue.offset })
      this.quietUntil = duckForBeam(this.street, cue)
    } else if (this.context.state === 'running') crackle(this.context, this.master, cue.lead)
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

  /** Browser speech bypasses Web Audio and takes its volume when queued. */
  get streetLevel(): number {
    return this.context.currentTime < this.quietUntil ? 0 : this.street.gain.value
  }

  /** Browsers start audio suspended until the page gets a click or key press. */
  resume(): void {
    if (this.context.state === 'suspended') void this.context.resume()
    this.store.retry()
  }

  mute(muted: boolean): void {
    this.output.gain.setTargetAtTime(muted ? 0 : 1, this.context.currentTime, GLIDE)
  }

  /** The distant crowd's chatter level, from `hubbub`. */
  chatter(level: number): void {
    this.crowd.set(level)
  }

  /** Where the walker hears the civic loudspeaker post from. */
  announce(reception: Reception): void {
    this.address.hear(reception)
  }

  /** Where the walker hears the flautist on the corner from. */
  pipe(reception: Reception): void {
    this.flute.hear(reception)
  }

  /** The lakeside line being said, if any, and where its speaker is heard from. */
  converse(said: Utterance | null, reception: Reception): void {
    this.speech.converse(said, reception)
  }

  /** A recorded shout by `voice` (a rider, or the walker) from `distance` metres; false if the line has no take. */
  shout(text: string, distance: number, voice?: Parameters<Voices['shout']>[2]): boolean {
    return this.context.state === 'running' && this.speech.shout(text, distance, voice)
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
    if (this.context.state !== 'running') return this.store.trace(cue, listener)
    this.store.set(cue, listener)
    const ducked = onAir.sounding && onAir.level > DUCKED_AT
    if (ducked === this.ducked) return
    this.ducked = ducked
    this.master.gain.setTargetAtTime(ducked ? DUCK : 1, this.context.currentTime, DUCKING)
  }

  close(): void {
    const parts = [this.drone, this.phone, this.store, this.engine, this.traffic, this.address]
    for (const part of [...parts, this.flute, this.speech, this.crowd, this.insects]) part.close()
    void this.context.close()
  }
}
