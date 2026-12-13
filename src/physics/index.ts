/**
 * The physics domain's one door: everything the scene and the page use of it,
 * and nothing else. What a file in this folder exports but this file does not
 * is the domain's own business (its tests reach it directly). The street data
 * and the acoustics import single files instead: they and physics lean on each
 * other, and through this door that would be a circle. No three.js.
 */
export { loadFactor } from './aerofoil.ts'
export type { Glide } from './aerofoil.ts'
export { CORE, CURVATURE, HALF_TURN, bend, inhabit, unbend } from './bend.ts'
export type { Habitat } from './bend.ts'
export { boresight, intercept } from './boresight.ts'
export type { Sight, Vector } from './boresight.ts'
export { climb } from './climb.ts'
export { Relief } from './collision.ts'
export { decked, paved, planked } from './footing.ts'
export type { Footing } from './footing.ts'
export { WING, commute, commuters } from './commute.ts'
export type { Commuter } from './commute.ts'
export { keepClear } from './contact.ts'
export type { Viewer } from './contact.ts'
export { HULL, floor, hulled, pose, walled } from './deck.ts'
export type { Pose } from './deck.ts'
export { DOORWAY, furniture, sentinels, walls as shackWalls, within } from './enclosure.ts'
export { fold, instruments, meter, settle, soar, wingTap } from './flight.ts'
export { Gait, RUN_BPM, WALK_BPM } from './gait.ts'
export { HORIZON } from './horizon.ts'
export { beacon, home, launch } from './homing.ts'
export { sight } from './sightline.ts'
export type { Homing } from './homing.ts'
export { wobble } from './jolt.ts'
export { DoubleTap, grounded, jump, stepVertical, toggleFlight } from './motion.ts'
export type { Vertical } from './motion.ts'
export { relief, solid } from './relief.ts'
export type { Solid } from './relief.ts'
export { Fleet } from './swerve.ts'
export { Throng } from './throng.ts'
export {
  apart,
  cellOf,
  confine,
  corners,
  image,
  images,
  seamsAlong,
  steps,
  inside,
  locate,
  torus,
  walls as cellWalls,
  wrap,
} from './torus.ts'
export type { Cell } from './torus.ts'
export { clip, gauge, remaining, report, ride } from './trolley.ts'
export type { Ride } from './trolley.ts'
export { Tumble, tumbles } from './tumble.ts'
export { SAVE_EVERY, recall, remember } from './waypoint.ts'
export { Wind } from './wind.ts'
