import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import type { Group } from 'three'
import { crowd } from '../street/crowd.ts'
import type { Walker } from '../street/crowd.ts'
import type { Street } from '../street/types.ts'
import { Cutout } from './Cutout.tsx'

/** Distance along the route to each of its points. */
function milestones(route: Walker['route']): number[] {
  const marks = [0]
  for (let i = 1; i < route.length; i++) {
    marks.push(
      marks[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]),
    )
  }
  return marks
}

function Pedestrian({ walker }: { walker: Walker }) {
  const group = useRef<Group>(null)
  const marks = useMemo(() => milestones(walker.route), [walker])

  useFrame(({ clock }) => {
    if (!group.current) return
    const length = marks[marks.length - 1]
    // Out and back: a sawtooth folded into a triangle wave.
    const lap = (walker.start + clock.elapsedTime * walker.speed) % (2 * length)
    const returning = lap > length
    const along = returning ? 2 * length - lap : lap
    let i = 1
    while (i < marks.length - 1 && marks[i] < along) i++
    const [ax, ay] = walker.route[i - 1]
    const [bx, by] = walker.route[i]
    const t = (along - marks[i - 1]) / (marks[i] - marks[i - 1])
    const heading = Math.atan2(by - ay, bx - ax) + (returning ? Math.PI : 0)

    // Cutout characters do not stride: they hop from foot to foot and rock.
    const step = clock.elapsedTime * walker.speed * 5 + walker.start
    group.current.position.set(
      ax + (bx - ax) * t,
      ay + (by - ay) * t,
      0.05 * Math.abs(Math.sin(step)),
    )
    group.current.rotation.set(0.07 * Math.sin(step), 0, heading)
  })

  return (
    <group ref={group}>
      <Cutout look={walker.look} />
    </group>
  )
}

/** The people walking the mall. */
export function Crowd({ street }: { street: Street }) {
  const walkers = useMemo(() => crowd(street), [street])
  return walkers.map((walker, i) => <Pedestrian key={i} walker={walker} />)
}
