// The hub star's flare, as fall-off rates per radian from its centre: a hard core, a wide halo, and
// a cross of two thin beams, the level one reaching further than the upright one.
// The window evaluates it per pixel in GLSL. The rail samples it once on a shared mesh.
export const FLARE = {
  core: 70,
  halo: 8,
  thin: 260,
  level: 4.5,
  upright: 7,
  haloGain: 0.3,
  rayGain: 0.8,
}

export function hubLight(x: number, y: number) {
  const r = Math.hypot(x, y)
  const { core, halo, thin, level, upright, haloGain, rayGain } = FLARE
  return (
    Math.exp(-core * r) +
    haloGain * Math.exp(-halo * r) +
    rayGain * Math.exp(-thin * Math.abs(y) - level * Math.abs(x)) +
    rayGain * Math.exp(-thin * Math.abs(x) - upright * Math.abs(y))
  )
}
