/** A string of skylights in the sod. Yellow castings at either end of the bore. */
import { type Cut, type V, PI, blue, cream, glass, gold, ink, lemon, mint, orange, paper, sea, tile } from '../ink.ts'
import { flat } from '../terrain.ts'
import { ochre, steel, zinc } from '../works.ts'
import { BORE, SQUARE, type Lit, type Mouth, type Run, type Staffway } from './seam.ts'

const deep = '#09293c'
const half = SQUARE / 2

function lamp(m: Cut, draw: () => void) {
  const before = m.surface
  m.surface = tile.evening
  draw()
  m.surface = before
}

// Between two successive sections of a casting.
function skin(m: Cut, col: string, a: V[], b: V[], closed = true) {
  for (let i = 0; i < a.length - (closed ? 0 : 1); i++) {
    const j = (i + 1) % a.length
    m.quad(col, a[i]!, a[j]!, b[j]!, b[i]!)
  }
}

function cap(m: Cut, col: string, p: V[]) {
  for (let i = 2; i < p.length; i++) m.tri(col, p[0]!, p[i - 1]!, p[i]!)
}

function slab(x: number, y: number, z: number, cut: number): V[] {
  return [
    [-x + cut, y, z], [x - cut, y, z], [x, y, z - cut], [x, y, -z + cut],
    [x - cut, y, -z], [-x + cut, y, -z], [-x, y, -z + cut], [-x, y, z - cut],
  ]
}

// On long runs there is room for the turned-down edges of each blade as well.
function grate(m: Cut, folded: boolean) {
  const lip = slab(1.94, 0.26, 2.24, 0.62)
  skin(m, zinc, slab(BORE.wide / 2, 0, 2.55, 0.74), lip)
  cap(m, deep, lip)
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.39
    flat(m, '#577d89', 0, 0.35, z, 2.86, 0.18)
    if (folded) for (const s of [-1, 1]) m.panel(sea, 0, 0.305, z + s * 0.09, 2.86, 0.09)
  }
  flat(m, zinc, 0, BORE.slab, 0, 0.14, 3.56)
  lamp(m, () => {
    for (const s of [-1, 1]) {
      flat(m, gold, s * 1.67, 0.32, 0, 0.32, 2.81)
      flat(m, cream, 0, 0.32, s * 1.97, 2.21, 0.35)
    }
  })
}

// A walk can follow a branch as well as cross one. Fit the entire face
// between turf and paving (4 cm above it), cutting the slits edge to edge.
function flush(m: Cut) {
  const y = 0.02
  skin(m, zinc, slab(2.2, 0, 2.55, 0.74), slab(1.94, y, 2.24, 0.62))
  for (let i = -6; i <= 6; i++) flat(m, i % 2 ? '#577d89' : deep, 0, y, i * 0.24, 2.96, 0.24)
  for (const s of [-1, 1]) {
    lamp(m, () => flat(m, gold, s * 1.71, y, 0, 0.46, 3.12))
    m.at([0, 0, 0], s < 0 ? PI : 0, () => {
      m.quad(deep, [-1.94, y, 1.56], [1.94, y, 1.56], [1.94, y, 1.62], [-1.94, y, 1.62])
      for (const k of [-1, 1]) {
        m.quad(deep, [k, y, 1.62], [1.94 * k, y, 1.62], [1.32 * k, y, 2.24], [k, y, 2.24])
      }
      lamp(m, () => flat(m, cream, 0, y, 1.93, 2, 0.62))
    })
  }
}

// Sealed lights under the river. Their blue shadows are broken by the current.
function ripples(m: Cut) {
  m.disc('#0e829e', 0, 0.045, 0, 2.22, 2.42, 10, 0.065)
  m.disc('#1197ae', 0, 0.075, 0, 1.65, 1.85, 10)
  for (const s of [-1, 1]) m.at([0, 0, 0], s * PI / 2, () => {
    const q: V = [0.52, 0.11, 2.12], r: V = [-0.52, 0.11, 2.12]
    const u: V = [0.52, 0.11, 1.74], v: V = [-0.52, 0.11, 1.74]
    m.tri(mint, [1.31, 0.11, 1.39], q, u)
    m.quad(mint, q, r, v, u)
    m.tri(mint, r, [-1.65, 0.11, 0.94], v)
    lamp(m, () => flat(m, '#5ad5d8', s * 0.45, 0.12, 0.84, 1.48, 0.41))
  })
}

function arms(m: Cut, joins: Run['joins'], draw: () => void) {
  for (let i = 0; i < 4; i++) if (joins & (1 << i)) m.at([0, 0, 0], -i * PI / 2, draw)
}

function routeInk(lit: Lit) {
  return lit === 'tooFar' ? '#ff682d' : '#16e7ff'
}

// When tracing a way, solid blue with a pearl at each joint, or broken amber with crosses.
function trace(m: Cut, joins: Run['joins'], lit: Lit) {
  const far = lit === 'tooFar'
  const col = routeInk(lit)
  arms(m, joins, () => {
    const strip = (z: number, end: number) => {
      flat(m, deep, 0, 0.49, -(z + end) / 2, 5.4, end - z)
      const stop = end === half ? end : end - 0.43
      flat(m, col, 0, 0.55, -(z + stop) / 2, 3.75, stop - z)
    }
    if (far) {
      strip(3, 6.2)
      strip(8.2, half)
    } else strip(2.7, half)
  })
  m.disc(deep, 0, 0.62, 0, 4.3, 4.3, 12)
  m.disc(col, 0, 0.68, 0, 3.48, 3.48, 12)
  if (far) {
    for (const i of [0, 1]) m.at([0, 0.75 + i * 0.04, 0], i * PI / 2, () => flat(m, paper, 0, 0, 0, 1.12, 5.4))
  } else m.disc(paper, 0, 0.76, 0, 2.23, 2.23, 12)
}

function run(m: Cut, { joins, over, sky, lit }: Run) {
  if (lit !== 'still') return trace(m, joins, lit)
  const vent = () => over === 'water' ? ripples(m) : grate(m, joins !== 15 && joins !== 7)
  const open = sky.filter((_, i) => joins & (1 << i))
  if (over === 'water' || (over === 'grass' && open.every((o) => o?.[0] === 0))) vent()
  for (let i = 0; i < 4; i++) if (joins & (1 << i)) m.at([0, 0, 0], -i * PI / 2, () => {
    if (over === 'mouth') m.at([0, 0, -10.85], 0, () => flush(m), [1, 1, 0.42])
    else if (over === 'water') m.at([0, 0, -6.26], 0, vent)
    else if (sky[i]?.[0] === 4) m.at([0, 0, -8], 0, () => flush(m))
    else if (sky[i]?.[1] === 12) m.at([0, 0, -8], 0, vent)
  })
}

// Pick out the same cast lip as the still piece. In the broken state leave
// dark spaces at the shoulders so the two ends agree with the line between.
function highlight(m: Cut, lit: Lit, w: number, h: number, z: number) {
  const band = (outside: number, inside: number, depth: number, color: string) => {
    const a = arch(w + outside, h + outside - 0.67, z + depth, 0.67)
    const b = arch(w + inside, h + inside - 0.67, z + depth, 0.67)
    for (let i = 1; i < a.length; i++) {
      if (depth && lit === 'tooFar' && !(i % 2)) continue
      m.quad(color, a[i - 1]!, a[i]!, b[i]!, b[i - 1]!)
    }
  }
  band(0.6, -0.31, 0, deep)
  band(0.43, -0.17, 0.075, routeInk(lit))
}

// Section of the vault, from left foot up over the crown to right foot.
function arch(w: number, h: number, z: number, foot = 0): V[] {
  return [
    [-w, foot, z], [-w, foot + h * 0.63, z], [-0.89 * w, foot + h * 0.82, z],
    [-0.59 * w, foot + h * 0.96, z], [-0.23 * w, foot + h, z],
    [0.23 * w, foot + h, z], [0.59 * w, foot + h * 0.96, z],
    [0.89 * w, foot + h * 0.82, z], [w, foot + h * 0.63, z], [w, foot, z],
  ]
}

function wheel(m: Cut) {
  // A hollow cast rim, six spokes and a brass nut on a short spindle.
  m.at([0, 2.23, 2.05], 0, () => {
    m.lathe((_, j) => [ochre, lemon, gold, ochre, ochre][j]!, [
      [-0.13, 1.1, 1.1], [0.09, 1.1, 1.1], [0.18, 1.02, 1.02],
      [0.18, 0.86, 0.86], [-0.13, 0.86, 0.86], [-0.13, 1.1, 1.1],
    ], 16, false)
    for (let i = 0; i < 6; i++) m.at([0, 0, 0], i * PI / 3, () => m.box(gold, 0, 0, 0.59, 0.155, 0.165, 0.7))
    m.post(ochre, 0, -0.16, 0, 0.33, 0.79, 0.31, 8)
    m.disc(lemon, 0, 0.27, 0, 0.29, 0.29, 8)
    m.disc(ink, 0, 0.3, 0, 0.16, 0.16, 6)
  }, 1, 0, PI / 2)
}

function hatch(m: Cut) {
  const back = arch(2.49, 1.99, -2.84)
  const seam = arch(2.78, 4.32, -0.97)
  const band = arch(2.8, 4.51, -0.77)
  const crown = arch(2.78, 5.64, 0.47)
  const rim = arch(2.86, 5.79, 0.87)
  const face = arch(2.61, 5.54, 1.16)
  cap(m, sea, back)
  skin(m, sea, back, seam, false)
  skin(m, blue, seam, band, false)
  skin(m, sea, band, crown, false)
  skin(m, gold, crown, rim, false)
  skin(m, cream, rim, face, false)
  cap(m, paper, face)
  for (const s of [-1, 1]) {
    m.at([s * 2.83, 1.17, -0.12], s * PI / 2, () => {
      m.panel(ink, 0, 0, 0, 0.86, 0.92)
      for (const y of [-0.28, 0, 0.28]) m.panel(zinc, 0, y, 0.04, 0.68, 0.11)
    })
  }

  // Rounded ends, a dark rubber seal, a turned edge and a recessed blue leaf.
  const outline = (w: number, h: number, z: number): V[] => [
    [-0.48 * w, 2.65 - h, z], [0.48 * w, 2.65 - h, z], [0.86 * w, 2.65 - 0.87 * h, z],
    [w, 2.65 - 0.61 * h, z], [w, 2.65 + 0.61 * h, z], [0.86 * w, 2.65 + 0.87 * h, z],
    [0.48 * w, 2.65 + h, z], [-0.48 * w, 2.65 + h, z], [-0.86 * w, 2.65 + 0.87 * h, z],
    [-w, 2.65 + 0.61 * h, z], [-w, 2.65 - 0.61 * h, z], [-0.86 * w, 2.65 - 0.87 * h, z],
  ]
  const seal = outline(2.13, 2.44, 1.12)
  const flange = outline(1.85, 2.18, 1.49)
  const leaf = outline(1.62, 1.99, 1.55)
  skin(m, deep, seal, flange)
  skin(m, blue, flange, leaf)
  cap(m, ink, leaf)
  for (const s of [-1, 1]) {
    for (const [x, y] of [[2.32, 0.77], [2.34, 2.53], [2.08, 4.23]] as const) {
      m.at([s * x, y, 1.2], 0, () => m.disc(steel, 0, 0, 0, 0.106, 0.106, 6), 1, 0, PI / 2)
    }
  }
  for (const y of [1.45, 3.56]) {
    m.box(steel, -1.88, y, 1.47, 0.82, 0.41, 0.44)
    m.post(zinc, -1.94, y, 1.68, 0.19, 0.68, 0.19, 6)
    m.box(steel, 1.81, y, 1.51, 0.61, 0.41, 0.36)
    m.panel(zinc, 1.81, y, 1.73, 0.44, 0.26)
  }
  m.at([0, 3.86, 1.59], 0, () => {
    m.post(cream, 0, 0, 0, 0.56, 0.17, 0.5, 10)
    lamp(m, () => m.disc(glass, 0, 0.12, 0, 0.39, 0.39, 10))
    m.quad(mint, [-0.34, 0.15, -0.09], [-0.25, 0.15, 0.16], [0.19, 0.15, -0.27], [-0.06, 0.15, -0.33])
  }, 1, 0, PI / 2)
  wheel(m)
  m.box(sea, 0, 5.19, 1.29, 1.8, 0.38, 0.51)
  lamp(m, () => m.box(lemon, 0, 5.18, 1.57, 1.41, 0.22, 0.16))
}

// Turf laid over the vault, with the last few feet of concrete showing at the cut.
function bank(m: Cut) {
  const brow = arch(5.41, 7.04, -1.2)
  const hillside = (z: number, w: number, h: number, spread: number): V[] =>
    arch(w, h, z).map(([x, y]) => [x * (1 + (1 - y / h) * spread), y, z - 0.11 * Math.abs(x)])
  const sod = hillside(-1.52, 5.58, 7.34, 0.15)
  const slope = hillside(-4.48, 5.52, 6.27, 0.18)
  const toe = hillside(-8.31, 4.69, 0.44, 0.35)
  skin(m, zinc, brow, sod, false)
  m.surface = tile.lawn
  skin(m, '#76ba59', sod, slope, false)
  skin(m, '#67ac50', slope, toe, false)
  cap(m, '#6eb75a', toe)
  m.surface = tile.enamel
  // Short tufts growing right up to the lip help describe the slope of the turf.
  for (const s of [-1, 1]) {
    for (const [x, y, z, k] of [[6.29, 0.05, -2.92, 1.14], [6.25, 0.05, -4.01, 0.72],
      [3.83, 6.42, -2.48, 0.67], [2.46, 5.09, -5.01, 0.69], [5.48, 0.08, -8.35, 0.83]] as const) {
      m.at([x * s, y, z], s * x, () => {
        for (let i = 0; i < 6; i++) m.at([0, 0, 0], i * PI / 3, () => {
          const tip: V = [0, 0.59 + (i % 3) * 0.25, 0.98 - (i % 3) * 0.26]
          m.tri('#38994d', [-0.36, 0, 0], [0, 0.37, 0.26], tip)
          m.tri(i % 2 ? '#a8db45' : '#77c637', [0, 0.37, 0.26], [0.36, 0, 0], tip)
        })
      }, k)
    }
  }
}

// The apron rises a little at the sill. From there, both the floor and the
// successive rings of light fall away into the bore.
function ramp(m: Cut) {
  // z, half width, floor and height of the rubbing strip
  const stations = [
    [-5.46, BORE.wide / 2, 0.095, 0.35],
    [-3.28, 2.83, 0.14, 0.5],
    [-1.55, 3.34, 0.21, 0.87],
    [0.48, 3.84, 0.46, 1.14],
    [1.47, 4.12, 0.56, 0.48],
    [3.24, 4.51, 0.11, 0.09],
  ] as const
  const lines = (i: number, k: number, offset = 0, y = 0, rise = 0): V => {
    const [z, w, base, lip] = stations[i]!
    return [k * w + offset, base + y + rise * lip, z]
  }
  for (let i = 1; i < stations.length; i++) {
    const band = (col: string, u: number, v: number, y: number) =>
      m.quad(col, lines(i, u, 0, y), lines(i, v, 0, y), lines(i - 1, v, 0, y), lines(i - 1, u, 0, y))
    band(['#153040', '#244b5e', '#48687a', '#86a1a2', '#b9c7b8'][i - 1]!, -1, 1, 0)
    for (const s of [-1, 1]) {
      band(['#214953', '#376372', '#5f8290', '#6d8689', '#92a99f'][i - 1]!, s * 0.26, s * 0.38, 0.03)
      const wall = (j: number) => {
        const inner = lines(j, s, 0, 0, 1), outer = lines(j, s, 0.48 * s, 0, 1)
        const foot: V = [outer[0], 0, outer[2]]
        return { inner, outer, foot }
      }
      const a = wall(i - 1), b = wall(i)
      m.quad(i < 4 ? sea : steel, lines(i, s), b.inner, a.inner, lines(i - 1, s))
      m.quad(i < 4 ? ochre : gold, b.inner, b.outer, a.outer, a.inner)
      m.quad(steel, b.outer, b.foot, a.foot, a.outer)
      if (i < 5) lamp(m, () => band(i < 3 ? cream : paper, 0.77 * s, 0.84 * s, 0.04))
      else m.quad(zinc, lines(i, s), b.inner, b.outer, b.foot)
    }
  }
  const end = stations[5][0]
  m.panel(steel, 0, 0.055, end, 9.02, 0.11)
}

// One electric runabout just tipping over the crest, with a feed crate in the tray.
function cart(m: Cut) {
  for (const s of [-1, 1]) {
    for (const z of [-1.07, 1.05]) m.at([s * 1.03, 0.42, z], 0, () => {
      m.post(deep, 0, 0, 0, 0.42, 0.31, 0.42, 7)
      m.disc(zinc, 0, 0.19, 0, 0.24, 0.24, 7)
    }, 1, -s * PI / 2)
    m.box(gold, 0.94 * s, 1.5, -0.38, 0.12, 1.21, 0.16)
  }
  m.box(steel, 0, 0.56, 0, 1.83, 0.41, 3.31)
  m.box(orange, 0, 0.94, -0.91, 2.05, 0.47, 1.41)
  m.box(glass, 0, 1.58, -0.94, 1.9, 0.89, 1.18)
  m.box(cream, 0, 2.08, -0.89, 2.22, 0.18, 1.57)
  m.box(ochre, 0, 0.875, 0.76, 2.11, 0.43, 1.64)
  m.box(gold, 0, 1.14, 0.76, 2.18, 0.17, 1.74)
  m.box('#bf6735', 0.1, 1.58, 0.71, 1.39, 0.76, 1.14)
  m.quad('#edaa56', [-0.31, 1.25, 1.32], [-0.13, 1.25, 1.32], [0.51, 1.91, 1.32], [0.33, 1.91, 1.32])
  for (const s of [-1, 1]) {
    m.box(cream, 0.1 + s * 0.51, 1.59, 0.71, 0.14, 0.84, 1.21)
    lamp(m, () => m.panel(lemon, s * 0.72, 0.89, 1.65, 0.43, 0.18))
  }
  m.box(ink, 0, 0.51, 1.67, 2.22, 0.21, 0.23)
}

function portal(m: Cut) {
  bank(m)
  // Reverse the sweep on the inside. Each hoop is set a little below the last.
  const tunnel = [
    arch(5.41, 7.04, -1.2), arch(5.41, 7.04, -0.38),
    arch(5.59, 7.25, -0.21), arch(5.59, 7.25, 0.38),
    arch(5.27, 6.97, 0.68), arch(4.38, 6.06, 0.68),
    arch(4.05, 5.75, 0.43), arch(3.85, 5.56, -0.31),
    arch(3.54, 5.21, -1.29), arch(3.33, 4.91, -1.66),
    arch(2.99, 4.38, -2.87), arch(2.81, 4.05, -3.31),
    arch(BORE.wide / 2, BORE.high, -5.41),
  ]
  const colors = [sea, ochre, gold, cream, paper, blue, sea, ink, glass, deep, sea, '#0b2435']
  for (const [i, col] of colors.entries()) skin(m, col, tunnel[i]!, tunnel[i + 1]!, false)
  cap(m, '#061c2c', tunnel.at(-1)!)

  for (const s of [-1, 1]) {
    // Recessed aisle lamps in the two cheeks, descending in pairs.
    for (const [x, y, z, w] of [[4.8, 2.63, 0.79, 1], [3.46, 2.15, -1.17, 0.72], [2.86, 1.55, -2.91, 0.49]] as const) {
      m.at([s * x, y, z], z < 0 ? -s * 1.13 : 0, () => {
        m.box(ink, 0, 0, 0, 0.63, 1.68, 0.29)
        lamp(m, () => m.box(lemon, 0, 0, 0.17, 0.36, 1.32, 0.16))
      }, w)
    }
    m.box(sea, 4.95 * s, 0.67, 0.34, 1.53, 1.34, 1.24, false)
    m.box(gold, 4.95 * s, 1.36, 0.34, 1.58, 0.19, 1.32)
  }
  m.box(ink, 0, 6.54, 0.76, 2.82, 0.69, 0.54)
  lamp(m, () => m.box(cream, 0, 6.53, 1.06, 2.31, 0.39, 0.24))
  for (const z of [-1.57, -3.24]) {
    const h = z < -2 ? 3.85 : 4.8
    lamp(m, () => m.box(cream, 0, h, z, h * 0.35, 0.19, 0.41))
  }
}

function apron(m: Cut, side: number) {
  // At a side gate the cart turns about on a paved loop beside the portal.
  if (side) {
    m.at([0, 0, 0], 0, () => {
      const y = 0.066
      m.quad('#b59776', [4, y, half], [10.2, y, half], [half, y, 8], [half, y, -8])
      m.tri('#b59776', [4, y, half], [half, y, -8], [6.25, y, -3.24])
      m.quad('#b59776', [-2.45, y, half], [4, y, half], [6.25, y, -3.24], [-1.92, y, 5.96])
    }, [side, 1, 1])
    return
  }
  // The lab can have a public walk across its apron and right up to the
  // building. Inlay the tracks below those stones all the way to the gate.
  // The gate occupies this edge, so no branch (and no grate) comes in here.
  for (const s of [-1, 1]) {
    const strip = (color: string, a: number, b: number, c: number, d: number) =>
      m.quad(color, [s * a, 0.02, -7], [s * b, 0.02, -7], [s * d, 0.02, half], [s * c, 0.02, half])
    strip('#bc9873', 0, 1.06, 0, 1.06)
    strip('#976441', 1.06, 1.74, 1.06, 1.74)
    strip('#bc9873', 1.74, 4.61, 1.74, 7.06)
    strip('#d9b989', 4.61, 4.85, 7.06, 7.3)
    strip('#bc9873', 4.85, 5.84, 7.3, 8)
  }
}

function mouth(m: Cut, { yard, lit }: Mouth) {
  const side = yard === 'front' ? 0 : yard === 'left' ? -1 : 1
  const x = 3.72 * side, z = side ? 6.66 : -6.44
  if (lit === 'still') apron(m, side)
  m.at([x, 0, z], 0, () => {
    if (lit !== 'still') return highlight(m, lit, 5.45, 7.12, 1.32)
    portal(m)
    ramp(m)
    m.at([-0.25, 0.36, -0.26], 0, () => cart(m), 1, 0, -0.143)
  }, side ? [0.81, 0.86, 1] : [0.96, 0.94, 0.62])
}

export const b: Staffway = {
  run,
  door(m, { from, lit }) {
    if (lit !== 'still') {
      const yaw = from === 'behind' ? 0 : from === 'left' ? PI / 2 : -PI / 2
      m.at([0, 0, 0], yaw, () => {
        const end = (color: string, y: number, width: number) =>
          m.quad(color, [-width, y, -4.6], [width, y, -4.6], [width / 2, y, -1.75], [-width / 2, y, -1.75])
        end(deep, 0.52, 2.7)
        end(routeInk(lit), 0.59, 1.875)
      })
    }
    m.at([0, 0, 0], from === 'behind' ? 0 : from === 'left' ? -0.29 : 0.29, () => {
      const start = m.vertexCount
      if (lit === 'still') hatch(m)
      else highlight(m, lit, 2.88, 5.8, 1.32)
      m.reshape(([x, y, z]) => [x, y, z - 0.19 * y], start)
      if (lit !== 'still') return
      const step = slab(3.02, 0.21, 3.03, 0.68)
      skin(m, steel, slab(3.16, 0.02, 3.17, 0.75), step)
      cap(m, zinc, step)
      for (let j = 0; j < 4; j++) flat(m, steel, 0, 0.25, 1.77 + 0.31 * j, 3.26, 0.13)
    })
  },
  mouth,
}

/** The three ways of making it one body, side by side; `b` is the one that was drawn out. */
export const ways = { ribs: b, cut: b, seam: b } as const satisfies Record<string, Staffway>
