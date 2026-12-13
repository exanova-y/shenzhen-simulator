import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import {
  apart,
  hulled,
  pose,
  torus,
  type Fleet,
  type Relief,
  type Throng,
} from '../physics/index.ts'
import { harbour } from './ferry.ts'
import { Taxis, type Surroundings } from '../physics/taxis.ts'
import { variantAt, type Variant } from '../street/alternation.ts'
import { WATER_LEVEL } from '../street/water.ts'
import type { Point } from '../street/types.ts'
import { WORLD } from '../street/world.ts'
import { chirps } from '../acoustics/cues.ts'
import { chirp, reaction } from '../street/octobotChirps.ts'
import { Banter, EARSHOT } from '../street/octobotBanter.ts'
import { clipOf } from '../street/octobotVoice.ts'
import { OctobotBody, type Pose } from './octobotAnatomy.tsx'
import { Shout } from './Shout.tsx'

const COUNT = 10
// m from Jensen's lake boat inside which no octobot starts: the two by it crowded him.
const JENSEN_CLEAR = 30
const APART = 3 // m between two octobots' starting places
// The CAD robot is 20 cm across; nine times that, a 1.8 m octopus, waist high to a passer-by,
// is a creature of the street rather than a pet. The body is modelled in centimetres.
const SCALE = 9
const CM = SCALE / 100
// Its radius for bumping: the arms are soft, so a little inside their tips (10.8 cm in the model).
const GIRTH = 8 * CM
// Above this the walker is flying or looking down on the map, and passes over them.
const WALKING_EYE = 3
// Metres from the floor to the bubble: just over the head (9.4 cm up in the model).
const BUBBLE = 13 * CM
// Where the wall check looks: the centre, and halfway out to the arm tips each way.
const REACH = 0.5 * SCALE * 0.1
const PROBES: Point[] = [
  [0, 0],
  [REACH, 0],
  [-REACH, 0],
  [0, REACH],
  [0, -REACH],
]
// Where the body floats: the waterline just under the smile (2.2 cm up in the model), so the face
// peeks out with the arms in the water. Floating lower (4 cm) hid the eyes: from the street a
// swimmer was a white dome sunk in the water.
const AFLOAT = WATER_LEVEL - 1.8 * CM

/**
 * Starting places: beside the planters, alternately either side, so they start among the crowd.
 * In the flooded street the same places are open water, and they start swimming.
 */
function starts(): Point[] {
  const boat = WORLD.boats.find((b) => b.passengers?.includes('jensen'))?.center
  const clear = (p: Point) => !boat || Math.hypot(p[0] - boat[0], p[1] - boat[1]) > JENSEN_CLEAR
  const taken: Point[] = []
  const free = (p: Point) => taken.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > APART)
  return Array.from({ length: COUNT }, (_, i) => {
    // Past a planter by Jensen's boat, or one already taken, to the next along.
    for (let k = i * 7; ; k++) {
      const bed = WORLD.beds[k % WORLD.beds.length]
      const out = (bed.width / 2 + 1.5) * (i % 2 ? 1 : -1)
      const [c, s] = [Math.cos(bed.angle), Math.sin(bed.angle)]
      const at: Point = [bed.center[0] - s * out, bed.center[1] + c * out]
      if ((clear(at) && free(at)) || k >= i * 7 + WORLD.beds.length) {
        taken.push(at)
        return at
      }
    }
  })
}

/**
 * Soft amphibious octopus robots (src/octobot.py) loose on the street: each trails a person or
 * another octobot for half a minute to two minutes (physics/taxis.ts), crawling on land and
 * swimming at the waterline in the canal or the flooded street.
 */
export function Octobots({
  throng,
  reliefs,
  fleet,
}: {
  throng: Throng
  reliefs: Record<Variant, Relief>
  /** the mopeds, which they get out of the way of */
  fleet: Fleet
}) {
  const taxis = useMemo(() => new Taxis(starts(), 8, GIRTH), [])
  const banter = useMemo(() => new Banter(), [])
  const groups = useRef<(Group | null)[]>([])
  const poses = useRef<(Pose | null)[]>([])
  // Unrotated, so a bubble stands upright over its octobot.
  const voices = useRef<(Group | null)[]>([])
  // What each octobot last said, so a line is heard once as its bubble opens, not every frame.
  const said = useRef<(string | null)[]>([])

  // The clock, for where the boats are now.
  const now = useRef(0)
  // Read each step: the walker's own street, which the copies along the mall may differ from.
  const ground: Omit<Surroundings, 'people' | 'cell'> = useMemo(
    () => ({
      // The centre and four points round the body, so the arms stay out of walls, planters and
      // boats: a swimmer goes round a hull, which moves, so it is posed afresh at each probe.
      passable: ([x, y]) =>
        PROBES.every(([dx, dy]) => {
          const p: Point = [x + dx, y + dy]
          if (reliefs[variantAt(0)].blocked(p, throng.footing.height(p))) return false
          return !harbour.boats.some((b, i) => hulled(b, pose(b, i, now.current), p))
        }),
      wet: (p) => {
        const solids = reliefs[variantAt(0)].at(p)
        // Over a pit (the canal, or the whole flooded slab) and not on a deck or a bridge.
        return (
          solids.some((s) => s.kind === 'pit') &&
          !solids.some((s) => s.kind === 'mass' && s.top >= 0)
        )
      },
    }),
    [reliefs, throng],
  )

  useFrame(({ camera, clock }, delta) => {
    const time = clock.elapsedTime
    now.current = time
    const people = throng.agents.map((a) => a.position)
    // Street axes: x east, y north = −z.
    const walker: Point | null =
      camera.position.y < WALKING_EYE ? [camera.position.x, -camera.position.z] : null
    taxis.step(time, Math.min(delta, 0.1), {
      ...ground,
      people,
      walker,
      hazards: fleet.scooters,
      cell: torus.cell,
    })
    // Octobots side by side chat, taking turns.
    const chatting = banter.step(time, taxis.companions(EARSHOT, torus.cell))
    taxis.bots.forEach((bot, i) => {
      const group = groups.current[i]
      const pose = poses.current[i]
      if (!group || !pose) return
      const swimming = bot.medium === 'water'
      const floor = swimming ? AFLOAT : throng.footing.height(bot.position)
      group.position.set(bot.position[0], bot.position[1], floor)
      voices.current[i]?.position.copy(group.position)
      // A new bubble is said aloud once, as it opens, heard from where the octobot is.
      // Run into, it says so; chatting, it speaks in its turn; otherwise it chirps now and then.
      const turn = chatting.get(i)
      const line =
        reaction(i, time, bot.bumped) ??
        (turn !== undefined ? turn : chirp(i, time, swimming, bot.latched))
      if (line !== said.current[i]) {
        said.current[i] = line
        const clip = line && clipOf(line)
        // Three.js axes: street y north is −z.
        const { x, y, z } = camera.position
        const distance = apart(bot.position[0] - x, floor - y, -bot.position[1] - z, torus.cell)
        if (clip) chirps.emit({ clip, distance })
      }
      // The model faces +z; stood up (x by π/2) that is −y, so a quarter turn more faces east.
      group.rotation.set(Math.PI / 2, 0, bot.heading + Math.PI / 2, 'ZXY')
      const rhythm = bot.stride * 3 + i
      for (let arm = 0; arm < 8; arm++) {
        // Crawling, the arms lift in a wave that runs round the body. Swimming, they sweep
        // down and back together in pulses, as an octopus jets.
        const curl = swimming
          ? -0.35 + 0.3 * Math.sin(time * 2.4 + i)
          : 0.25 * Math.max(0, Math.sin(rhythm + (arm * Math.PI) / 4)) * Math.min(1, bot.speed)
        // Speaking to a friend, it waves one arm up high.
        const wave = arm === 0 && turn ? 0.9 + 0.35 * Math.sin(time * 9) : 0
        pose.curl(arm, curl + wave)
      }
      pose.lift(swimming ? 0.4 * Math.sin(time * 1.7 + i) : 0.3 * Math.abs(Math.sin(rhythm)))
    })
  })

  return taxis.bots.map((_, i) => (
    <group key={i}>
      <group ref={(g) => void (groups.current[i] = g)}>
        <group scale={CM}>
          <OctobotBody ref={(p) => void (poses.current[i] = p)} />
        </group>
      </group>
      <group ref={(g) => void (voices.current[i] = g)}>
        <Shout line={() => said.current[i] ?? null} height={BUBBLE} />
      </group>
    </group>
  ))
}
