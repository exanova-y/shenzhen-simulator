/**
 * Electricity on the roofs: the zipline's regenerative brake and the solar rows
 * beside its masts, both charging a battery cabinet ("cell") per row. No three.js.
 */
import { grade, hang, run, type Span } from '../street/ropeway.ts'
import { PANEL } from '../street/photovoltaic.ts'

const G = 9.81 // m/s²
const MASS = 70 // kg; aerofoil.ts's walker
const DRAG = 0.005 // per metre; trolley.ts's air drag, the one loss no generator can catch
// Permanent-magnet machine (~0.9) times rectifier and charger (~0.85).
const EFFICIENCY = 0.75
/**
 * Wh a cell holds: a buffer pack, not a home battery. A typical 80–100 m descent
 * harvests ~7 Wh after drag and conversion (~12 Wh braking), so one ride moves the bar ~10 %.
 */
export const CAPACITY = 80
/** State of charge every cell starts at. */
export const INITIAL = 0.35

/**
 * The sheave and spring arrester at the low mast drive a permanent-magnet
 * generator, so rolling resistance, the hand brake and the arrester all become
 * regenerative. By energy balance, what the rider loses beyond air drag is
 * harvested: ΔE = m·g·Δh − m·Δ(v²/2) − m·k·v̄²·s.
 */
export function generate(
  span: Span,
  before: { t: number; speed: number },
  after: { t: number; speed: number },
  dt: number,
): number {
  if (dt <= 0) return 0
  const drop = hang(span, before.t)[2] - hang(span, after.t)[2]
  // Cable length over the step: the slope barely changes within one frame.
  const stretch = Math.hypot(1, grade(span, (before.t + after.t) / 2))
  const cable = Math.abs(after.t - before.t) * run(span) * stretch
  const kinetic = (after.speed ** 2 - before.speed ** 2) / 2
  const drag = (DRAG * (before.speed ** 2 + after.speed ** 2) * cable) / 2
  const joules = MASS * (G * drop - kinetic - drag)
  return Math.max(0, (EFFICIENCY * joules) / dt)
}

// Clear-sky irradiance on a surface square to the sun, near the STC 1000 W/m² at sea level.
const IRRADIANCE = 1000 // W/m²
const MODULE = 0.2 // monocrystalline module efficiency
const DERATE = 0.85 // hot cells (Shenzhen noon), inverter and wiring
// Solar noon at the equinox, latitude 22.5° N: the sun 67.5° up, due south.
const ELEVATION = (67.5 * Math.PI) / 180

/**
 * Watts from a row of `panels` modules facing `facing` under cloud cover
 * `coverage`. Assumes the equinox noon sun, which a south row tilted to the
 * latitude faces square on; an east or west row sees it at cos θ ≈ 0.85.
 * Cloud follows Kasten & Czeplak (1980): G = G_clear·(1 − 0.75·c^3.4), so
 * overcast still leaves a quarter as diffuse light.
 */
export function sunlight(panels: number, facing: number, coverage: number): number {
  const tilt = PANEL.tilt
  const incidence =
    Math.sin(tilt) * Math.cos(facing) * Math.cos(ELEVATION) + Math.cos(tilt) * Math.sin(ELEVATION)
  const cloud = 1 - 0.75 * Math.min(1, Math.max(0, coverage)) ** 3.4
  const area = PANEL.width * PANEL.length
  return panels * area * IRRADIANCE * Math.max(0, incidence) * cloud * MODULE * DERATE
}

const TAU = 1 // s; the power readout's smoothing time constant

/** Batteries, one per cell index. */
export class Grid {
  private stored: number[] // Wh
  private inflow: number[] // J accepted since the last step
  private smoothed: number[] // W

  constructor(cells: number) {
    this.stored = Array.from({ length: cells }, () => INITIAL * CAPACITY)
    this.inflow = Array.from({ length: cells }, () => 0)
    this.smoothed = Array.from({ length: cells }, () => 0)
  }

  /** Add `watts` for dt seconds to a cell; a full cell turns the rest away. */
  feed(cell: number, watts: number, dt: number): void {
    if (!(cell in this.stored) || watts <= 0 || dt <= 0) return
    const accepted = Math.min((watts * dt) / 3600, CAPACITY - this.stored[cell])
    this.stored[cell] += accepted
    this.inflow[cell] += accepted * 3600
  }

  /** State of charge, 0..1. */
  charge(cell: number): number {
    return (this.stored[cell] ?? 0) / CAPACITY
  }

  /** Watts flowing in, smoothed over about a second, for display. */
  power(cell: number): number {
    return this.smoothed[cell] ?? 0
  }

  /** Advance the smoothing; call once per frame after the feeds. */
  step(dt: number): void {
    if (dt <= 0) return
    const blend = 1 - Math.exp(-dt / TAU)
    for (let i = 0; i < this.smoothed.length; i++) {
      this.smoothed[i] += (this.inflow[i] / dt - this.smoothed[i]) * blend
      this.inflow[i] = 0
    }
  }
}
