import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { ambience, heard } from '../acoustics/ambience.ts'
import { alarms, listen, voices } from '../acoustics/cues.ts'
import { Mixer } from '../acoustics/mixer.ts'
import { TALK } from '../acoustics/voices.ts'
import { nearest } from '../acoustics/approach.ts'
import { reception } from '../acoustics/airtime.ts'
import { FLUTE } from '../acoustics/recital.ts'
import { hubbub } from '../acoustics/hubbub.ts'
import { chorus, CICADA, CRICKET, singers } from '../acoustics/chorus.ts'
import { shout } from '../acoustics/shout.ts'
import { telemetry } from '../acoustics/telemetry.ts'
import type { Fleet } from '../physics/swerve.ts'
import type { Post } from '../street/civic.ts'
import { cue } from '../street/amplifiers.ts'
import { retort } from '../street/retort.ts'
import { slug } from '../street/cast.ts'
import { storeSpeakers } from './speakers.ts'
import { facades } from '../acoustics/reflections.ts'
import { apart } from '../physics/torus.ts'
import { plant } from '../street/planting.ts'
import { FLAUTIST } from '../street/flautist.ts'
import { utterance } from '../street/dialogue.ts'
import type { Seat } from '../street/water.ts'
import type { Street } from '../street/types.ts'
import { topology } from './topology.ts'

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
  const insects = useMemo(() => singers(plant(street)), [street])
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
        shout(alarm.heckle.zh, alarm.distance)
    })
    // The store also notifies when the candidate changes; only a new exchange is a remark made.
    let said = retort.last
    const unremark = retort.subscribe(() => {
      if (retort.last === said) return
      said = retort.last
      mix.resume()
      mix.remark()
    })
    const unvoice = voices.listen(({ line, distance }) =>
      mix.utter(`viraj:${slug(line)}`, distance),
    )
    const wake = () => mix.resume()
    window.addEventListener('pointerdown', wake)
    window.addEventListener('keydown', wake)
    return () => {
      window.removeEventListener('pointerdown', wake)
      window.removeEventListener('keydown', wake)
      unlisten()
      unalarm()
      unremark()
      unvoice()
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
    mixer.current.motor(nearest(fleet.scooters, camera.position, topology.cell))
    telemetry.audio = mixer.current.state
    mixer.current.hum(ambience.hum)
    mixer.current.enclose(ambience.enclosed)
    mixer.current.chatter(hubbub(camera.position.y, ambience.enclosed))
    mixer.current.feed(heard())
    mixer.current.announce(reception(civic.at, camera.position, camera.rotation.y, topology.cell))
    const { position, rotation } = camera
    mixer.current.pipe(reception(FLAUTIST.at, position, rotation.y, topology.cell, FLUTE))
    const said = utterance(clock.elapsedTime)
    const seat = seats[said?.speaker === 'yudhister' ? 1 : 0]
    if (seat)
      mixer.current.converse(
        said,
        reception(seat.position, position, rotation.y, topology.cell, TALK),
      )
    mixer.current.chorus(
      chorus(insects.cicadas, CICADA, position, rotation.y, topology.cell),
      chorus(insects.crickets, CRICKET, position, rotation.y, topology.cell),
    )
    // Street x east, y north = three.js x, −z; the clock is the wall's, so every store keeps its place in the loop.
    const reach = ([x, y]: [number, number]) =>
      apart(x - position.x, 0, -y - position.z, topology.cell)
    telemetry.speaker = cue(speakers, reach, Date.now() / 1000)
    mixer.current.amplify(telemetry.speaker, {
      eye: position,
      yaw: rotation.y,
      cell: topology.cell,
      walls,
    })
  })

  return null
}
