import { useFrame } from '@react-three/fiber'
import { useMemo, useRef, type RefObject } from 'react'
import { AdditiveBlending, Matrix4, Quaternion, Vector3 } from 'three'
import type { Group, InstancedMesh, MeshBasicMaterial } from 'three'
import { glareGeometry, poseStar, GLARE_OPACITY } from './starGlare.ts'
import { audience } from '../street/guzeyAudience.ts'
import { ENDCAP } from '../chroma/gamut.ts'
import { blastOpacity, BLAST_END } from './blastLight.ts'
import { starGrowth, MAX_STARS } from './starPath.ts'
import { usePulseOverlay } from './usePulseOverlay.ts'

const matrix = new Matrix4()
const inverse = new Matrix4()
const up = new Vector3(0, 1, 0)
const look = new Vector3()
const facing = new Quaternion()

/** The stars stay in the street when the walker looks away or Alexey tumbles. */
export function StarRail({ body }: { body: RefObject<Group | null> }) {
  const rail = usePulseOverlay(body)
  const glow = useRef<MeshBasicMaterial>(null)
  const mesh = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => glareGeometry(), [])
  useFrame(({ clock, camera }) => {
    const batch = mesh.current
    if (!batch || !glow.current) return
    const t = audience.beamTime(clock.elapsedTime)
    const path = rail.current
    batch.visible = false
    if (!path || path.id !== audience.speech?.id || t === null || t < 0 || t >= BLAST_END) return
    glow.current.opacity = GLARE_OPACITY * blastOpacity(t)
    batch.updateWorldMatrix(true, false)
    inverse.copy(batch.matrixWorld).invert()
    // Keep the cross upright when the viewer looks up. Only the light turns,
    // leaving its origin at the captured point in the street.
    camera.getWorldDirection(look)
    if (Math.hypot(look.x, look.z) < 1e-5) facing.copy(path.facing)
    else facing.setFromAxisAngle(up, Math.atan2(-look.x, -look.z))
    batch.count = 0
    path.stars.forEach(({ at, height, delay }) => {
      const age = t - delay
      const flash = starGrowth(age)
      if (!flash) return
      poseStar(matrix, facing, at, height * flash).premultiply(inverse)
      batch.setMatrixAt(batch.count++, matrix)
    })
    batch.visible = batch.count > 0
    batch.instanceMatrix.needsUpdate = true
    batch.computeBoundingSphere()
  }, 0.6)
  return (
    <instancedMesh
      ref={mesh}
      args={[geometry, undefined, MAX_STARS]}
      visible={false}
      frustumCulled={false}
      userData={{ hairline: true }}
    >
      {/* The normal pass skips hairlines, so it cannot trace the glow's rectangular bounds. */}
      <meshBasicMaterial
        vertexColors
        color={ENDCAP.hub}
        transparent
        ref={glow}
        blending={AdditiveBlending}
        depthWrite={false}
        toneMapped={false}
      />
    </instancedMesh>
  )
}
