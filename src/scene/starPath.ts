import { Vector3, Quaternion, type Camera } from 'three'

export const MAX_STARS = 16
const SWEEP = 0.38

export interface Rail {
  id: number
  facing: Quaternion
  stars: { at: Vector3; height: number; delay: number }[]
}

/** Equal steps in projected space keep the distant stars from piling up over Alexey. */
export function captureRail(
  id: number,
  camera: Camera,
  tip: Vector3,
  chest: Vector3,
  shift: Vector3,
): Rail {
  const far = Math.max(0.25, -camera.worldToLocal(chest.clone()).z)
  const near = Math.min(0.72, Math.max(0.24, far * 0.42))
  const ray = tip.clone().unproject(camera).sub(camera.position)
  const forward = camera.getWorldDirection(new Vector3())
  const start = ray.multiplyScalar(near / ray.dot(forward)).add(camera.position)
  const end = chest.clone().sub(shift)
  start.sub(shift)
  const count = Math.min(MAX_STARS, Math.max(6, Math.ceil(start.distanceTo(end) / 0.43) + 1))
  const stars = Array.from({ length: count }, (_, i) => {
    const u = i / (count - 1)
    const f = (u * near) / ((1 - u) * far + u * near)
    return {
      at: start.clone().lerp(end, f),
      height: 5 + 45 * u ** 2,
      delay: SWEEP * u,
    }
  })
  // Only yaw follows the shot. Looking up must not tip a 50 m flare sideways.
  const yaw = Math.atan2(-forward.x, -forward.z)
  const facing = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), yaw)
  return { id, stars, facing }
}

/** Each star grows on its own cue. The whole trail fades together in StarRail. */
export function starGrowth(age: number) {
  if (age < 0) return 0
  const rise = Math.min(1, 0.12 + age / 0.085)
  return Math.sin((rise * Math.PI) / 2)
}
