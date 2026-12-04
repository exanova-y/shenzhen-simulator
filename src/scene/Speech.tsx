import { Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import type { Speaker, Utterance } from '../street/timeline.ts'
import { said } from '../street/voice.ts'
import { cutout, draw, METRES, WIDTH } from './bubble.ts'

const POP = 14 // 1/s; how fast a bubble grows in and shrinks away

/**
 * The speech bubble over a speaker's head, shown while they say a line. It is
 * a plane in the scene rather than a DOM overlay so walls and trees hide it.
 */
export function Speech({ speaker, height }: { speaker: Speaker; height: number }) {
  const [line, setLine] = useState<Utterance | null>(null)
  const bubble = useRef<Group>(null)
  const shown = useRef(0)
  const art = useMemo(() => {
    if (!line) return null
    const drawn = draw(line.text)
    return { ...drawn, ink: cutout(drawn.texture) }
  }, [line])
  useEffect(
    () => () => {
      art?.texture.dispose()
      art?.ink.dispose()
    },
    [art],
  )

  useFrame(({ clock }, delta) => {
    const mine = said(speaker, clock.elapsedTime)
    // State changes only when the line does, not every frame.
    if (mine && mine.id !== line?.id) setLine(mine)
    shown.current += ((mine ? 1 : 0) - shown.current) * (1 - Math.exp(-POP * Math.min(delta, 0.1)))
    if (bubble.current) {
      bubble.current.scale.setScalar(Math.max(0.001, shown.current))
      bubble.current.visible = shown.current > 0.02
    }
  })

  if (!art) return null
  const height_m = WIDTH * art.aspect * METRES
  return (
    <Billboard position={[0, 0, height]}>
      <group ref={bubble}>
        {/* Raised so the pointer's tip, not the bubble's middle, sits at `height`. */}
        <mesh position-y={height_m / 2} renderOrder={1} userData={{ inkMaterial: art.ink }}>
          <planeGeometry args={[WIDTH * METRES, height_m]} />
          {/* alphaTest drops the empty corners outright, so they leave no depth for the ink to trace. */}
          <meshBasicMaterial map={art.texture} alphaTest={0.5} toneMapped={false} />
        </mesh>
      </group>
    </Billboard>
  )
}
