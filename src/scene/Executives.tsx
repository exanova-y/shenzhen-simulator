import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { WING, commute, commuters, type Commuter } from '../physics/index.ts'
import { executives } from '../street/executives.ts'
import { grade, type Span } from '../street/zipline.ts'
import type { Look } from '../street/crowdDemographics.ts'
import { spoken } from '../street/watercooler.ts'
import { Cutout } from './Cutout.tsx'
import { Glider } from './Glider.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { Shout } from './Shout.tsx'
import { Trolley } from './Zipline.tsx'

// Figure metres from the soles to the raised hands (Cutout's hanging arms).
const GRIP = 1.75
const BAR = 0.3 // m from the cable down to the handlebar
// rad of backward lean per m/s: legs trail a little at speed.
const TRAIL = 0.012
const BUBBLE = 1.95 // m over the soles: clear of the hair

/** What a commuter is saying now, if anything: only in a chat on the roof. */
const saying = (c: Commuter) =>
  c.activity === 'chat' && c.talk ? (spoken(c.talk, c.role, c.clock)?.text ?? null) : null

const SLOTS = ['root', 'trolley', 'hung', 'standing', 'calling', 'wing'] as const
type Pose = Record<(typeof SLOTS)[number], Group | null>
const mounted = (p: Pose | undefined): p is Record<keyof Pose, Group> =>
  !!p && SLOTS.every((k) => p[k])

/** The tie, on the shirt front; the knot sits under the chin. */
function Tie({ color }: { color: string }) {
  return (
    <>
      <mesh position={[0.29, 0, 0.5]} rotation-y={-0.16}>
        <boxGeometry args={[0.03, 0.08, 0.42]} />
        <Paint color={color} />
      </mesh>
      <mesh position={[0.26, 0, 0.74]}>
        <boxGeometry args={[0.05, 0.11, 0.08]} />
        <Paint color={color} />
      </mesh>
    </>
  )
}

/**
 * White-collar commuters, one for every two lines, living the day in
 * physics/commute.ts: hanging from a trolley or a wing, standing on a roof,
 * on the phone, or out of sight indoors. Every pose is mounted; one shows at a
 * time. On the roof, what is said shows in a bubble: both sides of a chat,
 * one side of a call.
 */
export function Executives({ spans }: { spans: Span[] }) {
  const staff = useMemo(() => executives(Math.ceil(spans.length / 2)), [spans])
  const riders = useMemo(() => commuters(spans, staff.length), [spans, staff])
  const poses = useRef<Pose[]>([])

  useFrame((_, delta) => {
    commute(riders, spans, Math.min(delta, 0.1), Math.random)
    riders.forEach((rider, i) => {
      const pose = poses.current[i]
      if (!mounted(pose)) return
      const { span, t, speed } = rider.ride
      const riding = rider.activity === 'ride'
      const hanging = riding || rider.activity === 'glide'
      pose.root.visible = !rider.inside
      pose.root.position.set(...rider.at)
      pose.trolley.visible = riding
      pose.hung.visible = hanging
      const calling = rider.activity === 'chat' && !!rider.talk?.call
      pose.standing.visible = !hanging && !calling
      pose.calling.visible = calling
      pose.wing.visible = rider.activity === 'glide'
      // Riding: tipped with the cable's slope and trailing behind the trolley.
      const tilt = riding ? -Math.atan(grade(span, t)) * 0.3 + TRAIL * speed : 0
      pose.root.rotation.set(0, tilt, rider.heading, 'ZYX')
      // `at` is the hands for a glider, the trolley's wheel for a rider.
      pose.hung.position.z = riding ? -BAR - GRIP * staff[i].look.stature : -WING
    })
  })

  const slot = (i: number, key: keyof Pose) => (group: Group | null) => {
    poses.current[i] ??= Object.fromEntries(SLOTS.map((k) => [k, null])) as Pose
    poses.current[i][key] = group
  }
  return staff.map(({ look, tie }: { look: Look; tie: string }, i) => (
    <group key={i} ref={slot(i, 'root')}>
      <group ref={slot(i, 'trolley')}>
        <Trolley />
      </group>
      <group ref={slot(i, 'hung')}>
        <Cutout look={look} hanging>
          <Tie color={tie} />
        </Cutout>
      </group>
      <group ref={slot(i, 'standing')}>
        <Cutout look={look}>
          <Tie color={tie} />
        </Cutout>
      </group>
      <group ref={slot(i, 'calling')}>
        <Cutout look={{ ...look, phone: 'call' }}>
          <Tie color={tie} />
        </Cutout>
      </group>
      <group ref={slot(i, 'wing')}>
        <Glider />
      </group>
      <Shout line={() => saying(riders[i])} height={BUBBLE * look.stature} />
    </group>
  ))
}
