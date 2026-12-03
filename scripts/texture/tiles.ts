// The four tiles. Flowers, shrub and glass are drawn in near-white so the
// scene can tint them with any pigment; paving carries its own colour.
import { INK, SIZE, pick, random, rect, scatter, stroke, svg, waver } from './draw.ts'

const n = (value: number) => Math.round(value * 10) / 10

/** 8 m × 8 m of stone pavers in running bond: 1 m courses of 2 m slabs. */
export function paving(): string {
  const rand = random(11)
  const tones = ['#eddcb4', '#e6d2a2', '#f2e4c0', '#dcc994', '#d6cdb6', '#e9d7ab']
  const course = SIZE / 8
  const slab = SIZE / 4
  let body = ''
  let joints = ''
  for (let row = 0; row < 8; row++) {
    const shift = row % 2 ? slab / 2 : 0
    for (let col = -1; col < 4; col++) {
      const x = col * slab + shift
      body += rect(x, row * course, slab, course, pick(rand, tones))
      // Butt joints lean a little, as if ruled freehand.
      const lean = (rand() - 0.5) * 6
      joints += stroke(
        `M${n(x + lean)},${row * course}L${n(x - lean)},${(row + 1) * course}`,
        2.2,
        0.45,
      )
    }
    joints += stroke(waver(rand, row * course, false), 2.6, 0.5)
  }
  // Short hatch marks suggest worn stone without reading as a pattern.
  const wear = scatter(rand, 70, (r) => {
    const length = 10 + r() * 22
    return stroke(`M0,0L${n(length)},0M3,5L${n(length * 0.7)},5`, 1.3, 0.22)
  })
  return svg(tones[0], body + wear + joints)
}

/** Bougainvillea: papery three-bract clusters around a pale centre. */
export function flowers(): string {
  const rand = random(23)
  const bracts = ['#ffffff', '#f6ecf0', '#efdde5', '#fbf4f6']
  const cluster = scatter(rand, 130, (r) => {
    const size = 62 + r() * 40
    const fill = pick(r, bracts)
    let petals = ''
    for (const turn of [0, 120, 240]) {
      const width = size * (0.5 + r() * 0.15)
      petals +=
        `<path transform="rotate(${n(turn + (r() - 0.5) * 24)})" d="M0,0Q${n(width)},${n(-size * 0.45)} 0,${n(-size)}Q${n(-width)},${n(-size * 0.45)} 0,0Z" ` +
        `fill="${fill}" stroke="${INK}" stroke-width="3" stroke-opacity="0.55" stroke-linejoin="round"/>` +
        stroke(`M0,${n(-size * 0.15)}L0,${n(-size * 0.7)}`, 2, 0.28)
    }
    return (
      petals +
      `<circle r="${n(size * 0.12)}" fill="#fff3c4" stroke="${INK}" stroke-width="2" stroke-opacity="0.45"/>`
    )
  })
  return svg('#d9d0d4', cluster)
}

/** Clipped shrub foliage: overlapping pointed leaves with a midrib. */
export function shrub(): string {
  const rand = random(37)
  const leaves = ['#ffffff', '#f1f4ea', '#e3e9d8', '#d3dbc6', '#f8faf2']
  const leaf = scatter(rand, 320, (r) => {
    const length = 80 + r() * 60
    const width = length * (0.28 + r() * 0.1)
    return (
      `<path d="M0,0Q${n(length / 2)},${n(-width)} ${n(length)},0Q${n(length / 2)},${n(width)} 0,0Z" fill="${pick(r, leaves)}" ` +
      `stroke="${INK}" stroke-width="3" stroke-opacity="0.55" stroke-linejoin="round"/>` +
      stroke(`M${n(length * 0.1)},0L${n(length * 0.85)},0`, 2, 0.32)
    )
  })
  return svg('#c4ccb8', leaf)
}

/** Lawn: tufts of a few curved blades, drawn as strokes with no fill. */
export function grass(): string {
  const rand = random(41)
  const tuft = scatter(rand, 300, (r) => {
    let blades = ''
    for (let i = 0; i < 3 + Math.floor(r() * 3); i++) {
      const lean = (r() - 0.5) * 34
      const height = 26 + r() * 30
      blades += stroke(
        `M0,0Q${n(lean * 0.2)},${n(-height * 0.6)} ${n(lean)},${n(-height)}`,
        2.6,
        0.5,
      )
    }
    return blades
  })
  const patch = scatter(
    rand,
    60,
    (r) =>
      `<ellipse rx="${n(40 + r() * 50)}" ry="${n(22 + r() * 24)}" fill="#ffffff" fill-opacity="0.5"/>`,
  )
  return svg('#dde4cc', patch + tuft)
}

/** 8 m × 8 m of still water: paired ripple arcs and a few glints. */
export function water(): string {
  const rand = random(67)
  const ripple = scatter(rand, 90, (r) => {
    const width = 50 + r() * 70
    return (
      stroke(`M${n(-width)},0Q0,${n(-width * 0.22)} ${n(width)},0`, 3, 0.4, '#3d6f7c') +
      stroke(
        `M${n(-width * 0.6)},12Q0,${n(12 - width * 0.14)} ${n(width * 0.6)},12`,
        2.4,
        0.9,
        '#ffffff',
      )
    )
  })
  const shade = scatter(
    rand,
    40,
    (r) =>
      `<ellipse rx="${n(70 + r() * 80)}" ry="${n(24 + r() * 20)}" fill="#8fbcc4" fill-opacity="0.45"/>`,
  )
  return svg('#a9cdd2', shade + ripple)
}

/** Transparent overlay of glints and wavelets, slid across the water to animate it. */
export function ripples(): string {
  const rand = random(71)
  return svg(
    'none',
    scatter(rand, 80, (r) => {
      const width = 36 + r() * 60
      return (
        stroke(
          `M${n(-width)},0Q${n(-width / 2)},${n(-width * 0.2)} 0,0T${n(width)},0`,
          4,
          0.85,
          '#ffffff',
        ) +
        stroke(
          `M${n(-width * 0.5)},14Q0,${n(14 + width * 0.12)} ${n(width * 0.5)},14`,
          2.2,
          0.35,
          '#2f6470',
        )
      )
    }),
  )
}

/** 8 m × 8 m of curtain wall: two 4 m storeys of 2 m panes over a spandrel band. */
export function glass(): string {
  const rand = random(53)
  const panes = ['#e6eff3', '#dbe7ec', '#eef4f6', '#d3e1e7']
  const storey = SIZE / 2
  const pane = SIZE / 4
  const spandrel = storey * 0.24
  let body = ''
  let lines = ''
  for (let floor = 0; floor < 2; floor++) {
    const top = floor * storey
    for (let col = 0; col < 4; col++) {
      body += rect(col * pane, top, pane, storey - spandrel, pick(rand, panes))
      if (rand() < 0.7) {
        // Two slanted strokes: the usual shorthand for a reflection on glass.
        const x = col * pane + pane * (0.25 + rand() * 0.3)
        const y = top + (storey - spandrel) * (0.2 + rand() * 0.25)
        body += stroke(
          `M${n(x)},${n(y + 90)}L${n(x + 60)},${n(y)}M${n(x + 34)},${n(y + 110)}L${n(x + 104)},${n(y + 6)}`,
          5,
          0.9,
          '#ffffff',
        )
      }
    }
    body += rect(0, top + storey - spandrel, SIZE, spandrel, floor ? '#b7c6cd' : '#c1cfd5')
    lines += stroke(waver(rand, top + storey - spandrel, false, 1.5), 2.4, 0.5)
    lines += stroke(waver(rand, top, false, 1.5), 3.2, 0.6)
  }
  for (let col = 0; col < 4; col++) lines += stroke(waver(rand, col * pane, true, 1.5), 3, 0.55)
  return svg(panes[0], body + lines)
}
