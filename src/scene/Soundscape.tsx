import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { ambience, heard } from '../acoustics/ambience.ts'
import { alarms, chirps, listen, outcries, voices } from '../acoustics/cues.ts'
import { Mixer } from '../acoustics/mixer.ts'
import { TALK } from '../acoustics/voices.ts'
import { nearest } from '../acoustics/approach.ts'
import { reception } from '../acoustics/airtime.ts'
import { FLUTE } from '../acoustics/recital.ts'
import { hubbub } from '../acoustics/hubbub.ts'
import { chorus, CICADA, CRICKET, singers } from '../acoustics/chorus.ts'
import { shout } from '../acoustics/shout.ts'
import { telemetry } from '../acoustics/telemetry.ts'
import { apart, torus, type Fleet } from '../physics/index.ts'
import type { Post } from '../street/psa.ts'
import { cue } from '../street/audioFilters.ts'
import { audience, GESTURES, saying } from '../street/guzeyAudience.ts'
import { game } from '../gameController.ts'
import { slug } from '../street/dubbing.ts'
import { storeSpeakers } from './speakers.ts'
import { facades } from '../acoustics/reflections.ts'
import { WORLD } from '../street/world.ts'
import { lakeside } from '../street/voice.ts'
import type { Seat } from '../street/water.ts'
import type { Street } from '../street/types.ts'

const OUTCRY = 15 // metres: the farthest a bumped walker's cry is voiced

/**
 * The walker's own sounds, and nothing else: footsteps in the sound of what is
 * underfoot while walking, a splash on entering water and one per stride while
 * wading. Standing still is silent, and so is the still water; cicadas sing in
 * the trees and crickets in the shrubs, louder the nearer you are. Scooters
 * whine as they pass, and those coming at the walker honk and their riders shout. The
 * loudspeaker post on the lake shore plays the public announcement every five minutes. An old man
 * under the orchid tree plays a recorded Butterfly Lovers on his dizi.
 */
interface SoundscapeProps {
  muted: boolean
  fleet: Fleet
  /** the loudspeaker post that plays the public announcement */
  civic: Post
  /** whose trees and planter beds the insects sing in */
  street: Street
  /** the lakeside seats, Guzey first, then Yudhister: where their lines are heard from */
  seats: Seat[]
}

export function Soundscape({ muted, fleet, civic, street, seats }: SoundscapeProps) {
  const insects = useMemo(() => singers({ ...WORLD, carpets: WORLD.strips }), [])
  const speakers = useMemo(() => storeSpeakers(street), [street])
  // The facades the store speakers echo off.
  const walls = useMemo(() => facades(street), [street])
  const mixer = useRef<Mixer>(null)
  // Read by the alarm listener, which is set up once; speech bypasses the mixer's mute.
  const silent = useRef(muted)

  useEffect(() => {
    const mix = new Mixer()
    mixer.current = mix
    const unlisten = listen((cue) => {
      if (cue.kind === 'plunge') mix.splash(cue.strength)
      else if (cue.footing === 'water') mix.splash()
      else mix.footstep(cue.footing)
    })
    const unalarm = alarms.listen((alarm) => {
      if (alarm.kind === 'honk') mix.honk(alarm.distance)
      // A recorded take if there is one, else the browser's own Mandarin voice.
      else if (!mix.shout(alarm.heckle.zh, alarm.distance) && !silent.current)
        shout(alarm.heckle.zh, alarm.distance, undefined, mix.streetLevel)
    })
    const unremark = game.on('remarked', () => {
      mix.resume()
      mix.remark()
    })
    const unblast = game.on('railgun', (cue) => {
      mix.resume()
      if (!cue.offset) mix.shout(GESTURES.railgun.speech, 0, 'walker')
      mix.impact(cue)
      if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
    })
    // The walker's own words to Alexey, at the ear, each time a new one is said.
    let spoke = audience.speech?.id
    const unspeak = audience.subscribe(() => {
      if (!audience.speech || audience.speech.id === spoke) return
      spoke = audience.speech.id
      if (audience.beamTime(audience.speech.at) !== null) return
      mix.resume()
      mix.shout(audience.speech.text, 0, 'walker')
      // The string of firecrackers lands at his feet as the greeting ends, and pops (firecrackerImpulse.ts).
      if (audience.speech.text === GESTURES.firecrackers.speech)
        mix.impact({ kind: 'firecrackers', lead: saying(audience.speech.text) })
    })
    const unvoice = voices.listen(({ line, distance }) =>
      mix.utter(`viraj:${slug(line)}`, distance),
    )
    const unchirp = chirps.listen(({ clip, distance }) => mix.utter(clip, distance))
    // Past OUTCRY a bump is lost in the street, and must not cut off a nearer shout.
    const unoutcry = outcries.listen(({ line, distance, pitch }) => {
      if (!silent.current && distance < OUTCRY) shout(line, distance, pitch, mix.streetLevel)
    })
    const wake = () => mix.resume()
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    return () => {
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      unlisten()
      unalarm()
      unremark()
      unblast()
      unspeak()
      unvoice()
      unchirp()
      unoutcry()
      mix.close()
      mixer.current = null
      telemetry.speaker = null
    }
  }, [])

  useEffect(() => {
    silent.current = muted
    mixer.current?.mute(muted)
  }, [muted])

  useFrame(({ camera, clock }) => {
    if (!mixer.current) return
    mixer.current.motor(nearest(fleet.scooters, camera.position, torus.cell))
    telemetry.audio = mixer.current.state
    mixer.current.hum(ambience.hum)
    mixer.current.enclose(ambience.enclosed)
    mixer.current.chatter(hubbub(camera.position.y, ambience.enclosed))
    mixer.current.feed(heard())
    mixer.current.announce(reception(civic.at, camera.position, camera.rotation.y, torus.cell))
    const { position, rotation } = camera
    mixer.current.pipe(reception(WORLD.flautist.at, position, rotation.y, torus.cell, FLUTE))
    const said = lakeside(clock.elapsedTime)
    const seat = seats[said?.speaker === 'yudhister' ? 1 : 0]
    if (seat)
      mixer.current.converse(said, reception(seat.position, position, rotation.y, torus.cell, TALK))
    mixer.current.chorus(
      chorus(insects.cicadas, CICADA, position, rotation.y, torus.cell),
      chorus(insects.crickets, CRICKET, position, rotation.y, torus.cell),
    )
    // Street x east, y north = three.js x, −z; the clock is the wall's, so every store keeps its place in the loop.
    const reach = ([x, y]: [number, number]) =>
      apart(x - position.x, 0, -y - position.z, torus.cell)
    // The echogram's dot, every frame; the speaker and its echoes are added by propagation.ts once audio runs.
    telemetry.field = {
      ear: [position.x, -position.z],
      yaw: rotation.y,
      source: null,
      level: 0,
      bounces: [],
    }
    telemetry.speaker = cue(speakers, reach, Date.now() / 1000)
    mixer.current.amplify(telemetry.speaker, {
      eye: position,
      yaw: rotation.y,
      cell: torus.cell,
      walls,
    })
  })

  return null
}
