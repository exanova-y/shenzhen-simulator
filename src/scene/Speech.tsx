import { Billboard } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CanvasTexture, DoubleSide, ShaderMaterial, SRGBColorSpace } from 'three'
import type { Texture } from 'three'
import type { Group } from 'three'
import { utterance } from '../street/dialogue.ts'
import type { Speaker, Utterance } from '../street/dialogue.ts'

const INK = '#15161a'
const WIDTH = 512 // canvas pixels
const PAD = 28
const LEADING = 40
const TAIL = 34 // pixels the pointer hangs below the bubble
const FONT = '600 30px "Avenir Next", Helvetica, Arial, sans-serif'
const METRES = 1.5 / WIDTH // the bubble is a metre and a half wide in the street
const POP = 14 // 1/s; how fast a bubble grows in and shrinks away

/** Breaks `text` into lines no wider than `width` pixels in the current font. */
function wrap(pen: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word
    if (line && pen.measureText(next).width > width) {
      lines.push(line)
      line = word
    } else line = next
  }
  return [...lines, line]
}

/** A white bubble with an ink outline and a pointer down at the speaker. */
function draw(text: string): { texture: CanvasTexture; aspect: number } {
  const canvas = document.createElement('canvas')
  const pen = canvas.getContext('2d')!
  pen.font = FONT
  const lines = wrap(pen, text, WIDTH - PAD * 2)
  const body = PAD * 2 + lines.length * LEADING
  canvas.width = WIDTH
  canvas.height = body + TAIL
  pen.fillStyle = '#fffdf6'
  pen.strokeStyle = INK
  pen.lineWidth = 6
  pen.beginPath()
  pen.roundRect(3, 3, WIDTH - 6, body - 6, 36)
  pen.fill()
  pen.stroke()
  // The pointer is drawn over the outline, then its join is painted out.
  pen.beginPath()
  pen.moveTo(WIDTH / 2 - 26, body - 6)
  pen.lineTo(WIDTH / 2 - 6, body + TAIL - 4)
  pen.lineTo(WIDTH / 2 + 18, body - 6)
  pen.fill()
  pen.stroke()
  pen.fillRect(WIDTH / 2 - 22, body - 12, 37, 10)
  pen.fillStyle = INK
  pen.font = FONT // resizing the canvas resets its state
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  lines.forEach((line, i) => pen.fillText(line, WIDTH / 2, PAD + LEADING * (i + 0.5)))
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { texture, aspect: canvas.height / canvas.width }
}

/**
 * The bubble as the ink pass sees it: cut out like the paint, and flat towards
 * the camera. A plain normal material would fill the whole rectangle, and the
 * ink pass would trace that rectangle's edges as a black box.
 */
function cutout(map: Texture): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { map: { value: map } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; void main() {
      if (texture2D(map, vUv).a < 0.5) discard; gl_FragColor = vec4(0.5, 0.5, 1.0, 1.0); }`,
    side: DoubleSide,
  })
}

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
    const now = utterance(clock.elapsedTime)
    const mine = now?.speaker === speaker ? now : null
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
