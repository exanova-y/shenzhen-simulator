import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import type { Post } from '../street/posts.ts'
import { seeded } from '../street/polygon.ts'
import { ambience } from '../acoustics/ambience.ts'
import { feed, sentries, watch, type Posture, type Sentry } from '../street/vigil.ts'
import { spoken } from '../street/watercooler.ts'
import { SEAT } from './Chairs.tsx'
import { Cutout } from './Cutout.tsx'
import { Paint } from '../rendering/Paint.tsx'
import { Shout } from './Shout.tsx'
import { CHROMA } from '../chroma/gamut.ts'

const BUBBLE = 1.95 // figure metres over the soles: clear of the cap
// Figure metres: the left hand (+y) as Cutout hangs it; sitting lowers it with the children.
const HAND = [0.06, 0.39, 0.36] as const
const PUFFS = 4
const RISE = 0.9 // figure metres a puff climbs before it is gone
const DRIFT = 3 // s for a puff to rise and fade
const PHONE = 1.2 // m above the seat or the roof, where the phone is held

/** Puffs of smoke rising off the cigarette's tip, each starting where the last has thinned out. */
function Smoke() {
  const puffs = useRef<(Group | null)[]>([])
  useFrame(({ clock }) => {
    puffs.current.forEach((puff, i) => {
      if (!puff) return
      const age = (clock.elapsedTime / DRIFT + i / PUFFS) % 1
      puff.position.set(0.05 * Math.sin(age * 6 + i), 0, age * RISE)
      puff.scale.setScalar(0.03 + age * 0.09)
      puff.visible = age > 0.05
    })
  })
  return Array.from({ length: PUFFS }, (_, i) => (
    <group key={i} ref={(g) => void (puffs.current[i] = g)}>
      <mesh>
        <icosahedronGeometry args={[1, 1]} />
        <Paint color={CHROMA.guards.smoke} />
      </mesh>
    </group>
  ))
}

/** A lit cigarette held between the fingers of the hanging left hand, and its smoke. */
function Cigarette() {
  const [x, y, z] = HAND
  return (
    <group position={[x + 0.06, y, z]}>
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.018, 0.018, 0.16, 6]} />
        <Paint color={CHROMA.guards.paper} />
      </mesh>
      <mesh position-x={0.085}>
        <sphereGeometry args={[0.022, 6, 4]} />
        <meshBasicMaterial color={CHROMA.guards.ember} toneMapped={false} />
      </mesh>
      <group position-x={0.085}>
        <Smoke />
      </group>
    </group>
  )
}

/** What a guard shows in a bubble: one side of a call, or notes from a feed. */
function line(s: Sentry): string | null {
  if (s.posture === 'call' && s.talk) return spoken(s.talk, 0, s.clock)?.text ?? null
  if (feed(s)) return '♪ ♫'
  return null
}

/** One guard: re-rendered only when the chain moves them to a new posture. */
function Guard({ post, sentry }: { post: Post; sentry: Sentry }) {
  const [posture, setPosture] = useState<Posture>(sentry.posture)
  useFrame(() => {
    if (sentry.posture !== posture) setPosture(sentry.posture)
  })
  const phone = posture === 'tiktok' ? 'reading' : posture === 'call' ? 'call' : undefined
  const { at, deck, heading, seated, look } = post
  return (
    <group position={[at[0], at[1], deck + (seated ? SEAT : 0)]} rotation-z={heading}>
      <Cutout look={{ ...look, phone }} seated={seated}>
        {posture === 'smoke' && <Cigarette />}
      </Cutout>
      <Shout line={() => line(sentry)} height={BUBBLE * look.stature} />
    </group>
  )
}

/**
 * The ten rooftop security guards. Each holds a posture, smoking, on TikTok or
 * on a call, and every so often redraws it from the chain in street/vigil.ts.
 */
export function Guards({ guards }: { guards: Post[] }) {
  const staff = useMemo(() => sentries(guards.length, seeded(guards.length + 7)), [guards])
  useEffect(
    () => () => {
      ambience.feed = null
      ambience.calls.guard = Infinity
    },
    [],
  )
  useFrame(({ camera }, delta) => {
    watch(staff, Math.min(delta, 0.1), Math.random)
    // The listener is the camera: street x east, y north (three.js −z), z up (three.js y).
    const [x, y, z] = [camera.position.x, -camera.position.z, camera.position.y]
    let nearest: typeof ambience.feed = null
    ambience.calls.guard = Infinity
    staff.forEach((s, i) => {
      const { at, deck, seated } = guards[i]
      const top = deck + PHONE + (seated ? SEAT : 0)
      const distance = Math.hypot(at[0] - x, at[1] - y, top - z)
      if (s.posture === 'call') ambience.calls.guard = Math.min(ambience.calls.guard, distance)
      const clip = feed(s)
      if (!clip) return
      if (nearest && nearest.distance <= distance) return
      nearest = {
        key: `${i}:${s.stint}:${clip.clip}`,
        song: clip.song,
        offset: clip.offset,
        distance,
      }
    })
    ambience.feed = nearest
  })
  return guards.map((post, i) => <Guard key={i} post={post} sentry={staff[i]} />)
}
