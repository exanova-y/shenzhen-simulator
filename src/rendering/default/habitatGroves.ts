import { BackSide, InstancedMesh, Matrix4, ShaderMaterial, Vector3 } from 'three'
import { VISTA } from '../../physics/vista.ts'
import { seeded } from '../../street/polygon.ts'
import { habitatTree } from './habitatTree.ts'

// The sky's fields use a wall chart measured from the viewer along the mall,
// and from the street centre across it. Invert interior() in endcap.glsl.ts
// so a tree stays rooted to the painted ground as the viewer crosses the mall.
const vertexShader = /* glsl */ `
  uniform float habitat, tubeRadius, astride;
  uniform vec2 mallAxis;
  attribute vec3 color;
  varying vec3 pigment, worldPoint;
  void main() {
    vec3 p = (instanceMatrix * vec4(position, 1.0)).xyz;
    pigment = color;
    if (habitat > 1.5) {
      float angle = (p.y - astride) / tubeRadius;
      float r = tubeRadius - p.z;
      vec2 across = vec2(-mallAxis.y, mallAxis.x);
      vec2 ground = cameraPosition.xz + mallAxis * p.x + across * (r * sin(angle));
      worldPoint = vec3(ground.x, tubeRadius - r * cos(angle), ground.y);
    } else if (habitat < 0.5) {
      // Pull the ends in to the shorter flat map without squeezing crowns.
      worldPoint = vec3(p.x - 0.5 * instanceMatrix[3].x, p.z, p.y);
    } else {
      // The Stanford torus has no farmland.
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    gl_Position = projectionMatrix * viewMatrix * vec4(worldPoint, 1.0);
  }
`

const fragmentShader = /* glsl */ `
  uniform float coverage;
  uniform vec3 sunDirection;
  varying vec3 pigment, worldPoint;
  void main() {
    // The separate sky scene has no lights. Reproduce the preview's faceted
    // sun on top of the root-to-tip gradient baked into the tree geometry.
    vec3 n = normalize(cross(dFdx(worldPoint), dFdy(worldPoint)));
    float direct = max(dot(n, sunDirection), 0.0);
    gl_FragColor = vec4(pigment * (0.77 + 0.7 * direct * (1.0 - coverage)), 1.0);
  }
`

export function habitatGroves(sky: ShaderMaterial) {
  const { habitat, tubeRadius, astride, mallAxis, coverage, sunDirection } = sky.uniforms
  const material = new ShaderMaterial({
    uniforms: { habitat, tubeRadius, astride, mallAxis, coverage, sunDirection },
    vertexShader,
    fragmentShader,
    // The wall chart maps +Z to up and +Y to positive world Z, reversing winding.
    side: BackSide,
  })
  const random = seeded(141)
  const placements: Matrix4[] = []
  const scale = new Vector3()
  const jitter = () => 32 * (random() + random() - 1)
  for (let i = 0; i < 145; i++) {
    const along = (2 * random() - 1) * (VISTA.city + VISTA.meadow)
    const arc = (2 * random() - 1) * (VISTA.slab + VISTA.meadow)
    const count = 3 + Math.floor(8 * random())
    for (let j = 0; j < count; j++) {
      const x = along + jitter()
      const y = arc + jitter()
      const a = Math.abs(x) - VISTA.city
      const b = Math.abs(y) - VISTA.slab
      if (Math.max(a / 2, b) < 12) continue
      // Leave room for the shader's 50 m coast noise and 16 m beach.
      if (Math.hypot(Math.max(a, 0), Math.max(b, 0)) > VISTA.meadow - 75) continue
      const h = 4 + random() * 7
      const width = h * (0.8 + 0.4 * random())
      const matrix = new Matrix4().makeRotationZ(2 * Math.PI * random())
      placements.push(matrix.scale(scale.set(width, width, h)).setPosition(x, y, 0))
    }
  }
  const mesh = new InstancedMesh(habitatTree(), material, placements.length)
  placements.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
  mesh.frustumCulled = false
  mesh.userData = { backdrop: true, hairline: true }
  return mesh
}
