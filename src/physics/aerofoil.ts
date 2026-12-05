/**
 * The walker as a glider: a point mass with a wing. Lift L = ½ρV²S·C_L and
 * drag D = ½ρV²S·C_D, with the drag polar C_D = C_D0 + k·C_L², integrated in
 * wind axes — airspeed V, flight-path angle γ (up positive) and heading ψ:
 *
 *   dV/dt = −D/m − g·sin γ
 *   dγ/dt = (L·cos φ − m·g·cos γ) / (m·V)
 *   dψ/dt = L·sin φ / (m·V·cos γ)
 *
 * where φ is the bank angle. No three.js.
 */

export const G = 9.81 // m/s²
const RHO = 1.225 // kg/m³; sea-level air, and Shenzhen is at sea level
const MASS = 70 // kg
// A small hang glider (real ones are ~14 m²). Lightly loaded so the glide sinks
// slowly and a dive recovers within ~12 m; with C_Lmax 1.4 it stalls near 9 m/s, so a walk
// (6 m/s) cannot leave the ground and a run (24 m/s) can, as a plane's takeoff roll.
const AREA = 10 // m²
const LIFT_SLOPE = 4.5 // per radian; 2π reduced for a finite wing of aspect ratio ~7
const CAMBER = 0.25 // C_L at zero angle of attack
const CL_MAX = 1.4
const CL_MIN = -0.8
// Past the stall the wing loses lift steadily rather than all at once.
const STALL_LOSS = 2.5 // per radian past the stall
const STALL = (CL_MAX - CAMBER) / LIFT_SLOPE // rad, about 15°
const CD0 = 0.025
// k = 1/(π·AR·e) for AR ≈ 7.5, e ≈ 0.9: (L/D)max = 1/(2√(CD0·k)) ≈ 15, a hang glider's.
const INDUCED = 0.042
const BRAKE = 0.12 // extra C_D with the airbrake out
// The wing is set a little nose-up to the gaze, so looking at the horizon glides
// rather than dives; looking up rotates the nose, as a pilot does at takeoff.
const INCIDENCE = 0.1 // rad
const MAX_BANK = 0.9 // rad, about 50°
const TURN_GAIN = 1.5 // 1/s; how hard the wing banks toward where the walker looks
const MIN_SPEED = 0.5 // m/s; below it the path angle is undefined, so hold it here
// Fixed substeps keep the phugoid stable whatever the frame rate.
const SUBSTEP = 1 / 240 // s

export interface Glide {
  /** airspeed, m/s */
  speed: number
  /** flight-path angle, rad; positive climbing */
  path: number
  /** direction of travel, rad, the same convention as the camera's yaw */
  heading: number
  /** last values, for the instruments */
  attack: number
  lift: number
  drag: number
  bank: number
}

/** Lift coefficient for an angle of attack, rad: linear, then stalling. */
export function liftCoefficient(attack: number): number {
  if (attack > STALL) return Math.max(0.6, CL_MAX - STALL_LOSS * (attack - STALL))
  return Math.max(CL_MIN, CAMBER + LIFT_SLOPE * attack)
}

/** The speed below which even the best angle cannot hold the walker up. */
export function stallSpeed(): number {
  return Math.sqrt((2 * MASS * G) / (RHO * AREA * CL_MAX))
}

/** Leaving the ground (or a roof) with this horizontal and vertical velocity. */
export function launch(ground: number, climb: number, heading: number): Glide {
  const speed = Math.max(MIN_SPEED, Math.hypot(ground, climb))
  return { speed, path: Math.atan2(climb, ground), heading, attack: 0, lift: 0, drag: 0, bank: 0 }
}

const wrapAngle = (a: number) => a - 2 * Math.PI * Math.floor(a / (2 * Math.PI) + 0.5)

function substep(g: Glide, pitch: number, yaw: number, brake: boolean, h: number): void {
  const q = 0.5 * RHO * g.speed * g.speed * AREA
  // A hang glider is pitch-stable: past the stall it noses over into the airflow,
  // whatever the pilot looks at, so a wing spread while falling recovers into a glide.
  g.attack = Math.min(pitch + INCIDENCE - g.path, STALL)
  const cl = liftCoefficient(g.attack)
  g.lift = q * cl
  g.drag = q * (CD0 + INDUCED * cl * cl + (brake ? BRAKE : 0))
  // A coordinated turn toward the gaze: the bank that gives the wanted turn rate.
  const turn = TURN_GAIN * wrapAngle(yaw - g.heading)
  const bank = Math.atan((turn * g.speed) / G)
  g.bank = Math.max(-MAX_BANK, Math.min(MAX_BANK, bank))
  const mv = MASS * Math.max(g.speed, MIN_SPEED)
  const cosPath = Math.max(Math.cos(g.path), 0.05)
  g.speed += (-g.drag / MASS - G * Math.sin(g.path)) * h
  g.path += ((g.lift * Math.cos(g.bank) - MASS * G * Math.cos(g.path)) / mv) * h
  g.heading += ((g.lift * Math.sin(g.bank)) / (mv * cosPath)) * h
  g.speed = Math.max(MIN_SPEED, g.speed)
  g.path = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, g.path))
}

/**
 * Advance the glide by dt. `pitch` and `yaw` are where the walker looks; the
 * wing follows the gaze in pitch at once and in heading by banking.
 */
export function advance(g: Glide, pitch: number, yaw: number, brake: boolean, dt: number): void {
  const n = Math.max(1, Math.ceil(dt / SUBSTEP))
  for (let i = 0; i < n; i++) substep(g, pitch, yaw, brake, dt / n)
}

/** Lift as a multiple of weight: above 1 the path curves up. */
export const loadFactor = (g: Glide) => g.lift / (MASS * G)
