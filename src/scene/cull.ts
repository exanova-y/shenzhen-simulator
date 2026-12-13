// Deciding, mesh by mesh, what a render of the bent torus street can leave out.
import { PerspectiveCamera, Sphere, Vector3 } from 'three'
import type { Frustum, InstancedMesh, Line, Mesh, Object3D, Scene, WebGLRenderer } from 'three'
import { bend } from '../physics/index.ts'
import { drawsAs, tier } from './girth.ts'

// bend() never lengthens a distance by more than 0.2 % (tests/bend.test.ts),
// so a ball round a mesh on the flat street, moved to where its centre is
// drawn and grown by this, still holds the whole bent mesh.
const SLACK = 1.01
// A thing whose radius is under this fraction of its distance is a dot two or
// three pixels across: a button at 20 m, a hand at 70 m, a head at 100 m. Left
// out, it is not missed, and a person far off costs four draw calls, not thirty.
const SPECK = 0.0015

/** Every mesh (and girth-tagged line, girth.ts) that may be drawn this frame, with a ball round it on the flat street. */
export interface Census {
  meshes: (Mesh | Line)[]
  balls: Sphere[]
  /** the sky: drawn once, behind everything */
  backdrops: Object3D[]
}

const pool: Sphere[] = []
const ball = new Sphere()

/** Lists the scene's meshes. World matrices must be up to date. */
export function survey(scene: Object3D): Census {
  const census: Census = { meshes: [], balls: [], backdrops: [] }
  scene.traverseVisible((node) => {
    if (node.userData.backdrop) return void census.backdrops.push(node)
    const mesh = node as Mesh
    if (!mesh.isMesh && !((node as Line).isLine && node.userData.girth)) return
    // An instanced mesh keeps one ball round all its copies.
    const owner = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh) : mesh.geometry
    if (!owner.boundingSphere) owner.computeBoundingSphere()
    const i = census.meshes.push(mesh) - 1
    census.balls.push((pool[i] ??= new Sphere()).copy(owner.boundingSphere!))
    // An empty ball (no copies to draw) has radius −1 and stays empty.
    if (census.balls[i].radius >= 0) census.balls[i].applyMatrix4(mesh.matrixWorld)
  })
  return census
}

/**
 * Where a point of the flat street is drawn for a viewer at `eye`; `axis` is
 * the mall's direction in world xz. The same sum as the vertex shader's.
 */
export function drawnAt(target: Vector3, flat: Vector3, eye: Vector3, axis: number[]): Vector3 {
  const [dx, dz] = [flat.x - eye.x, flat.z - eye.z]
  const [along, across, up] = bend([
    dx * axis[0] + dz * axis[1],
    -dx * axis[1] + dz * axis[0],
    flat.y,
  ])
  return target.set(
    eye.x + axis[0] * along - axis[1] * across,
    up,
    eye.z + axis[1] * along + axis[0] * across,
  )
}

/**
 * Which meshes a render from `eye` must draw, one flag each: those whose bent
 * ball reaches into the frustum, lies within `far` metres and is not too small
 * to see; a long, thin thing by its girth instead (girth.ts), `pixels` from focal(). three.js's own
 * test cannot do this, since it asks where a mesh stands on the flat street.
 */
export function inView(
  census: Census,
  eye: Vector3,
  frustum: Frustum,
  axis: number[],
  far: number,
  pixels: number,
): Uint8Array {
  const shown = new Uint8Array(census.meshes.length)
  census.balls.forEach((flat, i) => {
    if (flat.radius < 0) return
    drawnAt(ball.center, flat.center, eye, axis)
    ball.radius = flat.radius * SLACK
    const distance = ball.center.distanceTo(eye)
    if (distance - ball.radius > far) return
    const { userData } = census.meshes[i]
    // The ball's near side stands in for the cable's nearest point: never further, so never too thin.
    if (userData.girth) {
      const nearest = Math.max(distance - ball.radius, 1)
      if (!drawsAs(userData, tier(userData.girth as number, nearest, pixels))) return
    } else if (flat.radius < distance * SPECK) return
    if (frustum.intersectsSphere(ball)) shown[i] = 1
  })
  return shown
}

/** Whether a mesh is drawn blended (glass): images.ts draws these after every copy's opaque paint. */
const glassy = (mesh: Mesh | Line) =>
  [mesh.material].flat().some((material) => material.transparent)

/**
 * Draws only the flagged meshes, or all of them again with no flags; with a
 * `phase`, only the opaque ones or only the glass among them. Done with
 * layers rather than `visible`, which other code switches for its own reasons
 * and which would hide a mesh's children with it.
 */
export function show(census: Census, shown?: Uint8Array, phase?: 'opaque' | 'glass') {
  census.meshes.forEach((mesh, i) => {
    const on = shown ? shown[i] : 1
    mesh.layers.mask = on && phase && glassy(mesh) !== (phase === 'glass') ? 0 : on
  })
}

// Metres. The sun's shadow map has a texel about 0.25 m across (1000 m over
// 4096), so a caster with a smaller radius than half of that leaves no mark.
const SHADOWLESS = 0.125

// Looks at a metre of empty air a thousand kilometres up: a render from here draws nothing.
const nowhere = new PerspectiveCamera(1, 1, 0.1, 1)
nowhere.position.set(0, 1e6, 0)
nowhere.updateMatrixWorld()

/**
 * Renders the sun's shadow map and nothing else. The shadow pass skips
 * whatever is hidden from the camera it is given, so done inside a culled
 * render it would drop the shadow of every tower behind the viewer. Here every
 * mesh big enough to cast one is on show, and three.js's own culling (against the sun's view for
 * shadows, against the empty camera for the picture) is switched on for the
 * moment: shadows are worked out on the flat street, where it is right.
 */
export function castShadows(gl: WebGLRenderer, scene: Scene, census: Census) {
  census.meshes.forEach((mesh, i) => {
    mesh.frustumCulled = true
    // show() puts every mesh back on view before the picture is drawn.
    mesh.layers.mask = census.balls[i].radius < SHADOWLESS ? 0 : 1
  })
  gl.shadowMap.needsUpdate = true
  gl.render(scene, nowhere)
  for (const mesh of census.meshes) mesh.frustumCulled = false
}
