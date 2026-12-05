/**
 * Taking a phone apart: E held for DURATION seconds, as a block is broken in
 * Minecraft. Letting go loses the progress. Times are page clock seconds; the
 * page draws the bar and, when it fills, custody swaps the phone for parts. No React.
 */

export const DURATION = 30 // s: pentalobe screws, a heated adhesive seal, then the flex cables

export class Teardown {
  private since: number | null = null

  /** E pressed at `now`. Holding it already, nothing changes. */
  hold(now: number): void {
    this.since ??= now
  }

  /** E let go, or the phone gone: the next hold starts from nothing. */
  release(): void {
    this.since = null
  }

  /** 0 → 1 over DURATION while held; 0 when not held. */
  progress(now: number): number {
    return this.since === null ? 0 : Math.min(1, (now - this.since) / DURATION)
  }

  get held(): boolean {
    return this.since !== null
  }
}
