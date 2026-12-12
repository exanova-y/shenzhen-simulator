// The tiles of a flowering shrub's atlas (scripts/rhaphiolepis.ts): leaf tiles cut by the
// model's own leaf outline, blossom tiles drawn as five petals, coloured from the model.
import type { Sharp } from 'sharp'
import sharp from 'sharp'

/** px: each tile's width; a leaf tile's height (leaves are long), a blossom tile is square. */
export const TILE = { w: 256, leaf: 768 }

const srgb = (c: number) =>
  Math.round(255 * Math.min(1, c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055))

/**
 * Four colour classes by luminance quartile, each the mean of its members, in sRGB bytes;
 * and which class each item falls in. `linear` colours, as Blender writes vertex colours.
 */
export function shades(linear: number[][]): { classes: number[][]; of: number[] } {
  const lum = linear.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b)
  const sorted = [...lum].sort((a, b) => a - b)
  const cut = [1, 2, 3].map((q) => sorted[Math.floor((q * sorted.length) / 4)])
  const of = lum.map((l) => cut.filter((c) => l >= c).length)
  const classes = [0, 1, 2, 3].map((k) => {
    // A model may have a single colour (every blossom the same pink): the quartiles then
    // collapse, and an empty class takes the overall mean, a little darker or lighter.
    const members = linear.filter((_, i) => of[i] === k)
    const pool = members.length ? members : linear
    const tone = members.length ? 1 : [0.8, 0.9, 1, 1.1][k]
    const n = Math.max(1, pool.length)
    return [0, 1, 2].map((ch) => srgb((tone * pool.reduce((s, c) => s + c[ch], 0)) / n))
  })
  return { classes, of }
}

/**
 * One leaf tile: the vein texture tinted `rgb`, cut out by `outline` (polygons in UV,
 * v down, 0..1): the leaf meshes' own faces, so the card has the modelled leaf's shape.
 */
export async function leafTile(vein: Sharp, outline: number[][][], rgb: number[]) {
  const { w, leaf: h } = TILE
  const grey = await vein.resize(w, h, { fit: 'fill' }).greyscale().raw().toBuffer()
  const channels = grey.length / (w * h)
  let mean = 0
  for (let i = 0; i < w * h; i++) mean += grey[i * channels]
  mean /= w * h
  const polygons = outline
    .map((poly) => `<polygon points="${poly.map(([u, v]) => `${u * w},${v * h}`).join(' ')}"/>`)
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}"/><g fill="#fff" stroke="#fff" stroke-width="1">${polygons}</g></svg>`
  const mask = await sharp(Buffer.from(svg)).extractChannel(0).raw().toBuffer()
  const out = Buffer.alloc(w * h * 4)
  for (let i = 0; i < w * h; i++) {
    // Veins as a ±25 % light-dark texture over the measured green.
    const detail = 0.75 + 0.25 * (grey[i * channels] / mean)
    for (let k = 0; k < 3; k++) out[4 * i + k] = Math.min(255, Math.round(rgb[k] * detail))
    out[4 * i + 3] = mask[i]
  }
  return sharp(out, { raw: { width: w, height: h, channels: 4 } })
    .png()
    .toBuffer()
}

/** One blossom tile: `count` rounded petals in `rgb` around an `eye` (five, yellow-green by default). */
export function blossom(rgb: number[], count = 5, eye = '#c9c46a') {
  const s = TILE.w
  const fill = `rgb(${rgb.join(',')})`
  const petals = Array.from({ length: count }, (_, i) => (360 * i) / count)
    .map(
      (deg) =>
        `<ellipse cx="${s / 2}" cy="${s * 0.27}" rx="${s * 0.15}" ry="${s * 0.22}" transform="rotate(${deg} ${s / 2} ${s / 2})"/>`,
    )
    .join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}"><g fill="${fill}">${petals}</g><circle cx="${s / 2}" cy="${s / 2}" r="${s * 0.08}" fill="${eye}"/></svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

/** The atlas: four leaf tiles across the top, four blossom tiles below them; WebP with alpha. */
export const atlas = (tiles: Buffer[]) =>
  sharp({
    create: { width: 4 * TILE.w, height: TILE.leaf + TILE.w, channels: 4, background: '#0000' },
  })
    .composite(
      tiles.map((input, i) => ({ input, left: (i % 4) * TILE.w, top: i < 4 ? 0 : TILE.leaf })),
    )
    .webp({ quality: 88, alphaQuality: 100 })
    .toBuffer()

/** A tile's UV (0..1, v down) as atlas UV: tiles 0–3 are leaves, 4–7 blossoms; 2 px inset. */
export function inTile(i: number, [u, v]: number[]): number[] {
  const [top, tall] = i < 4 ? [0, TILE.leaf] : [TILE.leaf, TILE.w]
  return [
    ((i % 4) * TILE.w + 2 + u * (TILE.w - 4)) / (4 * TILE.w),
    (top + 2 + v * (tall - 4)) / (TILE.leaf + TILE.w),
  ]
}
