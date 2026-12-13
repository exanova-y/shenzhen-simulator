import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, FogExp2, Vector3 } from 'three'
import { PMREMGenerator } from 'three/webgpu'
import type { WebGPURenderer } from 'three/webgpu'
import { CSMShadowNode } from 'three/addons/csm/CSMShadowNode.js'
import { COVERAGE, illumination, relax, type Weather } from '../../scene/weather.ts'
import { firmament } from './firmament.ts'
import { measure, type Measured } from './hdri.ts'
import { stagger } from './cadence.ts'
import { SUN } from './sunlight.ts'
import { sunDirection, TUNING } from '../tuning.ts'
import { CHROMA } from '../../chroma/gamut.ts'

// Inside the camera's far plane (5000) from wherever the camera stands.
const DOME = TUNING.sky.domeRadius
// Pearl River Delta air is humid and hazy most of the year: a warm-grey
// horizon. How thick the haze is lives in TUNING.
const HAZE = new Color(CHROMA.DAYLIGHT.haze)
/**
 * The HDRI dome's irradiance on level ground at environmentIntensity 1, the
 * unit every other light level is set in (TUNING.sun.strength is a multiple
 * of it, TUNING.sky.fill a share of it). Mirrors (specular.ts) show the dome
 * at this strength, as bright as the sky looks.
 */
const SKY = 1
const HDRI = `${import.meta.env.BASE_URL}hdri/sky.hdr`
const azimuth = (v: Vector3) => Math.atan2(v.z, v.x)

/** Sky, sun, 360° sky light and haze for the v2 optics; replaces Atmosphere. */
export function Daylight({ weather }: { weather: Weather; reach: number }) {
  const gl = useThree((s) => s.gl) as unknown as WebGPURenderer
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const coverage = useRef(COVERAGE[weather])
  const measured = useRef<Measured | null>(null)
  // One direction for everything lit by the sun: the sky's disc, the shadow
  // caster, and the HDRI, turned so its own (clipped) sun stands behind it.
  const toward = useMemo(() => new Vector3(), [])

  // The ink optics' painted gradient, not SkyMesh's photographic sky, which the grade blew to white.
  const sky = useMemo(() => firmament(DOME), [])
  const sun = useMemo(() => {
    const light = SUN
    const { on, mapSize, cascades, far } = TUNING.shadow
    light.castShadow = on
    light.shadow.mapSize.set(mapSize, mapSize)
    // Each cascade clones this camera and stands lightMargin above its slice
    // of the view, so the depth range must span the margin and the towers.
    light.shadow.camera.near = TUNING.shadow.cameraNear
    light.shadow.camera.far = TUNING.shadow.cameraFar
    // Parallel rays across the whole street from one light, split into
    // cascades: the nearest a few metres deep, crisp enough to put a shadow
    // under each foot, the last reaching the overview camera 1.5 km off.
    // Past the last cascade CSM reads as shadowed, which darkened the map.
    light.shadow.shadowNode = new CSMShadowNode(light, {
      cascades,
      maxFar: far,
      mode: 'practical',
      lightMargin: TUNING.shadow.lightMargin,
    })
    return light
  }, [])

  useEffect(() => {
    const before = { fog: scene.fog, environment: scene.environment }
    scene.fog = new FogExp2(HAZE, TUNING.sky.haze / 1000)
    const pmrem = new PMREMGenerator(gl)
    let live = true
    measure(HDRI, SKY).then((m) => {
      if (!live) return
      measured.current = m
      // Off for now: only the sun lights the street (2026-12-06). Restore to bring back the
      // HDRI's 360° sky fill.
      // scene.environment = pmrem.fromEquirectangular(m.texture).texture
      if (import.meta.env.DEV) Object.assign(globalThis, { __hdri: m })
    })
    return () => {
      live = false
      scene.fog = before.fog
      scene.environment = before.environment
      scene.environmentIntensity = 1
      pmrem.dispose()
    }
  }, [scene, gl])

  const frame = useRef(0)
  useFrame((_, delta) => {
    const csm = sun.shadow.shadowNode as CSMShadowNode
    stagger(csm, frame.current++)
    coverage.current = relax(coverage.current, COVERAGE[weather], Math.min(delta, 0.1))
    const c = coverage.current
    sky.coverage.value = c
    sky.brightness.value = TUNING.sky.dome
    sky.mesh.position.copy(camera.position)

    sunDirection(toward)
    const m = measured.current
    // Rotation about y moves azimuth atan2(z, x) by −angle (three samples the
    // map at Rᵀ·direction), so turn by the gap between the two suns.
    if (m) scene.environmentRotation.set(0, azimuth(m.sun) - azimuth(toward), 0)
    if (scene.fog instanceof FogExp2) scene.fog.density = TUNING.sky.haze / 1000

    // Cloud takes the beam and scatters a little of it into the dome.
    const light = illumination(c)
    const clear = illumination(0)
    sun.color.set(TUNING.sun.color)
    sun.intensity = SKY * TUNING.sun.strength * (light.sun / clear.sun)
    // Off with the HDRI fill above.
    // scene.environmentIntensity = TUNING.sky.fill * (light.sky / clear.sky)
    // CSM copies the bias into each cascade once, scaled by its index; keep them in step.
    csm.lights.forEach(({ shadow }, i) => {
      if (!shadow) return
      shadow.bias = TUNING.shadow.bias * (i + 1)
      shadow.normalBias = TUNING.shadow.normalBias
      shadow.intensity = TUNING.shadow.intensity
    })
    // Direction is the sun's; only the light's place follows the view, for CSM.
    sun.target.position.set(camera.position.x, 0, camera.position.z)
    sun.position.copy(sun.target.position).addScaledVector(toward, TUNING.shadow.standoff)
  })

  return (
    <>
      <primitive object={sky.mesh} />
      <primitive object={sun} />
      <primitive object={sun.target} />
    </>
  )
}
