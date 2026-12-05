/**
 * The roofs' power: each row's cell charged by its panels and, at a low mast,
 * by the cable's generator as riders brake and are arrested. No three.js.
 */
import { sink, type Photovoltaic } from '../street/photovoltaic.ts'
import type { Span } from '../street/ropeway.ts'
import type { Point } from '../street/types.ts'
import { generate, Grid, sunlight } from './dynamo.ts'

/** What the readout shows: the cell nearest the walker, or the one the ridden cable feeds. */
export const meter = {
  /** index of the row, or -1 */
  row: -1,
  /** W from the generator into that cell, smoothed */
  dynamo: 0,
  /** W from its panels */
  solar: 0,
  /** state of charge, 0..1 */
  charge: 0,
}

export class Substation {
  readonly rows: Photovoltaic[]
  readonly spans: Span[]
  readonly grid: Grid
  private sinks: Map<Span, number>
  /** W from each cable's generator this frame, before smoothing */
  private drive: number[]
  private smooth: number[]
  private sun: number[]

  constructor(rows: Photovoltaic[], spans: Span[]) {
    this.rows = rows
    this.spans = spans
    this.grid = new Grid(rows.length)
    this.sinks = new Map(spans.map((s) => [s, sink(rows, s)]))
    this.drive = rows.map(() => 0)
    this.smooth = rows.map(() => 0)
    this.sun = rows.map(() => 0)
  }

  /** Feed the cell of a ride's cable with what its generator made over this step; returns W. */
  harvest(
    span: Span,
    before: { t: number; speed: number },
    after: { t: number; speed: number },
    dt: number,
  ) {
    const cell = this.sinks.get(span) ?? -1
    if (cell < 0 || dt <= 0) return 0
    const watts = generate(span, before, after, dt)
    this.grid.feed(cell, watts, dt)
    this.drive[cell] += watts
    return watts
  }

  /** Once a frame, after every ride: the sun's share, then the smoothing. */
  step(coverage: number, dt: number): void {
    this.rows.forEach((r, i) => {
      this.sun[i] = sunlight(r.panels, r.angle, coverage)
      this.grid.feed(i, this.sun[i], dt)
      // About a second's lag, so a flicker of current reads as a steady figure.
      this.smooth[i] += (this.drive[i] - this.smooth[i]) * Math.min(1, dt / 0.8)
      this.drive[i] = 0
    })
    this.grid.step(dt)
  }

  /** W the cable generators are putting into a cell, smoothed. */
  dynamo(row: number): number {
    return this.smooth[row] ?? 0
  }

  solar(row: number): number {
    return this.sun[row] ?? 0
  }

  /** The row whose cell a cable feeds. */
  feeds(span: Span): number {
    return this.sinks.get(span) ?? -1
  }

  /** The nearest cell to a point on a roof, within `reach` metres and a storey of its level. */
  near([x, y]: Point, feet: number, reach: number): number {
    let best = -1
    let least = reach
    this.rows.forEach((r, i) => {
      const d = Math.hypot(r.cell[0] - x, r.cell[1] - y)
      if (d < least && Math.abs(feet - r.deck) < 4) [best, least] = [i, d]
    })
    return best
  }

  /** Point the readout at a row. */
  report(row: number): void {
    meter.row = row
    meter.dynamo = row < 0 ? 0 : this.dynamo(row)
    meter.solar = row < 0 ? 0 : this.solar(row)
    meter.charge = row < 0 ? 0 : this.grid.charge(row)
  }
}
