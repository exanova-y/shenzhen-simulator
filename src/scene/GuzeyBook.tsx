import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CanvasTexture, Group, SRGBColorSpace } from 'three'
import { Paint } from '../rendering/Paint.tsx'
import { CHROMA } from '../chroma/gamut.ts'
import { audience } from '../street/guzeyAudience.ts'

const UPRIGHT = Math.PI / 2
const BOOK = { thickness: 0.07, width: 0.26, height: 0.34 }
const PULL = { time: 0.6, depth: 0.35 } // s and metres: the new book drawn up from beside him

/** A cover: its colours, then lines of lettering as [text, size px, bold, y px]. */
interface Cover {
  ground: string
  ink: string
  rule: number // y px of the rule under the title
  lines: [string, number, boolean, number][]
}

const COVERS: Record<'first' | 'next', Cover> = {
  // Yegor Gaidar's Гибель империи (Collapse of an Empire), a Russian economic history.
  first: {
    ground: CHROMA.guzey.navy,
    ink: CHROMA.guzey.coverLettering,
    rule: 232,
    lines: [
      ['ЕГОР ГАЙДАР', 22, false, 70],
      ['ГИБЕЛЬ', 40, true, 158],
      ['ИМПЕРИИ', 40, true, 206],
      ['УРОКИ ДЛЯ', 17, false, 268],
      ['СОВРЕМЕННОЙ РОССИИ', 17, false, 290],
    ],
  },
  // What he pulls out once the first is stolen: Gaidar's Долгое время (Long Time), growth
  // across history, Russia's included. A stand-in until a pick from Anton's shelves is given.
  next: {
    ground: CHROMA.guzey.nextCover,
    ink: CHROMA.guzey.nextLettering,
    rule: 222,
    lines: [
      ['ЕГОР ГАЙДАР', 22, false, 70],
      ['ДОЛГОЕ', 42, true, 152],
      ['ВРЕМЯ', 42, true, 200],
      ['РОССИЯ В МИРЕ:', 17, false, 260],
      ['ОЧЕРКИ ЭКОНОМИЧЕСКОЙ', 15, false, 284],
      ['ИСТОРИИ', 15, false, 304],
    ],
  },
}

function paint({ ground, ink, rule, lines }: Cover): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 260
  canvas.height = 340
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.fillStyle = ground
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.textAlign = 'center'
    pen.fillStyle = ink
    for (const [text, size, bold, y] of lines) {
      pen.font = `${bold ? 'bold ' : ''}${size}px Helvetica, Arial, sans-serif`
      pen.fillText(text, 130, y, 230)
    }
    pen.fillStyle = CHROMA.guzey.coverRule
    pen.fillRect(40, rule, 180, 6)
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

type Kind = 'first' | 'next'
const KINDS: Kind[] = ['first', 'next']

/** One book, upright, its cover on both faces. */
function Volume({ cover, ground }: { cover: CanvasTexture; ground: string }) {
  return (
    <>
      <mesh>
        <boxGeometry args={[BOOK.thickness, BOOK.width, BOOK.height]} />
        <Paint color={ground} />
      </mesh>
      <mesh position={[0.005, 0, 0]}>
        <boxGeometry args={[0.065, 0.22, 0.3]} />
        <Paint color={CHROMA.guzey.pages} />
      </mesh>
      {/* Front and back covers. A plane faces +z; a quarter turn about x stands it
          upright facing -y, and a quarter turn about z then points it at ±x. */}
      {[1, -1].map((side) => (
        <group key={side} rotation-z={(side * Math.PI) / 2}>
          <mesh position={[0, -BOOK.thickness / 2 - 0.003, 0]} rotation-x={UPRIGHT}>
            <planeGeometry args={[BOOK.width, BOOK.height]} />
            <Paint color={CHROMA.guzey.coverTint} map={cover} />
          </mesh>
        </group>
      ))}
    </>
  )
}

/**
 * The book in Alexey's right hand, held against his side. Taken by the walker,
 * it is gone; a while later he draws another up from beside him (guzeyAudience.ts `book`).
 * Both are built once and only shown or hidden: Paint shares materials, so a
 * cover is never swapped on one in place.
 */
export function GuzeyBook() {
  const covers = useMemo(() => ({ first: paint(COVERS.first), next: paint(COVERS.next) }), [])
  const books = useRef<Partial<Record<Kind, Group | null>>>({})
  const shown = useRef<{ kind: Kind | null; since: number }>({ kind: 'first', since: 0 })

  useFrame(({ clock }) => {
    const now = clock.elapsedTime
    const kind = audience.book(now)
    if (kind !== shown.current.kind) shown.current = { kind, since: now }
    // Drawn up from beside him, not appearing in his hand.
    const u = kind === 'next' ? Math.min(1, (now - shown.current.since) / PULL.time) : 1
    for (const k of KINDS) {
      const book = books.current[k]
      if (!book) continue
      book.visible = k === kind
      book.position.z = 0.4 - PULL.depth * (1 - u * u * (3 - 2 * u))
    }
  })

  return KINDS.map((kind) => (
    <group
      key={kind}
      ref={(group) => {
        books.current[kind] = group
      }}
      visible={kind === 'first'}
      position={[0.1, -0.44, 0.4]}
      rotation-y={-0.4}
    >
      <Volume cover={covers[kind]} ground={COVERS[kind].ground} />
    </group>
  ))
}
