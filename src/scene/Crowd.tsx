import { useFrame } from '@react-three/fiber'
import { useRef, useSyncExternalStore } from 'react'
import type { Group } from 'three'
import { torus, type Throng, type Viewer } from '../physics/index.ts'
import { ambience } from '../acoustics/ambience.ts'
import { outcries, voices } from '../acoustics/cues.ts'
import { LINES, voiced } from '../street/dubbing.ts'
import { BUMPED, outcry, timbre } from '../street/outcry.ts'
import { retort } from '../street/retort.ts'
import { apology, reaction, scrolling } from '../street/scrollPhone.ts'
import { Cutout } from './Cutout.tsx'
import { Shout } from './Shout.tsx'
import { useDeckLift } from './variants.ts'
import { sightOf } from './sight.ts'

// Above this, the viewer is flying or looking down on the map, not walking among people.
const WALKING_EYE = 3 // metres
const PHONE = 1.25 // metres up: a phone held out below the chin
const BUBBLE = 1.95 // figure metres over the soles: clear of the hair
const STANDING = 1.7 // figure metres from soles to crown, hair included

/**
 * The clip on the nearest reading walker's phone, heard from `ear` (street x, y,
 * height). Also records how near the closest walker on a call is.
 */
function feed(throng: Throng, time: number, [x, y, z]: number[]): typeof ambience.scroll {
  let nearest: typeof ambience.scroll = null
  ambience.calls.walker = Infinity
  throng.agents.forEach(({ walker, position }, i) => {
    if (!walker.look.phone || retort.bereft(i)) return
    const distance = Math.hypot(position[0] - x, position[1] - y, PHONE - z)
    if (walker.look.phone === 'call') {
      ambience.calls.walker = Math.min(ambience.calls.walker, distance)
      return
    }
    const clip = scrolling(i, time)
    if (!clip) return
    if (nearest && nearest.distance <= distance) return
    nearest = { key: `walker ${i}:${clip.clip}`, song: clip.song, offset: clip.offset, distance }
  })
  return nearest
}

/**
 * The people walking the mall. One frame loop steps the whole throng, so every
 * pedestrian sees everyone else at the same instant, then places each figure.
 */
export function Crowd({ throng }: { throng: Throng }) {
  const groups = useRef<(Group | null)[]>([])
  const lift = useDeckLift(groups)
  const last = useRef<[number, number] | null>(null)
  // The clock, for bubbles read outside the frame loop.
  const now = useRef(0)
  // What each voiced walker last said, so a line plays once rather than every frame.
  const spoken = useRef<(string | null)[]>([])
  // Redrawn once per phone taken, so the robbed lower an empty hand.
  useSyncExternalStore(retort.subscribe, () => retort.robberies)

  // Anyone the walker walks into cries out while looking round. A reader says sorry after
  // walking into someone, else reacts to the feed now and then. An answer to the walker's
  // remark comes first; a caller has nothing else to say aloud.
  const said = (i: number) => {
    const { reader, startledUntil, heedUntil } = throng.agents[i]
    const answer = retort.line(i, now.current)
    if (answer) return answer
    if (now.current < heedUntil) return outcry(i, heedUntil)
    if (!reader) return null
    return now.current < startledUntil ? apology(i, startledUntil) : reaction(i, now.current)
  }

  useFrame(({ camera, clock }, delta) => {
    const dt = Math.min(delta, 0.1)
    // Street axes: x east, y north = −z.
    const here: [number, number] = [camera.position.x, -camera.position.z]
    const before = last.current ?? here
    last.current = here
    const viewer: Viewer | null =
      camera.position.y < WALKING_EYE
        ? { position: here, velocity: [(here[0] - before[0]) / dt, (here[1] - before[1]) / dt] }
        : null
    throng.step(clock.elapsedTime, dt, viewer, torus.cell)
    now.current = clock.elapsedTime
    ambience.scroll = feed(throng, clock.elapsedTime, [here[0], here[1], camera.position.y])
    const people = throng.agents.map(({ position, walker }, i) => ({
      position,
      elevation: lift(i, throng.footing.height(position)),
      height: STANDING * walker.look.stature,
      phone: walker.look.phone,
    }))
    retort.survey(people, viewer && sightOf(camera), clock.elapsedTime, torus.cell)
    // Robbed, a reader has nothing to read: they look where they are going again.
    throng.agents.forEach((agent, i) => void (agent.reader &&= !retort.bereft(i)))
    // Each new bubble is said once, as it appears: the voiced walker's from recorded takes,
    // and everyone else's bumps by the synthesiser. Feed reactions stay silent text.
    throng.agents.forEach(({ walker, position }, i) => {
      const line = said(i)
      if (line === spoken.current[i]) return
      spoken.current[i] = line
      if (!line) return
      const distance = Math.hypot(position[0] - here[0], position[1] - here[1])
      if (voiced(walker.look)) {
        if (LINES.includes(line)) voices.emit({ line, distance })
      } else if (BUMPED.has(line)) outcries.emit({ line, distance, pitch: timbre(i) })
    })

    throng.agents.forEach(({ walker, position, pose }, i) => {
      const group = groups.current[i]
      if (!group) return
      // Cutout characters do not stride: they hop from foot to foot and rock.
      const step = clock.elapsedTime * walker.speed * 5 + walker.start
      // In the flooded street, at the height of the walkway underfoot.
      group.userData.bob = 0.05 * Math.abs(Math.sin(step))
      const deck = people[i].elevation
      group.position.set(position[0], position[1], deck + group.userData.bob)
      group.rotation.set(0.07 * Math.sin(step), 0, Math.atan2(pose.heading[1], pose.heading[0]))
    })
  })

  return throng.agents.map((agent, i) => (
    <group key={i} ref={(group) => void (groups.current[i] = group)}>
      {/* The agent is updated in place, so these read the latest bump each frame. */}
      <Cutout
        look={retort.bereft(i) ? { ...agent.walker.look, phone: undefined } : agent.walker.look}
        heed={() => Math.max(agent.heedUntil, retort.attention(i))}
        scan={() => agent.startledUntil}
      />
      {/* Everyone can be walked into, so everyone has a bubble; it draws only while speaking. */}
      <Shout line={() => said(i)} height={BUBBLE * agent.walker.look.stature} />
    </group>
  ))
}
