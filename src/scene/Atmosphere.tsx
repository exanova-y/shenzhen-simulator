import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import {
  AmbientLight,
  BackSide,
  Color,
  DirectionalLight,
  Mesh,
  MeshBasicMaterial,
  ShaderMaterial,
  Vector3,
} from 'three'
import { fragment, vertex } from './atmosphere.glsl.ts'
import { haze } from './haze.ts'
import { PIGMENT } from './pigment.ts'
import { COVERAGE, illumination, relax, SKY, SUN_POSITION, type Weather } from './weather.ts'

// Inside the camera's far plane (5000) from any camera position, since the dome follows it.
const DOME_RADIUS = 2500

// One sky per page, so a module-level material is shared by every mount.
const sky = new ShaderMaterial({
  vertexShader: vertex,
  fragmentShader: fragment,
  side: BackSide,
  // Leaving depth at the clear value keeps the sky invisible to the ink
  // pass's depth edges, exactly as the flat background was.
  depthWrite: false,
  uniforms: {
    zenith: { value: new Color(SKY.zenith) },
    horizon: { value: new Color(SKY.horizon) },
    overcast: { value: new Color(SKY.overcast) },
    sun: { value: new Color(SKY.sun) },
    cloudLit: { value: new Color(SKY.cloudLit) },
    cloudShade: { value: new Color(SKY.cloudShade) },
    ink: { value: new Color(PIGMENT.ink) },
    sunDirection: { value: new Vector3(...SUN_POSITION).normalize() },
    coverage: { value: 0 },
    time: { value: 0 },
  },
})

// In the ink pass's normal buffer the sky must face the camera, as the old
// background did, or the dome's curvature would trace false lines.
const facing = new MeshBasicMaterial({
  color: new Color(0.5, 0.5, 1),
  side: BackSide,
  depthWrite: false,
})

interface AtmosphereProps {
  weather: Weather
  /** Half-size of the area the sun's shadow must cover, in metres. */
  reach: number
}

/** Sky dome, sunlight and sky light, all driven by one eased cloud cover. */
export function Atmosphere({ weather, reach }: AtmosphereProps) {
  const dome = useRef<Mesh>(null)
  const sunLight = useRef<DirectionalLight>(null)
  const skyLight = useRef<AmbientLight>(null)
  const coverage = useRef(COVERAGE[weather])

  useFrame(({ camera }, delta) => {
    coverage.current = relax(coverage.current, COVERAGE[weather], Math.min(delta, 0.1))
    sky.uniforms.coverage.value = coverage.current
    // As the sky shader mixes it at elevation 0.
    haze.copy(sky.uniforms.horizon.value).lerp(sky.uniforms.overcast.value, coverage.current * 0.9)
    sky.uniforms.time.value += delta
    dome.current?.position.copy(camera.position)
    const light = illumination(coverage.current)
    if (sunLight.current) sunLight.current.intensity = light.sun
    if (skyLight.current) skyLight.current.intensity = light.sky
  })

  return (
    <>
      <mesh
        ref={dome}
        material={sky}
        renderOrder={-1}
        frustumCulled={false}
        userData={{ inkMaterial: facing, backdrop: true }}
      >
        <sphereGeometry args={[DOME_RADIUS, 48, 24]} />
      </mesh>
      <ambientLight ref={skyLight} />
      <directionalLight
        ref={sunLight}
        position={SUN_POSITION}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-far={1500}
      />
    </>
  )
}
