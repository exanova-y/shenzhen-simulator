import { Vector2, Vector3 } from 'three'
import type { Material, Object3D, WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three'
import { CORE, CURVATURE, HALF_TURN, cellWalls, type Cell } from '../physics/index.ts'

// Shared by every curved material, so one write per frame reaches all of them.
const uniforms = {
  bendAxis: { value: new Vector2(0, -1) },
  bendRadii: { value: new Vector2(CURVATURE.along, CURVATURE.across) },
  bendOn: { value: 0 },
  // The cell's four edges: a ground point g (world xz) is inside when
  // dot(wall.xy, g) + wall.z ≥ 0 for each.
  bendWalls: { value: [new Vector3(), new Vector3(), new Vector3(), new Vector3()] },
  // Metres, as drawn, beyond which nothing is.
  bendFar: { value: 0 },
}

// Measured from `cameraPosition`, the camera of the current render, so each
// copy drawn by images.ts bends as seen from where the viewer really stands.
// The same sum as bend() in physics/bend.ts.
const BEND = /* glsl */ `
  #define STREET_CELL
  uniform vec3 bendWalls[4];
  uniform vec2 bendAxis;   // the mall's direction in world xz
  uniform vec2 bendRadii;  // along, across
  uniform float bendOn;
  varying vec2 vUnbent;    // where the vertex is on the flat street, world xz
  varying float vReach;    // how far from the viewer it is drawn
  // The last two planes in cellWalls are the ends along the street.
  float streetEndDistance(vec2 ground) {
    vec3 p = vec3(ground, 1.0);
    return min(dot(bendWalls[2], p), dot(bendWalls[3], p));
  }
  vec4 bend(vec4 world) {
    vUnbent = world.xz;
    vReach = 0.0;
    if (bendOn < 0.5) return world;
    vec2 across = vec2(-bendAxis.y, bendAxis.x);
    vec2 d = world.xz - cameraPosition.xz;
    float along = dot(d, bendAxis);
    float height = world.y;
    // An along radius of 0 is a straight mall: the O'Neill cylinder.
    if (bendRadii.x > 0.0) {
      float t = clamp(along / bendRadii.x, -${HALF_TURN}, ${HALF_TURN});
      float r = max(${CORE}.0, bendRadii.x - world.y);
      along = r * sin(t);
      height = bendRadii.x - r * cos(t);
    }
    float p = clamp(dot(d, across) / bendRadii.y, -${HALF_TURN}, ${HALF_TURN});
    float q = max(${CORE}.0, bendRadii.y - height);
    vec2 ground = cameraPosition.xz + bendAxis * along + across * q * sin(p);
    vec3 drawn = vec3(ground.x, bendRadii.y - q * cos(p), ground.y);
    vReach = distance(drawn, cameraPosition);
    return vec4(drawn, world.w);
  }
`

// three.js's project_vertex chunk, with the bend between model and view.
const PROJECT = /* glsl */ `
  vec4 mvPosition = vec4(transformed, 1.0);
  #ifdef USE_BATCHING
    mvPosition = batchingMatrix * mvPosition;
  #endif
  #ifdef USE_INSTANCING
    mvPosition = instanceMatrix * mvPosition;
  #endif
  mvPosition = viewMatrix * bend(modelMatrix * mvPosition);
  gl_Position = projectionMatrix * mvPosition;
`

// Each copy of the street shows only the cell, so copies meet edge to edge.
// The cut is made where the surface is on the flat street. The renderer's own
// clipping planes would cut where it is drawn, and bending draws far things
// nearer, which left a strip missing at every seam. The far cut is made here
// too, so a mesh too large to be skipped whole (the ground) still ends at the
// horizon, where the ink pass has already dissolved it into the sky.
const CUT = /* glsl */ `
  uniform float bendOn;
  uniform vec3 bendWalls[4];
  uniform float bendFar;
  varying vec2 vUnbent;
  varying float vReach;
  void main() {
    if (bendOn > 0.5) {
      if (vReach > bendFar) discard;
      for (int i = 0; i < 4; i++) {
        if (dot(bendWalls[i].xy, vUnbent) + bendWalls[i].z < 0.0) discard;
      }
    }
`

const curved = new WeakSet<Material>()

/** Teaches a built-in material to bend; once per material, then it follows the switch. */
export function curve(material: Material) {
  // Hand-written shaders have no chunks to replace; write scene materials on stock ones.
  if (curved.has(material) || 'isShaderMaterial' in material) return
  curved.add(material)
  const before = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms, gl: WebGLRenderer) => {
    before(shader, gl)
    Object.assign(shader.uniforms, uniforms)
    // Sprites, lines and points place their vertices some other way; leave them flat
    // rather than give the fragment shader a position the vertex shader never wrote.
    if (!shader.vertexShader.includes('#include <project_vertex>')) return
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${BEND}`)
      .replace('#include <project_vertex>', PROJECT)
    shader.fragmentShader = shader.fragmentShader.replace('void main() {', CUT)
  }
  material.customProgramCacheKey = () => `${key}|curved`
  material.needsUpdate = true
}

/**
 * Curves every mesh material in the scene not yet curved, skipping the sky.
 * three.js decides what is on screen from where a mesh stands on the flat
 * street, but the bend lifts distant things into view (someone 100 m off is
 * 15 m up), so that test is switched off for as long as the world is bent;
 * cull.ts tests the bent shapes instead.
 */
export function curveAll(scene: Object3D) {
  scene.traverse((node) => {
    if (node.userData.backdrop || !('material' in node)) return
    node.frustumCulled = false
    const { material } = node as { material: Material | Material[] }
    for (const m of Array.isArray(material) ? material : [material]) curve(m)
    if (node.userData.inkMaterial) curve(node.userData.inkMaterial)
  })
}

/** Back on the flat street, things off screen are skipped again. */
export function flattenAll(scene: Object3D) {
  scene.traverse((node) => {
    if (!node.userData.backdrop && 'material' in node) node.frustumCulled = true
  })
}

/**
 * Bends the world round the torus whose cell this is and ends it `far` metres
 * off, or lays it flat again for null.
 */
export function setBend(cell: Cell | null, far: number) {
  uniforms.bendOn.value = cell ? 1 : 0
  uniforms.bendFar.value = far
  uniforms.bendRadii.value.set(CURVATURE.along, CURVATURE.across)
  if (!cell) return
  // Street x east / y north is world x / −z.
  uniforms.bendAxis.value.set(Math.cos(cell.angle), -Math.sin(cell.angle))
  cellWalls(cell).forEach(({ normal, constant }, i) =>
    uniforms.bendWalls.value[i].set(normal[0], -normal[1], constant),
  )
}
