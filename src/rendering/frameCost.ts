/**
 * What the last frame cost to draw, for the on-screen debug readout. Plain
 * mutable state: written every frame by InkPass, read a few times a second.
 */
export const frameCost = {
  /** milliseconds between frames, smoothed */
  interval: 0,
  /** milliseconds of that spent issuing the frame's draw calls */
  submit: 0,
  calls: 0,
  triangles: 0,
  /** renders of the scene per pass: 1, or on a torus the cell and its copies in reach */
  views: 1,
  /** the canvas's pixel ratio, as the governor last set it */
  dpr: 2,
}
