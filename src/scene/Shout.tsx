import { Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { Group } from 'three'
import { cutout, draw, METRES, WIDTH } from './bubble.ts'

const POP = 18 // 1/s; a shout snaps open faster than talk

/**
 * A bubble over a head, shown while `line()` returns text. Unlike Speech it
 * follows no script: the caller decides, each frame, what is being said.
 */
export function Shout({ line, height }: { line: () => string | null; height: number }) {
  const [text, setText] = useState<string | null>(null)
  const bubble = useRef<Group>(null)
  const shown = useRef(0)
  const art = useMemo(() => {
    if (!text) return null
    const drawn = draw(text)
    return { ...drawn, ink: cutout(drawn.texture) }
  }, [text])
  useEffect(
    () => () => {
      art?.texture.dispose()
      art?.ink.dispose()
    },
    [art],
  )

  useFrame((_, delta) => {
    const now = line()
    if (now && now !== text) setText(now)
    shown.current += ((now ? 1 : 0) - shown.current) * (1 - Math.exp(-POP * Math.min(delta, 0.1)))
    if (bubble.current) {
      bubble.current.scale.setScalar(Math.max(0.001, shown.current))
      bubble.current.visible = shown.current > 0.02
    }
  })

  if (!art) return null
  const tall = WIDTH * art.aspect * METRES
  return (
    <Billboard position={[0, 0, height]}>
      <group ref={bubble}>
        <mesh position-y={tall / 2} renderOrder={1} userData={{ inkMaterial: art.ink }}>
          <planeGeometry args={[WIDTH * METRES, tall]} />
          <meshBasicMaterial map={art.texture} alphaTest={0.5} toneMapped={false} />
        </mesh>
      </group>
    </Billboard>
  )
}
