import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { CylinderGeometry, Matrix4, type InstancedMesh } from 'three'
import { BESIDE, OUT } from '../street/audioFilters.ts'
import { storeSpeakers } from './speakers.ts'
import type { Street } from '../street/types.ts'
import { Paint } from '../rendering/Paint.tsx'
import { box, frame } from './storefront.ts'
import { CHROMA } from '../chroma/gamut.ts'

// Metres, in the bay's frame (x along the wall, y up, z out of the store).
const CABINET = { width: 0.6, height: 1.0, depth: 0.45 }
const FACE = OUT + CABINET.depth / 2
const WOOFER = { size: 0.42, y: 0.38 }
const TWEETER = { size: 0.14, y: 0.8 }
// Far more than a real speaker moves, so it reads from across the street and from in front,
// where a cone's travel toward the eye cannot be seen: on each kick the cones swell and shove
// out and the cabinet hops; between kicks it shivers from side to side.
const SWELL = 0.18 // of the cone's diameter
const PUMP = 0.05 // metres out
const HOP = 0.02 // metres up
const BUZZ = 0.008 // metres sideways
const HUM = 23 // Hz; above what a 60 fps frame can follow, so it reads as a shiver

/**
 * The loudspeaker cabinets some stores put out beside their door (street/amplifiers.ts),
 * one batch per part. Every frame the cones pump to each store's beat and the
 * cabinets shiver, so a speaker is visibly playing whether or not the walker is
 * near enough to hear which song (that is loudspeaker.ts's job).
 */
export function Amplifiers({ street }: { street: Street }) {
  const speakers = useMemo(() => storeSpeakers(street), [street])
  const parts = useMemo(() => {
    const place = (y: number, z: number, size: [number, number, number]) =>
      speakers.map(({ bay }) => box(frame(bay), [BESIDE, y, z], size))
    return {
      cabinets: place(CABINET.height / 2, OUT, [CABINET.width, CABINET.height, CABINET.depth]),
      woofers: place(WOOFER.y, FACE, [WOOFER.size, WOOFER.size, 0.06]),
      tweeters: place(TWEETER.y, FACE, [TWEETER.size, TWEETER.size, 0.04]),
    }
  }, [speakers])
  // A cone: wide rim facing out of the store, narrow throat toward the magnet.
  const cone = useMemo(() => new CylinderGeometry(0.5, 0.25, 1, 20).rotateX(Math.PI / 2), [])
  const cabinets = useRef<InstancedMesh>(null)
  const woofers = useRef<InstancedMesh>(null)
  const tweeters = useRef<InstancedMesh>(null)
  const moved = useMemo(() => new Matrix4(), [])
  const swell = useMemo(() => new Matrix4(), [])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const batches = [
      [cabinets.current, parts.cabinets, 0],
      [woofers.current, parts.woofers, 1],
      [tweeters.current, parts.tweeters, 0.5],
    ] as const
    speakers.forEach(({ bay, beat, phase }, i) => {
      // A kick's envelope: shoved out on the beat, settling back before the next.
      const kick = Math.exp(-((t * beat + phase) % 1) * 7)
      const shiver = Math.sin((t + phase) * HUM * 2 * Math.PI) * BUZZ
      for (const [mesh, rest, cone] of batches) {
        if (!mesh) continue
        const grow = 1 + kick * SWELL * cone
        // Scaling on the right swells the part about its own centre, in its own frame.
        moved.copy(rest[i]).multiply(swell.makeScale(grow, grow, 1))
        const out = kick * PUMP * cone
        moved.elements[12] += bay.normal[0] * out + bay.along[0] * shiver
        moved.elements[13] += bay.normal[1] * out + bay.along[1] * shiver
        moved.elements[14] += kick * HOP
        mesh.setMatrixAt(i, moved)
      }
    })
    for (const [mesh] of batches) if (mesh) mesh.instanceMatrix.needsUpdate = true
  })

  if (!speakers.length) return null
  const count = speakers.length
  return (
    <>
      <instancedMesh ref={cabinets} args={[undefined, undefined, count]} castShadow>
        <boxGeometry />
        <Paint color={CHROMA.audioFilers.cabinet} />
      </instancedMesh>
      <instancedMesh ref={woofers} args={[cone, undefined, count]}>
        <Paint color={CHROMA.audioFilers.woofer} />
      </instancedMesh>
      <instancedMesh ref={tweeters} args={[cone, undefined, count]}>
        <Paint color={CHROMA.audioFilers.tweeter} />
      </instancedMesh>
    </>
  )
}
