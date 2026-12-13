import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  Color,
  IcosahedronGeometry,
  MeshBasicMaterial,
  Vector3,
} from 'three'
import { V2 } from '../rendering/regime.ts'
import { screenlit } from '../rendering/photoreal/skin.ts'
import type { Screenlit } from '../rendering/photoreal/skin.ts'
import { HEAD } from './figure.ts'
import { CHROMA } from '../chroma/gamut.ts'

// What a feed throws off a screen: each cut to a new clip floods it with another hue.
const HUES = CHROMA.doomscrollingIlluminance.hues
// s; a cut every 1.5–2.4 s, the pace of a short-video feed.
const CUT = { least: 1.5, most: 2.4 }
// s; each cut opens on a brief white-hot frame before settling.
const FLASH = 0.12
// How strongly the screen's colour lands on the face at its brightest point.
const WASH = 0.55
// The phone, as the head sees it: ahead and below the chin.
const TOWARD = { x: 1, z: -0.75 }
// The wash shell sits just proud of the skin so it never fights it for depth.
const PROUD = 1.025
const WHITE = new Color(CHROMA.doomscrollingIlluminance.flash)

/**
 * The face lit by the screen: an ellipsoid over the head whose vertex shade
 * is the cosine of its normal with the direction to the phone, squared so the
 * light pools on the chin and cheeks and is gone by the ears. Additive, so
 * black vertices add nothing and the tint stays a glow rather than a paint.
 * Built once; every reader shares it and tints it with their own material.
 */
const shell = (() => {
  const geometry = new IcosahedronGeometry(1, 3)
  const normal = geometry.getAttribute('normal')
  const norm = Math.hypot(TOWARD.x, TOWARD.z)
  const shade = new Float32Array(normal.count * 3)
  for (let i = 0; i < normal.count; i++) {
    const facing = (normal.getX(i) * TOWARD.x + normal.getZ(i) * TOWARD.z) / norm
    shade.fill(Math.max(0, facing) ** 2, i * 3, i * 3 + 3)
  }
  geometry.setAttribute('color', new BufferAttribute(shade, 3))
  return geometry
})()

// The ink pass outlines whatever it sees; light on a face has no outline.
const unseen = new MeshBasicMaterial({ visible: false })

export interface Glow {
  screen: MeshBasicMaterial
  wash: MeshBasicMaterial
  /** v2 optics: the reader's own head skin, lit by the screen, in place of the wash shell */
  skin: Screenlit | null
}

/** A phone screen cutting between clips, and the same colour cast on its reader's face. */
export function useGlow(on: boolean, skin: string): Glow | null {
  const glow = useMemo(
    () =>
      on
        ? {
            screen: new MeshBasicMaterial({ toneMapped: false }),
            wash: new MeshBasicMaterial({
              vertexColors: true,
              blending: AdditiveBlending,
              transparent: true,
              depthWrite: false,
              toneMapped: false,
            }),
            skin: V2 ? screenlit(skin, new Vector3(TOWARD.x, 0, TOWARD.z)) : null,
          }
        : null,
    [on, skin],
  )
  // Each phone keeps its own beat, so a crowd of readers never flashes in unison.
  const beatRef = useRef({ hue: 0, cut: 0, next: -1 })
  const hueRef = useRef(new Color())

  useEffect(
    () => () => {
      glow?.screen.dispose()
      glow?.wash.dispose()
      glow?.skin?.material.dispose()
    },
    [glow],
  )

  useFrame(({ clock }) => {
    if (!glow) return
    const beat = beatRef.current
    const hue = hueRef.current
    const now = clock.elapsedTime
    if (now >= beat.next) {
      beat.hue = (beat.hue + 1 + Math.floor(Math.random() * (HUES.length - 1))) % HUES.length
      beat.cut = now
      beat.next = now + CUT.least + Math.random() * (CUT.most - CUT.least)
    }
    const flash = Math.max(0, 1 - (now - beat.cut) / FLASH)
    hue.set(HUES[beat.hue]).lerp(WHITE, flash * 0.6)
    glow.screen.color.copy(hue)
    glow.wash.color.copy(hue).multiplyScalar(WASH * (1 + flash))
    glow.skin?.hue.value.set(hue.r, hue.g, hue.b).multiplyScalar(1 + flash)
  })

  return glow
}

/** The screen's light on the face, in the head's frame (drawn inside Gaze). */
export function Wash({ glow }: { glow: Glow }) {
  return (
    <mesh
      geometry={shell}
      material={glow.wash}
      position={[0, 0, HEAD.height]}
      scale={HEAD.radii.map((r) => r * PROUD) as [number, number, number]}
      userData={{ inkMaterial: unseen }}
    />
  )
}
